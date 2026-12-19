import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser, canAccessCourse } from "@/lib/auth";
import PaymentForm from "@/components/PaymentForm";

export const dynamic = "force-dynamic";

export default async function CourseOutline({ params, searchParams }: { params: { courseId: string }; searchParams?: { payment?: string } }) {
  const { supabase, user } = await requireUser(`/learn/${params.courseId}`);
  if (!/^[0-9a-f-]{36}$/i.test(params.courseId)) notFound();

  if (!(await canAccessCourse(supabase, user.id, params.courseId))) {
    redirect(`/catalogue/${params.courseId}`);
  }

  const { data: course } = await supabase.from("courses")
    .select("title,level,language").eq("id", params.courseId).single();

  const { data: enrolment } = await supabase.from("enrolments")
    .select("id,status").eq("learner_id", user.id)
    .eq("course_id", params.courseId)
    .in("status", ["pending_payment", "active"]).maybeSingle();

  const { data: outline } = await supabase.rpc("course_outline", {
    cid: params.courseId
  });

  if (!course || !enrolment || !outline) notFound();

  const lessons = outline as any[];
  const nextPayment = lessons.find((l) => l.eligible_for_payment);

  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <Link href="/dashboard" className="underline">Dashboard</Link>
      <h1 className="text-3xl mt-3">{course.title}</h1>
      <p className="mt-2 text-sm">{course.language} · {course.level}</p>
      {searchParams?.payment === "verified_pending_approval" && <p role="status" className="mt-4 rounded-md border border-forest p-3">Paystack has verified your payment. SALVERA must approve it before the lesson unlocks.</p>}
      {searchParams?.payment === "verification_failed" && <p role="alert" className="mt-4 rounded-md border border-red-700 p-3">We could not verify that payment yet. Please contact SALVERA before trying to pay again.</p>}

      {nextPayment && (
        <section className="mt-6 border border-slate-200 rounded-md p-5">
          <h2 className="text-xl">Pay for your next lesson</h2>
          <p className="mt-2">
            Lesson {nextPayment.sequence_no}: {nextPayment.title}
          </p>
          <p className="mt-1 font-medium">$10 USD</p>
          <PaymentForm enrolmentId={enrolment.id} lessonId={nextPayment.id} />
        </section>
      )}

      {!lessons.length && <p className="mt-6">No lessons have been added yet.</p>}

      <ol className="mt-6 space-y-2">
        {lessons.map((l) => (
          <li key={l.id} className="border border-slate-200 rounded-md p-4 flex items-center justify-between gap-3">
            <span>
              {l.sequence_no}. {l.title}
              {l.completed && <span className="ml-2 text-sm">Completed</span>}
              {!l.completed && l.paid && <span className="ml-2 text-sm">Payment approved</span>}
              {l.payment_pending && <span className="ml-2 text-sm">Payment under review</span>}
            </span>
            {l.unlocked
              ? <Link href={`/learn/${params.courseId}/${l.id}`} className="btn btn-outline">{l.completed ? "Review" : "Open"}</Link>
              : <span className="text-sm">Locked</span>}
          </li>
        ))}
      </ol>
    </main>
  );
}
