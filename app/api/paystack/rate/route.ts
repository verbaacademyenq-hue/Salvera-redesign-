import { toPesewas } from "@/lib/paystack-utils";
import { NextResponse } from "next/server";
import { getUsdGhsRate, PAYSTACK_LESSON_USD } from "@/lib/paystack";

export const runtime = "nodejs";

export async function GET() {
  try {
    const snapshot = await getUsdGhsRate();
    const pesewas = toPesewas(PAYSTACK_LESSON_USD, snapshot.rate);
    return NextResponse.json({
      usd: PAYSTACK_LESSON_USD,
      amountGhs: (pesewas / 100).toFixed(2),
      rate: snapshot.rate,
      updatedAt: snapshot.updatedAt,
      provider: snapshot.provider,
      attributionUrl: snapshot.attributionUrl,
    }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Exchange rate unavailable." }, { status: 503 });
  }
}
