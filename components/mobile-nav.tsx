"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ChevronDown, Menu } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { navFor, useIsActive, type NavItem } from "@/components/site/nav-links";
import { Avatar, SignOutItem, accountLinks } from "@/components/site/account-menu";
import type { SiteViewer } from "@/lib/site-viewer";
import type { MenuLink } from "@/lib/site-menu";

/** "Overview" names for the tab pages that get the sessions listed under them. */
const OVERVIEW: Record<string, string> = {
  "/hypnotherapy": "All Clinical Hypnotherapy",
  "/reiki-healing": "All Reiki Energy Healing",
  "/self-paced-healing-journeys": "All Self-Paced Healing Journeys",
};

/**
 * The phone/tablet menu. Every tab with pages under it is a collapsible group (Clinical Hypnotherapy and
 * Reiki Energy Healing list their sessions); the group holding the current page starts open.
 */
export function MobileNav({ viewer = null, sections = {} }: { viewer?: SiteViewer | null; sections?: Record<string, MenuLink[]> }) {
  const [open, setOpen] = useState(false);
  const isActive = useIsActive();

  // The tabs, with the published sessions added under Clinical Hypnotherapy, Reiki Energy Healing and the journeys.
  const navItems: NavItem[] = [
    { href: "/", label: "Home" },
    ...navFor(Boolean(viewer)).map((item) => {
      const subs = sections[item.href];
      return !item.children && subs?.length ? { ...item, children: [{ href: item.href, label: OVERVIEW[item.href] ?? item.label }, ...subs] } : item;
    }),
  ];
  const groupActive = (item: NavItem) => isActive(item.href) || Boolean(item.children?.some((c) => isActive(c.href)));
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(navItems.filter((i) => i.children && groupActive(i)).map((i) => i.href)));
  const toggle = (href: string) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(href)) n.delete(href);
      else n.add(href);
      return n;
    });
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" className="xl:hidden p-2" size="sm">
          <Menu className="h-6 w-6 text-stone-600" />
          <span className="sr-only">Toggle menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[300px] overflow-y-auto sm:w-[400px]">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between pb-6 border-b border-stone-200">
            <Link href="/" className="flex items-center gap-2" onClick={close}>
              <Image width={48} height={48} src="/brand/logo-mark.png" alt="Mind & Soul Works logo" className="rounded-xl" />
              <span className="font-brand text-lg font-medium text-sage-700">Mind & Soul Works</span>
            </Link>
          </div>

          {/* Signed in: who they are, their space and profile, and Sign out */}
          {viewer && (
            <div className="mt-5 shrink-0 space-y-1 rounded-2xl bg-sage-50 p-3 ring-1 ring-sage-200">
              <div className="flex items-center gap-3 px-1 pb-2">
                <Avatar viewer={viewer} size={40} />
                <div className="min-w-0">
                  <p className="truncate font-medium text-stone-800">{viewer.name || viewer.firstName || "Signed in"}</p>
                  <p className="truncate text-xs text-stone-500">{viewer.email}</p>
                </div>
              </div>
              {accountLinks(viewer).map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={close}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-base text-stone-700 transition hover:bg-white hover:text-sage-800"
                >
                  <l.icon className="h-4 w-4 text-sage-600" aria-hidden /> {l.label}
                </Link>
              ))}
              <SignOutItem className="h-auto py-2.5 text-base hover:bg-white" />
            </div>
          )}

          {/* Navigation Links */}
          <nav className="mt-6 flex shrink-0 flex-col space-y-1">
            {navItems.map((item) => {
              if (!item.children) {
                const here = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={here ? "page" : undefined}
                    className={cn(
                      "rounded-lg border-l-4 px-4 py-2 text-lg transition-colors",
                      here ? "border-sage-600 bg-sage-50 font-medium text-sage-800" : "border-transparent text-stone-600 hover:bg-sage-50 hover:text-sage-600",
                    )}
                    onClick={close}
                  >
                    {item.label}
                  </Link>
                );
              }
              const isOpen = expanded.has(item.href);
              const here = groupActive(item);
              const panelId = `menu-${item.href.replace(/\W+/g, "-")}`;
              return (
                <div key={item.href}>
                  <button
                    suppressHydrationWarning
                    type="button"
                    onClick={() => toggle(item.href)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg border-l-4 px-4 py-2 text-left text-lg transition-colors",
                      here ? "border-sage-600 font-medium text-sage-800" : "border-transparent text-stone-600 hover:bg-sage-50 hover:text-sage-600",
                    )}
                  >
                    {item.label}
                    <ChevronDown className={cn("h-5 w-5 shrink-0 text-stone-400 transition-transform duration-200", isOpen && "rotate-180")} aria-hidden />
                  </button>
                  {/* Slides open: the grid row grows from 0 to the list's height. */}
                  <div
                    id={panelId}
                    className={cn("grid transition-[grid-template-rows] duration-200 ease-out", isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
                  >
                    <div className="overflow-hidden">
                      <div className="ml-4 space-y-1 border-l-2 border-stone-200 py-1 pl-2">
                        {item.children.map((c, i) => {
                          const sub = isActive(c.href, true);
                          return (
                            <Link
                              key={c.href + i}
                              href={c.href}
                              tabIndex={isOpen ? undefined : -1}
                              aria-current={sub ? "page" : undefined}
                              className={cn(
                                "block rounded-lg px-3 py-2 text-base transition-colors",
                                sub ? "bg-sage-50 font-medium text-sage-800" : "text-stone-600 hover:bg-sage-50 hover:text-sage-600",
                                i === 0 && OVERVIEW[item.href] && "font-medium",
                              )}
                              onClick={close}
                            >
                              {c.label}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>

          {/* CTA Button */}
          <div className="mt-6 pt-6 border-t border-stone-200">
            <Link href="/booking" onClick={close}>
              <Button className="w-full bg-sage-600 hover:bg-sage-700 text-white">Book Session</Button>
            </Link>
          </div>

          {/* Contact Info */}
          <div className="mt-auto pt-8 space-y-3 text-sm text-stone-600">
            <div>
              <p className="font-medium text-stone-800">Contact</p>
              <p>+61 429 940 130</p>
              <p>mindandsoulworksau@gmail.com</p>
              <p>Perth, Western Australia</p>
            </div>
            <div>
              <p className="font-medium text-stone-800">Hours</p>
              <p>Mon-Sat: 9AM-6.30PM</p>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
