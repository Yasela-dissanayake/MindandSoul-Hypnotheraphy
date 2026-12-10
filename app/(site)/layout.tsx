import type React from "react";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { Toaster } from "@/components/ui/sonner";
import { ViewerProvider } from "@/components/site/viewer-context";
import { ScrollReveal } from "@/components/site/scroll-reveal";
import { getSiteViewer } from "@/lib/site-viewer";

export default async function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Who is signed in (null for visitors): the menu shows their name, and the booking, checkout and
  // enquiry forms fill in their details.
  const viewer = await getSiteViewer();
  return (
    <ViewerProvider viewer={viewer}>
      <SiteHeader />
      {children}
      <SiteFooter />
      {/* Sections and cards fade up as they scroll into view (each page fades in: see template.tsx) */}
      <ScrollReveal />
      {/* Pop-up messages, e.g. when an enquiry couldn't be sent (a sent one shows a thank-you in the form) */}
      <Toaster position="top-center" />
    </ViewerProvider>
  );
}
