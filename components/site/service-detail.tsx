import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarCheck, Clock, Globe, Headphones, MapPin, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { selfPacedHref, SELF_PACED_PAGE, type ServiceWithOptions } from "@/lib/session-catalog";
import { classPrice, formatPrice, type Currency } from "@/lib/currency";
import { coverUrl } from "@/lib/covers";
import { CATEGORY, bookingHref, inPersonEnquiryHref, serviceEnquiryHref } from "@/lib/site-routes";
import { InPersonEnquiry } from "@/components/booking/in-person-enquiry";
import { CurrencySwitch } from "@/components/site/currency-switch";
import { RichText } from "@/components/site/rich-text";
import { PromoNote } from "@/components/site/promo-note";
import { discounted, freeOptionOf, promoDiscount, promotionLink, type getActivePromotion } from "@/lib/promotions";
import { WasPrice } from "@/components/site/offer-badge";
import { CARD_SIZES, CoverImage } from "@/components/site/cover-image";

type Promo = Awaited<ReturnType<typeof getActivePromotion>>;
type Option = ServiceWithOptions["options"][number];

/**
 * The session counts a tab heading names: "3-Session Journey — …" → [3], "Live Online Journey — 3 or 5-Session …"
 * → [3, 5]. A step tab like "Session 1 — …" names none.
 */
function sessionCounts(heading: string): number[] {
  const out = new Set<number>();
  for (const m of heading.matchAll(/(\d{1,2})((?:\s*(?:,|or|and|&|\/)\s*\d{1,2})*)\s*-?\s*sessions?\b/gi)) {
    out.add(Number(m[1]));
    for (const n of m[2].matchAll(/\d{1,2}/g)) out.add(Number(n[0]));
  }
  return [...out];
}

/**
 * One service's page (a Clinical Hypnotherapy area, Reiki, or an animal service): Rangika's page text on the left,
 * the packages with prices and booking buttons on the right ("Choose your support"), and an enquiry button.
 */
