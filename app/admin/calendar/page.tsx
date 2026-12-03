import { requireAdminPage } from "@/lib/authz";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { BOOKING_TZ, MODE_LABEL, blocksOn, busyWhere, daySlots, loadCalendar, time12 } from "@/lib/booking";
import { addDays, hoursAhead, momentIn, todayIn, zoneCity } from "@/lib/dates";
import { viewerTimezone } from "@/lib/viewer-tz";
import { CalendarBlocker, CancelBookingButton, type DayInfo } from "@/components/admin/calendar-blocker";

export default async function CalendarPage() {
  await requireAdminPage();
  const tz = await viewerTimezone();
  const today = todayIn(BOOKING_TZ);
  const lastDay = addDays(today, (await getSettings()).bookingDaysAhead);

  const [data, bookings] = await Promise.all([
    loadCalendar(today, lastDay),
    db.booking.findMany({ where: { date: { gte: today }, ...busyWhere() }, orderBy: [{ date: "asc" }, { start: "asc" }], take: 300 }),
  ]);
  const confirmed = bookings.filter((b) => b.status === "CONFIRMED");

  // For every day: its session times, what's blocked, and who's booked.
  const days: Record<string, DayInfo> = {};
  for (let d = today; d <= lastDay; d = addDays(d, 1)) {
    const slots = [
      ...daySlots(data, "IN_PERSON", d).map((x) => ({ ...x, mode: "IN_PERSON" as const })),
      ...daySlots(data, "DISTANCE", d).map((x) => ({ ...x, mode: "DISTANCE" as const })),
    ];
    const blocks = blocksOn(data, d);
    days[d] = {
      slots,
      allDay: blocks.some((b) => !b.start),
      blocked: blocks.filter((b) => b.start && b.end).map((b) => ({ start: b.start!, end: b.end!, mode: b.mode ?? null })),
      // Session bookings and Reiki Training class days (she's teaching then: no sessions can be booked).
      booked: [
        ...confirmed.filter((b) => b.date === d).map((b) => ({ start: b.start, end: b.end, name: b.clientName })),
        ...data.classes.filter((c) => c.date === d).map((c) => ({ start: c.start, end: c.end, name: `Reiki class: ${c.title}` })),
      ],
    };
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl text-stone-800">Calendar</h1>
        <p className="text-stone-500">
          Pick a day, tap the session times you&apos;re not available, and save. People can&apos;t book those times on the website. The session
          times below are Perth time, because that&apos;s where your practice is.
        </p>
        {tz !== BOOKING_TZ && (
          <p className="mt-2 rounded-lg bg-gold-50 px-3 py-2 text-sm text-gold-800 ring-1 ring-gold-200">
            You&apos;re in {zoneCity(tz)} time right now.{" "}
            {(() => {
              const h = hoursAhead(BOOKING_TZ, tz);
              const n = Math.abs(h);
              const hrs = `${n % 1 ? n : n.toFixed(0)} hour${n === 1 ? "" : "s"}`;
              return h === 0 ? "That's the same as Perth time." : `Perth is ${hrs} ${h > 0 ? "ahead of" : "behind"} you.`;
            })()}{" "}
            The upcoming bookings list shows your own time.
          </p>
        )}
      </div>

      <CalendarBlocker today={today} lastDay={lastDay} days={days} />

      <section className="space-y-3">
        <h2 className="font-serif text-xl text-stone-800">
          Upcoming bookings <span className="text-sm font-normal text-stone-500">· your time ({zoneCity(tz)})</span>
        </h2>
        {confirmed.length === 0 ? (
          <p className="rounded-xl bg-white p-5 text-stone-500 ring-1 ring-stone-200">No bookings yet.</p>
        ) : (
          <div className="divide-y divide-stone-100 rounded-2xl bg-white ring-1 ring-stone-200">
            {confirmed.map((b) => (
              <div key={b.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-stone-800">
                    {momentIn(b.startsAt, tz).longDay} · {momentIn(b.startsAt, tz).time} – {momentIn(b.endsAt, tz).time}
                    {tz !== BOOKING_TZ && <span className="ml-2 text-xs font-normal text-stone-500">({time12(b.start)} Perth time)</span>}
                  </p>
                  <p className="text-sm text-stone-600">
                    {b.clientName} · {b.service} · {MODE_LABEL[b.mode]}
                  </p>
                  <p className="truncate text-xs text-stone-500">
                    <a className="hover:underline" href={`mailto:${b.clientEmail}`}>
                      {b.clientEmail}
                    </a>
                    {b.clientPhone && (
                      <>
                        {" · "}
                        <a className="hover:underline" href={`tel:${b.clientPhone}`}>
                          {b.clientPhone}
                        </a>
                      </>
                    )}
                  </p>
                </div>
                <CancelBookingButton id={b.id} name={b.clientName} when={`${momentIn(b.startsAt, tz).day} at ${momentIn(b.startsAt, tz).time} (your time)`} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
