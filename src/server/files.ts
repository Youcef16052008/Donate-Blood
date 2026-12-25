import { eq } from "drizzle-orm";
import { db } from "@/db";
import { organizations, privateFiles, urgentCases } from "@/db/schema";
import type { Viewer } from "@/lib/types";
import { audit } from "./audit";
import { canVerifyIn } from "./auth";
import { ApiError } from "./http";
import { safeEqual, sign } from "./settings";
import { createPrivateFile, deletePrivateObject, loadPrivateFile } from "./storage";

const MAX_BYTES = 5 * 1024 * 1024;
const LINK_SECONDS = 300;

/** Trusts the file's own signature, never the name or type the browser sent. */
function sniff(b: Buffer): string | null {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  return null;
}

export async function storeFile(ownerId: string, purpose: "bon_de_sang" | "org_proof", file: File) {
  if (file.size > MAX_BYTES) throw new ApiError(413, "file_size");
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = sniff(bytes);
  if (!mime) throw new ApiError(415, "file_type");
  return createPrivateFile({ ownerId, purpose, mime, bytes });
}

/** Blood slips: the author and verified teams of that wilaya. Agréments: the applicant and the core team. */
async function assertMayRead(viewer: Viewer, fileId: string) {
  const [file] = await db
    .select({ purpose: privateFiles.purpose, ownerId: privateFiles.ownerId, mime: privateFiles.mime })
    .from(privateFiles)
    .where(eq(privateFiles.id, fileId));
  if (!file) throw new ApiError(404, "not_found");
  if (file.ownerId === viewer.id || viewer.role === "super_admin") return file;
  if (file.purpose === "bon_de_sang") {
    const [c] = await db.select({ wilayaId: urgentCases.wilayaId }).from(urgentCases).where(eq(urgentCases.slipFileId, fileId));
    if (c && canVerifyIn(viewer, c.wilayaId)) return file;
  }
  throw new ApiError(403, "forbidden");
}

const message = (id: string, viewerId: string, exp: number) => `file.${id}.${viewerId}.${exp}`;

/** A link that works for five minutes, for this person only. Every opening is logged. */
export async function signedFileLink(viewer: Viewer, fileId: string) {
  const { purpose, mime } = await assertMayRead(viewer, fileId);
  const exp = Math.floor(Date.now() / 1000) + LINK_SECONDS;
  const sig = await sign(message(fileId, viewer.id, exp));
  await audit(viewer.id, "file.open", "private_files", fileId, { purpose });
  return { url: `/api/files/${fileId}?exp=${exp}&sig=${sig}`, image: mime.startsWith("image/") };
}

export async function readSignedFile(viewer: Viewer, fileId: string, exp: number, sig: string) {
  // Check authorization first so an unauthorized caller always gets 403, never a 410 existence hint.
  await assertMayRead(viewer, fileId);
  if (!exp || exp < Date.now() / 1000) throw new ApiError(410, "not_found");
  if (!safeEqual(sig, await sign(message(fileId, viewer.id, exp)))) throw new ApiError(403, "forbidden");
  return loadPrivateFile(fileId);
}

export async function ownedFile(viewerId: string, fileId: string, purpose: "bon_de_sang" | "org_proof") {
  const [file] = await db
    .select({ ownerId: privateFiles.ownerId, purpose: privateFiles.purpose })
    .from(privateFiles)
    .where(eq(privateFiles.id, fileId));
  if (!file || file.ownerId !== viewerId || file.purpose !== purpose) throw new ApiError(400, "invalid");
}

export async function deleteOrphanFiles() {
  // Uploads that never got attached to a case or an application.
  const { sql } = await import("drizzle-orm");
  const orphans = await db
    .delete(privateFiles)
    .where(
      sql`${privateFiles.createdAt} < now() - interval '2 days'
        and not exists (select 1 from ${urgentCases} c where c.slip_file_id = ${privateFiles.id})
        and not exists (select 1 from ${organizations} o where o.proof_file_id = ${privateFiles.id})`,
    )
    .returning({ storageKey: privateFiles.storageKey });
  await Promise.allSettled(orphans.filter((o) => o.storageKey).map((o) => deletePrivateObject(o.storageKey!)));
}
