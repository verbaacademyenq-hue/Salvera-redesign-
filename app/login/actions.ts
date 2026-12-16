"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { safeNext } from "@/lib/validation";
import { createClient } from "@/lib/supabase/server";

const creds = z.object({ email: z.string().email(), password: z.string().min(8) });

export async function login(_: unknown, fd: FormData) {
  const p = creds.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!p.success) return { error: "Enter a valid email and a password of at least 8 characters." };
  const { error } = await createClient().auth.signInWithPassword(p.data);
  if (error) return { error: "Email or password is incorrect." };
  const next = String(fd.get("next") || "/dashboard");
  redirect(safeNext(next));
}

export async function register(_: unknown, fd: FormData) {
  const p = creds.extend({ name: z.string().min(2) }).safeParse({ email: fd.get("email"), password: fd.get("password"), name: fd.get("name") });
  if (!p.success) return { error: "Enter your name, a valid email and a password of at least 8 characters." };
  const { error } = await createClient().auth.signUp({ email: p.data.email, password: p.data.password, options: { data: { full_name: p.data.name }, emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=/dashboard` } });
  if (error) return { error: error.message };
  return { ok: "Account created. Check your email to confirm it, then log in." };
}

export async function forgotPassword(_: unknown, fd: FormData) {
  const email = z.string().email().safeParse(fd.get("email"));
  if (!email.success) return { error: "Enter a valid email address." };

  const { error } = await createClient().auth.resetPasswordForEmail(email.data, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=/reset-password`
  });

  if (error) {
    console.error("[SALVERA password reset] Supabase error:", error.message);
    if (email.data.toLowerCase() === "verbaacademy.enq@gmail.com") {
      return { error: `Diagnostic: ${error.message}` };
    }
    return { error: "The reset request could not be completed. Please try again later." };
  }

  return { ok: "If that email has an account, a reset link is on its way." };
}
