import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { LEVELS } from "@/lib/site";
import { EXAMS, examSlug } from "@/lib/exams";
import CourseCard from "@/components/CourseCard";
import EnquiryForm from "@/components/EnquiryForm";
export const dynamic = "force-dynamic";

async function featuredCourses() {
  try {
    const { data } = await createClient().from("courses").select("id,title,language,level,description").eq("published", true).order("created_at", { ascending: false }).limit(3);
    return data ?? [];
  } catch { return []; }
}
const approach = [
  ["Structured by level", "Every course sits on a CEFR level and opens with clear learning objectives, so you always know where you are heading."],
  ["Lessons in sequence", "Lessons unlock one after another, so each step builds securely on the last."],
  ["Resources that support learning", "Lesson materials and downloadable resources sit alongside each lesson, ready when you need them."],
  ["Progress you can see", "Your dashboard tracks completed lessons, and a certificate recognises each completed course."],
];
const why = [
  ["Two languages, one academy", "English and French taught to the same standard of structure and care."],
  ["Examination focus", "Dedicated routes for DELF, DALF, TCF, TEF, IELTS and TOEFL candidates."],
  ["Personal enrolment", "Every enrolment is confirmed personally, so you always deal with real people."],
  ["Made for your phone", "Study from your phone, tablet or computer, wherever you are."],
];
const steps = [
  ["Choose your course", "Browse English and French courses by level, or ask us which one fits your goal."],
  ["Create your account", "Register in a minute to request enrolment and keep your progress."],
  ["Request enrolment", "Select your course and submit your enrolment request."],
  ["Confirm your payment", "We send you payment instructions privately. Submit your reference and we confirm it personally."],
  ["Start learning", "Your course opens and lessons unlock as you complete them."],
];

