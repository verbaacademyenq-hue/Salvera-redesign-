import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { pageParams } from "@/lib/paginate";
import { Pager, SearchBox } from "@/components/Pager";
import Flash from "@/components/Flash";
import SubmitButton from "@/components/SubmitButton";
import { resolveEnquiry } from "@/app/actions/admin";
export const dynamic = "force-dynamic";
export default async function Enquiries({ searchParams }: { searchParams: { page?: string; q?: string; show?: string; ok?: string; err?: string } }) {
  const { supabase } = await requireAdmin(); const { page, q, from, to } = pageParams(searchParams); const openOnly = searchParams.show === "open";
  let query = supabase.from("enquiries").select("*", { count: "exact" }).order("created_at", { ascending: false }).range(from, to);
  if (openOnly) query = query.eq("resolved", false);
  if (q) query = query.or(`name.ilike.%${q}%,email.ilike.%${q}%,message.ilike.%${q}%`);
  const { data, count } = await query;
  return (<main className="mx-auto max-w-3xl px-5 py-12"><Link href="/admin" className="underline">Admin</Link><h1 className="text-3xl mt-3">Enquiries</h1><Flash sp={searchParams} />
    <div className="mt-4 flex gap-2"><Link href="/admin/enquiries" className="btn btn-outline">All</Link><Link href="/admin/enquiries?show=open" className="btn btn-outline">Open only</Link></div>
    <SearchBox q={q} extra={openOnly ? { show: "open" } : {}} placeholder="Search name, email or message" />
    {!data?.length && <p className="mt-6">No enquiries found.</p>}
    <ul className="mt-6 space-y-3">{data?.map((x) => <li key={x.id} className="border border-slate-200 rounded-md p-4">
      <strong className="text-navy">{x.name}</strong> <a href={`mailto:${x.email}`} className="underline">{x.email}</a>
      <p className="mt-2 whitespace-pre-wrap">{x.message}</p><p className="text-sm mt-2">{new Date(x.created_at).toLocaleDateString("en-GB")}, {x.resolved ? "resolved" : "open"}</p>
      {!x.resolved && <form action={resolveEnquiry} className="mt-2"><input type="hidden" name="id" value={x.id} /><SubmitButton className="btn btn-outline">Mark resolved</SubmitButton></form>}</li>)}</ul>
    <Pager page={page} total={count ?? 0} base="/admin/enquiries" params={{ ...(q ? { q } : {}), ...(openOnly ? { show: "open" } : {}) }} /></main>);
}
