import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function requireUser(next = "/dashboard") {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { supabase, user };
}
export async function requireAdmin() {
  const { supabase, user } = await requireUser("/admin");
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (data?.role !== "admin") redirect("/dashboard");
  return { supabase, user };
}

export async function canAccessCourse(supabase: any, userId: string, courseId: string): Promise<boolean> {
  const { data: ok } = await supabase.rpc("has_access", { cid: courseId });
  if (ok) return true;
  const { data: p } = await supabase.from("profiles").select("role").eq("id", userId).single();
  return p?.role === "admin";
}
