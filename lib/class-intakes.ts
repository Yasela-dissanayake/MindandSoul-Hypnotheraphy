import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { formatClassTime, timeZoneName, type ClassTime } from "@/lib/class-dates";

// Class intakes: the scheduled runs of a Reiki Training class ("Level 1 · Sat 13 & Sun 14 Feb").
// Rangika adds them in admin; students choose one when they enroll; their days block her session calendar.

/** A place is held for someone part-way through paying, so two people can't both take the last one. */
const HOLD_MINUTES = 30;

export const intakeDatesInclude = { dates: { orderBy: { startsAt: "asc" } } } satisfies Prisma.ClassIntakeInclude;

type IntakeWithDates = Prisma.ClassIntakeGetPayload<{ include: typeof intakeDatesInclude }>;

/** An intake as the website shows it (all times as ISO moments; the browser shows them in the visitor's zone). */
export type PublicIntake = {
  id: string;
  note: string | null;
  days: ClassTime[];
  /** Places left; null = no limit. */
  placesLeft: number | null;
  full: boolean;
};

/**
 * Places taken in each intake: the students in the group (paid on the website or added by Rangika), plus
 * places held by payments still going through.
 * `exceptEmail`: someone trying again doesn't count their own unfinished attempt against themselves.
 */
export async function placesTaken(intakeIds: string[], exceptEmail?: string): Promise<Map<string, number>> {
  if (!intakeIds.length) return new Map();
  const [members, holding] = await Promise.all([
    // A bundle's students are enrolled in each of its classes: count each person once.
    db.enrollment.findMany({ where: { intakeId: { in: intakeIds } }, select: { intakeId: true, userId: true }, distinct: ["intakeId", "userId"] }),
    db.coursePurchase.findMany({
      where: {
        intakeId: { in: intakeIds },
        status: "PENDING",
        createdAt: { gt: new Date(Date.now() - HOLD_MINUTES * 60_000) },
        ...(exceptEmail ? { NOT: { email: exceptEmail } } : {}),
      },
      select: { intakeId: true },
    }),
  ]);
  const taken = new Map<string, number>();
  for (const r of [...members, ...holding]) taken.set(r.intakeId!, (taken.get(r.intakeId!) ?? 0) + 1);
  return taken;
}

/** The students in a group class (each person once, also for a bundle's group). */
export async function intakeMembers(intakeId: string) {
  const rows = await db.enrollment.findMany({
    where: { intakeId },
    distinct: ["userId"],
    orderBy: { startedAt: "asc" },
    select: { user: { select: { id: true, name: true, email: true } } },
  });
  return rows.map((r) => r.user);
}

/** "Weekend class · Sat 13 Feb – Sun 14 Feb 2027 (2 days)": how a group is named in emails and the portal. */
export function intakeLabel(i: { note: string | null; dates: { startsAt: Date }[] }) {
  return [i.note, intakeSummary(i)].filter(Boolean).join(" · ");
}

/** Intakes people can still choose: they have days, and the first day hasn't started yet. Soonest first. */
export async function openIntakes(courseId: string, now = new Date(), exceptEmail?: string): Promise<PublicIntake[]> {
  const intakes = await db.classIntake.findMany({ where: { courseId, dates: { some: {} } }, include: intakeDatesInclude });
  const upcoming = intakes.filter((i) => i.dates[0].startsAt > now).sort((a, b) => a.dates[0].startsAt.getTime() - b.dates[0].startsAt.getTime());
  const taken = await placesTaken(upcoming.map((i) => i.id), exceptEmail);
  return upcoming.map((i) => {
    const left = i.seats === null ? null : Math.max(0, i.seats - (taken.get(i.id) ?? 0));
    return {
      id: i.id,
      note: i.note,
      days: i.dates.map((d) => ({ startsAt: d.startsAt.toISOString(), endsAt: d.endsAt.toISOString() })),
      placesLeft: left,
      full: left !== null && left <= 0,
    };
  });
}

/** "Sat 13 Feb – Sun 14 Feb 2027" style summary line for lists and notifications (Perth time). */
export function intakeSummary(i: { dates: { startsAt: Date }[] }, tz = "Australia/Perth") {
  if (!i.dates.length) return "No days yet";
  const day = (d: Date) => d.toLocaleDateString("en-AU", { timeZone: tz, weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const first = day(i.dates[0].startsAt);
  const last = day(i.dates[i.dates.length - 1].startsAt);
  return i.dates.length === 1 ? first : `${first} – ${last} (${i.dates.length} days)`;
}

/** The days of an intake for an email, in the buyer's own time zone. */
export function intakeDaysForEmail(i: IntakeWithDates, tz: string) {
  return {
    zone: timeZoneName(tz),
    lines: i.dates.map((d) => formatClassTime({ startsAt: d.startsAt, endsAt: d.endsAt }, tz, { year: true })),
  };
}
