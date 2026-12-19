import Flash from "@/components/Flash";
import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { reviewPayment } from "@/app/actions/admin";

export const dynamic = "force-dynamic";

export default async function Payments({
  searchParams
}: {
  searchParams: { ok?: string; err?: string }
}) {
  const { supabase } = await requireAdmin();

  const { data: pays, error } = await supabase.from("payments")
    .select("id,reference,evidence_path,amount,currency,created_at,status,paystack_reference,paystack_status,paystack_transaction_id,verified_at,paystack_amount_pesewas,exchange_rate,exchange_rate_updated_at,exchange_rate_provider,exchange_rate_attribution_url,lessons(title,sequence_no),enrolments(learner_id,courses(title,level),profiles(full_name))")
    .in("status", ["pending", "evidence_submitted", "under_review"])
    .order("created_at")
    .limit(50);

  const rows = await Promise.all((pays ?? []).map(async (p: any) => {
    let url: string | undefined;
    if (p.evidence_path) {
      url = (await supabase.storage.from("salvera-private")
        .createSignedUrl(p.evidence_path, 600)).data?.signedUrl;
    }
    return { ...p, url };
  }));

  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <Link href="/admin" className="underline">Admin</Link>
      <h1 className="text-3xl mt-3">Lesson payments awaiting review</h1>
      <Flash sp={searchParams} />

      {error && <p className="mt-4 text-red-700">Could not load payments. Please refresh.</p>}
      {!rows.length && !error && <p className="mt-6">No payments are waiting.</p>}

      <ul className="mt-6 space-y-4">
        {rows.map((p: any) => (
          <li key={p.id} className="border border-slate-200 rounded-md p-5">
            <p className="font-medium text-navy">
              {p.enrolments?.profiles?.full_name ?? "Unnamed learner"}
            </p>
            <p>{p.enrolments?.courses?.title} ({p.enrolments?.courses?.level})</p>
            <p className="mt-1">
              Lesson {p.lessons?.sequence_no}: {p.lessons?.title ?? "Lesson"}
            </p>
            <p className="mt-1">
              Amount: <strong>{p.currency} {Number(p.amount).toFixed(2)}</strong>
            </p>
            <p>Reference: <strong>{p.paystack_reference ?? p.reference}</strong></p>
            {p.paystack_reference && <div className="mt-2 rounded bg-slate-50 p-3 text-sm">
              <p>Method: Paystack · GHS {(Number(p.paystack_amount_pesewas ?? 0) / 100).toFixed(2)}</p>
              <p>Verification: {p.verified_at && p.paystack_status === "success" ? "Verified by Paystack — awaiting your approval" : "Not verified"}</p>
              {p.exchange_rate && <p>Rate: 1 USD = {Number(p.exchange_rate).toFixed(4)} GHS ({p.exchange_rate_provider ?? "rate provider"})</p>}
              {p.exchange_rate_attribution_url && <a className="underline" href={p.exchange_rate_attribution_url} target="_blank" rel="noopener">Exchange-rate source</a>}
            </div>}
            <p className="text-sm">Status: {p.status.replaceAll("_", " ")}</p>
            {p.url
              ? <a href={p.url} className="underline" target="_blank" rel="noopener">View evidence</a>
              : <p className="text-sm">No evidence file</p>}

            <form action={reviewPayment} className="mt-3 space-y-3">
              <input type="hidden" name="paymentId" value={p.id} />
              <label className="block">
                Note to learner (optional)
                <input name="note" maxLength={500} className="field mt-1" />
              </label>
              <div className="flex flex-wrap gap-3">
                <SubmitButton name="decision" value="approve"
                  disabled={Boolean(p.paystack_reference && !(p.paystack_status === "success" && p.verified_at && p.paystack_transaction_id))}
                  confirm="Approve this lesson payment?"
                  className="btn btn-green">
                  Approve lesson payment
                </SubmitButton>
                <SubmitButton name="decision" value="reject"
                  className="btn btn-outline">
                  Reject
                </SubmitButton>
              </div>
              {p.paystack_reference && !(p.paystack_status === "success" && p.verified_at && p.paystack_transaction_id) &&
                <p className="text-sm text-amber-800">Approval is disabled until Paystack verification succeeds.</p>}
            </form>
          </li>
        ))}
      </ul>
    </main>
  );
}
