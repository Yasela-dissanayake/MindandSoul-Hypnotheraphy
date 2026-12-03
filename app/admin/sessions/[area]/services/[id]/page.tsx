import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ExternalLink, Globe, Tag, Users } from "lucide-react";
import { requireAdminPage } from "@/lib/authz";
import { db } from "@/lib/db";
import { coverUrl } from "@/lib/covers";
import { SESSION_AREAS, areaHref, areaOf, serviceEditHref } from "@/lib/session-areas";
import { viewerTimezone } from "@/lib/viewer-tz";
import { CoverUpload } from "@/components/admin/cover-upload";
import { EditorTabs, TabPanel } from "@/components/admin/editor-tabs";
import { SessionOptionsEditor, SessionServiceForm } from "@/components/admin/session-service-editor";
import { cn } from "@/lib/utils";

const SITE_PATH = { HYPNOTHERAPY: "/hypnotherapy", REIKI_HEALING: "/reiki-healing", ANIMAL_REIKI: "/reiki-healing" } as const;

/**
 * One session service in the admin, in tabs: its prices and packages, its website page (name, text, length and
 * booking, cover photo), and the clients who bought it. /admin/sessions/<area>/services/<id>?tab=clients
 */
export default async function SessionServiceEditPage({ params, searchParams }: { params: Promise<{ area: string; id: string }>; searchParams: Promise<{ tab?: string }> }) {
  await requireAdminPage();
  const [{ area, id }, { tab }] = await Promise.all([params, searchParams]);
  const [s, tz, packs] = await Promise.all([
    db.sessionService.findUnique({
      where: { id },
      include: {
        options: { orderBy: [{ order: "asc" }, { sessions: "asc" }], include: { _count: { select: { bookings: true } } } },
        _count: { select: { plans: true } },
        plans: {
          where: { userId: { not: null } },
          orderBy: { createdAt: "desc" },
          take: 200,
          select: {
            id: true,
            title: true,
            totalSessions: true,
            completedAt: true,
            createdAt: true,
            user: { select: { id: true, name: true, email: true } },
            _count: { select: { bookings: { where: { status: "CONFIRMED" } } } },
          },
        },
      },
    }),
    viewerTimezone(),
    // Self-Paced Healing Journeys a price's recorded version can link to.
    db.learningPackage.findMany({ where: { archived: false }, orderBy: [{ order: "asc" }, { title: "asc" }], select: { id: true, title: true, published: true } }),
  ]);
  if (!s) notFound();
  if (area !== areaOf(s.category)) redirect(serviceEditHref(s.id, s.category)); // moved to the other website tab
  const clients = s.plans.filter((p) => p.user);
  const active = clients.filter((p) => !p.completedAt).length;
  const noAed = s.options.filter((o) => !o.priceAed).length;
  const when = (d: Date) => d.toLocaleDateString("en-AU", { timeZone: tz, day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="space-y-6">
      <Link href={`${areaHref(areaOf(s.category))}#services`} className="inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800">
        <ArrowLeft className="h-4 w-4" /> {SESSION_AREAS[areaOf(s.category)].label}
      </Link>
      <section className="space-y-2 rounded-2xl bg-white p-5 ring-1 ring-stone-200">
        <h1 className="font-serif text-3xl text-stone-800">{s.title}</h1>
        {s.tagline && <p className="text-stone-600">{s.tagline}</p>}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className={cn("rounded-full px-2.5 py-1 font-medium", s.published ? "bg-sage-100 text-sage-800" : "bg-amber-100 text-amber-900")}>
            {s.published ? "On the website" : "Hidden"}
          </span>
          <span className="rounded-full bg-stone-100 px-2.5 py-1 font-medium text-stone-600">
            {s.options.length} price{s.options.length === 1 ? "" : "s"}
          </span>
          <span className="rounded-full bg-stone-100 px-2.5 py-1 font-medium text-stone-600">
            {[s.inPerson && "In person", s.online && "Online"].filter(Boolean).join(" & ") || "No way to attend set"}
            {s.enquiryOnly ? " · enquiry only" : ""}
          </span>
          {s.published && (
            <a
              href={`${SITE_PATH[s.category]}/${s.slug}`}
              target="_blank"
              rel="noreferrer"
              className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-sage-800 underline-offset-2 hover:underline"
            >
              View on website <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </section>

      <EditorTabs
        label="Session sections"
        initial={tab}
        tabs={[
          {
            id: "prices",
            label: "Prices & packages",
            icon: <Tag className="h-4 w-4" />,
            count: s.options.length,
            alert: s.options.length === 0 || noAed > 0,
            content: (
              <TabPanel>
                <SessionOptionsEditor
                  serviceId={s.id}
                  options={s.options.map((o) => ({
                    id: o.id,
                    title: o.title,
                    sessions: o.sessions,
                    price: o.price,
                    priceAed: o.priceAed,
                    mode: o.mode,
                    note: o.note ?? "",
                    recorded: o.recorded,
                    selfPacedId: o.selfPacedId,
                  }))}
                  packs={packs}
                />
              </TabPanel>
            ),
          },
          {
            id: "website",
            label: "Website page",
            icon: <Globe className="h-4 w-4" />,
            content: (
              <TabPanel>
                <SessionServiceForm
                  service={{
                    id: s.id,
                    slug: s.slug,
                    title: s.title,
                    category: s.category,
                    tagline: s.tagline ?? "",
                    summary: s.summary ?? "",
                    body: s.body ?? "",
                    details: s.details ?? "",
                    highlights: s.highlights ?? "",
                    planService: s.planService ?? "HYPNOTHERAPY",
                    minutes: s.minutes,
                    lengthLabel: s.lengthLabel ?? "",
                    inPerson: s.inPerson,
                    online: s.online,
                    enquiryOnly: s.enquiryOnly,
                    published: s.published,
                    clients: s._count.plans,
                  }}
                  cover={<CoverUpload kind="session" id={s.id} url={coverUrl("session", s)} />}
                />
              </TabPanel>
            ),
          },
          {
            id: "clients",
            label: "Clients",
            icon: <Users className="h-4 w-4" />,
            count: clients.length,
            content: (
              <TabPanel
                title="Clients"
                hint={`Everyone who bought this session or one of its packages${clients.length ? ` (${active} still having sessions)` : ""}. Open a client to see their bookings and plan.`}
              >
                {clients.length === 0 ? (
                  <p className="text-sm text-stone-500">Nobody has bought this session yet.</p>
                ) : (
                  <ul className="divide-y divide-stone-100 rounded-xl text-sm ring-1 ring-stone-200">
                    {clients.map((p) => (
                      <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                        <Link href={`/admin/clients/${p.user!.id}?tab=sessions`} className="min-w-0 hover:underline">
                          <span className="font-medium text-stone-800">{p.user!.name || p.user!.email}</span>
                          <span className="block text-xs text-stone-500">
                            {p.title} · since {when(p.createdAt)}
                          </span>
                        </Link>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-xs",
                            p.completedAt ? "bg-stone-100 text-stone-600" : "bg-sage-100 text-sage-800",
                          )}
                        >
                          {p.completedAt
                            ? "Finished"
                            : p.totalSessions
                              ? `${p._count.bookings} of ${p.totalSessions} session${p.totalSessions === 1 ? "" : "s"} booked`
                              : `${p._count.bookings} booked`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </TabPanel>
            ),
          },
        ]}
      />
    </div>
  );
}
