import { NextRequest, NextResponse } from "next/server";
import { verifyAndRecordPaystackPayment } from "@/lib/paystack";
import { adminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const reference = request.nextUrl.searchParams.get("reference") || request.nextUrl.searchParams.get("trxref");
  const db = adminClient();
  if (!reference || !db) return NextResponse.redirect(new URL("/dashboard?payment=verification_failed", request.url));
  try {
    const result = await verifyAndRecordPaystackPayment(reference);
    const courseId = result.courseId;
    const target = courseId ? `/learn/${courseId}?payment=verified_pending_approval` : "/dashboard?payment=verified_pending_approval";
    return NextResponse.redirect(new URL(target, request.url));
  } catch {
    return NextResponse.redirect(new URL("/dashboard?payment=verification_failed", request.url));
  }
}
