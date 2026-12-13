import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
export const metadata: Metadata = { title: "About SALVERA" };
const values = [["Clarity", "Every course has defined objectives and a clear place on the CEFR scale."], ["Structure", "Lessons follow a deliberate order, so knowledge builds step by step."],
  ["Rigour", "We teach for real outcomes: confident communication and examination success."], ["Care", "Every learner is enrolled, supported and answered personally."]];
export default function About() {
  return (
    <main>
      <PageHeader eyebrow="About SALVERA" title="A serious academy for English and French">SALVERA is an online language academy dedicated to helping learners reach a clear, recognised level in English and French.</PageHeader>
      <div className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid gap-10 lg:grid-cols-2">
          <div><h2 className="text-3xl">Our purpose</h2>
            <p className="mt-4">Language skills open doors to education, careers and new countries. We built SALVERA to give learners a dependable route to those goals: well-structured courses, visible progress and preparation for the examinations that matter.</p>
            <p className="mt-4">Our programmes run from Pre-A1 to B2 in both languages, and our exam preparation covers DELF, DALF, TCF, TEF, IELTS and TOEFL.</p></div>
          <div><h2 className="text-3xl">How we teach</h2>
            <p className="mt-4">Each course is organised into ordered lessons that unlock as you progress, supported by materials you can use at your own pace. Your dashboard keeps a precise record of what you have completed, and a certificate marks each completed course.</p>
            <p className="mt-4">Because learning happens online, you can study from wherever you are, on your phone or your computer.</p></div>
        </div>
        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{values.map(([t, d]) => <li key={t} className="card reveal p-6"><h3 className="text-xl">{t}</h3><p className="mt-2 text-[.95rem]">{d}</p></li>)}</ul>
        <div className="mt-14 flex flex-col gap-3 sm:flex-row"><Link href="/catalogue" className="btn btn-primary">Explore courses</Link><Link href="/contact#enquiry" className="btn btn-outline">Make an enquiry</Link></div>
      </div>
    </main>
  );
}
