import Flash from "@/components/Flash";
import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { reviewPayment } from "@/app/actions/admin";
export const dynamic = "force-dynamic";

export default async function Payments({ searchParams }: { searchParams: { ok?: string; err?: string } }) {
  const { supabase } = await requireAdmin();
  const { data: pays } = await supabase.from("payments")
    .select("id,reference,evidence_path,created_at,enrolments(learner_id,courses(title,level),profiles(full_name))")
    .eq("status", "pending").order("created_at").limit(50);
  const rows = await Promise.all((pays ?? []).map(async (p: any) => {
    let url: string | undefined;
    if (p.evidence_path) url = (await supabase.storage.from("payment-evidence").createSignedUrl(p.evidence_path, 600)).data?.signedUrl;
    return { ...p, url };
  }));
  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <Link href="/admin" className="underline">Admin</Link>
      <h1 className="text-3xl mt-3">Payments awaiting review</h1>
      <Flash sp={searchParams} />
      {!rows.length && <p className="mt-6">No payments are waiting.</p>}
      <ul className="mt-6 space-y-4">
        {rows.map((p: any) => (
          <li key={p.id} className="border border-slate-200 rounded-md p-5">
            <p className="font-medium text-navy">{p.enrolments?.profiles?.full_name ?? "Unnamed learner"}</p>
            <p>{p.enrolments?.courses?.title} ({p.enrolments?.courses?.level})</p>
            <p className="mt-1">Reference: <strong>{p.reference}</strong></p>
            {p.url ? <a href={p.url} className="underline" target="_blank" rel="noopener">View evidence</a> : <p className="text-sm">No evidence file</p>}
            <form action={reviewPayment} className="mt-3 space-y-3">
              <input type="hidden" name="paymentId" value={p.id} />
              <label className="block">Note to learner (optional)<input name="note" maxLength={500} className="field mt-1" /></label>
              <div className="flex flex-wrap gap-3">
                <SubmitButton name="decision" value="approve" confirm="Approve this payment and grant course access?" className="btn btn-green">Approve and grant access</SubmitButton>
                <SubmitButton name="decision" value="reject" className="btn btn-outline">Reject</SubmitButton></div>
            </form>
          </li>))}
      </ul>
    </main>
  );
}
