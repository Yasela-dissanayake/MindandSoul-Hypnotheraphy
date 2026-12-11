import { db } from "@/lib/db";
import { formatClassTime, timeZoneName } from "@/lib/class-dates";
import { eventReminderEmail, sendMail } from "@/lib/mail";
import { notify } from "@/lib/notifications";

/**
 * Reminders before live classes and sessions, run by the scheduled job every few minutes:
 *
 * - the day before: sent when it's 20–24 hours away ("tomorrow" or "today", in the person's own time zone)
 * - 30 minutes before: sent when it's 0–35 minutes away
 *
 * Who: everyone in a group class (each class day), and everyone with a confirmed booking (sessions and
 * private class days). Each reminder is an email plus a note in their portal, and is sent once only
 * (an EventReminder row is claimed before sending, so two runs at once can't both send it).
 * Nothing is sent for something that has already started, and someone who booked in the last 6 hours
 * only gets the 30-minute reminder (their booking email has just told them).
 */

const PERTH = "Australia/Perth";
const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY_WINDOW = { from: 20 * HOUR, to: 24 * HOUR };
const SOON_WINDOW = { from: 0, to: 35 * MIN };
const KEEP_DAYS = 30;
const JUST_BOOKED = 6 * HOUR;

type Timing = "soon" | "today" | "tomorrow";

const validTz = (tz: string | null | undefined) => {
  if (!tz) return null;
  try {
    new Intl.DateTimeFormat("en-AU", { timeZone: tz });
    return tz;
  } catch {
    return null;
  }
};
const dayIn = (d: Date, tz: string) => d.toLocaleDateString("en-CA", { timeZone: tz });

/** "today" or "tomorrow" for the day-before reminder, as the person sees it. */
function dayWord(startsAt: Date, now: Date, tz: string): Timing {
  return dayIn(startsAt, tz) === dayIn(now, tz) ? "today" : "tomorrow";
}

/** Claims a reminder: true the first time for this key, false if it was already sent. */
async function claim(key: string) {
  try {
    await db.eventReminder.create({ data: { key } });
    return true;
  } catch (e) {
    // Already sent (the key exists). Anything else is a real problem: let it show in the logs.
    if ((e as { code?: string }).code === "P2002") return false;
    throw e;
  }
}

async function deliver(opts: {
  key: string;
  userId: string | null;
  email: string;
  name: string;
  what: string;
  startsAt: Date;
  endsAt: Date;
  tz: string;
  timing: Timing;
  inPerson: boolean;
  zoomUrl: string | null;
  portalPath: string;
}) {
  if (!(await claim(opts.key))) return 0;
  const when = `${formatClassTime({ startsAt: opts.startsAt, endsAt: opts.endsAt }, opts.tz)} (${timeZoneName(opts.tz)})`;
  const sent = await sendMail({
    to: opts.email,
    ...eventReminderEmail({ name: opts.name, what: opts.what, when, timing: opts.timing, inPerson: opts.inPerson, zoomUrl: opts.zoomUrl, portalPath: opts.portalPath }),
  });
  if (sent.ok) await db.eventReminder.update({ where: { key: opts.key }, data: { emailed: true } });
  else console.error("Reminder email failed:", opts.key);
  if (opts.userId) {
    await notify(opts.userId, {
      kind: "REMINDER",
      title: opts.timing === "soon" ? `Starts in 30 minutes: ${opts.what}` : `${opts.timing === "today" ? "Today" : "Tomorrow"}: ${opts.what}`,
      body: when,
      href: opts.portalPath,
    });
  }
  return 1;
}

/** Sends the reminders that are due now. Returns how many went out. */
export async function sendEventReminders(now = new Date()) {
  let sent = 0;
  for (const [kind, w] of [
    ["day", DAY_WINDOW],
    ["soon", SOON_WINDOW],
  ] as const) {
    const range = { gt: new Date(now.getTime() + w.from), lte: new Date(now.getTime() + w.to) };

    // Group class days: everyone in the group.
    const days = await db.classDate.findMany({
      where: { intakeId: { not: null }, startsAt: range, course: { archived: false } },
      select: {
        id: true,
        startsAt: true,
        endsAt: true,
        intakeId: true,
        course: { select: { title: true } },
        intake: { select: { zoomUrl: true, dates: { orderBy: { startsAt: "asc" }, select: { id: true } } } },
      },
    });
    for (const d of days) {
      if (!d.intake) continue;
      const members = await db.enrollment.findMany({
        where: { intakeId: d.intakeId, course: { archived: false }, user: { status: { not: "FINISHED" } } },
        distinct: ["userId"],
        select: { user: { select: { id: true, name: true, email: true, timezone: true } } },
      });
      const n = d.intake.dates.findIndex((x) => x.id === d.id) + 1;
      const total = d.intake.dates.length;
      const what = `${d.course.title} group class${total > 1 ? ` (day ${n} of ${total})` : ""}`;
      for (const { user: u } of members) {
        const tz = validTz(u.timezone) ?? PERTH;
        sent += await deliver({
          key: `${kind}:class:${d.id}:${u.id}`,
          userId: u.id,
          email: u.email,
          name: u.name || "there",
          what,
          startsAt: d.startsAt,
          endsAt: d.endsAt,
          tz,
          timing: kind === "soon" ? "soon" : dayWord(d.startsAt, now, tz),
          inPerson: false,
          zoomUrl: d.intake.zoomUrl,
          portalPath: "/portal/classes",
        });
      }
    }

    // Sessions and private class days: everyone with a confirmed live booking.
    const bookings = await db.booking.findMany({
      where: {
        status: "CONFIRMED",
        recorded: false,
        startsAt: range,
      },
      select: {
        id: true,
        startsAt: true,
        endsAt: true,
        mode: true,
        service: true,
        clientName: true,
        clientEmail: true,
        clientTimezone: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true, timezone: true, status: true } },
        plan: { select: { meetingLink: true, sessionService: { select: { courseId: true, course: { select: { title: true } } } } } },
      },
    });
    for (const b of bookings) {
      // Booked in the last few hours: their booking email has just told them; only the 30-minute one follows.
      if (kind === "day" && now.getTime() - b.createdAt.getTime() < JUST_BOOKED) continue;
      if (b.user?.status === "FINISHED") continue;
      const tz = validTz(b.user?.timezone) ?? validTz(b.clientTimezone) ?? PERTH;
      const course = b.plan?.sessionService?.course?.title;
      const what = course ? `private ${course} class` : `${b.service} session`;
      sent += await deliver({
        key: `${kind}:booking:${b.id}`,
        userId: b.user?.id ?? null,
        email: b.user?.email ?? b.clientEmail,
        name: b.user?.name || b.clientName || "there",
        what,
        startsAt: b.startsAt,
        endsAt: b.endsAt,
        tz,
        timing: kind === "soon" ? "soon" : dayWord(b.startsAt, now, tz),
        inPerson: b.mode === "IN_PERSON",
        zoomUrl: b.mode === "IN_PERSON" ? null : (b.plan?.meetingLink ?? null),
        portalPath: course ? "/portal/classes" : "/portal/sessions",
      });
    }
  }

  // Old records aren't needed once the class or session has passed.
  await db.eventReminder.deleteMany({ where: { sentAt: { lt: new Date(now.getTime() - KEEP_DAYS * 24 * HOUR) } } });
  return sent;
}
