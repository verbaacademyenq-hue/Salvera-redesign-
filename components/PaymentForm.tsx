"use client";

import { useFormState, useFormStatus } from "react-dom";
import { submitPayment } from "@/app/actions/learner";

function Btn() {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-green" disabled={pending}>
      {pending ? "Submitting" : "Submit payment details"}
    </button>
  );
}

export default function PaymentForm({
  enrolmentId,
  lessonId
}: {
  enrolmentId: string;
  lessonId: string;
}) {
  const [s, action] = useFormState(submitPayment, null as any);

  return (
    <form action={action} className="mt-4 space-y-3">
      <input type="hidden" name="enrolmentId" value={enrolmentId} />
      <input type="hidden" name="lessonId" value={lessonId} />
      <p className="font-medium">Lesson payment: $10 USD</p>
      <label className="block">
        Payment reference
        <input name="reference" required minLength={3} maxLength={100} className="field mt-1" />
      </label>
      <label className="block">
        Payment evidence (optional, JPG, PNG or PDF, up to 4 MB)
        <input name="evidence" type="file" accept="image/jpeg,image/png,application/pdf" className="field mt-1" />
      </label>
      <div aria-live="polite">
        {s?.error && <p className="text-red-700">{s.error}</p>}
        {s?.ok && <p className="text-forest">{s.ok}</p>}
      </div>
      <Btn />
    </form>
  );
}
