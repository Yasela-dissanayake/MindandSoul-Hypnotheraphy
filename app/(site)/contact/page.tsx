import type { Metadata } from "next";
import { consultationOptions } from "@/lib/consultation-options";
import { ContactView } from "./contact-view";

export const metadata: Metadata = {
  title: "Contact & Free 15-Minute Consultation · Mind & Soul Works",
  description: "Book a free 15-minute hypnotherapy consultation or send a general enquiry about Reiki healing, Reiki training, Animal Reiki and more.",
};

// The Free Consultation's "Support With" list comes from the hypnotherapy sessions on the website.
export default async function ContactPage() {
  return <ContactView supportOptions={await consultationOptions()} />;
}
