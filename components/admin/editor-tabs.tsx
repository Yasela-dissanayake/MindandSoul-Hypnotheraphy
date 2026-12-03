"use client";

import { useId, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type EditorTab = {
  id: string;
  label: string;
  icon?: ReactNode;
  /** A small count next to the label (students, messages…). */
  count?: number | null;
  /** Something needs Rangika's attention here (a new payment, a missing class link…). */
  alert?: boolean;
  /** One line under a sub-tab row saying what this part is for. */
  hint?: string;
  content: ReactNode;
};

/**
 * Tabs for an admin editor page (a Reiki Training, a session service, a healing journey).
 *
 * - `main`: the page's sections. The open tab is kept in the address (`?tab=`), so a reload or a link
 *   opens the same place.
 * - `sub`: a smaller row inside one section (e.g. a group's "Days & link", "Students", "Messages").
 *
 * Every tab stays mounted (only hidden), so half-filled forms keep their text when you look at another tab.
 */
export function EditorTabs({
  tabs,
  initial,
  variant = "main",
  param = variant === "main" ? "tab" : undefined,
  value,
  onChange,
  label,
}: {
  tabs: EditorTab[];
  initial?: string | null;
  variant?: "main" | "sub";
  /** The address parameter the open tab is kept in; none = not kept. */
  param?: string;
  value?: string;
  onChange?: (id: string) => void;
  label: string;
}) {
  const uid = useId();
  const first = tabs.find((t) => t.id === initial)?.id ?? tabs[0]?.id ?? "";
  const [own, setOwn] = useState(first);
  const on = tabs.some((t) => t.id === (value ?? own)) ? (value ?? own) : first;
  const open = (id: string) => {
    setOwn(id);
    onChange?.(id);
    if (param) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set(param, id);
        window.history.replaceState(window.history.state, "", url);
      } catch {
        // The address just doesn't follow; the tab still opens.
      }
    }
  };
  const current = tabs.find((t) => t.id === on);
  const main = variant === "main";
  const root = useRef<HTMLDivElement>(null);
  // Any button or link inside with data-tab-link="<tab id>" opens that tab (e.g. the Overview's "Manage" cards).
  const follow = (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-tab-link]");
    const id = el?.dataset.tabLink;
    if (!id || !tabs.some((t) => t.id === id)) return;
    e.preventDefault();
    e.stopPropagation();
    open(id);
    root.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  return (
    <div ref={root} onClick={follow} className={cn("scroll-mt-6", main ? "space-y-5" : "space-y-4")}>
      <div className={main ? undefined : "overflow-x-auto"}>
        <div
          role="tablist"
          aria-label={label}
          className={cn(main ? "flex flex-wrap gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-stone-200" : "flex w-max min-w-full gap-1 border-b border-stone-200")}
        >
          {tabs.map((t) => {
            const active = t.id === on;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`${uid}-tab-${t.id}`}
                aria-selected={active}
                aria-controls={`${uid}-panel-${t.id}`}
                onClick={() => open(t.id)}
                className={cn(
                  "relative flex items-center gap-2 whitespace-nowrap text-sm transition",
                  main
                    ? cn("rounded-lg px-3.5 py-2", active ? "bg-sage-600 text-white" : "text-stone-600 hover:bg-stone-100 hover:text-stone-800")
                    : cn("-mb-px border-b-2 px-3 py-2", active ? "border-sage-600 font-medium text-sage-800" : "border-transparent text-stone-500 hover:text-stone-800"),
                )}
              >
                {t.icon}
                {t.label}
                {typeof t.count === "number" && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-xs",
                      main && active ? "bg-white/25 text-white" : active ? "bg-sage-100 text-sage-800" : "bg-stone-100 text-stone-600",
                    )}
                  >
                    {t.count}
                  </span>
                )}
                {t.alert && <span className={cn("h-2 w-2 rounded-full", main && active ? "bg-white" : "bg-amber-500")} aria-label="Needs attention" />}
              </button>
            );
          })}
        </div>
      </div>
      {current?.hint && <p className="-mt-1 text-sm text-stone-500">{current.hint}</p>}
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`${uid}-panel-${t.id}`} aria-labelledby={`${uid}-tab-${t.id}`} hidden={t.id !== on}
          className={main ? undefined : "[&>*:first-child]:border-t-0 [&>*:first-child]:pt-0"}
        >
          {t.content}
        </div>
      ))}
    </div>
  );
}

/** The white card a tab's content sits in, with an optional heading and a line about what it's for. */
export function TabPanel({ title, hint, action, children, className }: { title?: ReactNode; hint?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("space-y-4 rounded-2xl bg-white p-5 ring-1 ring-stone-200", className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="flex items-center gap-2 font-serif text-xl text-stone-800">{title}</h2>}
            {hint && <p className="max-w-2xl text-sm text-stone-500">{hint}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