export default async function Home() {
  const courses = await featuredCourses();
  return (
    <main>
      {/* HERO */}
      <section className="hero-bg on-dark relative overflow-hidden text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-24 pt-14 sm:pt-20 lg:grid-cols-12 lg:pb-32 lg:pt-28">
          <div className="lg:col-span-7">
            <p className="eyebrow-light rise">Online English &amp; French Language Academy</p>
            <h1 className="rise d1 mt-5 text-[2.5rem] leading-[1.08] text-white sm:text-6xl">Master English and French with structure, purpose and confidence.</h1>
            <p className="rise d2 mt-6 max-w-xl text-lg text-white/80">Rigorous, level-by-level programmes from Pre-A1 to B2, and focused preparation for DELF, DALF, TCF, TEF, IELTS and TOEFL, taught online and built around your goal.</p>
            <div className="rise d3 mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/catalogue" className="btn btn-light">Explore courses</Link>
              <Link href="/contact#enquiry" className="btn btn-ghost-light">Make an enquiry</Link>
            </div>
          </div>
          <aside className="rise d4 lg:col-span-5" aria-label="Learning pathway">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur">
              <p className="text-sm font-bold uppercase tracking-[.18em] text-white/70">Your pathway</p>
              {["English", "French"].map((l) => (
                <div key={l} className="mt-5"><p className="font-display text-xl font-bold text-white">{l}</p>
                  <ol className="mt-3 flex flex-wrap items-center gap-2">{LEVELS.map((v, i) => (
                    <li key={v.code} className="flex items-center gap-2"><span className="rounded-md bg-white/15 px-3 py-1.5 text-sm font-bold text-white">{v.code}</span>{i < LEVELS.length - 1 && <span className="text-white/40" aria-hidden="true">→</span>}</li>))}</ol></div>))}
              <p className="mt-6 border-t border-white/15 pt-4 text-sm text-white/70">From first words to upper-intermediate fluency, one level at a time.</p>
            </div>
          </aside>
        </div>
      </section>

      {/* FACT BAR */}
      <section className="relative z-10 mx-auto -mt-10 max-w-6xl px-5">
        <ul className="card grid grid-cols-2 gap-px overflow-hidden bg-slate-200 lg:grid-cols-4">
          {[["2", "Languages"], [String(LEVELS.length), "CEFR levels"], [String(EXAMS.length), "Exam routes"], ["✓", "Certificate on completion"]].map(([n, l]) => (
            <li key={l} className="bg-white px-5 py-5 text-center"><p className="font-display text-3xl font-bold text-navy">{n}</p><p className="text-sm font-semibold text-forest">{l}</p></li>))}
        </ul>
      </section>

      {/* PROGRAMMES */}
      <section className="section">
        <p className="eyebrow">Programmes</p><h2 className="mt-2 max-w-2xl text-3xl sm:text-4xl">Two languages. One consistent standard.</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {[["English", "navy", "Build confident, accurate English for study, work and everyday life, from your first words to upper-intermediate fluency.", "IELTS · TOEFL"],
            ["French", "forest", "Learn French step by step, with the rigour of the CEFR and a clear route to DELF, DALF, TCF and TEF.", "DELF · DALF · TCF · TEF"]].map(([lang, tone, text, exams]) => (
            <article key={lang} className="card card-hover reveal overflow-hidden">
              <div className={`on-dark px-7 py-6 text-white ${tone === "navy" ? "bg-navy" : "bg-forest"}`}><h3 className="text-3xl">{lang}</h3><p className="mt-1 text-sm font-semibold tracking-widest text-white/75">{exams}</p></div>
              <div className="p-7"><p>{text}</p>
                <ul className="mt-5 flex flex-wrap gap-2">{LEVELS.map((v) => <li key={v.code} className="badge-navy">{v.code}</li>)}</ul>
                <Link href={`/catalogue?lang=${lang}`} className="btn btn-outline mt-6">Explore {lang} courses</Link></div>
            </article>))}
        </div>
      </section>

      {/* FEATURED COURSES (real published courses only) */}
      {courses.length > 0 && (
        <section className="bg-mist"><div className="section">
          <p className="eyebrow">Latest courses</p><h2 className="mt-2 text-3xl sm:text-4xl">Start with a course</h2>
          <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{courses.map((c) => <CourseCard key={c.id} c={c} />)}</ul>
          <Link href="/catalogue" className="btn btn-primary mt-10">View the full catalogue</Link></div></section>)}

      {/* PATHWAYS */}
      <section className={courses.length ? "section" : "bg-mist"}><div className={courses.length ? "" : "section"}>
        <p className="eyebrow">Course levels</p><h2 className="mt-2 max-w-2xl text-3xl sm:text-4xl">A clear pathway from first words to fluency</h2>
        <p className="mt-4 max-w-2xl">Our courses follow the Common European Framework of Reference (CEFR), the international standard for describing language ability.</p>
        <ol className="mt-10 grid gap-4 md:grid-cols-5">{LEVELS.map((v, i) => (
          <li key={v.code} className="card reveal relative p-5"><span className="font-display text-4xl font-bold text-forest/25">0{i + 1}</span>
            <p className="mt-1 font-display text-2xl font-bold text-navy">{v.code}</p><p className="text-sm font-bold uppercase tracking-widest text-forest">{v.name}</p>
            <p className="mt-3 text-[.95rem]">{v.blurb}</p></li>))}</ol></div></section>

      {/* EXAM PREPARATION */}
      <section className="on-dark bg-deep text-white"><div className="section">
        <p className="eyebrow-light">Exam preparation</p><h2 className="mt-2 max-w-2xl text-3xl text-white sm:text-4xl">Prepare for the examination that opens your next door</h2>
        <p className="mt-4 max-w-2xl text-white/80">Whether the goal is a university place, a professional step or a new life abroad, we help you prepare for the exam that gets you there.</p>
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {(["French", "English"] as const).map((lang) => (
            <div key={lang}><h3 className="text-xl text-white">{lang}</h3>
              <ul className="mt-4 flex flex-wrap gap-3">{EXAMS.filter((e) => e.language === lang).map((e) => (
                <li key={e.code}><Link href={`/exam-preparation#${examSlug(e.code)}`} className="block rounded-lg border border-white/20 bg-white/5 px-4 py-3 font-bold text-white transition hover:bg-white/15">{e.code}</Link></li>))}</ul></div>))}
        </div>
        <Link href="/exam-preparation" className="btn btn-light mt-10">View exam preparation</Link></div></section>

      {/* TEACHING APPROACH */}
      <section className="section">
        <p className="eyebrow">Our teaching approach</p><h2 className="mt-2 max-w-2xl text-3xl sm:text-4xl">Learning that is organised, guided and measurable</h2>
        <ol className="mt-10 grid gap-6 sm:grid-cols-2">{approach.map(([t, d], i) => (
          <li key={t} className="reveal flex gap-5"><span className="font-display text-5xl font-bold leading-none text-forest/30">0{i + 1}</span>
            <div><h3 className="text-xl">{t}</h3><p className="mt-2">{d}</p></div></li>))}</ol></section>

      {/* WHY SALVERA */}
      <section className="bg-mist"><div className="section">
        <p className="eyebrow">Why study with SALVERA</p><h2 className="mt-2 max-w-2xl text-3xl sm:text-4xl">An academy that takes your goal seriously</h2>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{why.map(([t, d]) => (
          <li key={t} className="card reveal p-6"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest text-white" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg></span>
            <h3 className="mt-4 text-lg">{t}</h3><p className="mt-2 text-[.95rem]">{d}</p></li>))}</ul></div></section>

      {/* HOW ENROLMENT WORKS */}
      <section className="section">
        <p className="eyebrow">How enrolment works</p><h2 className="mt-2 max-w-2xl text-3xl sm:text-4xl">From first question to first lesson</h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-5">{steps.map(([t, d], i) => (
          <li key={t} className="reveal rounded-xl border border-slate-200 p-5"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy font-bold text-white">{i + 1}</span>
            <h3 className="mt-4 text-lg">{t}</h3><p className="mt-2 text-[.95rem]">{d}</p></li>))}</ol>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row"><Link href="/register" className="btn btn-green">Create your account</Link><Link href="/how-it-works" className="btn btn-outline">Read more</Link></div></section>

      {/* CONTACT */}
      <section id="enquiry" className="bg-mist scroll-mt-20"><div className="section grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5"><p className="eyebrow">Contact and enquiries</p><h2 className="mt-2 text-3xl sm:text-4xl">Tell us your goal. We will guide you.</h2>
          <p className="mt-4">Share your language, your current level and what you want to achieve. We read every enquiry personally and reply by email with a recommended route.</p>
          <ul className="mt-6 space-y-2 font-semibold text-navy"><li>✓ Course and level advice</li><li>✓ Examination preparation guidance</li><li>✓ Help with enrolment</li></ul></div>
        <div className="card p-6 sm:p-8 lg:col-span-7"><EnquiryForm /></div></div></section>
    </main>
  );
}
