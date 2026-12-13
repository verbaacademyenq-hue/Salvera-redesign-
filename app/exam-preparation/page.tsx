import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EXAMS, EXAM_LANGUAGES, examSlug } from "@/lib/exams";
import { SITE } from "@/lib/site";
import PageHeader from "@/components/PageHeader";
import CourseCard from "@/components/CourseCard";
export const metadata: Metadata = { title: "Exam Preparation", description: "Preparation for DELF, DALF, TCF, TCF Canada, TEF, IELTS and TOEFL." };
export const dynamic = "force-dynamic";

async function examCourses() {
  try {
    const { data } = await createClient().from("courses").select("id,title,language,level,description").eq("published", true).or("title.ilike.%exam%,description.ilike.%exam%");
    return data ?? [];
  } catch { return []; }
}
export default async function ExamPrep() {
  const courses = await examCourses();
  return (
    <main>
      <PageHeader eyebrow="Exam preparation" title="Prepare for the examination that opens your next door">
        SALVERA prepares learners for the leading French and English examinations, from official diplomas to the tests required for study, work and immigration.
      </PageHeader>
      <div className="mx-auto max-w-6xl px-5 py-14">
        <nav aria-label="Examinations" className="flex flex-wrap gap-2">{EXAMS.map((e) => <a key={e.code} href={`#${examSlug(e.code)}`} className="badge-navy hover:bg-navy hover:text-white">{e.code}</a>)}</nav>
        {EXAM_LANGUAGES.map((lang) => {
          const purposes = [...new Set(EXAMS.filter((e) => e.language === lang).map((e) => e.purpose))];
          return (
            <section key={lang} className="mt-14" aria-labelledby={`h-${lang}`}>
              <h2 id={`h-${lang}`} className="text-3xl sm:text-4xl">{lang} examinations</h2>
              {purposes.map((purpose) => (
                <div key={purpose} className="mt-8"><p className="eyebrow">{purpose}</p>
                  <ul className="mt-4 grid gap-6 md:grid-cols-2">{EXAMS.filter((e) => e.language === lang && e.purpose === purpose).map((e) => (
                    <li key={e.code} id={examSlug(e.code)} className="card card-hover reveal scroll-mt-24 flex flex-col overflow-hidden">
                      <div className={`h-1.5 ${lang === "French" ? "bg-forest" : "bg-navy"}`} />
                      <div className="flex flex-1 flex-col p-6">
                        <div className="flex items-start justify-between gap-3"><h3 className="text-3xl">{e.code}</h3><span className="badge-navy shrink-0">{e.levels}</span></div>
                        <p className="mt-1 text-sm font-semibold text-forest">{e.name}</p>
                        <p className="mt-3">{e.summary}</p>
                        <p className="mt-3 text-[.95rem]"><strong className="text-navy">Best for: </strong>{e.forWho}</p>
                        <Link href={`/contact?interest=${encodeURIComponent(e.label)}&lang=${e.language}#enquiry`} className="btn btn-green mt-6 self-start">Enquire about {e.code}</Link>
                      </div></li>))}</ul></div>))}
            </section>);
        })}
        {SITE.affiliations.length > 0 && (
          <section className="mt-16" aria-labelledby="affil"><h2 id="affil" className="text-3xl">Affiliations and recognition</h2>
            <ul className="mt-6 grid gap-4 md:grid-cols-2">{SITE.affiliations.map((a) => (
              <li key={a.name} className="card p-5"><h3 className="text-xl">{a.url ? <a href={a.url} className="underline" rel="noopener">{a.name}</a> : a.name}</h3>{a.description && <p className="mt-2">{a.description}</p>}</li>))}</ul></section>)}
        {courses.length > 0 && (
          <section className="mt-16"><h2 className="text-3xl">Exam preparation courses</h2><ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{courses.map((c) => <CourseCard key={c.id} c={c} />)}</ul></section>)}
        <section className="mt-16 rounded-2xl bg-deep p-8 text-white on-dark sm:p-10">
          <h2 className="text-2xl text-white sm:text-3xl">Not sure which examination you need?</h2>
          <p className="mt-3 max-w-2xl text-white/80">Tell us your destination, your target score and your deadline. We will recommend the right examination and a preparation route. Examinations themselves are sat at the relevant official test centres.</p>
          <Link href="/contact#enquiry" className="btn btn-light mt-6">Send an enquiry</Link></section>
      </div>
    </main>
  );
}
