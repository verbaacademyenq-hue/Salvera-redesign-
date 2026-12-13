"use client";
import { useState } from "react";
import { submitEnquiry } from "@/app/actions/contact";
import { LANGUAGES, LEVEL_OPTIONS, INTERESTS, ENQUIRY_FIELDS } from "@/lib/enquiry";

type State = { kind: "idle" | "sending" | "ok" | "error"; msg?: string };
export default function EnquiryForm({ defaultInterest = "", defaultLanguage = "" }: { defaultInterest?: string; defaultLanguage?: string }) {
  const [s, setS] = useState<State>({ kind: "idle" });
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget; const fd = new FormData(form);
    if (fd.get("bot-field")) return;
    setS({ kind: "sending" });
    const body = new URLSearchParams({ "form-name": "enquiry" });
    ENQUIRY_FIELDS.forEach((k) => body.append(k, String(fd.get(k) ?? "")));
    // 1) Netlify Forms: stores the submission and emails it to the address configured in Netlify.
    const netlify = fetch("/__forms.html", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: body.toString() }).then((r) => r.ok).catch(() => false);
    // 2) Supabase: keeps a copy in Admin > Enquiries.
    const db = submitEnquiry(null, fd).then((r) => "ok" in r).catch(() => false);
    const [n, d] = await Promise.all([netlify, db]);
    if (n || d) { form.reset(); setS({ kind: "ok" }); }
    else setS({ kind: "error", msg: "We could not send your enquiry just now. Please check your details and try again in a moment." });
  }
  return (
    <form onSubmit={onSubmit} className="space-y-4" aria-describedby="enquiry-status">
      <input name="bot-field" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-navy">Full name<input name="name" required minLength={2} maxLength={100} autoComplete="name" className="field mt-1 font-normal" /></label>
        <label className="block text-sm font-semibold text-navy">Email address<input name="email" type="email" required maxLength={200} autoComplete="email" className="field mt-1 font-normal" /></label>
        <label className="block text-sm font-semibold text-navy">Language of interest
          <select name="language" required defaultValue={defaultLanguage} className="field mt-1 font-normal"><option value="" disabled>Select a language</option>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select></label>
        <label className="block text-sm font-semibold text-navy">Current level
          <select name="level" required defaultValue="" className="field mt-1 font-normal"><option value="" disabled>Select your level</option>{LEVEL_OPTIONS.map((l) => <option key={l}>{l}</option>)}</select></label>
      </div>
      <label className="block text-sm font-semibold text-navy">Programme or examination of interest
        <select name="interest" required defaultValue={defaultInterest} className="field mt-1 font-normal"><option value="" disabled>Select a programme or exam</option>{INTERESTS.map((l) => <option key={l}>{l}</option>)}</select></label>
      <label className="block text-sm font-semibold text-navy">Reason for your enquiry and learning goals
        <textarea name="message" required minLength={10} maxLength={2000} rows={5} className="field mt-1 font-normal" placeholder="Tell us what you would like to achieve and by when." /></label>
      <button className="btn btn-green w-full sm:w-auto" disabled={s.kind === "sending"}>{s.kind === "sending" ? "Sending…" : "Send enquiry"}</button>
      <div id="enquiry-status" role="status" aria-live="polite">
        {s.kind === "ok" && <p className="rounded-md border border-forest bg-sage p-3 font-semibold text-forest">Thank you. Your enquiry has been received and we will reply to you by email.</p>}
        {s.kind === "error" && <p className="rounded-md border border-red-700 bg-red-50 p-3 text-red-800">{s.msg}</p>}
      </div>
    </form>
  );
}
