import { adminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email";
import { isFreshPositiveRate, paystackTransactionMatches, toPesewas, verifyPaystackSignature } from "@/lib/paystack-utils";

const PAYSTACK_API = "https://api.paystack.co";
const USD_PER_LESSON = 10;

type RateSnapshot = {
  rate: number;
  updatedAt: string;
  provider: string;
  attributionUrl: string;
};

export async function getUsdGhsRate(): Promise<RateSnapshot> {
  const response = await fetch("https://open.er-api.com/v6/latest/USD", {
    cache: "no-store",
    headers: { accept: "application/json" },
  });
  if (!response.ok) throw new Error("Exchange-rate service is unavailable.");
  const data = await response.json();
  const rate = Number(data?.rates?.GHS);
  const updated = Number(data?.time_last_update_unix);
  const now = Math.floor(Date.now() / 1000);
  if (data?.result !== "success" || !isFreshPositiveRate(rate, updated, now)) {
    throw new Error("The USD/GHS exchange rate is missing, invalid or older than 48 hours.");
  }
  return {
    rate,
    updatedAt: new Date(updated * 1000).toISOString(),
    provider: "ExchangeRate-API",
    attributionUrl: "https://www.exchangerate-api.com/",
  };
}

function secret(): string {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("Paystack is not configured.");
  return key;
}

export async function initializePaystackTransaction(input: {
  email: string;
  reference: string;
  amountPesewas: number;
  callbackUrl: string;
}) {
  const response = await fetch(`${PAYSTACK_API}/transaction/initialize`, {
    method: "POST",
    cache: "no-store",
    headers: {
      authorization: `Bearer ${secret()}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      email: input.email,
      amount: input.amountPesewas,
      currency: "GHS",
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: { salvera_payment_reference: input.reference },
    }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.status !== true || !payload?.data?.authorization_url) {
    throw new Error("Paystack could not start checkout. Please try again.");
  }
  const authorizationUrl = String(payload.data.authorization_url);
  const checkoutUrl = new URL(authorizationUrl);
  if (checkoutUrl.protocol !== "https:" || !(checkoutUrl.hostname === "paystack.com" || checkoutUrl.hostname.endsWith(".paystack.com"))) {
    throw new Error("Paystack returned an invalid checkout address.");
  }
  return {
    authorizationUrl,
    accessCode: String(payload.data.access_code ?? ""),
  };
}

export async function fetchPaystackTransaction(reference: string) {
  const response = await fetch(`${PAYSTACK_API}/transaction/verify/${encodeURIComponent(reference)}`, {
    cache: "no-store",
    headers: { authorization: `Bearer ${secret()}`, accept: "application/json" },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.status !== true || !payload?.data) {
    throw new Error("Paystack verification is temporarily unavailable.");
  }
  return payload.data;
}

export function validPaystackSignature(rawBody: string, signature: string | null): boolean {
  return verifyPaystackSignature(rawBody, signature, secret());
}

/** Verify against Paystack's API and atomically mark the payment verified. Never approves it. */
export async function verifyAndRecordPaystackPayment(reference: string) {
  const db = adminClient();
  if (!db) throw new Error("Secure payment storage is not configured.");

  const { data: payment, error } = await db.from("payments")
    .select("id,enrolment_id,lesson_id,status,amount,currency,amount_usd,exchange_rate,paystack_amount_pesewas,paystack_reference,paystack_transaction_id,paystack_status,verified_at,enrolments(learner_id,course_id)")
    .eq("paystack_reference", reference).maybeSingle();
  if (error || !payment) throw new Error("Payment reference was not found.");

  if (payment.verified_at && payment.paystack_status === "success" && payment.paystack_transaction_id) {
    return { alreadyVerified: true, courseId: (payment.enrolments as any)?.course_id as string | undefined };
  }
  if (["approved", "rejected"].includes(payment.status)) {
    throw new Error("This payment is no longer eligible for verification.");
  }

  const learnerId = (payment.enrolments as any)?.learner_id as string | undefined;
  if (!learnerId) throw new Error("Payment learner could not be verified.");
  const { data: authUser, error: authError } = await db.auth.admin.getUserById(learnerId);
  if (authError || !authUser.user?.email) throw new Error("Learner email could not be verified.");

  const tx = await fetchPaystackTransaction(reference);
  const transactionId = Number(tx.id);
  const transactionEmail = String(tx.customer?.email ?? "").trim().toLowerCase();
  if (!transactionEmail || transactionEmail !== authUser.user.email.trim().toLowerCase()) {
    throw new Error("Paystack customer email does not match the learner account.");
  }
  const expectedAmount = Number(payment.paystack_amount_pesewas);
  if (payment.currency !== "USD" || Number(payment.amount_usd) !== USD_PER_LESSON ||
      Number(payment.amount) !== USD_PER_LESSON ||
      !Number.isFinite(Number(payment.exchange_rate)) || Number(payment.exchange_rate) <= 0 ||
      expectedAmount !== toPesewas(USD_PER_LESSON, Number(payment.exchange_rate)) ||
      !paystackTransactionMatches(tx, reference, expectedAmount)) {
    throw new Error("Paystack transaction details do not match the expected payment.");
  }

  // Unique DB indexes prevent reference/transaction reuse. The conditional update
  // makes callback and webhook deliveries idempotent under concurrent requests.
  const { data: updated, error: updateError } = await db.from("payments")
    .update({
      paystack_transaction_id: transactionId,
      paystack_status: "success",
      verified_at: new Date().toISOString(),
    })
    .eq("id", payment.id)
    .is("verified_at", null)
    .select("id")
    .maybeSingle();

  if (updateError) throw new Error("Payment verification could not be recorded safely.");
  if (updated) {
    await sendEmail(
      process.env.ADMIN_NOTIFY_EMAIL ?? null,
      "SALVERA Paystack payment verified — approval required",
      `Paystack verified payment ${reference}. It remains pending until an administrator approves it. Review it in the SALVERA admin payments page.`
    );
  }
  if (!updated) {
    const { data: current } = await db.from("payments")
      .select("verified_at,paystack_status,paystack_transaction_id")
      .eq("id", payment.id).single();
    if (!current?.verified_at || current.paystack_status !== "success" ||
        Number(current.paystack_transaction_id) !== transactionId) {
      throw new Error("Payment verification is already being processed. Please retry shortly.");
    }
  }
  return { alreadyVerified: false, courseId: (payment.enrolments as any)?.course_id as string | undefined };
}

export const PAYSTACK_LESSON_USD = USD_PER_LESSON;
