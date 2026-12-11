import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { serviceHref } from "@/lib/site-routes";

export type MenuLink = { href: string; label: string };

/** Cleared by the admin whenever a session or journey is added, renamed, published, hidden or deleted. */
export const MENU_TAG = "site-menu";

/**
 * The sessions and journeys listed under each tab in the mobile menu, from what Rangika has published
 * (new ones appear by themselves). Cached because the header is on every page; admin changes clear it at once.
 */
export const loadMenuSections = unstable_cache(
  async (): Promise<Record<string, MenuLink[]>> => {
    const [services, journeys] = await Promise.all([
      db.sessionService.findMany({
        where: { published: true },
        orderBy: [{ order: "asc" }, { title: "asc" }],
        select: { slug: true, title: true, category: true },
      }),
      db.learningPackage.findMany({
        where: { published: true, archived: false },
        orderBy: { title: "asc" },
        select: { slug: true, title: true },
      }),
    ]);
    const link = (s: (typeof services)[number]) => ({ href: serviceHref(s), label: s.title });
    return {
      "/hypnotherapy": services.filter((s) => s.category === "HYPNOTHERAPY").map(link),
      "/reiki-healing": services.filter((s) => s.category !== "HYPNOTHERAPY").map(link),
      "/self-paced-healing-journeys": journeys.map((j) => ({ href: `/self-paced-healing-journeys/${j.slug}`, label: j.title })),
    };
  },
  ["site-menu-sections"],
  { revalidate: 300, tags: [MENU_TAG] },
);
