"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Check, Clock, Users } from "lucide-react";
import { BuyPackage } from "@/components/learn/buy-package";
import { Step } from "@/components/booking/booking-flow";
import { useViewerTz } from "@/components/site/class-dates";
import { formatClassTime } from "@/lib/class-dates";
import type { PublicIntake } from "@/lib/class-intakes";
import { cn } from "@/lib/utils";

const PERTH = "Australia/Perth";
const zoneText = (tz: string) => (tz === PERTH ? "Perth time" : `your time (${tz.replace(/_/g, " ")})`);

/** "Sat 6 Feb – Sun 7 Feb" and "6:30 – 9:30 am" for a group, in the visitor's zone. */
function groupWhen(i: PublicIntake, tz: string) {
  const day = (iso: string) => new Date(iso).toLocaleDateString("en-AU", { timeZone: tz, weekday: "short", day: "numeric", month: "short" });
  const first = i.days[0];
  const last = i.days[i.days.length - 1];
  const range = i.days.length === 1 ? day(first.startsAt) : `${day(first.startsAt)} – ${day(last.startsAt)}`;
  const time = formatClassTime(first, tz).split(", ").pop() ?? "";
  return { range, time };
}

/** One class day as "Sat, 6 Feb" and "6:30 – 9:30 am", in the visitor's zone. */
function dayParts(d: { startsAt: string; endsAt: string }, tz: string) {
  const full = formatClassTime(d, tz); // "Sat, 6 Feb, 6:30 – 9:30 am"
  const cut = full.lastIndexOf(", ");
  return { date: full.slice(0, cut), time: full.slice(cut + 2) };
}

const placesText = (i: PublicIntake) =>
  i.full ? "Fully booked" : i.placesLeft === null ? "Places available" : `${i.placesLeft} place${i.placesLeft === 1 ? "" : "s"} left`;

/**
 * The open groups on a training page's sidebar: the visitor selects one, then "Join group class" opens the
 * enroll page with it chosen. The first group with places is selected to start with.
 */
