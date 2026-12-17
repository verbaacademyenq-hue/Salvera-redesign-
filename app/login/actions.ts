"use server";
import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { safeNext } from "@/lib/validation";
import { createClient } from "@/lib/supabase/server";
import { loginErrorMessage, emailSendError, siteUrl } from "@/lib/auth-helpers";

const creds = z.object({ email: z.string().trim().email(), password: z.string().min(8) });
function baseUrl() { const h = headers(); return siteUrl(h.get("origin"), h.get("x-forwarded-host") ?? h.get("host"), h.get("x-forwarded-proto"), process.env.NEXT_PUBLIC_SITE_URL); }

export async function login(_: unknown, fd: FormData) {
  const p = creds.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!p.success) return { error: "Enter a valid email and a password of at least 8 characters." };
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword(p.data);
  if (error) return { error: loginErrorMessage(error) };
  const next = fd.get("next");
  if (typeof next === "string" && next && next !== "/dashboard") redirect(safeNext(next));
  // Role is read from the database: administrators land on the admin dashboard.
  const { data: { user } } = await supabase.auth.getUser();
  const { data: prof } = user ? await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle() : { data: null };
  redirect(prof?.role === "admin" ? "/admin" : "/dashboard");
}

export async function register(_: unknown, fd: FormData) {
  const p = creds.extend({ name: z.string().trim().min(2) }).safeParse({ email: fd.get("email"), password: fd.get("password"), name: fd.get("name") });
  if (!p.success) return { error: "Enter your name, a valid email and a password of at least 8 characters." };
  const { data, error } = await createClient().auth.signUp({ email: p.data.email, password: p.data.password,
    options: { data: { full_name: p.data.name }, emailRedirectTo: `${baseUrl()}/auth/callback?next=/dashboard` } });
  if (error) return { error: error.status === 429 ? emailSendError(error) : error.message };
  if (data.session) redirect("/dashboard"); // email confirmation switched off: already signed in
  return { ok: "Account created. Check your email to confirm it, then log in." };
}

export async function forgotPassword(_: unknown, fd: FormData) {
  const email = z.string().trim().email().safeParse(fd.get("email"));
  if (!email.success) return { error: "Enter a valid email address." };
  const { error } = await createClient().auth.resetPasswordForEmail(email.data, { redirectTo: `${baseUrl()}/auth/callback?next=/reset-password` });
  if (error) return { error: emailSendError(error) }; // never claim an email was sent when it was not
  cookies().set("sv_recovery", "1", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 3600, path: "/" });
  return { ok: "If that email has an account, a reset link is on its way. Check your spam folder too." };
}
