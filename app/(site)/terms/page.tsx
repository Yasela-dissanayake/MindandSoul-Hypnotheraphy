import type { Metadata } from "next";
import type React from "react";
import Link from "next/link";
import { FileText, Mail, ShieldAlert } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service · Mind & Soul Works",
  description: "Terms of service, booking and cancellation policies, and complementary-care disclaimers for Mind & Soul Works.",
};

const EMAIL = "mindandsoulworksau@gmail.com";
const UPDATED = "10 December 2026";

const SECTIONS = [
  ["acceptance", "1. Acceptance of Terms"],
  ["services", "2. Our Services & Programs"],
  ["disclaimers", "3. Complementary Practice & Health Disclaimers"],
  ["self-paced", "4. Self-Paced Healing Journeys & Safe Listening"],
  ["booking", "5. Bookings, Classes & Payments"],
  ["cancellations", "6. Cancellations & Rescheduling"],
  ["privacy", "7. Privacy & Confidentiality"],
  ["ip", "8. Materials & Intellectual Property"],
  ["liability", "9. Limitation of Liability"],
  ["changes", "10. Changes to These Terms"],
] as const;

function Section({ id, title, children }: { id: (typeof SECTIONS)[number][0]; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 space-y-4">
      <h2 className="font-serif text-2xl text-stone-800 md:text-3xl">{title}</h2>
      <div className="space-y-4 leading-relaxed text-stone-600">{children}</div>
    </section>
  );
}

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-stone-50">
      <section className="bg-gradient-to-br from-stone-100 to-sage-50 py-16 md:py-20">
        <div className="container mx-auto max-w-5xl px-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-sage-200">
            <FileText className="h-6 w-6 text-sage-600" aria-hidden />
          </span>
          <h1 className="mt-5 font-serif text-4xl text-stone-800 md:text-5xl">Terms of Service</h1>
          <p className="mt-3 text-lg text-stone-600">Mind &amp; Soul Works · Rangika Mathew</p>
          <p className="mt-1 text-sm text-stone-500">Last updated: {UPDATED}</p>
        </div>
      </section>

      <div className="container mx-auto max-w-5xl px-4 py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-[220px_1fr] lg:gap-14">
          <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">On this page</p>
            <ol className="mt-3 space-y-1.5 border-l border-stone-200 text-sm">
              {SECTIONS.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`} className="-ml-px block border-l border-transparent pl-3 text-stone-600 hover:border-sage-500 hover:text-sage-800">
                    {label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="min-w-0 space-y-12">
            <Section id="acceptance" title="1. Acceptance of Terms">
              <p>
                By using the Mind &amp; Soul Works website, booking a session, enrolling in a class, or purchasing a Self-Paced Healing Journey, you agree to
                these Terms of Service and our{" "}
                <Link href="/privacy" className="font-medium text-sage-700 underline underline-offset-2 hover:text-sage-800">
                  Privacy Policy
                </Link>
                . If you do not agree with any part of these terms, please do not use our services.
              </p>
            </Section>

            <Section id="services" title="2. Our Services & Programs">
              <p>Mind &amp; Soul Works offers complementary wellbeing and holistic education services, including:</p>
              <ul className="list-disc space-y-1.5 pl-5 marker:text-sage-500">
                <li>One-to-one Clinical Hypnotherapy sessions (online worldwide and by enquiry in person in Perth)</li>
                <li>Reiki Energy Healing and Animal Reiki &amp; Animal Communication sessions</li>
                <li>Accredited Usui Reiki Training and Animal Reiki &amp; Communication Training (group and private classes)</li>
                <li>Self-Paced Healing Journeys (recorded hypnotherapy journeys and Reiki study packs)</li>
              </ul>
            </Section>

            <Section id="disclaimers" title="3. Complementary Practice & Health Disclaimers">
              <div className="flex items-start gap-3 rounded-2xl bg-amber-50/70 p-4 text-amber-950 ring-1 ring-amber-200">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden />
                <p className="text-sm leading-relaxed">
                  <strong className="font-semibold">Important notice:</strong> Clinical hypnotherapy, Reiki energy healing, Animal Reiki and self-paced
                  healing journeys are <strong>complementary practices</strong> and are not a substitute for medical, psychological, psychiatric or veterinary
                  care.
                </p>
              </div>
              <ul className="list-disc space-y-2 pl-5 marker:text-sage-500">
                <li>Services do not diagnose, treat, cure or prevent any physical or mental health disease or condition.</li>
                <li>Always consult your doctor, mental health specialist or qualified healthcare provider before starting any new wellbeing practice.</li>
                <li>Never stop, reduce or change prescribed medication or medical treatment unless advised to do so by your doctor.</li>
                <li>
                  For live or in-person sessions, you are required to share accurate health and medication history and complete any separate practitioner intake
                  or consent forms provided before your session.
                </li>
                <li>
                  For Animal Reiki and Animal Communication, sessions are offered strictly alongside—never instead of—proper veterinary examination and care.
                </li>
                <li>Individual experiences and outcomes vary and cannot be guaranteed. Some medical or psychiatric conditions may not be suitable for hypnotherapy.</li>
              </ul>
            </Section>

            <Section id="self-paced" title="4. Self-Paced Healing Journeys & Safe Listening">
              <p>
                Self-Paced Healing Journeys are pre-recorded educational and relaxation programs accessed online through your client portal, without live
                clinical screening or 1-to-1 consultation.
              </p>
              <ul className="list-disc space-y-2 pl-5 marker:text-sage-500">
                <li>
                  <strong className="font-medium text-stone-800">Suitability:</strong> If you have a history of epilepsy, psychosis, severe depression,
                  dissociation, or any serious medical or mental health condition, please seek written clearance from your doctor or mental health practitioner
                  before purchasing or listening to recorded hypnotherapy.
                </li>
                <li>
                  <strong className="font-medium text-stone-800">Safe listening:</strong> Listen to hypnotherapy or deep relaxation recordings only when you
                  are in a quiet, safe and comfortable setting where you can rest uninterrupted. <strong>Never</strong> listen while driving, cycling, operating
                  machinery, or performing any task requiring alertness.
                </li>
              </ul>
            </Section>

            <Section id="booking" title="5. Bookings, Classes & Payments">
              <ul className="list-disc space-y-2 pl-5 marker:text-sage-500">
                <li>Live online sessions, classes and Self-Paced Healing Journeys are paid securely online via Stripe at the time of booking or purchase.</li>
                <li>Prices are shown in AUD (or AED where available for visitors in the UAE).</li>
                <li>In-person sessions in Perth are arranged directly by enquiry.</li>
                <li>For multi-session packages, your remaining sessions are held in your private portal to book within a reasonable timeframe.</li>
              </ul>
            </Section>

            <Section id="cancellations" title="6. Cancellations & Rescheduling">
              <ul className="list-disc space-y-2 pl-5 marker:text-sage-500">
                <li>
                  <strong className="font-medium text-stone-800">48+ hours&apos; notice:</strong> Full refund or free rescheduling for live 1-to-1 sessions.
                </li>
                <li>
                  <strong className="font-medium text-stone-800">24–48 hours&apos; notice:</strong> 50% refund, or rescheduling by arrangement.
                </li>
                <li>
                  <strong className="font-medium text-stone-800">Less than 24 hours / no-show:</strong> Non-refundable.
                </li>
                <li>
                  <strong className="font-medium text-stone-800">Digital &amp; self-paced programs:</strong> Because access to Self-Paced Healing Journeys is
                  granted immediately upon purchase, digital purchases are generally non-refundable once accessed, except as required under Australian Consumer Law.
                </li>
                <li>
                  <strong className="font-medium text-stone-800">Practitioner cancellation:</strong> If Mind &amp; Soul Works needs to reschedule or cancel a
                  live session or class, you will be offered priority rebooking or a full refund.
                </li>
              </ul>
            </Section>

            <Section id="privacy" title="7. Privacy & Confidentiality">
              <p>
                All personal, health and portal information (including your journal entries, voice notes and session records) is handled in confidence in
                accordance with our{" "}
                <Link href="/privacy" className="font-medium text-sage-700 underline underline-offset-2 hover:text-sage-800">
                  Privacy Policy
                </Link>
                .
              </p>
            </Section>

            <Section id="ip" title="8. Materials & Intellectual Property">
              <p>
                All recordings, workbooks, training manuals, videos and course materials provided in your portal or on this website are for your personal use
                only and remain the intellectual property of Mind &amp; Soul Works. They may not be copied, shared, resold or distributed without written
                permission.
              </p>
            </Section>

            <Section id="liability" title="9. Limitation of Liability">
              <p>
                To the extent permitted by law (and without limiting any non-excludable rights under the Australian Consumer Law), Mind &amp; Soul Works is not
                liable for any indirect or consequential loss arising from use of the website or services, and total liability shall not exceed the amount paid
                for the relevant service or program.
              </p>
            </Section>

            <Section id="changes" title="10. Changes to These Terms">
              <p>
                These terms may be updated from time to time. The latest version is always published on this page with the updated date at the top.
              </p>
            </Section>

            <footer className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-6 ring-1 ring-stone-200">
              <address className="not-italic leading-relaxed text-stone-600">
                <p className="font-serif text-lg text-stone-800">Rangika Mathew</p>
                <p>Mind &amp; Soul Works</p>
                <p>Western Australia, Australia</p>
              </address>
              <a
                href={`mailto:${EMAIL}`}
                className="inline-flex items-center gap-2 rounded-full bg-sage-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-sage-700"
              >
                <Mail className="h-4 w-4" aria-hidden /> {EMAIL}
              </a>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
