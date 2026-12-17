import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/validation";
import { parseOtpType, callbackNext } from "@/lib/auth-helpers";

// Handles email links: ?token_hash=&type= (works in any browser) and ?code= (same-browser PKCE).
export async function GET(req: Request) {
  const u = new URL(req.url);
  const code = u.searchParams.get("code"), tokenHash = u.searchParams.get("token_hash"), type = parseOtpType(u.searchParams.get("type"));
  const jar = cookies(); const hint = jar.get("sv_recovery")?.value === "1";
  const supabase = createClient();
  let ok = false;
  if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  else if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  const nextParam = u.searchParams.get("next");
  const recovery = type === "recovery" || (hint && (nextParam === null || nextParam === "/reset-password"));
  if (ok) {
    if (hint) jar.delete("sv_recovery");
    return NextResponse.redirect(new URL(callbackNext({ type: u.searchParams.get("type"), recoveryHint: hint, nextParam, safeNext: safeNext(nextParam) }), u.origin));
  }
  return NextResponse.redirect(new URL(recovery ? "/forgot-password?error=expired" : "/login?error=link", u.origin));
}
