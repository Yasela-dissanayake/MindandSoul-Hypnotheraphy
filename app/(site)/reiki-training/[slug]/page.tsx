import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, Award, BadgeCheck, BookOpen, CalendarDays, CheckCircle, Clock, HeartHandshake, Info, Layers, MessageCircle, MonitorPlay } from "lucide-react";
import { db } from "@/lib/db";
import { onSaleWhere } from "@/lib/course-sales";
import { coverUrl } from "@/lib/covers";
import { classPrice, formatPrice, viewerCurrency } from "@/lib/currency";
import { bundleSaving, highlightLines } from "@/lib/class-display";
import { CurrencySwitch } from "@/components/site/currency-switch";
import { discounted, freeOptionOf, getActivePromotion, promoDiscount, promotionLink } from "@/lib/promotions";
import { PromoNote } from "@/components/site/promo-note";
import { RichText } from "@/components/site/rich-text";
import { TRACK, classHref, enquiryHref } from "@/lib/site-routes";
import { CARD_SIZES, CoverImage } from "@/components/site/cover-image";
import { openIntakes } from "@/lib/class-intakes";
import { GroupIntakeList } from "@/components/site/group-intakes";
import { LearnOptions, type LearnWay } from "@/components/site/learn-options";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  return db.course.findFirst({
    where: { ...onSaleWhere, slug },
    include: {
      // Private 1-to-1 classes (booked like a session package) and the self-paced study pack.
      privateService: { select: { slug: true, minutes: true, options: { orderBy: { order: "asc" }, take: 1, select: { sessions: true, price: true, priceAed: true } } } },
      studyPack: { select: { slug: true, title: true, summary: true, price: true, priceAed: true, published: true, archived: true } },
      includes: {
        orderBy: { order: "asc" },
        select: { id: true, title: true, summary: true, slug: true, published: true, archived: true, price: true, priceAed: true, dates: { orderBy: { startsAt: "asc" } } },
      },
    },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await load((await params).slug);
  return c ? { title: `${c.title} · Reiki Training · Mind & Soul Works`, description: c.summary ?? undefined } : { title: "Class not found" };
}

export default async function ClassPage({ params }: { params: Promise<{ slug: string }> }) {
  const [c, currency, promo] = await Promise.all([params.then((p) => load(p.slug)), viewerCurrency(), getActivePromotion()]);
  if (!c) notFound();
  // Group intakes people choose from (places counted per group).
  const intakes = await openIntakes(c.id);
  const hasIntakes = intakes.length > 0;
  const about = c.details || c.description;
  const usual = classPrice(c, currency);
  // The running promotion may take some off (the same sum the payment uses).
  const pct = promo && promotionLink(promo)?.kind === "class" && promotionLink(promo)?.id === c.id ? promoDiscount(promo) : 0;
  const price = { ...usual, amount: discounted(usual.amount, pct) };
  const priceLabel = formatPrice(price.amount, price.currency);
  const saving = bundleSaving(c, currency);
  const highlights = highlightLines(c.highlights);
  const cover = coverUrl("course", c);
  const isBundle = c.includes.length > 0;
  // The running promotion is about this class (and may make it free).
  const promoLink = promo ? promotionLink(promo) : null;
  const promoted = Boolean(promo && promoLink?.kind === "class" && promoLink.id === c.id);
  const free = promoted && Boolean(promo?.free);
  const enquiry = enquiryHref("Reiki Training", c.title);

  // Private classes: one package of class days on the session calendar.
  const privateOption = c.privateClasses ? c.privateService?.options[0] : undefined;
  const privatePrice = privateOption ? classPrice(privateOption, currency) : null;
  const privateHours = c.privateService?.minutes ? `${c.privateService.minutes / 60} hour${c.privateService.minutes === 60 ? "" : "s"}` : null;
  // The self-paced study pack, once Rangika has published it.
  const pack = c.studyPack?.published && !c.studyPack.archived ? c.studyPack : null;
  const packPrice = pack ? classPrice(pack, currency) : null;
  // Opens on the first way that can be booked now: private, then group, then the study pack.
  const initial: LearnWay = privateOption ? "private" : hasIntakes || !pack ? "group" : "selfpaced";

  const groupPanel = (
    <div className="space-y-4">
      {promoted && promo && <PromoNote promo={promo} freeText="Join this class free of charge while the promotion runs. No card needed." />}
      <div>
        {free ? (
          <p className="flex items-baseline gap-2 font-serif text-3xl text-amber-700">
            Free <span className="font-sans text-base text-stone-400 line-through">{priceLabel}</span>
          </p>
        ) : price.amount < usual.amount ? (
          <p className="flex items-baseline gap-2 font-serif text-3xl text-amber-700">
            {priceLabel} <span className="font-sans text-base text-stone-400 line-through">{formatPrice(usual.amount, usual.currency)}</span>
          </p>
        ) : (
          <p className="font-serif text-3xl text-stone-800">{priceLabel}</p>
        )}
        {saving && !free && !pct && <p className="text-sm font-medium text-sage-700">You save {formatPrice(saving, price.currency)}</p>}
        <p className="text-sm text-stone-500">Group class, live online</p>
      </div>
      {hasIntakes ? (
        <GroupIntakeList intakes={intakes} enrollHref={`${classHref(c)}/enroll`} />
      ) : (
        <div className="space-y-2 rounded-xl bg-sage-50 p-4 text-sm text-stone-700 ring-1 ring-sage-200">
          <p className="flex items-center gap-2 font-medium text-stone-800">
            <CalendarDays className="h-4 w-4 text-sage-600" /> The next group dates are coming soon
          </p>
          <p>
            {c.schedule || "Group classes run a few times a year."} Send an enquiry and Rangika will let you know the next dates
            {privateOption ? ", or book private classes now" : ""}.
          </p>
          <Link href={enquiry} className="inline-block font-medium text-sage-800 underline">
            Ask about the next group
          </Link>
        </div>
      )}
    </div>
  );

  const privatePanel =
    privateOption && privatePrice && c.privateService ? (
      <div className="space-y-4">
        <div>
          <p className="font-serif text-3xl text-stone-800">{formatPrice(privatePrice.amount, privatePrice.currency)}</p>
          <p className="text-sm text-stone-500">Private class, one-to-one with Rangika online</p>
        </div>
        <p className="flex items-start gap-2 text-sm text-stone-600">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" />
          {privateOption.sessions} class day{privateOption.sessions === 1 ? "" : "s"}
          {privateHours ? ` of ${privateHours}` : ""}, on days that suit you
        </p>
        {c.prerequisite && <p className="text-xs text-stone-500">For students who have completed {c.prerequisite}.</p>}
        <Link
          href={`/booking?service=${encodeURIComponent(c.privateService.slug)}&mode=online`}
          className="flex items-center justify-center gap-2 rounded-md bg-sage-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-sage-700"
        >
          Book a private class <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    ) : (
      <div className="space-y-2 rounded-xl bg-sage-50 p-4 text-sm text-stone-700 ring-1 ring-sage-200">
        <p className="font-medium text-stone-800">Private classes on request</p>
        <p>Prefer to learn one-to-one, at times that suit you? Send an enquiry and Rangika will arrange it with you.</p>
        <Link href={enquiry} className="inline-block font-medium text-sage-800 underline">
          Ask about private classes
        </Link>
      </div>
    );

  const selfPacedPanel =
    pack && packPrice ? (
      <div className="space-y-4">
        <div>
          <p className="font-serif text-3xl text-stone-800">{formatPrice(packPrice.amount, packPrice.currency)}</p>
          <p className="text-sm text-stone-500">Self-paced study pack</p>
        </div>
        <p className="text-sm text-stone-700">
          <span className="font-medium text-stone-800">{pack.title}</span>
          {pack.summary ? `: ${pack.summary}` : ""}
        </p>
        <p className="text-sm text-stone-600">Start straight away and learn at your own pace, with no need to wait for the next class.</p>
        <Link
          href={`/self-paced-healing-journeys/${pack.slug}`}
          className="flex items-center justify-center gap-2 rounded-md bg-sage-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-sage-700"
        >
          See the study pack <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    ) : (
      <div className="space-y-2 rounded-xl bg-sage-50 p-4 text-sm text-stone-700 ring-1 ring-sage-200">
        <p className="font-medium text-stone-800">Coming soon</p>
        <p>A self-paced study pack for this training, with videos and manuals you can follow on your own, is being prepared.</p>
        <Link href="/self-paced-healing-journeys" className="inline-block font-medium text-sage-800 underline">
          See the Self-Paced Healing Journeys
        </Link>
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-b from-sage-50 to-white">
      <div className="container mx-auto max-w-7xl px-4 py-10 md:py-14">
        <Link href={TRACK[c.track].href} className="inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800">
          <ArrowLeft className="h-4 w-4" /> {TRACK[c.track].label}
        </Link>

        <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_26rem] xl:grid-cols-[1fr_28rem] xl:gap-12">
          <div className="min-w-0 space-y-8">
            {cover && (
              <CoverImage src={cover} priority sizes="(min-width: 1024px) 800px, 100vw" className="h-56 w-full rounded-2xl object-cover sm:h-80 lg:h-96" />
            )}
            <div className="space-y-3">
              {isBundle && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sage-100 px-2.5 py-1 text-xs font-medium text-sage-800">
                  <Layers className="h-3.5 w-3.5" /> Bundle
                </span>
              )}
              <h1 className="font-serif text-4xl text-stone-800">{c.title}</h1>
              {c.summary && <p className="text-lg text-stone-600">{c.summary}</p>}
            </div>

            {c.prerequisite && (
              <div className="flex gap-3 rounded-xl bg-sage-50 p-4 text-sm text-stone-700 ring-1 ring-sage-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sage-700" />
                <p>
                  <span className="font-medium text-stone-800">Before you join:</span> this class is for students who have completed {c.prerequisite}{" "}
                  (with Rangika or another Reiki teacher).
                </p>
              </div>
            )}

            {about && (
              <section className="space-y-2">
                <h2 className="font-serif text-2xl text-stone-800">About this training</h2>
                <RichText text={about} />
              </section>
            )}

            {isBundle && (
              <section className="space-y-3">
                <h2 className="font-serif text-2xl text-stone-800">Included in this bundle</h2>
                <ul className="divide-y divide-stone-100 rounded-2xl bg-white ring-1 ring-stone-200">
                  {c.includes.map((x) => {
                    const linkable = x.slug && x.published && !x.archived;
                    return (
                      <li key={x.id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                        <div className="flex gap-3">
                          <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" />
                          <div>
                            {linkable ? (
                              <Link href={classHref(x)} className="font-medium text-stone-800 hover:underline">
                                {x.title}
                              </Link>
                            ) : (
                              <p className="font-medium text-stone-800">{x.title}</p>
                            )}
                            {x.summary && <p className="text-stone-500">{x.summary}</p>}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <p className="text-sm text-stone-500">You&apos;ll be enrolled in each class above, with its own notes, material and certificate.</p>
              </section>
            )}

            {highlights.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-serif text-2xl text-stone-800">What you&apos;ll explore</h2>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {highlights.map((h) => (
                    <li key={h} className="flex gap-2 text-sm text-stone-700">
                      <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
              <CurrencySwitch current={currency} />
              <ul className="space-y-2 text-sm text-stone-600">
                {c.format && (
                  <li className="flex items-start gap-2">
                    <MonitorPlay className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" /> {c.format}
                  </li>
                )}
                <li className="flex items-center gap-2">
                  <BadgeCheck className="h-4 w-4 text-sage-600" /> IPHMA accredited training
                </li>
                <li className="flex items-start gap-2">
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" /> Tutorials and class recordings in your student portal
                </li>
                <li className="flex items-center gap-2">
                  <HeartHandshake className="h-4 w-4 text-sage-600" /> Practice sessions
                </li>
                <li className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-sage-600" /> WhatsApp support group
                </li>
                <li className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-sage-600" /> Certificate {isBundle ? "for each level" : "upon completion"}
                </li>
              </ul>
              <div className="border-t border-stone-100 pt-4">
                <LearnOptions
                  initial={initial}
                  ways={[
                    { key: "private", label: "Private 1-to-1", hint: "One-to-one with Rangika online, at times that suit you.", content: privatePanel },
                    { key: "group", label: "Group class", hint: "Live online with a small group, on set dates.", content: groupPanel },
                    {
                      key: "selfpaced",
                      label: "Self-paced",
                      hint: pack ? "A study pack you follow on your own, starting now." : "A self-paced study pack is coming soon.",
                      content: selfPacedPanel,
                    },
                  ]}
                />
              </div>
              <Link
                href={enquiry}
                className="flex items-center justify-center gap-2 rounded-md border border-sage-300 px-4 py-2 text-sm font-medium text-sage-800 transition hover:bg-sage-50"
              >
                <MessageCircle className="h-4 w-4" /> Need more clarity? Send us an enquiry
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
