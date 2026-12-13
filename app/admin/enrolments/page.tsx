import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { pageParams } from "@/lib/paginate";
import { Pager } from "@/components/Pager";
import Flash from "@/components/Flash";
import SubmitButton from "@/components/SubmitButton";
import { setEnrolmentStatus, issueCertificate } from "@/app/actions/admin";
export const dynamic = "force-dynamic";
const STATUSES = ["requested", "active", "suspended", "completed"];
export default async function Enrolments({ searchParams }: { searchParams: { page?: string; status?: string; ok?: string; err?: string } }) {
  const { supabase } = await requireAdmin(); const { page, from, to } = pageParams(searchParams);
  const status = STATUSES.includes(searchParams.status ?? "") ? searchParams.status! : "";
  let q = supabase.from("enrolments").select("id,status,learner_id,course_id,courses(title),profiles(full_name)", { count: "exact" }).order("created_at", { ascending: false }).range(from, to);
  if (status) q = q.eq("status", status);
  const { data: en, count } = await q; const rows: any[] = en ?? [];
  const cids = [...new Set(rows.map((e) => e.course_id))], lids = [...new Set(rows.map((e) => e.learner_id))], eids = rows.map((e) => e.id);
  const [{ data: lessons }, { data: prog }, { data: certs }] = rows.length ? await Promise.all([
    supabase.from("lessons").select("id,course_id").in("course_id", cids), supabase.from("lesson_progress").select("learner_id,lesson_id").in("learner_id", lids),
    supabase.from("certificates").select("enrolment_id").in("enrolment_id", eids)]) : [{ data: [] as any[] }, { data: [] as any[] }, { data: [] as any[] }];
  return (<main className="mx-auto max-w-3xl px-5 py-12"><Link href="/admin" className="underline">Admin</Link><h1 className="text-3xl mt-3">Enrolments and progress</h1>
    <Flash sp={searchParams} />
    <div className="mt-4 flex flex-wrap gap-2"><Link href="/admin/enrolments" className="btn btn-outline">All</Link>{STATUSES.map((s) => <Link key={s} href={`/admin/enrolments?status=${s}`} className="btn btn-outline">{s}</Link>)}</div>
    {!rows.length && <p className="mt-6">No enrolments found.</p>}
    <ul className="mt-6 space-y-3">{rows.map((e) => {
      const ids = new Set((lessons as any[]).filter((l) => l.course_id === e.course_id).map((l) => l.id));
      const done = (prog as any[]).filter((p) => p.learner_id === e.learner_id && ids.has(p.lesson_id)).length; const has = (certs as any[]).some((c) => c.enrolment_id === e.id);
      return (<li key={e.id} className="border border-slate-200 rounded-md p-4"><strong className="text-navy">{e.profiles?.full_name ?? "Unnamed"}</strong>, {e.courses?.title}
        <br />Status: {e.status}. Progress: {done} of {ids.size} lessons.{has ? " Certificate issued." : ""}
        <div className="mt-3 flex flex-wrap gap-2">
          {e.status === "suspended" && <form action={setEnrolmentStatus}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="status" value="active" /><SubmitButton className="btn btn-green">Restore access</SubmitButton></form>}
          {e.status === "active" && <form action={setEnrolmentStatus}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="status" value="suspended" /><SubmitButton confirm="Suspend this learner's access?" className="btn btn-outline">Suspend access</SubmitButton></form>}
          {!has && (e.status === "active" || e.status === "completed") && <form action={issueCertificate}><input type="hidden" name="id" value={e.id} /><SubmitButton confirm="Issue a certificate to this learner?" className="btn btn-primary">Issue certificate</SubmitButton></form>}
        </div></li>);})}</ul>
    <Pager page={page} total={count ?? 0} base="/admin/enrolments" params={status ? { status } : {}} /></main>);
}
