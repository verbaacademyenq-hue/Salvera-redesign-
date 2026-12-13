import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requestEnrolment } from "@/app/actions/learner";
export const dynamic = "force-dynamic";

export default async function CourseDetails({ params }: { params: { id: string } }) {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();
  const supabase = createClient();
  const { data: c } = await supabase.from("courses").select("*").eq("id", params.id).eq("published", true).single();
  if (!c) notFound();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: enr } = user ? await supabase.from("enrolments").select("id,status").eq("course_id", c.id).eq("learner_id", user.id).maybeSingle() : { data: null };
  return (
    <main className="mx-auto max-w-3xl px-5 py-14">
      <p className="flex gap-2"><span className="badge">{c.language}</span><span className="badge-navy">{c.level}</span></p>
      <h1 className="mt-3 text-4xl sm:text-5xl">{c.title}</h1>
      {c.price_minor != null && <p className="mt-2 font-medium text-navy">{c.currency} {(c.price_minor / 100).toFixed(2)}</p>}
      {c.description && <p className="mt-6 whitespace-pre-wrap">{c.description}</p>}
      {c.objectives?.length > 0 && (<section className="mt-8"><h2 className="text-2xl">What you will learn</h2>
        <ul className="mt-3 list-disc pl-5 space-y-1">{c.objectives.map((o: string, i: number) => <li key={i}>{o}</li>)}</ul></section>)}
      {c.content_overview && (<section className="mt-8"><h2 className="text-2xl">Course content</h2><p className="mt-3 whitespace-pre-wrap">{c.content_overview}</p></section>)}
      <section className="mt-10 border-t border-slate-200 pt-6">
        {!user && <Link href={`/login?next=/catalogue/${c.id}`} className="btn btn-primary">Log in to enrol</Link>}
        {user && !enr && <form action={requestEnrolment}><input type="hidden" name="courseId" value={c.id} /><SubmitButton className="btn btn-green">Request enrolment</SubmitButton>
          <p className="mt-3 text-sm">Your course opens as soon as SALVERA has confirmed your payment.</p></form>}
        {enr && <p>Enrolment status: <strong>{enr.status}</strong>. <Link href="/dashboard" className="underline">Go to dashboard</Link></p>}
      </section>
    </main>
  );
}