export function ServiceDetail({ s, currency, promo }: { s: ServiceWithOptions; currency: Currency; promo: Promo }) {
  const cat = CATEGORY[s.category];
  // The running promotion is about this service; when free, its single session costs nothing.
  const promoLink = promo ? promotionLink(promo) : null;
  const promoted = Boolean(promo && promoLink?.kind === "session" && promoLink.id === s.id);
  const freeId = promoted && promo?.free && !s.enquiryOnly ? freeOptionOf(s.options)?.id : null;
  // Or a discount on every price of this service.
  const pct = promoted && !s.enquiryOnly ? promoDiscount(promo) : 0;
  const cover = coverUrl("session", s);
  const single = s.options.find((o) => o.sessions === 1 && !o.mode);
  // Hypnotherapy: the Free Consultation; corporate, Reiki and Animal Reiki: the General Enquiry.
  const enquiry = serviceEnquiryHref(s);
  // An option's price as the visitor sees it (their currency, any promotion), and its booking button text.
  const priceOf = (o: Option) => {
    const usual = classPrice(o, currency);
    return { ...usual, amount: discounted(usual.amount, pct) };
  };
  const bookLabel = (o: Option) => (o.id === freeId ? "Book your free session" : `Book ${o.sessions > 1 ? o.title.toLowerCase() : "this session"}`);

  /**
   * Buttons at the bottom of a format tab in the page text, so people can book the way they've just read about:
   * "Live Online Journey — 3 or 5-Session …" books those prices; "Self-Paced Journey — …" opens the recorded
   * version (its linked Self-Paced Healing Journey, or that page). Journey-length tabs ("3-Session Journey"),
   * steps, sessions of a journey and reasons get nothing.
   */
  const tabAction = (heading: string) => {
    if (s.enquiryOnly || s.options.length === 0) return null;
    const counts = sessionCounts(heading);
    const named = (list: Option[]) => (counts.length ? list.filter((o) => counts.includes(o.sessions)) : list);

    if (/self[\s-]?paced|recorded/i.test(heading)) {
      const recorded = named(s.options.filter((o) => o.recorded));
      if (recorded.length === 0) return null;
      // One button per place it goes (unlinked ones all go to the Self-Paced Healing Journeys page).
      const links = new Map<string, Option[]>();
      for (const o of recorded) links.set(selfPacedHref(o), [...(links.get(selfPacedHref(o)) ?? []), o]);
      return (
        <TabButtons>
          {[...links].map(([href, opts]) => (
            <Button key={href} asChild variant="outline" className="border-sage-300 bg-white text-sage-800 hover:bg-sage-50">
              <Link href={href}>
                <Headphones className="mr-2 h-4 w-4" aria-hidden />
                {href === SELF_PACED_PAGE
                  ? "Explore Self-Paced Healing Journeys"
                  : links.size > 1
                    ? `Start the ${opts.map((o) => o.sessions).join(" or ")}-session self-paced journey`
                    : "Start the self-paced journey"}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
              </Link>
            </Button>
          ))}
        </TabButtons>
      );
    }

    // Only the format tab "Live Online Journey — …" gets booking buttons (the prices it names, or all of them).
    // Journey-length tabs ("3-Session Journey — …") don't: Rangika wants people to read on before booking,
    // and the "Choose your support" box always has the buttons.
    if (!/\blive\b|\bonline\b/i.test(heading)) return null;
    const live = named(s.options);
    if (live.length === 0) return null;
    return (
      <TabButtons hint={live.some((o) => o.sessions > 1) ? "Begin your journey by booking your first live session online. Together, we'll arrange your remaining sessions around your availability, personal needs and progress." : undefined}>
        {live.map((o) => {
          const p = priceOf(o);
          return (
            <Button key={o.id} asChild className="bg-sage-600 text-white hover:bg-sage-700">
              <Link href={bookingHref(s.slug, { sessions: o.sessions, mode: o.mode })}>
                <CalendarCheck className="mr-2 h-4 w-4" aria-hidden />
                {bookLabel(o)}
                <span className="ml-2 font-normal text-sage-100">· {o.id === freeId ? "Free" : formatPrice(p.amount, p.currency)}</span>
              </Link>
            </Button>
          );
        })}
      </TabButtons>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-sage-50 to-white">
      <div className="container mx-auto max-w-7xl px-4 py-10 md:py-14">
        <Link href={cat.href} className="inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800">
          <ArrowLeft className="h-4 w-4" /> {cat.label}
        </Link>

        {/* Wide screens: title and page text on the left, the booking box beside them from the top (it stays in view).
            Phones: title, then the booking box, then the page text. */}
        <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_26rem] xl:grid-cols-[minmax(0,1fr)_30rem] xl:gap-x-14">
        <header className="min-w-0 space-y-3 lg:col-start-1 lg:row-start-1">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-700">{cat.label}</p>
          <h1 className="font-serif text-4xl leading-tight text-stone-800 md:text-5xl">{s.title}</h1>
          {s.tagline && <p className="font-serif text-xl italic text-sage-700">{s.tagline}</p>}
          {s.summary && <p className="max-w-3xl text-lg text-stone-600">{s.summary}</p>}
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm text-stone-600">
            {s.lengthLabel && (
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-sage-600" /> {s.lengthLabel}
              </span>
            )}
            {s.inPerson && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-sage-600" /> In person in Perth (by enquiry)
              </span>
            )}
            {s.online && (
              <span className="flex items-center gap-1.5">
                <Globe className="h-4 w-4 text-sage-600" /> {s.inPerson ? "Live online / distance" : "Remote / online"}
              </span>
            )}
          </div>
        </header>

          <aside id="packages" className="scroll-mt-28 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
            <div className="space-y-4 rounded-2xl bg-white p-6 shadow-md ring-1 ring-stone-200 lg:p-7">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-xl text-stone-800">{s.enquiryOnly ? "Enquire" : "Choose your support"}</h2>
                {s.options.length > 0 && <CurrencySwitch current={currency} />}
              </div>
              {promoted && promo && <PromoNote promo={promo} freeText="Book a single session free of charge while the promotion runs (one per person). No card needed." />}
              {s.options.length > 0 && (
                <ul className="space-y-3">
                  {s.options.map((o) => {
                    const usual = classPrice(o, currency);
                    const p = priceOf(o);
                    const isFree = o.id === freeId;
                    return (
                      <li key={o.id} className="space-y-2 rounded-xl p-3 ring-1 ring-stone-200">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-medium text-stone-800">{o.title}</span>
                          {isFree ? (
                            <span className="flex items-baseline gap-1.5 font-semibold text-amber-700">
                              Free <span className="text-xs font-normal text-stone-400 line-through">{formatPrice(p.amount, p.currency)}</span>
                            </span>
                          ) : p.amount < usual.amount ? (
                            <span className="flex shrink-0 items-baseline gap-1.5 font-semibold text-amber-700">
                              {formatPrice(p.amount, p.currency)} <WasPrice className="text-xs">{formatPrice(usual.amount, usual.currency)}</WasPrice>
                            </span>
                          ) : (
                            <span className="shrink-0 font-semibold text-stone-800">{formatPrice(p.amount, p.currency)}</span>
                          )}
                        </div>
                        {o.sessions > 1 && !s.enquiryOnly && single && classPrice(single, currency).amount * o.sessions > usual.amount && (
                          <p className="text-xs text-sage-700">
                            Save{" "}
                            {formatPrice(discounted(classPrice(single, currency).amount, pct) * o.sessions - p.amount, p.currency)}
                          </p>
                        )}
                        {o.note && <p className="text-xs text-stone-500">{o.note}</p>}
                        {!s.enquiryOnly && (
                          <div className="space-y-2 pt-1">
                            <Button asChild size="sm" className="w-full bg-sage-600 text-white hover:bg-sage-700">
                              <Link href={bookingHref(s.slug, { sessions: o.sessions, mode: o.mode })}>
                                {bookLabel(o)}
                              </Link>
                            </Button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              <Button asChild variant={s.enquiryOnly ? "default" : "outline"} className={s.enquiryOnly ? "w-full bg-sage-600 text-white hover:bg-sage-700" : "w-full border-sage-300 text-sage-800 hover:bg-sage-50"}>
                <Link href={enquiry}>
                  <MessageCircle className="mr-2 h-4 w-4" /> {s.enquiryOnly ? "Send an enquiry" : "Need more clarity? Send us an enquiry"}
                </Link>
              </Button>
              {!s.enquiryOnly && s.options.length > 0 && (
                <p className="text-xs leading-relaxed text-stone-500">
                  {s.options.some((o) => o.sessions > 1) && "Begin your journey by booking your first live session online. Together, we'll arrange your remaining sessions around your availability, personal needs and progress. "}
                  Not sure what&apos;s right for you? Ask for a free 15-minute consultation.
                </p>
              )}
              {s.inPerson && !s.enquiryOnly && <InPersonEnquiry href={inPersonEnquiryHref(s)} />}
            </div>
          </aside>

          <div className="min-w-0 space-y-8 lg:col-start-1 lg:row-start-2">
            {cover && (
              <CoverImage src={cover} priority sizes="(min-width: 1024px) 800px, 100vw" className="h-56 w-full rounded-2xl object-cover sm:h-72 lg:h-80" />
            )}
            {s.body ? (
              <RichText text={s.body} fold tabAction={tabAction} />
            ) : (
              // No page text yet: the older short fields (About + one point per line).
              <RichText
                text={[s.details ?? "", ...(s.highlights ? ["## How it can help", ...s.highlights.split("\n").filter((l) => l.trim()).map((l) => `- ${l.trim()}`)] : [])].join("\n\n")}
              />
            )}
            {/* Booking buttons: in the box on the right ("Choose your support"), and under each journey's tab in the page text. */}
          </div>

        </div>
      </div>
    </div>
  );
}

/** The row of buttons at the bottom of a tab in the page text. */
function TabButtons({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="mt-2 space-y-2 border-t border-stone-100 pt-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">{children}</div>
      {hint && <p className="text-xs text-stone-500">{hint}</p>}
    </div>
  );
}
