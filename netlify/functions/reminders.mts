// Netlify scheduled function: every 5 minutes it runs the site's reminder job (/api/cron/reminders):
// class and session reminders (the day before and 30 minutes before), clients' daily task reminders and
// Rangika's daily summary. Needs CRON_SECRET set in Netlify (Site configuration → Environment variables),
// the same value the API route checks. Scheduled functions only run on the published (production) site.

export default async function reminders() {
  const site = (process.env.URL || process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  const secret = process.env.CRON_SECRET;
  if (!site || !secret) {
    console.error("Reminders not run: URL or CRON_SECRET is missing");
    return new Response("Missing configuration", { status: 500 });
  }
  const res = await fetch(`${site}/api/cron/reminders`, { headers: { authorization: `Bearer ${secret}` } });
  const body = await res.text();
  if (!res.ok) console.error("Reminders failed:", res.status, body.slice(0, 300));
  else console.log("Reminders:", body.slice(0, 300));
  return new Response(null, { status: res.ok ? 200 : 502 });
}

export const config = { schedule: "*/5 * * * *" };
