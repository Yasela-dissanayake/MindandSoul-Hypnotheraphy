import { type NextRequest, NextResponse } from "next/server";
import { TOO_MANY, clientIp, overLimit } from "@/lib/rate-limit";
import { fulfilCoursePurchase } from "@/lib/course-sales";

/**
 * Called by the course page right after the card payment succeeds. Stripe is asked directly
 * whether it went through; the Stripe webhook does the same as a backup.
 */
export async function POST(request: NextRequest) {
  if (overLimit(`confirm:${clientIp(request.headers)}`, 30, 10 * 60_000)) return NextResponse.json({ ok: false, error: TOO_MANY }, { status: 429 });
  const body = await request.json().catch(() => null);
  const id = typeof body?.paymentIntentId === "string" ? body.paymentIntentId : "";
  if (!/^pi_[A-Za-z0-9_]+$/.test(id)) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const p = await fulfilCoursePurchase(id);
    if (!p || p.status !== "PAID") return NextResponse.json({ ok: false }, { status: 409 });
    return NextResponse.json({ ok: true, newAccount: p.newAccount });
  } catch (e) {
    console.error("Course enrollment confirmation failed:", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
