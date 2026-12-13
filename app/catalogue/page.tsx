import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { LEVELS } from "@/lib/site";
import PageHeader from "@/components/PageHeader";
import CourseCard from "@/components/CourseCard";
export const metadata: Metadata = { title: "Course Catalogue" };
export const dynamic = "force-dynamic";
export default async function Catalogue({ searchParams }: { searchParams: { lang?: string; level?: string } }) {
  const lang = searchParams.lang === "French" || searchParams.lang === "English" ? searchParams.lang : null;
  const level = LEVELS.some((l) => l.code === searchParams.level) ? searchParams.level! : null;
  let q = createClient().from("courses").select("id,title,language,level,description").eq("published", true).order("level");
  if (lang) q = q.eq("language", lang);
  if (level) q = q.eq("level", level);
  const { data: courses, error } = await q;
  const chip = (active: boolean) => `btn ${active ? "btn-primary" : "btn-outline"}`;
  const href = (l: string | null, v: string | null) => `/catalogue${l || v ? "?" + new URLSearchParams({ ...(l ? { lang: l } : {}), ...(v ? { level: v } : {}) }) : ""}`;
  return (
    <main>
      <PageHeader eyebrow="Course catalogue" title="Find your course">English and French courses from Pre-A1 to B2.</PageHeader>
      <div className="mx-auto max-w-6xl px-5 py-12">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by language">{[["All", null], ["English", "English"], ["French", "French"]].map(([t, l]) => <Link key={t} href={href(l, level)} className={chip(lang === l)}>{t}</Link>)}</div>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter by level"><Link href={href(lang, null)} className={chip(!level)}>All levels</Link>{LEVELS.map((v) => <Link key={v.code} href={href(lang, v.code)} className={chip(level === v.code)}>{v.code}</Link>)}</div>
        {error && <p className="mt-8 text-red-700">The catalogue could not be loaded. Please try again shortly.</p>}
        {!error && !courses?.length && <div className="card mt-8 p-8"><p className="font-semibold text-navy">No courses match this selection yet.</p><p className="mt-1">New courses are added regularly. <Link href="/contact#enquiry" className="underline">Ask us about your level</Link>.</p></div>}
        <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{courses?.map((c) => <CourseCard key={c.id} c={c} />)}</ul>
      </div>
    </main>
  );
}
