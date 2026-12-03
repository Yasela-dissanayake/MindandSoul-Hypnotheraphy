"use client";

import { Bell, CalendarDays, CheckCircle2, Clock, Users, Video } from "lucide-react";
import { useViewerTz } from "@/components/site/class-dates";
import { formatClassTime } from "@/lib/class-dates";
import { cn } from "@/lib/utils";

const PERTH = "Australia/Perth";
const DAY = 24 * 60 * 60 * 1000;

/** "Sat, 6 Feb 2027" and "6:30 – 9:30 am" for one class day in the given zone. */
function parts(d: { startsAt: string; endsAt: string }, tz: string) {
  const full = formatClassTime(d, tz);
  const cut = full.lastIndexOf(", ");
  return { date: full.slice(0, cut), time: full.slice(cut + 2) };
}

/** "Today", "Tomorrow", "In 5 days"… as the student sees it. */
function howSoon(startsAt: string, endsAt: string, tz: string) {
  const now = Date.now();
  const s = new Date(startsAt).getTime();
  if (s <= now && new Date(endsAt).getTime() > now) return "On now";
  const day = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: tz });
  if (day(s) === day(now)) return "Today";
  if (day(s) === day(now + DAY)) return "Tomorrow";
  const days = Math.round((new Date(day(s)).getTime() - new Date(day(now)).getTime()) / DAY);
  return days < 14 ? `In ${days} days` : days < 60 ? `In ${Math.round(days / 7)} weeks` : `In ${Math.round(days / 30)} months`;
}

/**
 * A student's group class in their portal: the next class day (with the Zoom button), then every class day,
 * in their own time zone. Days that have passed are ticked off.
 */
