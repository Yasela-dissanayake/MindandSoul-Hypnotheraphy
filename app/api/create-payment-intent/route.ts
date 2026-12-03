import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { DATE_RE, TIME_RE } from "@/lib/booking";
import { SlotTakenError, confirmFreeBooking, holdSlot, releaseHold, stripe } from "@/lib/booking-payments";
import { discounted, freeOptionOf, getActivePromotion, promoDiscount, promotionLink } from "@/lib/promotions";
import { classPrice } from "@/lib/currency";
import { TOO_MANY, clientIp, overLimit } from "@/lib/rate-limit";
import { modesFor, optionLabel, sessionTypeOf } from "@/lib/session-catalog";

const text = (max: number) => z.string().trim().max(max).optional().default("");

// The browser only says WHAT was chosen. The price always comes from the session services in the
// database (never from the browser), in AUD or, for visitors who saw AED, in AED.
const schema = z.object({
  optionId: z.string().min(1).max(50),
  mode: z.enum(["IN_PERSON", "DISTANCE"]),
  currency: z.enum(["aud", "aed"]).default("aud"),
  date: z.string().regex(DATE_RE),
  start: z.string().regex(TIME_RE),
  timezone: z.string().trim().max(64).optional().default(""),
  firstName: z.string().trim().min(1, "Please enter your first name.").max(100),
  lastName: z.string().trim().min(1, "Please enter your last name.").max(100),
  email: z.string().trim().email("Please enter a valid email address.").max(200),
  phone: text(50),
  concerns: text(5000),
  previousTherapy: text(5000),
  medicalConditions: text(5000),
});

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please check your booking details and try again." }, { status: 400 });
  }
  const b = parsed.data;
  // One visitor can start only a few payments at a time: stops fake holds filling the calendar and
  // made-up emails claiming every free promotion.
  const ip = clientIp(request.headers);
  if (overLimit(`pay-ip:${ip}`, 8, 10 * 60_000) || overLimit(`pay-email:${String(b.email).toLowerCase()}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }

  // In-person sessions are arranged by enquiry, not booked and paid for online.
  if (b.mode === "IN_PERSON") {
    return NextResponse.json({ error: "In-person sessions are available by enquiry. Please complete our Enquiry Form." }, { status: 400 });
  }
  const option = await db.sessionOption.findUnique({
    where: { id: b.optionId },
    include: {
      service: {
        include: {
          options: { orderBy: [{ order: "asc" }, { sessions: "asc" }] },
          course: { select: { privateClasses: true, published: true, archived: true } },
        },
      },
    },
  });
  const service = option?.service;
  // A Reiki Training's private classes are sold while Rangika offers them (their service is never "published").
  const onSale = service?.courseId ? Boolean(service.course?.privateClasses && service.course.published && !service.course.archived) : service?.published;
  if (!option || !service || !onSale || service.enquiryOnly) {
    return NextResponse.json({ error: "This session can't be booked online any more. Please refresh the page." }, { status: 409 });
  }
  if (!modesFor(service, option).includes(b.mode)) {
    return NextResponse.json({ error: "That kind of session isn't available for this service." }, { status: 400 });
  }
  const usual = classPrice(option, b.currency);
  const clientName = `${b.firstName} ${b.lastName}`;

  // Free under the running promotion: this service's single session, once per email.
  const promo = await getActivePromotion();
  const link = promo ? promotionLink(promo) : null;
  // Or a discount: every option of the promoted service costs less while it runs.
  const pct = link?.kind === "session" && link.id === service.id ? promoDiscount(promo) : 0;
  const price = { ...usual, amount: discounted(usual.amount, pct) };
  const free = Boolean(promo?.free && link?.kind === "session" && link.id === service.id && freeOptionOf(service.options)?.id === option.id);
  if (free) {
    const already = await db.booking.findFirst({
      where: {
        optionId: option.id,
        amount: 0,
        status: "CONFIRMED",
        clientEmail: { equals: b.email.trim(), mode: "insensitive" },
        createdAt: { gte: promo!.startsAt },
      },
      select: { id: true },
    });
    if (already) {
      return NextResponse.json(
        { error: "You've already booked your free session with this email. To book another session, choose a paid option.", owned: true },
        { status: 409 },
      );
    }
  } else if (price.amount < 50) {
    return NextResponse.json({ error: "This session has no price yet. Please contact Rangika." }, { status: 409 });
  }

  // 1. Keep the time for this person while they pay.
  let booking;
  try {
    booking = await holdSlot({
      sessionType: sessionTypeOf(b.mode),
      service: service.title,
      date: b.date,
      start: b.start,
      clientName,
      clientEmail: b.email,
      clientPhone: b.phone,
      clientTimezone: b.timezone,
      concerns: b.concerns,
      previousTherapy: b.previousTherapy,
      medicalConditions: b.medicalConditions,
      amount: free ? 0 : price.amount,
      currency: price.currency,
      optionId: option.id,
      minutes: service.minutes,
    });
  } catch (e) {
    if (e instanceof SlotTakenError) {
      return NextResponse.json(
        { error: "Sorry, that time has just been booked or is no longer available. Please choose another time.", code: "SLOT_TAKEN" },
        { status: 409 },
      );
    }
    console.error("Could not hold booking time:", e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }

  // Free: confirm it now (no card).
  if (free) {
    try {
      const done = await confirmFreeBooking(booking.id);
      if (!done) throw new Error("The free booking could not be confirmed.");
      return NextResponse.json({ free: true, newAccount: done.newAccount });
    } catch (error) {
      await db.booking.updateMany({ where: { id: booking.id, status: "HELD" }, data: { status: "CANCELLED", cancelledAt: new Date() } });
      console.error("Free booking failed:", error);
      return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  }

  // 2. Start the card payment.
  try {
    const paymentIntent = await stripe().paymentIntents.create({
      amount: price.amount,
      currency: price.currency,
      automatic_payment_methods: { enabled: true },
      metadata: {
        booking_id: booking.id,
        service: service.title,
        option: optionLabel(option),
        date: b.date,
        time: `${booking.start}-${booking.end} (Perth)`,
        session_type: sessionTypeOf(b.mode),
        client_name: clientName,
        client_email: b.email,
        client_phone: b.phone,
      },
      description: `${service.title} · ${optionLabel(option)}`,
      receipt_email: b.email,
    });
    await db.booking.update({ where: { id: booking.id }, data: { paymentIntentId: paymentIntent.id } });
    return NextResponse.json({ client_secret: paymentIntent.client_secret, payment_intent_id: paymentIntent.id });
  } catch (error: unknown) {
    await db.booking.update({ where: { id: booking.id }, data: { status: "CANCELLED", cancelledAt: new Date() } });
    console.error("Error creating payment intent:", error);
    return NextResponse.json({ error: "The payment couldn't be started. Please try again." }, { status: 500 });
  }
}

/** The person gave up or the card was declined: free the time straight away. */
export async function DELETE(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("payment_intent_id");
  if (id && /^pi_[A-Za-z0-9_]+$/.test(id)) await releaseHold(id);
  return NextResponse.json({ ok: true });
}
