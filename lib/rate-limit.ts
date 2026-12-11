import { timingSafeEqual } from "crypto";

// Simple limits on how often one visitor can do something (start a payment, send a form, try to sign in),
// so nobody can fill the calendar with fake holds, claim every free promotion with made-up emails,
// flood Rangika's inbox, or guess passwords quickly.
//
// The counts are kept in the server's memory. On the VPS (one server process) that covers everything;
// on serverless hosting each instance counts on its own, which still slows an attacker down a lot.

type Hits = number[];
const buckets = new Map<string, Hits>();

/**
 * Records one attempt for `key` and says whether it's over the limit: more than `max` attempts in `windowMs`.
 * Usage: if (overLimit(`checkout:${ip}`, 10, 10 * 60_000)) return 429.
 */
export function overLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  buckets.set(key, hits);
  // Keep memory bounded: drop everything old now and then.
  if (buckets.size > 10_000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < 60 * 60_000)) buckets.delete(k);
    if (buckets.size > 10_000) buckets.clear();
  }
  return hits.length > max;
}

/**
 * The visitor's IP address, read from headers that the visitor can't fake:
 * - Netlify sets x-nf-client-connection-ip itself.
 * - On the VPS, Nginx sets X-Real-IP to the real address (proxy_set_header X-Real-IP $remote_addr).
 * - Otherwise the LAST entry of X-Forwarded-For (added by the nearest proxy); the first entries can be
 *   anything the visitor typed.
 */
export function clientIp(headers: Headers): string {
  const netlify = headers.get("x-nf-client-connection-ip")?.trim();
  if (netlify) return netlify;
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return "unknown";
}

/** The standard "slow down" reply. */
export const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";

/** Compares two secrets without leaking how many characters matched (timing-safe). */
export function sameSecret(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
