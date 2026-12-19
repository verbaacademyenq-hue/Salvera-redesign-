"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { checkEvidence } from "@/lib/validation";
import { sendEmail } from "@/lib/email";
import { adminClient } from "@/lib/supabase/admin";
import { getLessonPriceUsd } from "@/lib/lesson-pricing";

const uuid = z.string().uuid();

export async function requestEnrolment(fd: FormData) {
  const courseId = uuid.parse(fd.get("courseId"));
  const { supabase, user } = await requireUser(`/catalogue/${courseId}`);

  const { data: course } = await supabase.from("courses")
    .select("id").eq("id", courseId).eq("published", true).single();

  if (!course) redirect("/catalogue");

  const { error } = await supabase.from("enrolments").insert({
    learner_id: user.id,
    course_id: courseId,
    status: "pending_payment"
  });

  if (error) redirect(`/catalogue/${courseId}?err=enrolment`);
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function submitPayment(_: unknown, fd: FormData) {
  const enrolment = uuid.safeParse(fd.get("enrolmentId"));
  const lesson = uuid.safeParse(fd.get("lessonId"));
  const reference = z.string().trim().min(3).max(100).safeParse(fd.get("reference"));

  if (!enrolment.success || !lesson.success || !reference.success) {
    return { error: "Please enter a valid payment reference." };
  }

  const { supabase, user } = await requireUser();

  const { data: enr } = await supabase.from("enrolments")
    .select("id,status,course_id")
    .eq("id", enrolment.data)
    .eq("learner_id", user.id)
    .single();

  if (!enr || !["pending_payment", "active"].includes(enr.status)) {
    return { error: "Your enrolment could not be verified." };
  }

  const { data: eligible, error: eligibilityError } = await supabase.rpc(
    "lesson_payment_eligible",
    { eid: enr.id, lid: lesson.data }
  );

  if (eligibilityError || !eligible) {
    return { error: "This lesson is not yet available for payment. Complete the previous lesson first, or check whether a payment is already awaiting review." };
  }

  let lessonUsd: number;
  try {
    lessonUsd = await getLessonPriceUsd(enr.course_id, lesson.data);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Lesson price could not be verified." };
  }

  let evidence_path: string | null = null;
  const file = fd.get("evidence");

  if (file instanceof File && file.size > 0) {
    const bad = checkEvidence(file.size, file.type);
    if (bad) return { error: bad };

    const ext = file.type === "application/pdf" ? "pdf"
      : file.type === "image/png" ? "png" : "jpg";

    evidence_path = `${user.id}/${enr.id}/${lesson.data}/${crypto.randomUUID()}.${ext}`;

    const { error } = await supabase.storage
      .from("salvera-private")
      .upload(evidence_path, file, { contentType: file.type });

    if (error) return { error: "Evidence upload failed. Please try again." };
  }

  // Learner inserts are disabled by the Paystack migration. Manual bank/mobile
  // payments still use this authenticated, server-validated action via service role.
  const db = adminClient();
  if (!db) {
    if (evidence_path) await supabase.storage.from("salvera-private").remove([evidence_path]);
    return { error: "Payment submission is temporarily unavailable. Please contact SALVERA." };
  }
  const { error } = await db.from("payments").insert({
    enrolment_id: enr.id,
    lesson_id: lesson.data,
    amount: lessonUsd,
    currency: "USD",
    reference: reference.data,
    evidence_path,
    status: evidence_path ? "evidence_submitted" : "pending"
  });

  if (error) {
    if (evidence_path) {
      await supabase.storage.from("salvera-private").remove([evidence_path]);
    }
    return { error: "Payment submission failed. Please check your details or contact SALVERA." };
  }

  await sendEmail(
    process.env.ADMIN_NOTIFY_EMAIL ?? null,
    "SALVERA lesson payment awaiting review",
    `A learner submitted a USD ${lessonUsd.toFixed(2)} payment for lesson ${lesson.data}. Reference: ${reference.data}. Please review it in the admin dashboard.`
  );

  revalidatePath("/dashboard");
  revalidatePath(`/learn/${enr.course_id}`);
  return { ok: "Payment submitted. The lesson will unlock after SALVERA approves it." };
}

export async function completeLesson(fd: FormData) {
  const lessonId = uuid.parse(fd.get("lessonId"));
  const courseId = uuid.parse(fd.get("courseId"));
  const { supabase, user } = await requireUser();

  const { error } = await supabase.from("lesson_completions").upsert(
    { learner_id: user.id, lesson_id: lessonId },
    { onConflict: "learner_id,lesson_id", ignoreDuplicates: true }
  );

  if (error) redirect(`/learn/${courseId}/${lessonId}?err=completion`);

  revalidatePath(`/learn/${courseId}`);
  const { data: outline } = await supabase.rpc("course_outline", { cid: courseId });
  const lessons = Array.isArray(outline) ? outline : [];
  const next = lessons.find((l: any) => !l.completed);

  redirect(next ? `/learn/${courseId}/${next.id}` : `/learn/${courseId}`);
}
