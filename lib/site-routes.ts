import type { Service, TrainingTrack } from "@prisma/client";
import type { EnquiryAbout } from "@/lib/enquiry-topics";

// Where each kind of service lives on the website (the four menu tabs), in one place,
// so pages, emails and promotions all link to the same addresses.
//
//   Clinical Hypnotherapy   /hypnotherapy            each area: /hypnotherapy/<slug>
//   Reiki Energy Healing    /reiki-healing           Reiki and the animal services: /reiki-healing/<slug>
//   Reiki Training ▾        /reiki-training          Usui Reiki levels;  /reiki-training/animal for Animal Reiki
//                                                    each class: /reiki-training/<slug>
//   Self-Paced Healing Journeys  /self-paced-healing-journeys
//
// The old addresses (/sessions, /classes) redirect here.

export const CATEGORY: Record<Service, { label: string; href: string }> = {
  HYPNOTHERAPY: { label: "Clinical Hypnotherapy", href: "/hypnotherapy" },
  REIKI_HEALING: { label: "Reiki Energy Healing", href: "/reiki-healing" },
  ANIMAL_REIKI: { label: "Animal Reiki & Communication", href: "/reiki-healing" },
};

export const TRACK: Record<TrainingTrack, { label: string; href: string }> = {
  REIKI: { label: "Usui Reiki Training", href: "/reiki-training" },
  ANIMAL: { label: "Animal Reiki & Communication Training", href: "/reiki-training/animal" },
};

/** A one-to-one service's own page. */
export const serviceHref = (s: { slug: string; category: Service }) => `${CATEGORY[s.category].href}/${s.slug}`;

/** A Reiki Training class's own page. */
export const classHref = (c: { slug: string | null }) => `/reiki-training/${c.slug ?? ""}`;

/** The Free Consultation form (hypnotherapy only), with the session already chosen in "Support With". */
export const consultationHref = (service?: string | null) =>
  `/contact?form=consultation${service ? `&support=${encodeURIComponent(service)}` : ""}#enquiry`;

/**
 * The General Enquiry form, with "Enquiry About" already chosen. `regarding` names the exact
 * class or service the visitor came from; it's shown on the form and saved with the enquiry.
 */
export const enquiryHref = (about?: EnquiryAbout | null, regarding?: string | null) =>
  `/contact?form=enquiry${about ? `&about=${encodeURIComponent(about)}` : ""}${regarding ? `&re=${encodeURIComponent(regarding)}` : ""}#enquiry`;

/**
 * "Send us an enquiry" for a one-to-one service: hypnotherapy sessions go to the Free Consultation;
 * corporate, Reiki and Animal Reiki services to the General Enquiry.
 */
export function serviceEnquiryHref(s: { title: string; category: Service }) {
  if (/corporate/i.test(s.title)) return enquiryHref("Corporate Services", s.title);
  if (s.category === "HYPNOTHERAPY") return consultationHref(s.title);
  if (s.category === "ANIMAL_REIKI") return enquiryHref("Animal Reiki & Communication", s.title);
  return enquiryHref("Reiki Healing", s.title);
}

const ABOUT_FOR: Record<Service, EnquiryAbout> = {
  HYPNOTHERAPY: "Clinical Hypnotherapy",
  REIKI_HEALING: "Reiki Healing",
  ANIMAL_REIKI: "Animal Reiki & Communication",
};

/** In-person sessions are arranged by enquiry (not booked online): the General Enquiry form for this service. */
export function inPersonEnquiryHref(s?: { title: string; category: Service } | null) {
  if (!s) return enquiryHref(null, "In-person session");
  return enquiryHref(/corporate/i.test(s.title) ? "Corporate Services" : ABOUT_FOR[s.category], `In-person session: ${s.title}`);
}

/** The booking page with a service and package already chosen. */
export function bookingHref(slug: string, opts: { sessions?: number; mode?: "IN_PERSON" | "DISTANCE" | null } = {}) {
  const q = new URLSearchParams({ service: slug });
  if (opts.sessions) q.set("sessions", String(opts.sessions));
  if (opts.mode) q.set("mode", opts.mode === "IN_PERSON" ? "in-person" : "online");
  return `/booking?${q}`;
}
