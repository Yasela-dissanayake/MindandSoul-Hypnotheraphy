import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { privateClassesOpen, selfPacedHref, serviceListOmit, serviceWithOptions } from "@/lib/session-catalog";
import { classPrice, viewerCurrency } from "@/lib/currency";
import { BookingFlow, type BookingService } from "@/components/booking/booking-flow";
import { CurrencySwitch } from "@/components/site/currency-switch";
import { discounted, freeOptionOf, getActivePromotion, promoDiscount, promotedFirst, promotionLink } from "@/lib/promotions";

export const metadata: Metadata = {
  title: "Book a Session · Mind & Soul Works",
  description: "Book a one-to-one session with Rangika: clinical hypnotherapy, regression, Reiki, Animal Reiki and more, in person in Perth or online.",
};
export const dynamic = "force-dynamic";

/**
 * Booking a one-to-one session. Links can choose ahead:
 * /booking?service=<slug>&sessions=<1|3|5…>&mode=in-person|online|recorded
 */
export default async function BookingPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp0 = await searchParams;
  const [sp, currency, allServices, promo, selfPacedCount] = await Promise.all([
    sp0,
    viewerCurrency(),
    db.sessionService.findMany({
      // A Reiki Training's private classes are booked here only from that training's page (?service=<its slug>).
      where: {
        enquiryOnly: false,
        options: { some: {} },
        OR: [{ published: true }, ...(sp0.service ? [{ slug: sp0.service, course: privateClassesOpen }] : [])],
      },
      orderBy: [{ category: "asc" }, { order: "asc" }, { title: "asc" }],
      include: { ...serviceWithOptions, course: { select: { title: true } } },
      omit: serviceListOmit,
    }),
    getActivePromotion(),
    // Self-Paced Healing Journeys on the website (none yet: "Self-paced recorded" says they're coming soon).
    db.learningPackage.count({ where: { published: true, archived: false } }),
  ]);
  // Booking private Reiki classes: only that training's private classes are shown, not every session.
  const privateClass = allServices.find((s) => s.courseId && s.slug === sp.service);
  const services = privateClass ? [privateClass] : allServices.filter((s) => !s.courseId);
  // The running promotion's service is listed first; when it's free, its single session costs nothing.
  const link = promo ? promotionLink(promo) : null;
  const promotedId = link?.kind === "session" ? link.id : null;

  // Only what the page needs, with each price already in the visitor's currency.
  const list: BookingService[] = promotedFirst(services, promotedId).map((s) => ({
    id: s.id,
    slug: s.slug,
    title: s.title,
    summary: s.summary,
    category: s.category,
    lengthLabel: s.lengthLabel,
    inPerson: s.inPerson,
    online: s.online,
    promoted: s.id === promotedId,
    discount: s.id === promotedId ? promoDiscount(promo) : 0,
    options: s.options.map((o) => {
      const p = classPrice(o, currency);
      const free = Boolean(promo?.free && s.id === promotedId && freeOptionOf(s.options)?.id === o.id);
      // A discount promotion: every option of the promoted service costs less (the same sum the payment uses).
      const pay = s.id === promotedId ? discounted(p.amount, promoDiscount(promo)) : p.amount;
      return { id: o.id, title: o.title, sessions: o.sessions, note: o.note, mode: o.mode, price: pay, was: pay < p.amount ? p.amount : undefined, currency: p.currency, free, recorded: o.recorded, selfPacedHref: o.recorded ? selfPacedHref(o) : undefined };
    }),
  }));
  const sessions = Number(sp.sessions);

  return (
    <div className="min-h-screen bg-gradient-to-b from-sage-50 to-white">
      <div className="container mx-auto max-w-7xl px-4 py-10 md:py-14">
        <div className="mb-8 space-y-3 text-center">
          {privateClass ? (
            <>
              <h1 className="font-serif text-4xl text-stone-800 md:text-5xl">Book your private class</h1>
              <p className="mx-auto max-w-2xl text-stone-600">
                {privateClass.course ? `${privateClass.course.title}, one-to-one with Rangika online. ` : ""}Pick the time for your first class day and pay
                securely. You then book your other class days from your private space, where you&apos;ll also find your class material.
              </p>
            </>
          ) : (
            <>
              <h1 className="font-serif text-4xl text-stone-800 md:text-5xl">Book a Session</h1>
              <p className="mx-auto max-w-2xl text-stone-600">
                Choose your session, pick a time that suits you and pay securely. You&apos;ll receive your own private space where Rangika adds your session notes,
                exercises and material.
              </p>
            </>
          )}
          <div className="flex flex-wrap items-center justify-center gap-4">
            <CurrencySwitch current={currency} />
            <Link href="/hypnotherapy" className="text-sm text-sage-700 underline">
              Clinical Hypnotherapy
            </Link>
            <Link href="/reiki-healing" className="text-sm text-sage-700 underline">
              Reiki Energy Healing
            </Link>
          </div>
        </div>
        {list.length === 0 ? (
          <p className="mx-auto max-w-xl rounded-2xl bg-white p-8 text-center text-stone-600 ring-1 ring-stone-200">
            Online booking isn&apos;t open right now. Please{" "}
            <Link href="/contact" className="text-sage-700 underline">
              contact Rangika
            </Link>{" "}
            to book.
          </p>
        ) : (
          <BookingFlow services={list} selfPacedAvailable={selfPacedCount > 0} initial={{ service: sp.service, sessions: Number.isFinite(sessions) ? sessions : undefined, mode: sp.mode }} />
        )}
      </div>
    </div>
  );
}
