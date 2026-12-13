"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
export async function updatePassword(fd: FormData) {
  const pw = z.string().min(8).safeParse(fd.get("password"));
  const { supabase } = await requireUser();
  if (!pw.success || fd.get("password") !== fd.get("confirm")) redirect("/reset-password?error=1");
  const { error } = await supabase.auth.updateUser({ password: pw.data });
  redirect(error ? "/reset-password?error=1" : "/dashboard/account?saved=password");
}
export async function updateName(fd: FormData) {
  const name = z.string().trim().min(2).max(100).safeParse(fd.get("name"));
  const { supabase, user } = await requireUser();
  if (!name.success) redirect("/dashboard/account?error=name");
  await supabase.from("profiles").update({ full_name: name.data }).eq("id", user.id);
  redirect("/dashboard/account?saved=name");
}
