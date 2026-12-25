import type { NextRequest } from "next/server";
import { ZodError } from "zod";
import { sha256 } from "./settings";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public extra: Record<string, unknown> = {},
  ) {
    super(code);
  }
}

const DB_CODES = new Set([
  "cooldown",
  "case_closed",
  "case_full",
  "idempotency_conflict",
  "own_case",
  "pledged_elsewhere",
  "profile_missing",
]);

/** Rules raised inside PostgreSQL arrive wrapped by the driver. */
function databaseCode(error: unknown): string | null {
  for (let e = error; e instanceof Error; e = e.cause) if (DB_CODES.has(e.message)) return e.message;
  return null;
}

/** Cookies may be cross-site inside an embedded preview, so writes check the caller explicitly. */
function assertSameOrigin(req: NextRequest) {
  const site = req.headers.get("sec-fetch-site");
  if (site) {
    if (site !== "same-origin") throw new ApiError(403, "forbidden");
    return;
  }
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (new URL(origin).host !== host) throw new ApiError(403, "forbidden");
}

export function route<C>(handler: (req: NextRequest, ctx: C) => Promise<Response | object>) {
  return async (req: NextRequest, ctx: C): Promise<Response> => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD") assertSameOrigin(req);
      const result = await handler(req, ctx);
      return result instanceof Response ? result : Response.json(result, { headers: { "Cache-Control": "no-store" } });
    } catch (error) {
      if (error instanceof ApiError) {
        return Response.json({ error: error.code, ...error.extra }, { status: error.status });
      }
      if (error instanceof ZodError) {
        const issue = error.issues[0];
        const known = ["phone_invalid", "drive_dates"].includes(issue?.message ?? "");
        return Response.json({ error: known ? issue.message : "invalid", field: issue?.path.join(".") }, { status: 400 });
      }
      const code = databaseCode(error);
      if (code) return Response.json({ error: code }, { status: 409 });
      console.error(`[api] ${req.method} ${req.nextUrl.pathname}`, error);
      return Response.json({ error: "server" }, { status: 500 });
    }
  };
}

export async function readJson(req: NextRequest): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, "invalid");
  }
}

export function ipHash(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  return sha256(ip).slice(0, 24);
}

/** Public address of this deployment, used inside QR codes and share links. */
export function originOf(headers: Headers) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  // The page asking for its own card knows its real address, even behind a proxy that hides it.
  const referer = headers.get("referer");
  if (referer && headers.get("sec-fetch-site") === "same-origin") return new URL(referer).origin;
  const host = headers.get("x-forwarded-host") ?? headers.get("host") ?? "localhost:3000";
  const local = host.startsWith("localhost") || host.startsWith("127.");
  const proto = headers.get("x-forwarded-proto")?.split(",")[0] ?? (local ? "http" : "https");
  return `${proto}://${host}`;
}
