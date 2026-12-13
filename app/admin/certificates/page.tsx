import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { pageParams } from "@/lib/paginate";
import { Pager } from "@/components/Pager";
export const dynamic = "force-dynamic";
export default async function Certs({ searchParams }: { searchParams: { page?: string } }) {
  const { supabase } = await requireAdmin(); const { page, from, to } = pageParams(searchParams);
  const { data, count } = await supabase.from("certificates").select("id,code,issued_at,enrolments(courses(title),profiles(full_name))", { count: "exact" }).order("issued_at", { ascending: false }).range(from, to);
  return (<main className="mx-auto max-w-3xl px-5 py-12"><Link href="/admin" className="underline">Admin</Link><h1 className="text-3xl mt-3">Certificates</h1>
    {!data?.length && <p className="mt-6">None issued yet. Issue them from Enrolments.</p>}
    <ul className="mt-6 space-y-2">{data?.map((c: any) => <li key={c.id}><Link href={`/certificate/${c.id}`} className="block border border-slate-200 rounded-md p-4">
      {c.enrolments?.profiles?.full_name}, {c.enrolments?.courses?.title}<br />Code {c.code}, issued {new Date(c.issued_at).toLocaleDateString("en-GB")}</Link></li>)}</ul>
    <Pager page={page} total={count ?? 0} base="/admin/certificates" /></main>);
}
