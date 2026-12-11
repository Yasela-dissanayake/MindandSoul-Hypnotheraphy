import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { onSaleWhere } from "@/lib/course-sales";
import { classPrice, formatPrice, viewerCurrency } from "@/lib/currency";
import { discounted, getActivePromotion, promoDiscount, promotionLink } from "@/lib/promotions";
import { classHref, enquiryHref } from "@/lib/site-routes";
import { openIntakes } from "@/lib/class-intakes";
import { CurrencySwitch } from "@/components/site/currency-switch";
import { PromoNote } from "@/components/site/promo-note";
import { GroupEnrollFlow } from "@/components/site/group-intakes";

export const dynamic = "force-dynamic";

const load = (slug: string) =>
  db.course.findFirst({ where: { ...onSaleWhere, slug }, select: { id: true, slug: true, title: true, format: true, prerequisite: true, price: true, priceAed: true } });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await load((await params).slug);
  return { title: c ? `Enroll: ${c.title} · Mind & Soul Works` : "Class not found", robots: { index: false } };
}

/** Enrolling in a group class: the same steps and layout as booking a session. /reiki-training/<slug>/enroll?intake=<id> */
export default async function EnrollPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ intake?: string }> }) {
  const [{ slug }, { intake }, currency, promo] = await Promise.all([params, searchParams, viewerCurrency(), getActivePromotion()]);
  const c = await load(slug);
  if (!c) notFound();
  const intakes = await openIntakes(c.id);
  // No group open right now: the training's page says when the next dates come.
  if (!intakes.length) redirect(classHref(c));

  const usual = classPrice(c, currency);
  const link = promo ? promotionLink(promo) : null;
  const promoted = Boolean(promo && link?.kind === "class" && link.id === c.id);
  const pct = promoted ? promoDiscount(promo) : 0;
  const price = { ...usual, amount: discounted(usual.amount, pct) };
  const free = promoted && Boolean(promo?.free);

  return (
    <div className="min-h-screen bg-gradient-to-b from-sage-50 to-white">
      <div className="container mx-auto max-w-7xl px-4 py-10 md:py-14">
        <Link href={classHref(c)} className="inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800">
          <ArrowLeft className="h-4 w-4" /> {c.title}
        </Link>
        <div className="mb-8 mt-4 space-y-3 text-center">
          <h1 className="font-serif text-4xl text-stone-800 md:text-5xl">Join a group class</h1>
          <p className="mx-auto max-w-2xl text-stone-600">
            {c.title}, live online with Rangika and a small group. Choose your group, then enter your details and pay securely. Your class days, the class link
            and your class material will be in your private space.
          </p>
          <div className="flex justify-center">
            <CurrencySwitch current={currency} />
          </div>
          {promoted && promo && (
            <div className="mx-auto max-w-xl text-left">
              <PromoNote promo={promo} freeText="Join this class free of charge while the promotion runs. No card needed." />
            </div>
          )}
        </div>
        <GroupEnrollFlow
          intakes={intakes}
          initial={intake ?? null}
          format={c.format}
          enquiryHref={enquiryHref("Reiki Training", c.title)}
          packageId={c.id}
          title={c.title}
          priceLabel={formatPrice(price.amount, price.currency)}
          currency={price.currency}
          prerequisite={c.prerequisite}
          free={free}
        />
      </div>
    </div>
  );
}
