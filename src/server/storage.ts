import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { privateFiles } from "@/db/schema";
import { ApiError } from "./http";

export const PRIVATE_BUCKET = process.env.SUPABASE_PRIVATE_BUCKET || "private-medical-docs";

const supabaseConfigured = () =>
  Boolean((process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL) && process.env.SUPABASE_SERVICE_ROLE_KEY);

let client: SupabaseClient | null = null;
function supabase(): SupabaseClient {
  if (!supabaseConfigured()) throw new ApiError(503, "storage_unavailable");
  if (!client) {
    client = createClient(
      (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
  }
  return client;
}

/**
 * Production is fail-closed: medical documents must live in the private Supabase
 * Storage bucket, never in Postgres bytea/local disk. Bytea fallback is allowed
 * only for local development/tests when Supabase is not configured.
 */
function databaseBytesFallback() {
  if (supabaseConfigured()) return false;
  if (process.env.NODE_ENV === "production") throw new ApiError(503, "storage_unavailable");
  return true;
}

export async function putPrivateObject(key: string, bytes: Buffer, mime: string) {
  const { error } = await supabase().storage.from(PRIVATE_BUCKET).upload(key, bytes, {
    contentType: mime,
    upsert: false,
    cacheControl: "3600",
  });
  if (error) {
    console.error("[storage:upload]", error.message);
    throw new ApiError(502, "storage_failed");
  }
}

export async function getPrivateObject(key: string): Promise<Buffer> {
  const { data, error } = await supabase().storage.from(PRIVATE_BUCKET).download(key);
  if (error || !data) {
    console.error("[storage:download]", error?.message);
    throw new ApiError(404, "not_found");
  }
  return Buffer.from(await data.arrayBuffer());
}

export async function deletePrivateObject(key: string) {
  await supabase().storage.from(PRIVATE_BUCKET).remove([key]);
}

/** Creates the metadata row and stores the bytes in the private bucket (or dev bytea fallback). */
export async function createPrivateFile(input: {
  ownerId: string;
  purpose: "bon_de_sang" | "org_proof";
  mime: string;
  bytes: Buffer;
}): Promise<string> {
  const dbBytes = databaseBytesFallback(); // throws 503 in production when Supabase is not configured
  const key = `${input.purpose}/${input.ownerId}/${crypto.randomUUID()}`;
  if (!dbBytes) await putPrivateObject(key, input.bytes, input.mime);
  const [row] = await db
    .insert(privateFiles)
    .values({
      ownerId: input.ownerId,
      purpose: input.purpose,
      mime: input.mime,
      size: input.bytes.length,
      bytes: dbBytes ? input.bytes : null,
      storageKey: dbBytes ? null : key,
    })
    .returning({ id: privateFiles.id });
  return row.id;
}

export async function loadPrivateFile(fileId: string): Promise<{ mime: string; bytes: Buffer } | undefined> {
  const [row] = await db
    .select({ mime: privateFiles.mime, bytes: privateFiles.bytes, storageKey: privateFiles.storageKey })
    .from(privateFiles)
    .where(eq(privateFiles.id, fileId));
  if (!row) return undefined;
  if (row.storageKey) return { mime: row.mime, bytes: await getPrivateObject(row.storageKey) };
  if (row.bytes) {
    if (process.env.NODE_ENV === "production") throw new ApiError(503, "storage_unavailable");
    return { mime: row.mime, bytes: row.bytes };
  }
  throw new ApiError(404, "not_found");
}
