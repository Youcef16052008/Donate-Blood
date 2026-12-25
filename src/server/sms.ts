import { ApiError } from "./http";
import { isDemoMode } from "./settings";

export type SmsProvider = "mock" | "custom_dz" | "twilio" | "webhook";
export type SmsResult = { provider: SmsProvider; preview?: string };

function configuredProvider(): SmsProvider {
  return (process.env.SMS_PROVIDER || (process.env.SMS_WEBHOOK_URL ? "custom_dz" : "mock")).toLowerCase() as SmsProvider;
}

/** Whether OTP SMS can actually be sent in this environment. */
export function smsAvailable() {
  const provider = configuredProvider();
  if (provider === "mock") return isDemoMode();
  if (provider === "twilio")
    return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM);
  if (provider === "custom_dz" || provider === "webhook") return Boolean(process.env.SMS_WEBHOOK_URL);
  return false;
}

/**
 * Provider adapter for Algerian deployments.
 *  - mock:      dev-only preview when ENABLE_DEMO_AUTH=true; fails closed in production.
 *  - custom_dz: any Algerian gateway accepting JSON POST { to, text } (SMS_WEBHOOK_URL).
 *  - twilio:    Twilio REST API (TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM).
 *  - webhook:   alias of custom_dz.
 */
export async function sendSms(to: string, text: string): Promise<SmsResult> {
  const provider = configuredProvider();

  if (provider === "mock") {
    if (!isDemoMode()) throw new ApiError(503, "sms_unavailable");
    return { provider, preview: text };
  }

  if (provider === "twilio") {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_FROM;
    if (!sid || !token || !from) throw new ApiError(503, "sms_unavailable");
    try {
      const body = new URLSearchParams({ To: to, From: from, Body: text });
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body,
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`twilio answered ${res.status}`);
      return { provider };
    } catch (error) {
      console.error("[sms:twilio]", error);
      throw new ApiError(502, "sms_failed");
    }
  }

  if (provider === "custom_dz" || provider === "webhook") {
    const url = process.env.SMS_WEBHOOK_URL;
    if (!url) throw new ApiError(503, "sms_unavailable");
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.SMS_WEBHOOK_TOKEN && { Authorization: `Bearer ${process.env.SMS_WEBHOOK_TOKEN}` }),
        },
        body: JSON.stringify({ to, text }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`gateway answered ${res.status}`);
      return { provider };
    } catch (error) {
      console.error("[sms:custom_dz]", error);
      throw new ApiError(502, "sms_failed");
    }
  }

  throw new ApiError(503, "sms_unavailable");
}
