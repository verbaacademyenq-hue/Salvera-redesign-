import { NextResponse } from "next/server";
import { safeNext } from "@/lib/validation";
import { createClient } from "@/lib/supabase/server";
export async function GET(req: Request) {
  const u = new URL(req.url); const code = u.searchParams.get("code");
  const next = safeNext(u.searchParams.get("next"));
  if (code) { const { error } = await createClient().auth.exchangeCodeForSession(code); if (!error) return NextResponse.redirect(new URL(next, u.origin)); }
  return NextResponse.redirect(new URL("/login?error=link", u.origin));
}
