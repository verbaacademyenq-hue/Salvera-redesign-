import { NextRequest, NextResponse } from "next/server";
import { validPaystackSignature, verifyAndRecordPaystackPayment } from "@/lib/paystack";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  let valid = false;
  try { valid = validPaystackSignature(rawBody, request.headers.get("x-paystack-signature")); }
  catch { return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 }); }
  if (!valid) return NextResponse.json({ error: "Invalid signature." }, { status: 401 });

  let event: any;
  try { event = JSON.parse(rawBody); }
  catch { return NextResponse.json({ error: "Invalid payload." }, { status: 400 }); }
  if (event?.event !== "charge.success" || typeof event?.data?.reference !== "string") {
    return NextResponse.json({ received: true });
  }
  try {
    await verifyAndRecordPaystackPayment(event.data.reference);
    return NextResponse.json({ received: true });
  } catch {
    // Non-2xx asks Paystack to retry transient verification/storage failures.
    return NextResponse.json({ error: "Verification could not be completed; retry later." }, { status: 503 });
  }
}
