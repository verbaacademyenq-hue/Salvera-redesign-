"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { updatePasswordErrorKey } from "@/lib/auth-helpers";

export async function updatePassword(fd: FormData) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/forgot-password?error=expired"); // recovery session missing or expired
  const pw = z.string().min(8).safeParse(fd.get("password"));
  if (!pw.success || fd.get("password") !== fd.get("confirm")) redirect("/reset-password?error=mismatch");
  const { error } = await supabase.auth.updateUser({ password: pw.data });
  if (error) redirect(`/reset-password?error=${updatePasswordErrorKey(error)}`);
  redirect("/dashboard/account?saved=password");
}
export async function updateName(fd: FormData) {
  const name = z.string().trim().min(2).max(100).safeParse(fd.get("name"));
  const { supabase, user } = await requireUser();
  if (!name.success) redirect("/dashboard/account?error=name");
  await supabase.from("profiles").update({ full_name: name.data }).eq("id", user.id);
  redirect("/dashboard/account?saved=name");
}
