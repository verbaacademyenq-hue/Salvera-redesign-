import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function requireUser(next = "/dashboard") {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { supabase, user };
}
// Role comes from the database (profiles.role). Nothing is hardcoded.
export async function requireAdmin() {
  const { supabase, user } = await requireUser("/admin");
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (data?.role !== "admin") redirect("/dashboard?notice=not-admin");
  return { supabase, user };
}
export async function canAccessCourse(supabase: any, userId: string, courseId: string): Promise<boolean> {
  // A pending-payment learner must see the course outline to pay for lesson one.
  // Lesson content itself remains protected by lesson_unlocked() and RLS.
  const { data: enrolment, error } = await supabase.from("enrolments")
    .select("id,status").eq("learner_id", userId).eq("course_id", courseId)
    .in("status", ["pending_payment", "active", "completed"]).maybeSingle();

  console.log("[SALVERA course access]", {
    userId, courseId, enrolment, error: error?.message ?? null
  });

  if (error) throw new Error(`Course access check failed: ${error.message}`);
  if (enrolment) return true;
  const { data: p } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  return p?.role === "admin";
}
