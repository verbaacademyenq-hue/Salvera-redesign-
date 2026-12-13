import type { Metadata } from "next";
import PageHeader from "@/components/PageHeader";
import EnquiryForm from "@/components/EnquiryForm";
import { INTERESTS, LANGUAGES } from "@/lib/enquiry";
import { SITE } from "@/lib/site";
export const metadata: Metadata = { title: "Contact and Enquiries" };
export default function Contact({ searchParams }: { searchParams: { interest?: string; lang?: string } }) {
  const interest = INTERESTS.includes(searchParams.interest ?? "") ? searchParams.interest! : "";
  const lang = LANGUAGES.includes(searchParams.lang ?? "") ? searchParams.lang! : "";
  return (
    <main>
      <PageHeader eyebrow="Contact and enquiries" title="Tell us your goal. We will guide you.">Ask about courses, levels, examinations or enrolment. We read every enquiry personally and reply by email.</PageHeader>
      <div id="enquiry" className="mx-auto grid max-w-6xl scroll-mt-20 gap-10 px-5 py-14 lg:grid-cols-12">
        <div className="lg:col-span-4"><h2 className="text-2xl">What happens next</h2>
          <ol className="mt-4 space-y-3"><li>1. You send your enquiry.</li><li>2. We read it and prepare a recommendation.</li><li>3. We reply to you by email.</li></ol>
          {SITE.publicEmail && <p className="mt-6">Email: <a className="underline" href={`mailto:${SITE.publicEmail}`}>{SITE.publicEmail}</a></p>}</div>
        <div className="card p-6 sm:p-8 lg:col-span-8"><EnquiryForm defaultInterest={interest} defaultLanguage={lang} /></div>
      </div>
    </main>
  );
}
