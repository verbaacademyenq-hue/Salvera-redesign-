const OK: Record<string, string> = { saved: "Saved.", lesson_added: "Lesson added.", lesson_saved: "Lesson saved.", lesson_deleted: "Lesson deleted.", lesson_moved: "Lesson order updated.",
  material_added: "Material uploaded.", material_deleted: "Material deleted.", payment_approved: "Payment approved. Course access granted.", payment_rejected: "Payment rejected.",
  status_updated: "Access updated.", certificate_issued: "Certificate issued.", resolved: "Enquiry marked resolved." };
const ERR: Record<string, string> = { db: "The change could not be saved. Please try again.", invalid: "Check the fields and try again.", file: "File upload failed. Use a file of 4 MB or less.",
  incomplete: "The learner has not completed every lesson, so no certificate was issued.", nothing: "Nothing to do: that payment is no longer pending.",
  too_long: "This lesson is longer than the editor limit (400,000 characters), so it was NOT saved and nothing was cut off. Split it into two lessons or contact support." };
export default function Flash({ sp }: { sp: { ok?: string; err?: string; saved?: string; error?: string } }) {
  const ok = sp.ok ? OK[sp.ok] : sp.saved ? OK.saved : null;
  const err = sp.err ? ERR[sp.err] : sp.error ? ERR[sp.error === "file" ? "file" : "invalid"] : null;
  return (<div role="status" aria-live="polite">{ok && <p className="mt-3 rounded-md bg-green-50 border border-forest p-3 text-forest">{ok}</p>}
    {err && <p className="mt-3 rounded-md bg-red-50 border border-red-700 p-3 text-red-800">{err}</p>}</div>);
}
