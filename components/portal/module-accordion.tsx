"use client";

import { useId, useState, type ReactNode } from "react";
import { CheckCircle2, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * One module of a class in the student's portal: a header that opens and closes its material with a short
 * slide-and-fade (the chevron turns with it). The module to work on next starts open.
 */
export function ModuleAccordion({
  number,
  title,
  meta,
  done,
  defaultOpen = false,
  children,
}: {
  number: number;
  title: string;
  /** e.g. "3 items" */
  meta: string;
  done: boolean;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div
      className={cn(
        "rounded-2xl bg-white ring-1 transition-shadow duration-300",
        open ? "shadow-sm ring-sage-300" : done ? "ring-sage-200 hover:ring-sage-300" : "ring-stone-200 hover:ring-sage-300",
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 rounded-2xl p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-sage-400"
      >
        {done ? (
          <CheckCircle2 className="h-6 w-6 shrink-0 text-sage-500" />
        ) : (
          <span
            className={cn(
              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium transition-colors duration-300",
              open ? "bg-sage-600 text-white" : "bg-stone-100 text-stone-600",
            )}
          >
            {number}
          </span>
        )}
        <span className="min-w-0 flex-1 font-medium text-stone-800">{title}</span>
        <span className="hidden text-xs text-stone-500 sm:inline">{meta}</span>
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-300",
            open ? "bg-sage-100 text-sage-800" : "bg-stone-50 text-stone-500",
          )}
        >
          <ChevronDown className={cn("h-4 w-4 transition-transform duration-300 ease-out", open && "rotate-180")} />
        </span>
      </button>
      {/* Height animates via the grid-rows trick (0fr → 1fr), so it works for any amount of content. */}
      <div
        id={id}
        role="region"
        className={cn("grid transition-[grid-template-rows,opacity] duration-300 ease-out", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
        inert={!open}
      >
        <div className="overflow-hidden">
          <div className={cn("space-y-3 px-4 pb-4 transition-transform duration-300 ease-out", open ? "translate-y-0" : "-translate-y-1")}>{children}</div>
        </div>
      </div>
    </div>
  );
}
