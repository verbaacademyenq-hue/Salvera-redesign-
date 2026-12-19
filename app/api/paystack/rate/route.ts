import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUsdGhsRate } from "@/lib/paystack";
import { getLessonPriceUsd } from "@/lib/lesson-pricing";
import { toPesewas } from "@/lib/paystack-utils";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

    const body = await request.json();
    const enrolmentId = String(body?.enrolmentId ?? "");
    const lessonId = String(body?.lessonId ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(enrolmentId) || !/^[0-9a-f-]{36}$/i.test(lessonId)) {
      return NextResponse.json({ error: "Invalid lesson payment request." }, { status: 400 });
    }

    const { data: enrolment } = await supabase.from("enrolments")
      .select("id,course_id,status")
      .eq("id", enrolmentId)
      .eq("learner_id", user.id)
      .single();

    if (!enrolment || !["pending_payment", "active"].includes(enrolment.status)) {
      return NextResponse.json({ error: "Your enrolment could not be verified." }, { status: 403 });
    }

    const { data: eligible, error: eligibilityError } = await supabase.rpc(
      "lesson_payment_eligible", { eid: enrolmentId, lid: lessonId }
    );
    if (eligibilityError || !eligible) {
      return NextResponse.json({ error: "This lesson is not currently eligible for payment." }, { status: 409 });
    }

    const usd = await getLessonPriceUsd(enrolment.course_id, lessonId);
    const rate = await getUsdGhsRate();
    const amountPesewas = toPesewas(usd, rate.rate);

    return NextResponse.json({
      usd: usd.toFixed(2),
      amountGhs: (amountPesewas / 100).toFixed(2),
      rate: rate.rate,
      updatedAt: rate.updatedAt,
      provider: rate.provider,
      attributionUrl: rate.attributionUrl,
    }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Exchange rate unavailable."
    }, { status: 503 });
  }
}
