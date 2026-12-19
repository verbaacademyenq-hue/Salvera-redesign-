"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { emailOf } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email";
import { splitLines, MAX_UPLOAD_BYTES } from "@/lib/validation";

const uuid = z.string().uuid();
const s = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const go = (path: string, kind: "ok" | "err", key: string): never => {
  redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${key}`);
  throw new Error("unreachable");
};

export async function reviewPayment(fd: FormData) {
  const { supabase, user } = await requireAdmin();
  const p = z.object({
    id: uuid,
    decision: z.enum(["approve", "reject"]),
    note: z.string().max(500)
  }).safeParse({
    id: fd.get("paymentId"),
    decision: fd.get("decision"),
    note: s(fd, "note")
  });

  if (!p.success) return go("/admin/payments", "err", "invalid");

  const { id, decision, note } = p.data;
  const { data: pay } = await supabase.from("payments")
    .select("id,enrolment_id,lesson_id,status,amount,amount_usd,paystack_reference,paystack_status,paystack_transaction_id,verified_at,enrolments(learner_id,course_id,courses(title)),lessons(title,sequence_no)")
    .eq("id", id).single();

  if (!pay || !["pending", "evidence_submitted", "under_review"].includes(pay.status)) {
    return go("/admin/payments", "err", "nothing");
  }
  // Paystack records cannot be approved from a browser return or webhook alone.
  // They require the server-side verification result persisted by the API.
  if (pay.paystack_reference && decision === "approve" &&
      (pay.paystack_status !== "success" || !pay.verified_at || !pay.paystack_transaction_id)) {
    return go("/admin/payments", "err", "paystack_unverified");
  }

  const up = await supabase.from("payments").update({
    status: decision === "approve" ? "approved" : "rejected",
    reviewer: user.id,
    reviewed_at: new Date().toISOString(),
    admin_note: note || null
  }).eq("id", id)
    .in("status", ["pending", "evidence_submitted", "under_review"])
    .select("id").maybeSingle();

  if (up.error || !up.data) return go("/admin/payments", "err", "nothing");

  const e: any = pay.enrolments;
  if (decision === "approve" && e) {
    const en = await supabase.from("enrolments")
      .update({ status: "active" })
      .eq("id", pay.enrolment_id)
      .in("status", ["pending_payment", "active"]);
    if (en.error) return go("/admin/payments", "err", "db");
  }

  const to = e ? await emailOf(e.learner_id) : null;
  const courseTitle = e?.courses?.title ?? "your course";
  const lessonTitle = (pay as any).lessons?.title ?? "your lesson";

  await sendEmail(
    to,
    decision === "approve" ? "SALVERA lesson payment approved" : "SALVERA lesson payment update",
    decision === "approve"
      ? `Your $${Number(pay.amount_usd ?? pay.amount).toFixed(2)} USD payment for ${lessonTitle} in ${courseTitle} has been approved. Log in to access your lesson.`
      : `Your payment for ${lessonTitle} in ${courseTitle} was not approved.${note ? ` Note: ${note}` : ""} Please log in to review the details.`
  );

  revalidatePath("/admin/payments");
  revalidatePath("/dashboard");
  if (e?.course_id) revalidatePath(`/learn/${e.course_id}`);

  return go("/admin/payments", "ok", decision === "approve" ? "payment_approved" : "payment_rejected");
}

const course = z.object({
  title: z.string().trim().min(2).max(200), language: z.enum(["English", "French"]), level: z.enum(["Pre-A1", "A1", "A2", "B1", "B2"]),
  description: z.string().max(5000), objectives: z.string().max(5000), content_overview: z.string().max(10000),
  price: z.string().regex(/^\d*(\.\d{1,2})?$/), currency: z.string().trim().min(3).max(5),
});
export async function saveCourse(fd: FormData) {
  const { supabase } = await requireAdmin();
  const p = course.safeParse(Object.fromEntries(["title", "language", "level", "description", "objectives", "content_overview", "price", "currency"].map((k) => [k, s(fd, k)])));
  const id = s(fd, "id");
  if (!p.success || (p.data.price && !Number.isFinite(Number(p.data.price)))) return go(`/admin/courses/${id || "new"}`, "err", "invalid");
  const d = p.data;
  const row = { title: d.title, language: d.language, level: d.level, description: d.description, objectives: splitLines(d.objectives), content_overview: d.content_overview,
    price: d.price ? Number(d.price) : null, currency: d.currency.toUpperCase(), published: fd.get("published") === "on" };
  if (id) {
    uuid.parse(id); const r = await supabase.from("courses").update(row).eq("id", id);
    if (r.error) return go(`/admin/courses/${id}`, "err", "db");
    revalidatePath(`/admin/courses/${id}`); return go(`/admin/courses/${id}`, "ok", "saved");
  }
  const { data, error } = await supabase.from("courses").insert(row).select("id").single();
  if (error || !data) return go("/admin/courses/new", "err", "db");
  return go(`/admin/courses/${data.id}`, "ok", "saved");
}

export async function addLesson(fd: FormData) {
  const { supabase } = await requireAdmin();
  const p = z.object({ courseId: uuid, title: z.string().trim().min(1).max(200) }).safeParse({ courseId: fd.get("courseId"), title: fd.get("title") });
  if (!p.success) return go(`/admin/courses/${s(fd, "courseId")}`, "err", "invalid");
  const path = `/admin/courses/${p.data.courseId}`;
  const { data: last } = await supabase.from("lessons").select("sequence_no").eq("course_id", p.data.courseId).order("sequence_no", { ascending: false }).limit(1);
  const r = await supabase.from("lessons").insert({ course_id: p.data.courseId, title: p.data.title, content_text: s(fd, "body").slice(0, 50000), sequence_no: (last?.[0]?.sequence_no ?? 0) + 1 });
  revalidatePath(path); return go(path, r.error ? "err" : "ok", r.error ? "db" : "lesson_added");
}
export async function saveLesson(fd: FormData) {
  const { supabase } = await requireAdmin();
  const p = z.object({ id: uuid, courseId: uuid, title: z.string().trim().min(1).max(200) }).safeParse({ id: fd.get("id"), courseId: fd.get("courseId"), title: fd.get("title") });
  if (!p.success) return go(`/admin/courses/${s(fd, "courseId")}`, "err", "invalid");
  const path = `/admin/courses/${p.data.courseId}`;
  const r = await supabase.from("lessons").update({ title: p.data.title, content_text: s(fd, "body").slice(0, 50000) }).eq("id", p.data.id);
  revalidatePath(path); return go(path, r.error ? "err" : "ok", r.error ? "db" : "lesson_saved");
}
export async function deleteLesson(fd: FormData) {
  const { supabase } = await requireAdmin();
  const p = z.object({ id: uuid, courseId: uuid }).safeParse({ id: fd.get("id"), courseId: fd.get("courseId") });
  if (!p.success) return go("/admin/courses", "err", "invalid");
  const path = `/admin/courses/${p.data.courseId}`;
  const r = await supabase.from("lessons").delete().eq("id", p.data.id);
  revalidatePath(path); return go(path, r.error ? "err" : "ok", r.error ? "db" : "lesson_deleted");
}
export async function moveLesson(fd: FormData) {
  const { supabase } = await requireAdmin();
  const p = z.object({ id: uuid, courseId: uuid, dir: z.enum(["-1", "1"]) }).safeParse({ id: fd.get("id"), courseId: fd.get("courseId"), dir: fd.get("dir") });
  if (!p.success) return go("/admin/courses", "err", "invalid");
  const path = `/admin/courses/${p.data.courseId}`;
  const r = await supabase.rpc("move_lesson", { lid: p.data.id, dir: Number(p.data.dir) });
  revalidatePath(path); return go(path, r.error ? "err" : "ok", r.error ? "db" : "lesson_moved");
}

export async function uploadMaterial(fd: FormData) {
  const { supabase } = await requireAdmin();
  const p = z.object({ courseId: uuid, title: z.string().trim().min(1).max(200), lessonId: z.string().uuid().or(z.literal("")) }).safeParse({ courseId: fd.get("courseId"), title: fd.get("title"), lessonId: s(fd, "lessonId") });
  if (!p.success) return go(`/admin/courses/${s(fd, "courseId")}`, "err", "invalid");
  const path = `/admin/courses/${p.data.courseId}`; const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_UPLOAD_BYTES) return go(path, "err", "file");
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
  const sp = `${p.data.courseId}/${crypto.randomUUID()}-${safe}`;
  const up = await supabase.storage.from("materials").upload(sp, file, { contentType: file.type || "application/octet-stream" });
  if (up.error) return go(path, "err", "file");
  const r = await supabase.from("materials").insert({ course_id: p.data.courseId, lesson_id: p.data.lessonId || null, title: p.data.title, storage_path: sp, downloadable: fd.get("downloadable") === "on" });
  if (r.error) { await supabase.storage.from("materials").remove([sp]); return go(path, "err", "db"); }
  revalidatePath(path); return go(path, "ok", "material_added");
}
export async function deleteMaterial(fd: FormData) {
  const { supabase } = await requireAdmin();
  const p = z.object({ id: uuid, courseId: uuid }).safeParse({ id: fd.get("id"), courseId: fd.get("courseId") });
  if (!p.success) return go("/admin/courses", "err", "invalid");
  const path = `/admin/courses/${p.data.courseId}`;
  const { data: m } = await supabase.from("materials").select("storage_path").eq("id", p.data.id).single();
  const r = await supabase.from("materials").delete().eq("id", p.data.id);
  if (!r.error && m) await supabase.storage.from("materials").remove([m.storage_path]);
  revalidatePath(path); return go(path, r.error ? "err" : "ok", r.error ? "db" : "material_deleted");
}

export async function setEnrolmentStatus(fd: FormData) {
  const { supabase } = await requireAdmin();
  const p = z.object({ id: uuid, status: z.enum(["active", "suspended"]) }).safeParse({ id: fd.get("id"), status: fd.get("status") });
  if (!p.success) return go("/admin/enrolments", "err", "invalid");
  const r = await supabase.from("enrolments").update({ status: p.data.status }).eq("id", p.data.id).in("status", ["active", "suspended"]);
  revalidatePath("/admin/enrolments"); return go("/admin/enrolments", r.error ? "err" : "ok", r.error ? "db" : "status_updated");
}

export async function issueCertificate(fd: FormData) {
  const { supabase, user } = await requireAdmin();
  const p = uuid.safeParse(fd.get("id")); if (!p.success) return go("/admin/enrolments", "err", "invalid");
  const id = p.data;
  const { data: e } = await supabase.from("enrolments").select("id,learner_id,course_id,courses(title)").eq("id", id).single();
  if (!e) return go("/admin/enrolments", "err", "invalid");
  const { data: lessons } = await supabase.from("lessons").select("id").eq("course_id", e.course_id);
  const ids = (lessons ?? []).map((l) => l.id);
  const { count } = ids.length ? await supabase.from("lesson_progress").select("lesson_id", { count: "exact", head: true }).eq("learner_id", e.learner_id).in("lesson_id", ids) : { count: 0 };
  if (!ids.length || count !== ids.length) return go("/admin/enrolments", "err", "incomplete");
  const { error } = await supabase.from("certificates").insert({ enrolment_id: id, issued_by: user.id });
  if (error) return go("/admin/enrolments", "err", "db");
  await supabase.from("enrolments").update({ status: "completed" }).eq("id", id);
  await sendEmail(await emailOf(e.learner_id), "Your SALVERA certificate is ready", `Your certificate for ${(e.courses as any)?.title ?? "your course"} is available on your dashboard.`);
  revalidatePath("/admin/enrolments"); return go("/admin/enrolments", "ok", "certificate_issued");
}

export async function resolveEnquiry(fd: FormData) {
  const { supabase } = await requireAdmin();
  const p = uuid.safeParse(fd.get("id")); if (!p.success) return go("/admin/enquiries", "err", "invalid");
  const r = await supabase.from("enquiries").update({ resolved: true }).eq("id", p.data);
  revalidatePath("/admin/enquiries"); return go("/admin/enquiries", r.error ? "err" : "ok", r.error ? "db" : "resolved");
}
