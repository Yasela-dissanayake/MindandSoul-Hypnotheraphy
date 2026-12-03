import type { BookingMode, Prisma } from "@prisma/client";
import { db } from "@/lib/db";

// One-to-one session services (Clinical Hypnotherapy, Reiki ...) as Rangika set them up in admin.
// Prices come from here on the server: never from the browser.

export const serviceWithOptions = {
  options: {
    orderBy: [{ order: "asc" }, { sessions: "asc" }],
    // Its self-paced (recorded) version, when Rangika has linked one.
    include: { selfPaced: { select: { slug: true, published: true, archived: true } } },
  },
} satisfies Prisma.SessionServiceInclude;

export const SELF_PACED_PAGE = "/self-paced-healing-journeys";

/**
 * Where a price's "self-paced" button goes: its linked Self-Paced Healing Journey when that's on the website,
 * otherwise the Self-Paced Healing Journeys page.
 */
export function selfPacedHref(o: { selfPaced?: { slug: string; published: boolean; archived: boolean } | null }) {
  const p = o.selfPaced;
  return p && p.published && !p.archived ? `${SELF_PACED_PAGE}/${p.slug}` : SELF_PACED_PAGE;
}

export type ServiceWithOptions = Prisma.SessionServiceGetPayload<{ include: typeof serviceWithOptions }>;

/**
 * For lists and cards (Hypnotherapy, Reiki and Booking pages): everything except the long page text,
 * which only a session's own page shows. Leaving it out halves the time these lists take to load.
 */
export const serviceListOmit = { body: true, details: true, highlights: true } satisfies Prisma.SessionServiceOmit;
export type ServiceListItem = Prisma.SessionServiceGetPayload<{ include: typeof serviceWithOptions; omit: typeof serviceListOmit }>;

/** A Reiki Training's private classes can be bought: Rangika offers them and the training is on the website. */
export const privateClassesOpen = { privateClasses: true, published: true, archived: false } satisfies Prisma.CourseWhereInput;

/** Services shown on the website, in Rangika's order. */
export function loadPublishedServices() {
  return db.sessionService.findMany({ where: { published: true }, orderBy: [{ order: "asc" }, { title: "asc" }], include: serviceWithOptions });
}

/** The ways a session can happen for this service/option: in person (Perth) and/or online. */
export function modesFor(service: { inPerson: boolean; online: boolean }, option?: { mode: BookingMode | null } | null): BookingMode[] {
  if (option?.mode) return [option.mode];
  return [service.inPerson && ("IN_PERSON" as const), service.online && ("DISTANCE" as const)].filter((m): m is BookingMode => Boolean(m));
}

/** The calendar's session type string for a mode ("in-person" / "distance"), as stored on bookings. */
export const sessionTypeOf = (mode: BookingMode) => (mode === "IN_PERSON" ? "in-person" : "distance");

export const MODE_TEXT: Record<BookingMode, string> = { IN_PERSON: "In person (Perth)", DISTANCE: "Online / distance" };

/** "Single session" / "5-session journey" style label with the count. */
export function optionLabel(o: { title: string; sessions: number }) {
  return o.title || (o.sessions === 1 ? "Single session" : `${o.sessions}-session journey`);
}

/**
 * Whether a client's remaining sessions can be booked online: a published service, or the private classes of a
 * Reiki Training (their hidden service is never published; students keep booking their days even if Rangika
 * stops offering new private classes).
 */
export function canBookOnline(s: { published: boolean; enquiryOnly: boolean; courseId: string | null } | null | undefined) {
  return Boolean(s && (s.published || s.courseId) && !s.enquiryOnly);
}

/** The lowest price among a service's options (for "From AUD 140"). */
export function cheapest<T extends { price: number; priceAed: number | null }>(options: T[]): T | null {
  return options.reduce<T | null>((min, o) => (!min || o.price < min.price ? o : min), null);
}
