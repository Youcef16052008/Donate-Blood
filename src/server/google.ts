import { createHash, randomBytes } from "node:crypto";

/** Google sign-in appears once both keys exist. Only the name is requested, not the email. */
export const googleEnabled = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export type Attempt = { state: string; verifier: string; redirectUri: string; locale: string; next: string | null };
export const ATTEMPT_COOKIE = "hz_oauth";

export function newAttempt(origin: string, locale: string, next: string | null): Attempt {
  return {
    state: randomBytes(24).toString("base64url"),
    verifier: randomBytes(32).toString("base64url"),
    redirectUri: `${origin}/api/auth/google/callback`,
    locale,
    next,
  };
}

export function consentUrl(a: Attempt) {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: a.redirectUri,
    response_type: "code",
    scope: "openid profile",
    state: a.state,
    code_challenge: createHash("sha256").update(a.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
    hl: a.locale,
  }).toString();
  return url.toString();
}

type Claims = { sub: string; aud: string; iss: string; exp: number; name?: string };

/** The token comes straight from Google over TLS, so checking who it was issued for is enough. */
export async function identify(code: string, a: Attempt): Promise<Pick<Claims, "sub" | "name"> | null> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: a.redirectUri,
      grant_type: "authorization_code",
      code_verifier: a.verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) return null;
  const { id_token: token } = (await res.json()) as { id_token?: string };
  const payload = token?.split(".")[1];
  if (!payload) return null;
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Claims;
  const issued = ["https://accounts.google.com", "accounts.google.com"].includes(claims.iss);
  return issued && claims.aud === process.env.GOOGLE_CLIENT_ID && claims.exp * 1000 > Date.now() ? claims : null;
}
