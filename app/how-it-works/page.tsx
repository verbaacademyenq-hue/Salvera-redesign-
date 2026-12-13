import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
export const metadata: Metadata = { title: "How It Works" };
const steps = [
  ["Choose your course", "Browse the English and French catalogue by level, or send us an enquiry and we will recommend a starting point."],
  ["Create your account", "Register with your name and email. Your account holds your courses, progress and certificates."],
  ["Request enrolment", "Open your chosen course and request enrolment. Your request reaches us immediately."],
  ["Payment instructions", "We send you the payment instructions privately, so you always pay through a channel we have confirmed with you."],
  ["Submit your payment reference", "Enter your reference in your dashboard and, if you wish, attach your proof of payment."],
  ["Confirmation", "We check your payment personally. Once approved, your course opens and you receive confirmation."],
  ["Learn and progress", "Work through your lessons in order. Each one unlocks when you complete the previous one."],
  ["Earn your certificate", "When you have completed every lesson, we issue your certificate, which you can download as a PDF."],
];
export default function How() {
  return (
    <main>
      <PageHeader eyebrow="How it works" title="From enquiry to certificate">A simple, transparent route into your course.</PageHeader>
      <div className="mx-auto max-w-3xl px-5 py-14">
        <ol className="relative space-y-8 border-l-2 border-sage pl-8">{steps.map(([t, d], i) => (
          <li key={t} className="reveal relative"><span className="absolute -left-[3.15rem] flex h-9 w-9 items-center justify-center rounded-full bg-navy font-bold text-white">{i + 1}</span>
            <h2 className="text-xl">{t}</h2><p className="mt-1">{d}</p></li>))}</ol>
        <div className="mt-12 flex flex-col gap-3 sm:flex-row"><Link href="/register" className="btn btn-green">Create your account</Link><Link href="/contact#enquiry" className="btn btn-outline">Ask a question</Link></div>
      </div>
    </main>
  );
}
