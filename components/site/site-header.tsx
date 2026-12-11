import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { MobileNav } from "@/components/mobile-nav";
import { DesktopNavLinks } from "@/components/site/nav-links";
import { AccountMenu } from "@/components/site/account-menu";
import { getSiteViewer } from "@/lib/site-viewer";
import { loadMenuSections } from "@/lib/site-menu";

/**
 * The website's top bar: logo, menu and "Book a Session". Used by the site layout and the 404 page.
 * Someone signed in sees their name with a menu (My space, My profile, Sign out) instead of "Client login".
 */
export async function SiteHeader() {
  const [viewer, sections] = await Promise.all([getSiteViewer(), loadMenuSections().catch(() => ({}))]);
  return (
    <header className="sticky top-0 z-50 border-b border-stone-200/80 bg-cream-50/90 backdrop-blur-sm">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <Image width={52} height={52} src="/brand/logo-mark.png" alt="Mind & Soul Works logo" priority className="rounded-xl" />
            <span className="flex flex-col leading-tight">
              <span className="whitespace-nowrap font-brand text-xl font-medium text-sage-700 sm:text-2xl">Mind &amp; Soul Works</span>
              <span className="hidden text-xs tracking-[0.18em] text-gold-700 sm:block">Heal Within. Grow Beyond.</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-4 whitespace-nowrap text-[14.5px] 2xl:gap-7 2xl:text-[15px]">
            <DesktopNavLinks signedIn={Boolean(viewer)} />
            {viewer && <AccountMenu viewer={viewer} />}
            <Link href="/booking">
              <Button className="bg-sage-600 hover:bg-sage-700 text-white">
                Book a Session
              </Button>
            </Link>
          </nav>

          {/* Mobile Navigation */}
          <MobileNav viewer={viewer} sections={sections} />
        </div>
      </div>
    </header>
  );
}
