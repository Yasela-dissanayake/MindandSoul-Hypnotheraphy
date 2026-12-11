import type React from "react";

/**
 * Wraps each website page. A template (unlike the layout) is made afresh on every page change, so each new
 * page fades in with a slight rise (.page-enter in globals.css) while the header stays put.
 * data-site-page is where the scroll animations look for sections and cards.
 */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return (
    <div data-site-page className="page-enter">
      {children}
    </div>
  );
}
