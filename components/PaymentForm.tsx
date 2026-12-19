"use client";

import { useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { submitPayment } from "@/app/actions/learner";

function ManualSubmit() {
  const { pending } = useFormStatus();
  return <button className="btn btn-outline" disabled={pending}>
    {pending ? "Submitting" : "Submit manual payment details"}
  </button>;
}

export default function PaymentForm({ enrolmentId, lessonId }: { enrolmentId: string; lessonId: string }) {
  const [manualState, manualAction] = useFormState(submitPayment, null as any);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [rateInfo, setRateInfo] = useState<any>(null);
  const [checkoutInfo, setCheckoutInfo] = useState<any>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/paystack/rate", {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ enrolmentId, lessonId }),
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Could not calculate lesson price.");
        return d;
      })
      .then((d) => { if (active) setRateInfo(d); })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Exchange rate unavailable.");
      });
    return () => { active = false; };
  }, [enrolmentId, lessonId]);

  async function startPaystack() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ enrolmentId, lessonId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not start checkout.");
      setCheckoutInfo(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start Paystack checkout.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 space-y-5">
      <section className="rounded-md border border-slate-200 p-4 space-y-3">
        <h3 className="font-semibold">Pay securely with Paystack</h3>
        {rateInfo && <p>
          Lesson price: <strong>${rateInfo.usd} USD</strong>. Estimated GHS amount: <strong>GHS {rateInfo.amountGhs}</strong>.
        </p>}
        {rateInfo && <p className="text-sm">
          1 USD = {Number(rateInfo.rate).toFixed(4)} GHS · updated {new Date(rateInfo.updatedAt).toLocaleString()} · {rateInfo.provider} ·{" "}
          <a className="underline" href={rateInfo.attributionUrl} target="_blank" rel="noopener">Rate source</a>
        </p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {checkoutInfo ? (
          <div className="rounded border border-forest p-3 space-y-2">
            <p className="font-semibold">Confirm your checkout amount</p>
            <p>Pay <strong>GHS {checkoutInfo.amountGhs}</strong> for the <strong>${checkoutInfo.usd} USD</strong> lesson.</p>
            <p className="text-sm">
              1 USD = {Number(checkoutInfo.rate).toFixed(4)} GHS · {checkoutInfo.provider} ·{" "}
              <a className="underline" href={checkoutInfo.attributionUrl} target="_blank" rel="noopener">Rate source</a>
            </p>
            <button type="button" onClick={() => window.location.assign(checkoutInfo.authorizationUrl)} className="btn btn-green">
              Proceed to Paystack checkout
            </button>
            <button type="button" onClick={() => setCheckoutInfo(null)} className="btn btn-outline">Back</button>
          </div>
        ) : (
          <button type="button" onClick={startPaystack} disabled={busy || !rateInfo} className="btn btn-green">
            {busy ? "Preparing secure checkout…" : rateInfo ? "Continue to Paystack" : "Calculating lesson price…"}
          </button>
        )}
        <p className="text-xs text-slate-600">
          Payment is verified automatically, then awaits SALVERA&apos;s approval. A successful charge does not immediately unlock the lesson.
        </p>
      </section>

      <details className="rounded-md border border-slate-200 p-4">
        <summary className="cursor-pointer font-medium">Already paid by bank or mobile money? Submit manual payment</summary>
        <form action={manualAction} className="mt-4 space-y-3">
          <input type="hidden" name="enrolmentId" value={enrolmentId} />
          <input type="hidden" name="lessonId" value={lessonId} />
          <label className="block">Payment reference
            <input name="reference" required minLength={3} maxLength={100} className="field mt-1" />
          </label>
          <label className="block">Payment evidence (optional, JPG, PNG or PDF, up to 4 MB)
            <input name="evidence" type="file" accept="image/jpeg,image/png,application/pdf" className="field mt-1" />
          </label>
          <div aria-live="polite">
            {manualState?.error && <p className="text-red-700">{manualState.error}</p>}
            {manualState?.ok && <p className="text-forest">{manualState.ok}</p>}
          </div>
          <ManualSubmit />
        </form>
      </details>
    </div>
  );
}
