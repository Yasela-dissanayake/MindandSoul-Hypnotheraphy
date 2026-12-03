"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Sections and cards fade up as they scroll into view, on every website page (styles: .reveal in globals.css).
 *
 * - Only things that start below the screen are animated: what's visible when the page opens shows at once.
 * - Cards in a grid arrive one after another (a short stagger along the row).
 * - Anything in a closed tab, menu or dialog is left alone, so nothing can stay hidden.
 * - Nothing happens for people who prefer less motion, or in browsers without IntersectionObserver.
 * Runs again after each page change, on the new page's content.
 */
const SKIP = '[hidden], [role="tabpanel"], [role="dialog"], [data-no-reveal], header, nav, footer form';
const STAGGER_MS = 90;

export function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let io: IntersectionObserver | null = null;
    const marked: HTMLElement[] = [];

    // Wait a moment so the new page is in place after a page change.
    const t = window.setTimeout(() => {
      const root = document.querySelector<HTMLElement>("[data-site-page]");
      if (!root) return;
      const below = window.innerHeight * 0.92;
      const candidates = new Set<HTMLElement>();

      // Whole sections (not ones nested in another section)…
      root.querySelectorAll<HTMLElement>("section").forEach((s) => {
        if (!s.parentElement?.closest("section")) candidates.add(s);
      });
      // …the cards of each grid (2 or more), and anything a page marks with data-reveal.
      root.querySelectorAll<HTMLElement>(".grid").forEach((g) => {
        const kids = [...g.children].filter((c): c is HTMLElement => c instanceof HTMLElement);
        if (kids.length < 2) return;
        kids.forEach((k, i) => {
          k.style.setProperty("--reveal-delay", `${(i % 4) * STAGGER_MS}ms`);
          candidates.add(k);
        });
      });
      root.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => candidates.add(el));

      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            e.target.classList.add("reveal-in");
            io?.unobserve(e.target);
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
      );

      for (const el of candidates) {
        if (el.closest(SKIP)) continue;
        if (el.getBoundingClientRect().top < below) continue; // already on screen: show as it is
        el.classList.add("reveal");
        marked.push(el);
        io.observe(el);
      }
      window.addEventListener("scroll", atBottom, { passive: true });
    }, 60);

    // At the very bottom of the page, show whatever is left (a short item there may never reach the trigger line).
    const atBottom = () => {
      if (window.scrollY + window.innerHeight < document.documentElement.scrollHeight - 4) return;
      for (const el of marked) el.classList.add("reveal-in");
      window.removeEventListener("scroll", atBottom);
    };

    return () => {
      window.clearTimeout(t);
      window.removeEventListener("scroll", atBottom);
      io?.disconnect();
      // Leave nothing half-hidden if the page changes before it was scrolled to.
      for (const el of marked) el.classList.add("reveal-in");
    };
  }, [pathname]);

  return null;
}