export function GroupClassPanel({
  name,
  zoomUrl,
  days,
}: {
  name: string | null;
  zoomUrl: string | null;
  /** All the group's days, soonest first (ISO strings). */
  days: { startsAt: string; endsAt: string }[];
}) {
  const tz = useViewerTz();
  const now = Date.now();
  const nextIndex = days.findIndex((d) => new Date(d.endsAt).getTime() > now);
  const next = nextIndex >= 0 ? days[nextIndex] : null;
  const zone = tz === PERTH ? "Perth time" : `your time (${tz.replace(/_/g, " ")})`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-2 text-sm font-medium text-stone-800">
          <Users className="h-4 w-4 text-sage-600" /> Your group class
        </span>
        {name && <span className="rounded-full bg-sage-100 px-2.5 py-0.5 text-xs font-medium text-sage-800">{name}</span>}
      </div>

      {/* The next class day */}
      {next ? (
        <div className="flex flex-col gap-4 rounded-xl bg-sage-700 p-5 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1" suppressHydrationWarning>
            <p className="text-xs font-medium uppercase tracking-wide text-sage-100">
              Next class · day {nextIndex + 1} of {days.length}
            </p>
            <p className="font-serif text-2xl">{parts(next, tz).date}</p>
            <p className="flex items-center gap-1.5 text-sm text-sage-50">
              <Clock className="h-4 w-4" /> {parts(next, tz).time}
              <span className="ml-1 rounded-full bg-white/15 px-2 py-0.5 text-xs font-medium">{howSoon(next.startsAt, next.endsAt, tz)}</span>
            </p>
          </div>
          {zoomUrl ? (
            <a
              href={zoomUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-sage-800 shadow-sm transition hover:bg-sage-50"
            >
              <Video className="h-4 w-4" /> Join on Zoom
            </a>
          ) : (
            <p className="max-w-[14rem] rounded-lg bg-white/10 px-3 py-2 text-sm text-sage-50">Rangika will add the class link here before the class.</p>
          )}
        </div>
      ) : (
        <p className="flex items-center gap-2 rounded-xl bg-stone-50 p-4 text-sm text-stone-600 ring-1 ring-stone-200">
          <CheckCircle2 className="h-4 w-4 text-sage-600" /> All your class days have taken place.
        </p>
      )}

      {/* Every class day */}
      <div className="space-y-2">
        <p className="flex items-center gap-2 text-sm font-medium text-stone-800">
          <CalendarDays className="h-4 w-4 text-sage-600" /> Class days
        </p>
        <ul className="divide-y divide-stone-100 rounded-xl ring-1 ring-stone-200">
          {days.map((d, i) => {
            const done = new Date(d.endsAt).getTime() <= now;
            const mine = parts(d, tz);
            return (
              <li key={d.startsAt} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm", i === nextIndex && "bg-sage-50/70")} suppressHydrationWarning>
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium",
                    done ? "bg-stone-100 text-stone-400" : "bg-sage-100 text-sage-800",
                  )}
                >
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block font-medium", done ? "text-stone-400" : "text-stone-800")}>{mine.date}</span>
                  {tz !== PERTH && !done && <span className="block text-xs text-stone-500">Perth: {formatClassTime(d, PERTH)}</span>}
                </span>
                <span className={cn("flex items-center gap-1.5 whitespace-nowrap", done ? "text-stone-400" : "text-stone-600")}>
                  <Clock className="h-3.5 w-3.5" /> {mine.time}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="flex items-start gap-1.5 text-xs text-stone-500" suppressHydrationWarning>
          <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Times in {zone}. You&apos;ll get a reminder the day before and 30 minutes before each class.
        </p>
      </div>
    </div>
  );
}

/**
 * The next group class day as one strip (on the portal's Today page): date and time in the student's zone,
 * how soon it is, and the Zoom button. Nothing when all the days have passed.
 */
export function NextClassStrip({ zoomUrl, days }: { zoomUrl: string | null; days: { startsAt: string; endsAt: string }[] }) {
  const tz = useViewerTz();
  const now = Date.now();
  const i = days.findIndex((d) => new Date(d.endsAt).getTime() > now);
  if (i < 0) return null;
  const next = days[i];
  const p = parts(next, tz);
  const soon = howSoon(next.startsAt, next.endsAt, tz);
  const live = soon === "On now" || soon === "Today";
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl p-3 sm:flex-row sm:items-center sm:justify-between",
        live ? "bg-sage-700 text-white" : "bg-sage-50 ring-1 ring-sage-200",
      )}
      suppressHydrationWarning
    >
      <div className="flex items-center gap-3">
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", live ? "bg-white/15" : "bg-white text-sage-600 ring-1 ring-sage-200")}>
          <CalendarDays className="h-5 w-5" />
        </span>
        <div className="text-sm">
          <p className={cn("text-xs font-medium uppercase tracking-wide", live ? "text-sage-100" : "text-sage-700")}>
            Next class{days.length > 1 ? ` · day ${i + 1} of ${days.length}` : ""}
          </p>
          <p className={cn("font-medium", live ? "text-white" : "text-stone-800")}>
            {p.date} · {p.time}
            <span className={cn("ml-2 inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium", live ? "bg-white/20" : "bg-white text-sage-800 ring-1 ring-sage-200")}>{soon}</span>
          </p>
          <p className={cn("text-xs", live ? "text-sage-100" : "text-stone-500")}>{tz === PERTH ? "Perth time" : `Your time (${tz.replace(/_/g, " ")})`}</p>
        </div>
      </div>
      {zoomUrl ? (
        <a
          href={zoomUrl}
          target="_blank"
          rel="noreferrer"
          className={cn(
            "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition",
            live ? "bg-white text-sage-800 hover:bg-sage-50" : "bg-sage-600 text-white hover:bg-sage-700",
          )}
        >
          <Video className="h-4 w-4" /> Join on Zoom
        </a>
      ) : (
        <p className={cn("text-xs", live ? "text-sage-100" : "text-stone-500")}>The class link will appear here before the class.</p>
      )}
    </div>
  );
}
