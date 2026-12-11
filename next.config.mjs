/** @type {import('next').NextConfig} */
const nextConfig = {
  // Don't advertise which framework the site runs on.
  poweredByHeader: false,
  // Security headers on every page and file:
  // - Strict-Transport-Security: browsers always use HTTPS for this site (no downgrade attacks).
  // - X-Frame-Options / frame-ancestors: other websites can't show this site inside a frame (stops "clickjacking").
  // - X-Content-Type-Options: browsers trust the declared file type (no guessing an upload is a script).
  // - Referrer-Policy: other sites only see the domain a visitor came from, never the full page address.
  // - Permissions-Policy: no camera or location; the microphone only for this site (journal voice notes).
  // - base-uri / object-src: blocks two classic ways injected HTML could load outside code.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self), usb=()" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
        ],
      },
    ];
  },
  // eslint: {
  //   ignoreDuringBuilds: true,
  // },
  // typescript: {
  //   ignoreBuildErrors: true,
  // },
  // Images: each device gets a WebP at the width it needs (instead of the full original photo).
  // Resized images are kept for 30 days; the website's own images rarely change, and uploaded
  // covers get a new address whenever they're replaced.
  images: {
    formats: ["image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  // Old web addresses (links in emails, bookmarks, Google) still work after the rename:
  // Services -> Sessions, Online Learning (/learn) -> Courses -> Self-Paced Healing Journeys.
  // Old class links (/courses/<slug> from before Reiki Training) are forwarded on by the journey pages.
  async redirects() {
    return [
      // The old long "detailed" page became one page per session (/sessions/<service>).
      { source: "/services/detailed", destination: "/sessions", permanent: true },
      { source: "/sessions/detailed", destination: "/sessions", permanent: true },
      { source: "/services", destination: "/sessions", permanent: true },
      { source: "/services/:path*", destination: "/sessions/:path*", permanent: true },
      ...[
        ["/learn", "/self-paced-healing-journeys"],
        ["/courses", "/self-paced-healing-journeys"],
        ["/portal/learning", "/portal/self-paced-healing-journeys"],
        ["/portal/courses", "/portal/self-paced-healing-journeys"],
        ["/admin/learning", "/admin/self-paced-healing-journeys"],
        ["/admin/courses", "/admin/self-paced-healing-journeys"],
      ].flatMap(([from, to]) => [
        { source: from, destination: to, permanent: true },
        { source: `${from}/:path*`, destination: `${to}/:path*`, permanent: true },
      ]),
      // Access requests were replaced by free accounts for new Google sign-ins.
      { source: "/admin/requests", destination: "/admin/clients", permanent: false },
      { source: "/request-access", destination: "/get-started", permanent: false },
    ];
  },
};

export default nextConfig;
