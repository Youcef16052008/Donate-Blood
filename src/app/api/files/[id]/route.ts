import { uuidSchema } from "@/lib/validate";
import { requireViewer } from "@/server/auth";
import { readSignedFile } from "@/server/files";
import { ApiError, route } from "@/server/http";

export const GET = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const id = uuidSchema.parse((await params).id);
  const q = req.nextUrl.searchParams;
  const file = await readSignedFile(await requireViewer(), id, Number(q.get("exp")), q.get("sig") ?? "");
  if (!file) throw new ApiError(404, "not_found");
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.mime,
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
      // Browsers refuse to show a PDF inside a sandboxed response, so only images get one.
      ...(file.mime.startsWith("image/") && {
        "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      }),
    },
  });
});