export function GroupIntakeList({ intakes, enrollHref }: { intakes: PublicIntake[]; enrollHref: string }) {
  const tz = useViewerTz();
  const [chosen, setChosen] = useState<string | null>(intakes.find((i) => !i.full)?.id ?? null);
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <p className="text-sm font-medium text-stone-800">Choose your group</p>
        <div className="space-y-2" role="radiogroup" aria-label="Choose your group">
          {intakes.map((i) => {
            const on = i.id === chosen;
            return (
              <button
                suppressHydrationWarning
                key={i.id}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={i.full}
                onClick={() => setChosen(i.id)}
                className={cn(
                  "w-full space-y-2.5 rounded-xl p-3.5 text-left ring-1 transition",
                  i.full ? "cursor-not-allowed bg-stone-50 opacity-70 ring-stone-200" : on ? "bg-sage-50 ring-2 ring-sage-500" : "bg-white ring-stone-200 hover:ring-sage-300",
                )}
              >
                {/* Name, and the selected tick */}
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block font-medium text-stone-800">{i.note || "Group class"}</span>
                    <span className="block text-xs text-stone-500">
                      {i.days.length} class day{i.days.length === 1 ? "" : "s"}
                    </span>
                  </span>
                  {on ? (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sage-600 text-white">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <span className={cn("h-5 w-5 shrink-0 rounded-full ring-1", i.full ? "ring-stone-200" : "ring-stone-300")} />
                  )}
                </span>
                {/* Each class day with its time */}
                <span className="block divide-y divide-stone-100 rounded-lg bg-white/70 ring-1 ring-stone-100">
                  {i.days.map((d) => {
                    const x = dayParts(d, tz);
                    return (
                      <span key={d.startsAt} className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs" suppressHydrationWarning>
                        <span className={cn("flex items-center gap-1.5 font-medium", i.full ? "text-stone-400 line-through" : "text-stone-700")}>
                          <CalendarDays className="h-3.5 w-3.5 text-sage-600" /> {x.date}
                        </span>
                        <span className={cn("flex items-center gap-1 whitespace-nowrap", i.full ? "text-stone-400" : "text-stone-600")}>
                          <Clock className="h-3.5 w-3.5 text-sage-600" /> {x.time}
                        </span>
                      </span>
                    );
                  })}
                </span>
                {/* Places */}
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                    i.full ? "bg-amber-100 text-amber-800" : "bg-sage-100 text-sage-800",
                  )}
                >
                  <Users className="h-3.5 w-3.5" /> {placesText(i)}
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-stone-500" suppressHydrationWarning>
          Times in {zoneText(tz)}.
        </p>
      </div>
      {chosen ? (
        <Link
          href={`${enrollHref}?intake=${chosen}`}
          className="flex items-center justify-center gap-2 rounded-md bg-sage-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-sage-700"
        >
          Join group class <ArrowRight className="h-4 w-4" />
        </Link>
      ) : (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">All upcoming groups are fully booked. Send an enquiry to hear about the next dates.</p>
      )}
    </div>
  );
}

type BuyProps = { packageId: string; title: string; priceLabel: string; currency: "aud" | "aed"; prerequisite: string | null; free: boolean };

/**
 * Enrolling in a group class, laid out like booking a session: 1. the group (its days and places),
 * 2. your details and payment, with "Your enrollment" alongside.
 */
export function GroupEnrollFlow({
  intakes,
  initial,
  format,
  enquiryHref,
  ...buy
}: { intakes: PublicIntake[]; initial: string | null; format: string | null; enquiryHref: string } & BuyProps) {
  const tz = useViewerTz();
  const open = intakes.filter((i) => !i.full);
  const [chosen, setChosen] = useState<string | null>(open.find((i) => i.id === initial)?.id ?? (open.length === 1 ? open[0].id : null));
  const pick = open.find((i) => i.id === chosen) ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="min-w-0 space-y-6">
        <Step n={1} title="Choose your group" done={Boolean(pick)}>
          {open.length === 0 ? (
            <div className="space-y-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
              <p className="font-medium">All upcoming groups are fully booked.</p>
              <Link href={enquiryHref} className="font-medium underline">
                Ask Rangika about the next dates
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Class dates">
              {intakes.map((i) => {
                const on = i.id === chosen;
                return (
                  <button
                    suppressHydrationWarning
                    key={i.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={i.full}
                    onClick={() => setChosen(i.id)}
                    className={cn(
                      "space-y-2 rounded-xl p-4 text-left text-sm ring-1 transition",
                      i.full ? "cursor-not-allowed bg-stone-50 text-stone-400 ring-stone-200" : on ? "bg-sage-50 ring-2 ring-sage-500" : "bg-white ring-stone-200 hover:ring-sage-300",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-medium text-stone-800">{i.note || `${i.days.length} class days`}</span>
                      {on ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sage-600 text-white">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      ) : (
                        <span className="h-5 w-5 rounded-full ring-1 ring-stone-300" />
                      )}
                    </span>
                    <span className="block space-y-0.5">
                      {i.days.map((d) => (
                        <span key={d.startsAt} className={cn("block", i.full ? "line-through" : "text-stone-700")} suppressHydrationWarning>
                          {formatClassTime(d, tz)}
                        </span>
                      ))}
                    </span>
                    <span className={cn("flex items-center gap-1.5 text-xs", i.full ? "font-medium text-amber-700" : "text-sage-700")}>
                      <Users className="h-3.5 w-3.5" /> {placesText(i)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <p className="text-xs text-stone-500" suppressHydrationWarning>
            Times shown in {zoneText(tz)}.
          </p>
        </Step>

        {pick && (
          <Step n={2} title={buy.free ? "Your details" : "Your details and payment"}>
            <BuyPackage key={pick.id} kind="course" intakeId={pick.id} {...buy} />
          </Step>
        )}
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="space-y-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
          <p className="font-serif text-lg text-stone-800">Your enrollment</p>
          <ul className="space-y-2 text-sm text-stone-700">
            <li className="font-medium text-stone-800">{buy.title}</li>
            <li className="flex items-center gap-2">
              <Users className="h-4 w-4 text-sage-600" /> Group class
            </li>
            {format && (
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-sage-600" /> {format}
              </li>
            )}
            {pick && (
              <li className="flex items-start gap-2" suppressHydrationWarning>
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" />
                <span>
                  {pick.note && <span className="block">{pick.note}</span>}
                  {groupWhen(pick, tz).range}, {groupWhen(pick, tz).time}
                </span>
              </li>
            )}
            <li className="border-t border-stone-100 pt-2 text-base font-semibold text-stone-800">{buy.free ? "Free" : buy.priceLabel}</li>
          </ul>
          <p className="text-xs text-stone-500">
            Not sure which group suits you?{" "}
            <Link href={enquiryHref} className="text-sage-700 underline">
              Send us an enquiry
            </Link>
            .
          </p>
        </div>
      </aside>
    </div>
  );
}
