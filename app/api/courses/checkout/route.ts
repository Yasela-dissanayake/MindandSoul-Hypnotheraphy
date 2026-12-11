import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { TOO_MANY, clientIp, overLimit } from "@/lib/rate-limit";
import { PurchaseError } from "@/lib/learning";
import { releaseCoursePurchase, startCoursePurchase } from "@/lib/course-sales";

const schema = z.object({
  itemId: z.string().min(1).max(50),
  name: z.string().trim().min(1, "Please enter your name.").max(100),
  email: z.string().trim().email("Please enter a valid email address.").max(200),
  phone: z.string().trim().max(40).optional(),
  // Which of the class's prices they saw (AUD, or AED in the UAE). The amount still comes from the database.
  currency: z.enum(["aud", "aed"]).optional(),
  // "I have completed Reiki Level 1" for classes with a prerequisite.
  prerequisiteDone: z.boolean().optional(),
  // Their device's time zone, so the enrollment email shows the class days in their own time.
  timezone: z.string().max(64).optional(),
  // The class dates they chose (needed when the class has scheduled intakes).
  intakeId: z.string().min(1).max(50).optional(),
});

/** Starts paying for a place on a taught course. The price comes from the database, not from the browser. */
export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please check your details." }, { status: 400 });
  // One visitor can start only a few payments at a time: stops fake holds filling the calendar and
  // made-up emails claiming every free promotion.
  const ip = clientIp(request.headers);
  if (overLimit(`pay-ip:${ip}`, 8, 10 * 60_000) || overLimit(`pay-email:${String(parsed.data.email).toLowerCase()}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  try {
    const r = await startCoursePurchase(parsed.data);
    // Free under a promotion: already enrolled, nothing to pay.
    if (r.free) return NextResponse.json({ free: true, newAccount: r.newAccount });
    return NextResponse.json({ client_secret: r.clientSecret, payment_intent_id: r.paymentIntentId });
  } catch (e) {
    if (e instanceof PurchaseError) return NextResponse.json({ error: e.message, owned: Boolean(e.opts.owned), suggest: e.opts.suggest ?? [] }, { status: 409 });
    console.error("Course enrollment checkout failed:", e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}

/** The card payment failed in the browser: free the place now (only if Stripe confirms it didn't go through). */
export async function DELETE(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("payment_intent_id");
  if (id && /^pi_[A-Za-z0-9_]+$/.test(id)) {
    if (overLimit(`release-ip:${clientIp(request.headers)}`, 20, 10 * 60_000)) return NextResponse.json({ error: TOO_MANY }, { status: 429 });
    await releaseCoursePurchase(id).catch((e) => console.error("Releasing a class place failed:", e));
  }
  return NextResponse.json({ ok: true });
}
