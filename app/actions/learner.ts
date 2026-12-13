"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { checkEvidence } from "@/lib/validation";
import { sendEmail } from "@/lib/email";

const uuid = z.string().uuid();

export async function requestEnrolment(fd: FormData) {
  const courseId = uuid.parse(fd.get("courseId"));
  const { supabase, user } = await requireUser(`/catalogue/${courseId}`);
  const { data: course } = await supabase.from("courses").select("id").eq("id", courseId).eq("published", true).single();
  if (!course) redirect("/catalogue");
  // unique(learner_id, course_id) prevents duplicates; RLS forces status='requested'
  await supabase.from("enrolments").insert({ learner_id: user.id, course_id: courseId, status: "requested" });
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function submitPayment(_: unknown, fd: FormData) {
  const enrolmentId = uuid.safeParse(fd.get("enrolmentId"));
  const reference = z.string().trim().min(3).max(100).safeParse(fd.get("reference"));
  if (!enrolmentId.success || !reference.success) return { error: "Enter your payment reference (at least 3 characters)." };
  const { supabase, user } = await requireUser();
  const { data: enr } = await supabase.from("enrolments").select("id,status").eq("id", enrolmentId.data).eq("learner_id", user.id).single();
  if (!enr || enr.status !== "requested") return { error: "This enrolment is not awaiting payment." };
  const { data: pending } = await supabase.from("payments").select("id").eq("enrolment_id", enr.id).eq("status", "pending");
  if (pending?.length) return { error: "A payment is already awaiting review." };

  let evidence_path: string | null = null;
  const file = fd.get("evidence");
  if (file instanceof File && file.size > 0) {
    const bad = checkEvidence(file.size, file.type);
    if (bad) return { error: bad };
    const ext = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg";
    evidence_path = `${user.id}/${enr.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("payment-evidence").upload(evidence_path, file, { contentType: file.type });
    if (error) return { error: "The evidence file could not be uploaded. Try again." };
  }
  const { error } = await supabase.from("payments").insert({ enrolment_id: enr.id, reference: reference.data, evidence_path, status: "pending" });
  if (error) return { error: "The payment could not be submitted. Try again." };
  await sendEmail(process.env.ADMIN_NOTIFY_EMAIL ?? null, "New payment awaiting review", `A learner submitted payment reference ${reference.data}. Review it in the admin dashboard.`);
  revalidatePath("/dashboard");
  return { ok: "Payment submitted. SALVERA will review it before granting access." };
}

export async function completeLesson(fd: FormData) {
  const lessonId = uuid.parse(fd.get("lessonId"));
  const courseId = uuid.parse(fd.get("courseId"));
  const { supabase, user } = await requireUser();
  // RLS (lesson_unlocked) rejects locked lessons; ignore duplicate-key errors.
  await supabase.from("lesson_progress").insert({ learner_id: user.id, lesson_id: lessonId });
  revalidatePath(`/learn/${courseId}`);
  const { data: outline } = await supabase.rpc("course_outline", { cid: courseId });
  const next = (outline as any[] | null)?.find((l) => !l.completed);
  redirect(next ? `/learn/${courseId}/${next.id}` : `/learn/${courseId}`);
}
