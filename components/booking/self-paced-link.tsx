import Link from "next/link";
import { Clock, Globe, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// The recorded version of a journey is a Self-Paced Healing Journey.
// Until Rangika publishes one, choosing "Self-paced recorded" says so and offers the live
// online journey instead. Once one is published, it links to them.

export const SELF_PACED_HREF = "/self-paced-healing-journeys";

export function SelfPacedLink({
  available,
  href = SELF_PACED_HREF,
  onChooseOnline,
  className,
}: {
  /** At least one Self-Paced Healing Journey is published on the website (or this one is linked and published). */
  available: boolean;
  /** This journey's own Self-Paced Healing Journey when Rangika has linked it; otherwise the list of them. */
  href?: string;
  /** Switches the booking to the live online journey (when that's offered). */
  onChooseOnline?: () => void;
  className?: string;
}) {
  if (!available)
    return (
      <div className={cn("space-y-4 rounded-xl bg-amber-50/60 p-5 ring-1 ring-amber-200", className)}>
        <p className="flex flex-wrap items-center gap-2 font-serif text-lg text-stone-800">
          <Clock className="h-5 w-5 shrink-0 text-amber-700" aria-hidden /> Not available yet
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-sans text-xs font-semibold uppercase tracking-wide text-amber-800">Coming soon</span>
        </p>
        <div className="space-y-2 text-sm leading-relaxed text-stone-700">
          <p>There are no self-paced recorded journeys yet. Rangika is preparing the recordings, and they&apos;ll appear here as soon as they&apos;re added.</p>
          {onChooseOnline && (
            <p>
              In the meantime, you can start straight away with the <strong className="font-medium text-stone-800">live online journey</strong>.
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          {onChooseOnline && (
            <Button type="button" onClick={onChooseOnline} className="bg-sage-600 text-white hover:bg-sage-700">
              <Globe className="mr-2 h-4 w-4" aria-hidden /> Book the live online journey
            </Button>
          )}
        </div>
      </div>
    );

  return (
    <div className={cn("space-y-3 rounded-xl bg-sage-50 p-5 ring-1 ring-sage-200", className)}>
      <p className="flex items-center gap-2 font-serif text-lg text-stone-800">
        <Headphones className="h-5 w-5 shrink-0 text-sage-600" aria-hidden /> Self-Paced Healing Journey
      </p>
      <p className="text-sm leading-relaxed text-stone-700">
        Prefer to follow this journey at home, at your own pace? It&apos;s also offered as a Self-Paced Healing Journey with guided
        recordings you can return to whenever you need.
      </p>
      <Button asChild className="bg-sage-600 text-white hover:bg-sage-700">
        <Link href={href}>{href === SELF_PACED_HREF ? "View Self-Paced Healing Journeys" : "Open the self-paced journey"}</Link>
      </Button>
    </div>
  );
}
