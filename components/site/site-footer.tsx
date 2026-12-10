import Link from "next/link";
import { Separator } from "@/components/ui/separator";

/**
 * Shared footer for every public website page.
 * Keeps Privacy Policy, Terms of Service and a calm complementary-practice notice visible everywhere.
 */
export function SiteFooter() {
  return (
    <footer className="bg-brand-green py-14 text-brand-cream">
      <div className="container mx-auto px-4">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-horizontal.svg" alt="Mind & Soul Works · Heal Within. Grow Beyond." width={260} height={68} className="h-auto w-[240px] sm:w-[260px]" />
            <p className="text-sm leading-relaxed text-brand-cream/70">
              Heal within. Grow beyond. A nurturing space for the mind, body and soul: clinical hypnotherapy, Reiki energy healing, Animal Reiki &amp;
              communication and Reiki training.
            </p>
          </div>

          <div className="space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-gold">Quick Links</h4>
            <div className="space-y-2 text-sm">
              <Link href="/about" className="block text-brand-cream/70 transition-colors hover:text-brand-gold">
                About Rangika
              </Link>
              {[
                ["/hypnotherapy", "Clinical Hypnotherapy"],
                ["/reiki-healing", "Reiki Energy Healing"],
                ["/reiki-training", "Reiki Training"],
                ["/self-paced-healing-journeys", "Self-Paced Healing Journeys"],
              ].map(([href, label]) => (
                <Link key={href} href={href} className="block text-brand-cream/70 transition-colors hover:text-brand-gold">
                  {label}
                </Link>
              ))}
              <Link href="/testimonials" className="block text-brand-cream/70 transition-colors hover:text-brand-gold">
                Testimonials
              </Link>
              <Link href="/contact" className="block text-brand-cream/70 transition-colors hover:text-brand-gold">
                Contact
              </Link>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-gold">Contact Info</h4>
            <div className="space-y-2 text-sm text-brand-cream/70">
              <div>+61 429 940 130</div>
              <div>mindandsoulworksau@gmail.com</div>
              <div>Perth, Western Australia &amp; online worldwide</div>
            </div>
          </div>
        </div>

        <p className="mt-10 rounded-xl border border-brand-gold/20 bg-white/5 px-4 py-3 text-xs leading-relaxed text-brand-cream/70">
          <strong className="font-medium text-brand-cream/90">Complementary practice notice:</strong> Clinical hypnotherapy, Reiki energy healing, Animal Reiki
          and self-paced healing journeys are complementary wellbeing practices and are not a substitute for medical, psychological or veterinary diagnosis or
          treatment. Please consult your healthcare or veterinary professional before making any changes to prescribed care.
        </p>

        <Separator className="my-8 bg-brand-gold/20" />

        <div className="flex flex-col items-center justify-between text-sm text-brand-cream/55 md:flex-row">
          <div>© {new Date().getFullYear()} Mind &amp; Soul Works. All rights reserved.</div>
          <div className="mt-4 flex gap-6 md:mt-0">
            <Link href="/privacy" className="transition-colors hover:text-brand-gold">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-brand-gold">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

