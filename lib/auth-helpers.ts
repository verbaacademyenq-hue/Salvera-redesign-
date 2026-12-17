// Pure helpers for the auth flows (no framework imports, so they can be unit tested).
type AuthErr = { code?: string; message?: string; status?: number; name?: string } | null | undefined;
const msg = (e: AuthErr) => (e?.message ?? "").toLowerCase();
export const isRateLimited = (e: AuthErr) => e?.status === 429 || /rate_limit|rate limit|too many/.test(`${e?.code ?? ""} ${msg(e)}`);

export function loginErrorMessage(e: AuthErr): string {
  if (e?.code === "email_not_confirmed" || /not confirmed/.test(msg(e)))
    return "Your email address has not been confirmed yet. Open the confirmation email we sent you (check spam too), then log in.";
  if (isRateLimited(e)) return "Too many attempts. Please wait a few minutes and try again.";
  if (e?.code === "invalid_credentials" || /invalid login credentials/.test(msg(e))) return "Email or password is incorrect.";
  return "We could not log you in just now. Please try again in a moment.";
}
export function emailSendError(e: AuthErr): string {
  return isRateLimited(e) ? "The email limit has been reached. Please wait a while and try again." : "We could not send the email just now. Please try again in a moment.";
}
export type PasswordErrorKey = "same" | "weak" | "expired" | "failed";
export function updatePasswordErrorKey(e: AuthErr): PasswordErrorKey {
  if (e?.code === "same_password" || /different from the old/.test(msg(e))) return "same";
  if (e?.code === "weak_password" || /password should|weak/.test(msg(e))) return "weak";
  if (e?.code === "session_not_found" || e?.name === "AuthSessionMissingError" || e?.status === 401 || e?.status === 403 || /session|jwt/.test(msg(e))) return "expired";
  return "failed";
}
export const PASSWORD_MESSAGES: Record<string, string> = {
  mismatch: "The two passwords must match and be at least 8 characters.", same: "Choose a password different from your current one.",
  weak: "That password is too weak. Use at least 8 characters, mixing letters and numbers.", expired: "This reset link has expired or was already used. Request a new one.",
  failed: "Your password could not be changed. Please try again.",
};
// Prefer the address the visitor is actually using, then the proxy host, then the configured URL.
export function siteUrl(origin: string | null, host: string | null, proto: string | null, env?: string | null): string {
  const fromUrl = (c: string | null | undefined) => { if (!c) return ""; try { const x = new URL(c); return /^https?:$/.test(x.protocol) ? x.origin : ""; } catch { return ""; } };
  const o = fromUrl(origin); if (o) return o;
  if (host) return `${proto === "http" ? "http" : "https"}://${host.split(",")[0].trim()}`;
  return fromUrl(env);
}
export const OTP_TYPES = ["signup", "recovery", "email", "magiclink", "invite", "email_change"] as const;
export type OtpType = (typeof OTP_TYPES)[number];
export const parseOtpType = (t: string | null): OtpType | null => ((OTP_TYPES as readonly string[]).includes(t ?? "") ? (t as OtpType) : null);
// Recovery links always go to the reset page; a recent reset request (hint) only counts when no other destination was given.
export function callbackNext(o: { type: string | null; recoveryHint: boolean; nextParam: string | null; safeNext: string }): string {
  if (o.type === "recovery") return "/reset-password";
  if (o.recoveryHint && (o.nextParam === null || o.nextParam === "/reset-password")) return "/reset-password";
  return o.safeNext;
}
