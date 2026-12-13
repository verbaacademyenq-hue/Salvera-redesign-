import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { pageParams } from "@/lib/paginate";
import { Pager, SearchBox } from "@/components/Pager";
export const dynamic = "force-dynamic";
export default async function Courses({ searchParams }: { searchParams: { page?: string; q?: string } }) {
  const { supabase } = await requireAdmin(); const { page, q, from, to } = pageParams(searchParams);
  let query = supabase.from("courses").select("id,title,language,level,published", { count: "exact" }).order("created_at", { ascending: false }).range(from, to);
  if (q) query = query.ilike("title", `%${q}%`);
  const { data, count, error } = await query;
  return (<main className="mx-auto max-w-3xl px-5 py-12"><Link href="/admin" className="underline">Admin</Link>
    <h1 className="text-3xl mt-3">Courses</h1><Link href="/admin/courses/new" className="btn btn-green mt-4">New course</Link>
    <SearchBox q={q} placeholder="Search course title" />
    {error && <p className="mt-4 text-red-700">Courses could not be loaded.</p>}
    {!data?.length && !error && <p className="mt-6">{q ? "No courses match your search." : "No courses yet."}</p>}
    <ul className="mt-6 space-y-2">{data?.map((c) => <li key={c.id}><Link href={`/admin/courses/${c.id}`} className="block border border-slate-200 rounded-md p-4">
      <strong className="text-navy">{c.title}</strong><br />{c.language}, {c.level}, {c.published ? "published" : "draft"}</Link></li>)}</ul>
    <Pager page={page} total={count ?? 0} base="/admin/courses" params={q ? { q } : {}} /></main>);
}
