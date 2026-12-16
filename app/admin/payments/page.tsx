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
    .select("id,reference,evidence_path,amount,currency,created_at,status,lessons(title,sequence_no),enrolments(learner_id,courses(title,level),profiles(full_name))")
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
            <p>Reference: <strong>{p.reference}</strong></p>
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
                  confirm="Approve this lesson payment?"
                  className="btn btn-green">
                  Approve lesson payment
                </SubmitButton>
                <SubmitButton name="decision" value="reject"
                  className="btn btn-outline">
                  Reject
                </SubmitButton>
              </div>
            </form>
          </li>
        ))}
      </ul>
    </main>
  );
}
