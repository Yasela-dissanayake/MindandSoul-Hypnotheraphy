import { Headphones } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Self-paced safety & suitability note shown on individual Self-Paced Healing Journey pages,
 * since online buyers do not complete a live 1-to-1 intake form.
 */
export function SelfPacedSafetyNote({ className }: { className?: string }) {
  return (
    <aside
      aria-label="Safe listening and suitability"
      className={cn("rounded-2xl bg-sage-50/80 p-5 text-sm leading-relaxed text-stone-700 ring-1 ring-sage-200 sm:p-6", className)}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sage-700 ring-1 ring-sage-200">
          <Headphones className="h-4 w-4" aria-hidden />
        </span>
        <div className="space-y-2">
          <h3 className="font-serif text-lg text-stone-800">Before you begin · Safe listening</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-stone-600 marker:text-sage-500">
            <li>
              <strong className="font-medium text-stone-800">Listen safely:</strong> Only listen to hypnotherapy or deep relaxation recordings in a quiet,
              comfortable place where you can safely relax—never while driving, operating machinery, or doing anything requiring full attention.
            </li>
            <li>
              <strong className="font-medium text-stone-800">Check suitability:</strong> Because there is no live clinical intake, please check with your
              doctor or mental health practitioner first if you have a medical or mental health condition (such as epilepsy, psychosis or severe trauma).
            </li>
          </ul>
        </div>
      </div>
    </aside>
  );
}
