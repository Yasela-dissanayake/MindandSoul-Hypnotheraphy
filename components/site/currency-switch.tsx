"use client";

import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { BrandLoader } from "@/components/ui/brand-loader";
import { cn } from "@/lib/utils";

type Currency = "aud" | "aed";

const MIN_LOADING_MS = 1000;

/** "Prices in AUD | AED": remembers the visitor's choice for a year and reloads the prices. */
export function CurrencySwitch({ current, className }: { current: Currency; className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  // The currency being switched to, while the loading screen shows (at least 1 second).
  const [switching, setSwitching] = useState<Currency | null>(null);
  const [minTimeDone, setMinTimeDone] = useState(true);

  const choose = (c: Currency) => {
    if (c === current || switching) return;
    document.cookie = `currency=${c}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    setSwitching(c);
    setMinTimeDone(false);
    setTimeout(() => setMinTimeDone(true), MIN_LOADING_MS);
    start(() => router.refresh());
  };

  // Hide the loading screen once the new prices are in and 1 second has passed.
  useEffect(() => {
    if (switching && minTimeDone && !pending) setSwitching(null);
  }, [switching, minTimeDone, pending]);

  const shown = switching ?? current;

  return (
    <>
      <div className={cn("inline-flex items-center gap-2 text-xs text-stone-500", className)}>
        <span>Prices in</span>
        <div className="inline-flex rounded-full bg-white p-0.5 ring-1 ring-stone-200" role="group" aria-label="Currency">
          {(["aud", "aed"] as const).map((c) => (
            <button suppressHydrationWarning
              key={c}
              type="button"
              onClick={() => choose(c)}
              disabled={Boolean(switching)}
              aria-pressed={c === shown}
              className={cn(
                "rounded-full px-2.5 py-1 font-medium transition disabled:cursor-wait",
                c === shown ? "bg-sage-600 text-white" : "text-stone-600 hover:bg-stone-100",
              )}
            >
              {c.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Drawn straight on <body>: inside the sticky price box it would sit under later parts of the page. */}
      {switching &&
        createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-brand-cream/70 backdrop-blur-sm animate-in fade-in-0 duration-300">
          <div className="rounded-3xl bg-white/90 px-10 py-8 shadow-xl shadow-sage-900/10 ring-1 ring-gold-100 animate-in zoom-in-95 fade-in-0 duration-300">
            <BrandLoader label={`Showing prices in ${switching.toUpperCase()}`} />
          </div>
        </div>,
          document.body,
        )}
    </>
  );
}
