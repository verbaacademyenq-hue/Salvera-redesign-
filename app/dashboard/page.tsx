import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import PaymentForm from "@/components/PaymentForm";
export const dynamic = "force-dynamic";

export default async function Dashboard({ searchParams }: { searchParams: { notice?: string } }) {
  const { supabase, user } = await requireUser();
  const [{ data: profile }, { data: enrols }] = await Promise.all([
    supabase.from("profiles").select("full_name,role").eq("id", user.id).single(),
    supabase.from("enrolments").select("id,status,courses(id,title,language,level)").eq("learner_id", user.id).order("created_at", { ascending: false }),
  ]);
  const list = (enrols ?? []).filter((e: any) => e.courses);
  const ids = list.map((e) => e.id);
  const { data: pays } = ids.length ? await supabase.from("payments").select("enrolment_id,status,note,created_at").in("enrolment_id", ids).order("created_at", { ascending: false }) : { data: [] };
  const { data: certs } = ids.length ? await supabase.from("certificates").select("id,enrolment_id").in("enrolment_id", ids) : { data: [] };
  const cards = await Promise.all(list.map(async (e: any) => {
    const { data } = await supabase.rpc("course_outline", { cid: e.courses.id });
    const outline = Array.isArray(data) ? data : [];
    const done = outline.filter((l: any) => l.completed).length;
    const total = outline.length;
    const eligibleLesson = outline.find((l: any) => l.eligible_for_payment);
    const pendingLesson = outline.find((l: any) => l.payment_pending);
    return {
      e, done, total, eligibleLesson, pendingLesson,
      cert: (certs as any[] | null)?.find((c) => c.enrolment_id === e.id),
      latest: (pays as any[] | null)?.find((p) => p.enrolment_id === e.id)
    };
  }));
  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="text-4xl">Welcome{profile?.full_name ? `, ${profile.full_name}` : ""}</h1>
      {searchParams.notice === "not-admin" && <p role="alert" className="mt-4 rounded-md border border-red-700 bg-red-50 p-3 text-red-800">This account does not have administrator access. If you are the administrator, open Account to see how this account is recorded.</p>}
      {!profile && <p role="alert" className="mt-4 rounded-md border border-red-700 bg-red-50 p-3 text-red-800">Your profile record is missing. Open Account for details.</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        {profile?.role === "admin" && <Link href="/admin" className="btn btn-outline">Admin</Link>}
        <Link href="/dashboard/account" className="btn btn-outline">Account</Link>
        <form action="/auth/signout" method="post"><SubmitButton className="btn btn-outline">Log out</SubmitButton></form>
      </div>
      <h2 className="text-2xl mt-10">My courses</h2>
      {!cards.length && <p className="mt-3">You have no enrolments yet. <Link href="/catalogue" className="underline">Browse the catalogue</Link>.</p>}
      <ul className="mt-4 space-y-4">
        {cards.map(({ e, done, total, eligibleLesson, pendingLesson, cert }) => (
          <li key={e.id} className="border border-slate-200 rounded-md p-5">
            <p className="text-forest font-medium">{e.courses.language}, {e.courses.level}</p>
            <h3 className="text-xl">{e.courses.title}</h3>
            <p className="mt-1">Status: <strong>{e.status}</strong></p>
            {(e.status === "pending_payment" || e.status === "active") && (
              <div className="mt-3">
                {pendingLesson && <p>Your payment for {pendingLesson.title} is awaiting review.</p>}
                {!pendingLesson && eligibleLesson && <>
                  <p>Payment for your next lesson: {eligibleLesson.title}. After paying, submit your reference here.</p>
                  <PaymentForm enrolmentId={e.id} lessonId={eligibleLesson.id} />
                </>}
                {!pendingLesson && !eligibleLesson && <p>Complete the previous lesson before paying for the next one, or all available lesson payments may already be complete.</p>}
              </div>
            )}
            {(e.status === "active" || e.status === "completed") && (<div className="mt-3">
              <div className="h-2 bg-slate-200 rounded" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}>
                <div className="h-2 bg-forest rounded" style={{ width: total ? `${(done / total) * 100}%` : "0%" }} /></div>
              <p className="mt-1 text-sm">{done} of {total} lessons completed</p>{total > 0 && done === total && !cert && <p className="mt-2 text-forest">All lessons complete. SALVERA will issue your certificate after review.</p>}
              <div className="mt-3 flex flex-wrap gap-3"><Link href={`/learn/${e.courses.id}`} className="btn btn-primary">{done ? "Continue" : "Start"} course</Link>
              {cert && <Link href={`/certificate/${cert.id}`} className="btn btn-outline">View certificate</Link>}</div></div>)}
            {e.status === "suspended" && <p className="mt-2">Access is suspended. Contact SALVERA.</p>}
          </li>))}
      </ul>
    </main>
  );
}
