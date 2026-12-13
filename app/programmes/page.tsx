import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { LEVELS } from "@/lib/site";
import PageHeader from "@/components/PageHeader";
export const metadata: Metadata = { title: "Programmes" };
export const dynamic = "force-dynamic";
export default async function Programmes() {
  let data: { language: string; level: string }[] = [];
  try { data = (await createClient().from("courses").select("language,level").eq("published", true)).data ?? []; } catch { /* show levels without counts */ }
  const n = (lang: string, lvl: string) => data.filter((c) => c.language === lang && c.level === lvl).length;
  return (
    <main>
      <PageHeader eyebrow="Programmes" title="English and French, level by level">Our programmes follow the Common European Framework of Reference (CEFR), from Pre-A1 to B2, so your progress is always clear.</PageHeader>
      <div className="mx-auto max-w-6xl px-5 py-14">
        {["English", "French"].map((lang) => (
          <section key={lang} className="mb-14"><h2 className="text-3xl">{lang}</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{LEVELS.map((v) => { const c = n(lang, v.code); return (
              <li key={v.code} className="card reveal flex flex-col p-5"><p className="font-display text-2xl font-bold text-navy">{v.code}</p>
                <p className="text-sm font-bold uppercase tracking-widest text-forest">{v.name}</p><p className="mt-3 flex-1 text-[.95rem]">{v.blurb}</p>
                {c > 0 ? <Link href={`/catalogue?lang=${lang}&level=${v.code}`} className="btn btn-outline mt-4">{c} course{c > 1 ? "s" : ""}</Link>
                  : <p className="mt-4 text-sm font-semibold text-slate-500">Coming soon</p>}</li>); })}</ul></section>))}
        <div className="rounded-2xl bg-sage p-8"><h2 className="text-2xl">Which level is right for you?</h2>
          <p className="mt-2">Tell us what you already know and what you want to achieve, and we will point you to the right starting level.</p>
          <Link href="/contact#enquiry" className="btn btn-green mt-5">Ask about your level</Link></div>
      </div>
    </main>
  );
}
