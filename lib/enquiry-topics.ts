// The two contact forms (Contact page, and the Free Consultation on the home page).
//
// - Free Consultation: hypnotherapy only. "What Would You Like Support With?" lists the hypnotherapy
//   sessions on the website (see lib/consultation-options.ts), plus "Not sure yet".
// - General Enquiry: every service. "Enquiry About" is the list below.
//
// Buttons around the website open the right form with the right choice already made
// (consultationHref / enquiryHref / serviceEnquiryHref in lib/site-routes.ts).

/** "Enquiry About" in the General Enquiry form, as Rangika asked for them. */
export const ENQUIRY_ABOUT = [
  "Clinical Hypnotherapy",
  "Reiki Healing",
  "Animal Reiki & Communication",
  "Reiki Training",
  "Corporate Services",
  "Pricing & Bookings",
  "Other",
] as const;
export type EnquiryAbout = (typeof ENQUIRY_ABOUT)[number];
export const isEnquiryAbout = (v: string | null | undefined): v is EnquiryAbout => (ENQUIRY_ABOUT as readonly string[]).includes(v ?? "");

/** First choice in "What Would You Like Support With?". */
export const NOT_SURE = "Not sure yet – I'd like to talk it through";

/** "Preferred Contact Method" in the Free Consultation form. */
export const CONTACT_METHODS = ["Phone Call", "Email", "Text Message"] as const;
