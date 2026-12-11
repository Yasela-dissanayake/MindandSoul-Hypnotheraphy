import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The Mind & Soul Works loader: the lotus logo gently "breathing" in the middle, a soft gold arc turning
 * around it with ripples spreading out, and "Loading" with three dots. Pure CSS (styles: .msw-loader in
 * globals.css), calmer for people who prefer less motion.
 */
export function BrandLoader({ label = "Loading", size = "md", className }: { label?: string; size?: "sm" | "md"; className?: string }) {
  const box = size === "sm" ? "h-16 w-16" : "h-24 w-24";
  const logo = size === "sm" ? 34 : 50;
  return (
    <div className={cn("flex flex-col items-center gap-4", className)} role="status" aria-live="polite">
      <div className={cn("msw-loader relative flex items-center justify-center", box)} aria-hidden>
        {/* ripples */}
        <span className="msw-loader-ripple absolute inset-0 rounded-full border border-gold-300" />
        <span className="msw-loader-ripple absolute inset-0 rounded-full border border-sage-300 [animation-delay:1.2s]" />
        {/* turning gold arc */}
        <span className="msw-loader-arc absolute inset-0 rounded-full" />
        {/* the logo, breathing */}
        <span className="msw-loader-breathe relative overflow-hidden rounded-full shadow-md ring-2 ring-white">
          <Image src="/brand/logo-mark.png" alt="" width={logo} height={logo} priority />
        </span>
      </div>
      <p className="flex items-baseline gap-1 font-serif text-base tracking-wide text-sage-800">
        {label}
        <span className="msw-loader-dot inline-block h-1 w-1 rounded-full bg-gold-500" />
        <span className="msw-loader-dot inline-block h-1 w-1 rounded-full bg-gold-500 [animation-delay:0.2s]" />
        <span className="msw-loader-dot inline-block h-1 w-1 rounded-full bg-gold-500 [animation-delay:0.4s]" />
      </p>
    </div>
  );
}
