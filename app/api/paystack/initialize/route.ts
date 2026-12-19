import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { getUsdGhsRate, initializePaystackTransaction } from "@/lib/paystack";
import { getLessonPriceUsd } from "@/lib/lesson-pricing";
import { toPesewas } from "@/lib/paystack-utils";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Please sign in to make a payment." }, { status: 401 });

    const body = await request.json();
    const enrolmentId = String(body?.enrolmentId ?? "");
    const lessonId = String(body?.lessonId ?? "");

    if (!/^[0-9a-f-]{36}$/i.test(enrolmentId) || !/^[0-9a-f-]{36}$/i.test(lessonId)) {
      return NextResponse.json({ error: "Invalid lesson payment request." }, { status: 400 });
    }
    if (!user.email || !user.email_confirmed_at) {
      return NextResponse.json({ error: "Please confirm your account email before making a Paystack payment." }, { status: 400 });
    }

    const { data: enrolment } = await supabase.from("enrolments")
      .select("id,status,course_id")
      .eq("id", enrolmentId)
      .eq("learner_id", user.id)
      .single();

    if (!enrolment || !["pending_payment", "active"].includes(enrolment.status)) {
      return NextResponse.json({ error: "Your enrolment could not be verified." }, { status: 403 });
    }

    const db = adminClient();
    if (!db) throw new Error("Secure payment storage is not configured.");

    const usd = await getLessonPriceUsd(enrolment.course_id, lessonId);

    // Reuse a pending checkout only when its saved USD price still matches.
    const { data: existing } = await db.from("payments")
      .select("amount,amount_usd,paystack_authorization_url,paystack_amount_pesewas,exchange_rate,exchange_rate_updated_at,exchange_rate_provider,exchange_rate_attribution_url")
      .eq("enrolment_id", enrolmentId)
      .eq("lesson_id", lessonId)
      .eq("status", "pending")
      .not("paystack_reference", "is", null)
      .maybeSingle();

    if (existing) {
      if (Number(existing.amount_usd) !== usd || Number(existing.amount) !== usd) {
        return NextResponse.json({
          error: "A previous checkout exists at a different lesson price. Please contact SALVERA before starting another payment."
        }, { status: 409 });
      }
      if (existing.paystack_authorization_url) {
        return NextResponse.json({
          usd: usd.toFixed(2),
          authorizationUrl: existing.paystack_authorization_url,
          amountGhs: (Number(existing.paystack_amount_pesewas) / 100).toFixed(2),
          rate: Number(existing.exchange_rate),
          rateUpdatedAt: existing.exchange_rate_updated_at,
          provider: existing.exchange_rate_provider,
          attributionUrl: existing.exchange_rate_attribution_url,
        });
      }
      return NextResponse.json({ error: "Your checkout is being prepared. Please try again shortly." }, { status: 409 });
    }

    const { data: eligible, error: eligibilityError } = await supabase.rpc(
      "lesson_payment_eligible", { eid: enrolmentId, lid: lessonId }
    );
    if (eligibilityError || !eligible) {
      return NextResponse.json({
        error: "This lesson is not currently eligible for payment. Complete the previous lesson or check for a payment awaiting review."
      }, { status: 409 });
    }

    const rate = await getUsdGhsRate();
    const exchangeRate = Number(rate.rate.toFixed(8));
    const amountPesewas = toPesewas(usd, exchangeRate);
    const reference = `SALVERA-${crypto.randomUUID().replaceAll("-", "")}`;

    const { data: payment, error: insertError } = await db.from("payments").insert({
      enrolment_id: enrolmentId,
      lesson_id: lessonId,
      amount: usd,
      currency: "USD",
      amount_usd: usd,
      exchange_rate: exchangeRate,
      exchange_rate_updated_at: rate.updatedAt,
      exchange_rate_provider: rate.provider,
      exchange_rate_attribution_url: rate.attributionUrl,
      paystack_reference: reference,
      paystack_amount_pesewas: amountPesewas,
      reference,
      status: "pending",
    }).select("id").single();

    if (insertError || !payment) {
      return NextResponse.json({
        error: "A payment is already pending for this lesson, or the payment record could not be created."
      }, { status: 409 });
    }

    try {
      const baseUrl = process.env.NEXT_PUBLIC_SITE_URL;
      if (!baseUrl) throw new Error("The site URL is not configured.");

      const checkout = await initializePaystackTransaction({
        email: user.email,
        reference,
        amountPesewas,
        callbackUrl: `${baseUrl.replace(/\/$/, "")}/api/paystack/callback`,
      });

      const { error: saveError } = await db.from("payments").update({
        paystack_authorization_url: checkout.authorizationUrl,
      }).eq("id", payment.id).eq("paystack_reference", reference);

      if (saveError) throw new Error("Checkout could not be saved securely.");

      return NextResponse.json({
        usd: usd.toFixed(2),
        authorizationUrl: checkout.authorizationUrl,
        amountGhs: (amountPesewas / 100).toFixed(2),
        rate: exchangeRate,
        rateUpdatedAt: rate.updatedAt,
        provider: rate.provider,
        attributionUrl: rate.attributionUrl,
      });
    } catch (error) {
      await db.from("payments").update({
        status: "rejected",
        paystack_status: "initialization_failed"
      }).eq("id", payment.id).eq("status", "pending");
      throw error;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not start Paystack checkout.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
