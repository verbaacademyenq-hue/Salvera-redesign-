import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { adminClient } from "@/lib/supabase/admin";
import { pageParams } from "@/lib/paginate";
import { Pager, SearchBox } from "@/components/Pager";
export const dynamic = "force-dynamic";
export default async function Learners({ searchParams }: { searchParams: { page?: string; q?: string } }) {
  const { supabase } = await requireAdmin(); const { page, q, from, to } = pageParams(searchParams);
  let query = supabase.from("profiles").select("id,full_name,role,created_at", { count: "exact" }).order("created_at", { ascending: false }).range(from, to);
  if (q) query = query.ilike("full_name", `%${q}%`);
  const { data: profiles, count } = await query;
  const ids = (profiles ?? []).map((p) => p.id);
  const { data: enrols } = ids.length ? await supabase.from("enrolments").select("learner_id").in("learner_id", ids) : { data: [] as any[] };
  const ac = adminClient(); const emails = new Map<string, string>();
  if (ac) await Promise.all(ids.map(async (id) => { const { data } = await ac.auth.admin.getUserById(id); if (data.user?.email) emails.set(id, data.user.email); }));
  return (<main className="mx-auto max-w-3xl px-5 py-12"><Link href="/admin" className="underline">Admin</Link><h1 className="text-3xl mt-3">Learners</h1>
    <SearchBox q={q} placeholder="Search by name" />
    {!ac && <p className="mt-2 text-sm">Set SUPABASE_SERVICE_ROLE_KEY on the server to show email addresses.</p>}
    {!profiles?.length && <p className="mt-6">No learners found.</p>}
    <ul className="mt-6 space-y-2">{profiles?.map((p) => <li key={p.id} className="border border-slate-200 rounded-md p-4">
      <strong className="text-navy">{p.full_name ?? "Unnamed"}</strong> ({p.role})<br />{emails.get(p.id) ?? ""}<br />Enrolments: {(enrols as any[]).filter((e) => e.learner_id === p.id).length}</li>)}</ul>
    <Pager page={page} total={count ?? 0} base="/admin/learners" params={q ? { q } : {}} /></main>);
}
