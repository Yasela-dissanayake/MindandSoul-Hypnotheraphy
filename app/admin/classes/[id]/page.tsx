import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, BookOpen, CheckCircle2, ExternalLink, Globe, GraduationCap, Layers, LayoutDashboard, Receipt, User, Users } from "lucide-react";
import { requireAdminPage } from "@/lib/authz";
import { db } from "@/lib/db";
import { loadCourseForEditor, loadLibraryOptions } from "@/lib/admin-plans";
import { CourseDetails, CourseMaterialEditor, CourseModulesEditor, CourseStudents, CourseWebsiteForm } from "@/components/admin/course-editor";
import { CoverUpload } from "@/components/admin/cover-upload";
import { GroupClasses } from "@/components/admin/class-intakes";
import { EditorTabs, TabPanel } from "@/components/admin/editor-tabs";
import { MarkSeenButton } from "@/components/admin/mark-seen-button";
import { cn } from "@/lib/utils";
import { money } from "@/lib/learning";
import { viewerTimezone } from "@/lib/viewer-tz";
import { intakeSummary } from "@/lib/class-intakes";
import { PrivateClasses, PrivateStudents, StudyPackPicker } from "@/components/admin/training-options";

/** "2 days, 3 hours each" → 2 days of 180 minutes: the starting point for private classes. */
function lengthFromFormat(format: string | null | undefined) {
  const days = Number(/(\d+)\s*days?/i.exec(format ?? "")?.[1]) || 2;
  const hours = Number(/(\d+(?:\.\d+)?)\s*hours?/i.exec(format ?? "")?.[1]) || 3;
  return { days, minutes: Math.round(hours * 60) };
}

const perthDay = (date: string) => new Date(`${date}T12:00:00+08:00`).toLocaleDateString("en-AU", { timeZone: "Australia/Perth", day: "numeric", month: "short", year: "numeric" });

/**
 * One Reiki Training in the admin, in tabs: an Overview of what's set up, the class content, group classes,
 * private classes, the self-paced pack, students & payments, and the website page.
 * /admin/classes/<id>?tab=group opens a tab directly.
 */
export default async function CourseAdminPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  await requireAdminPage();
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  const tz = await viewerTimezone();
  const [course, library, enrollments, clients, sales, classOptions, extra, packs] = await Promise.all([
    loadCourseForEditor(id),
    loadLibraryOptions(),
    db.enrollment.findMany({
      where: { courseId: id },
      orderBy: [{ completedAt: "asc" }, { startedAt: "desc" }],
      include: { user: { select: { id: true, name: true, email: true } }, _count: { select: { progress: true } } },
    }),
    db.user.findMany({ where: { role: "CLIENT", status: { not: "FINISHED" } }, select: { id: true, name: true, email: true }, orderBy: { name: "asc" } }),
    db.coursePurchase.findMany({
      where: { courseId: id, status: "PAID" },
      orderBy: { paidAt: "desc" },
      take: 50,
      include: { intake: { select: { dates: { orderBy: { startsAt: "asc" }, select: { startsAt: true } } } } },
    }),
    // For the "Bundle" choices in the website form.
    db.course.findMany({
      where: { archived: false },
      orderBy: [{ order: "asc" }, { title: "asc" }],
      select: { id: true, title: true, _count: { select: { includes: true } } },
    }),
    // Private classes (their hidden booking service and who bought them) and the study pack.
    db.course.findUnique({
      where: { id },
      select: {
        format: true,
        privateClasses: true,
        studyPackId: true,
        privateService: {
          select: {
            minutes: true,
            options: { orderBy: { order: "asc" }, take: 1, select: { sessions: true, price: true, priceAed: true } },
            plans: {
              where: { userId: { not: null } },
              orderBy: { createdAt: "desc" },
              select: {
                userId: true,
                totalSessions: true,
                completedAt: true,
                user: { select: { name: true, email: true } },
                _count: { select: { bookings: { where: { status: "CONFIRMED" } } } },
              },
            },
          },
        },
      },
    }),
    db.learningPackage.findMany({ where: { archived: false }, orderBy: [{ order: "asc" }, { title: "asc" }], select: { id: true, title: true, published: true } }),
  ]);
  if (!course || !extra) notFound();
  // Who paid on the website for this class (or a bundle that includes it): removing them takes that away.
  const paidRows = await db.coursePurchase.findMany({
    where: { status: "PAID", userId: { not: null }, courseId: { in: [id, ...course.includedIn.map((b) => b.id)] } },
    select: { userId: true, amount: true, currency: true },
  });
  const paidBy = new Map(paidRows.map((p) => [p.userId!, money(p.amount, p.currency)]));
  const ps = extra.privateService;
  const opt = ps?.options[0];
  const fromFormat = lengthFromFormat(extra.format);
  const privateStudents = (ps?.plans ?? []).map((p) => ({
    userId: p.userId!,
    name: p.user?.name || p.user?.email || "Client",
    booked: p._count.bookings,
    total: p.totalSessions ?? 0,
    finished: Boolean(p.completedAt),
  }));
  const privateIds = new Set(privateStudents.map((s) => s.userId));
  const enrolledIds = new Set(enrollments.map((e) => e.userId));
  const isBundle = course.includes.length > 0;
  const onWebsite = course.website.published && !course.archived;

  // What the Overview and the tab dots need.
  const upcoming = course.intakes.filter((i) => !i.past);
  const noLink = upcoming.filter((i) => !i.zoomUrl).length;
  const next = upcoming[0];
  const pack = packs.find((p) => p.id === extra.studyPackId) ?? null;
  const newSales = sales.filter((p) => !p.seenAt).length;
  const privatePrice = opt?.price ?? 0;
  const privateNeedsPrice = extra.privateClasses && !privatePrice;

  const overview = (
    <div className="space-y-5">
      {isBundle && (
        <TabPanel>
          <div className="space-y-2 text-sm text-stone-700">
            <p className="flex items-center gap-2 font-medium text-stone-800">
              <Layers className="h-4 w-4 text-sage-700" /> This is a bundle
            </p>
            <p>People who buy it are enrolled in each class below, and see that class&apos;s content and certificate. Add the content and manage students there.</p>
            <ul className="list-inside list-disc">
              {course.includes.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/classes/${c.id}`} className="text-sage-800 underline-offset-2 hover:underline">
                    {c.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </TabPanel>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <OverviewCard
          tab="website"
          icon={<Globe className="h-5 w-5" />}
          title="Website page"
          status={onWebsite ? "good" : "todo"}
          lines={[
            onWebsite ? "On the website" : course.archived ? "Hidden class" : "Not on the website yet",
            course.website.price ? `Group class price ${money(course.website.price, "aud")}` : "No group class price yet",
          ]}
        />
        <OverviewCard
          tab="group"
          icon={<Users className="h-5 w-5" />}
          title="Group classes"
          status={noLink ? "todo" : upcoming.length ? "good" : "idle"}
          lines={[
            upcoming.length ? `${upcoming.length} upcoming group${upcoming.length === 1 ? "" : "s"}` : "No upcoming groups (the website says “coming soon”)",
            next
              ? `Next: ${next.note || "group"} from ${perthDay(next.dates[0]?.date ?? "")} · ${next.students.length}${next.seats !== null ? ` of ${next.seats}` : ""} students`
              : "",
            noLink ? `${noLink} group${noLink === 1 ? " has" : "s have"} no class link yet` : "",
          ]}
        />
        <OverviewCard
          tab="private"
          icon={<User className="h-5 w-5" />}
          title="Private 1-to-1 classes"
          status={privateNeedsPrice ? "todo" : extra.privateClasses ? "good" : "idle"}
          lines={[
            extra.privateClasses ? "Offered on the website" : "Not offered",
            extra.privateClasses ? (privatePrice ? `${money(privatePrice, "aud")} for ${opt?.sessions ?? fromFormat.days} class days` : "Add a price so people can book") : "",
            privateStudents.length ? `${privateStudents.length} private student${privateStudents.length === 1 ? "" : "s"}` : "",
          ]}
        />
        <OverviewCard
          tab="selfpaced"
          icon={<BookOpen className="h-5 w-5" />}
          title="Self-paced study pack"
          status={pack?.published ? "good" : "idle"}
          lines={[pack ? pack.title : "No study pack yet (the website says “coming soon”)", pack && !pack.published ? "The pack is still a draft" : ""]}
        />
        <OverviewCard
          tab="students"
          icon={<GraduationCap className="h-5 w-5" />}
          title={isBundle ? "Payments" : "Students & payments"}
          status={newSales ? "todo" : "idle"}
          lines={[
            isBundle ? "Bundle students are listed in each included class" : `${enrollments.length} student${enrollments.length === 1 ? "" : "s"} enrolled`,
            `${sales.length} paid on the website`,
            newSales ? `${newSales} new payment${newSales === 1 ? "" : "s"} to look at` : "",
          ]}
        />
        {!isBundle && (
          <OverviewCard
            tab="content"
            icon={<LayoutDashboard className="h-5 w-5" />}
            title="Class content"
            status={course.modules.length || course.items.length ? "good" : "idle"}
            lines={[
              `${course.modules.length} module${course.modules.length === 1 ? "" : "s"} · ${course.items.length} material item${course.items.length === 1 ? "" : "s"}`,
              course.includedIn.length ? `Also sold in: ${course.includedIn.map((b) => b.title).join(", ")}` : "",
            ]}
          />
        )}
      </div>
    </div>
  );

  const content = !isBundle && (
    <TabPanel>
      {course.includedIn.length > 0 && (
        <p className="text-sm text-stone-500">Also sold in: {course.includedIn.map((b) => b.title).join(", ")}. Bundle buyers are enrolled here and see this content.</p>
      )}
      <EditorTabs
        variant="sub"
        label="Class content"
        tabs={[
          { id: "modules", label: "Modules", count: course.modules.length, content: <CourseModulesEditor course={course} /> },
          { id: "material", label: "Material & extras", count: course.items.length, content: <CourseMaterialEditor course={course} library={library} /> },
        ]}
      />
    </TabPanel>
  );

  const payments =
    sales.length === 0 ? (
      <p className="text-sm text-stone-500">Nobody has paid on the website yet.</p>
    ) : (
      <ul className="divide-y divide-stone-100 rounded-xl text-sm ring-1 ring-stone-200">
        {sales.map((p) => (
          <li key={p.id} className={cn("flex flex-wrap items-center justify-between gap-2 px-3 py-2", !p.seenAt && "bg-sage-50")}>
            <span>
              {!p.seenAt && <span className="mr-2 rounded bg-sage-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">New</span>}
              <span className="text-stone-800">{p.name}</span>
              <span className="text-stone-500">
                {" "}
                · {p.email}
                {p.phone ? ` · ${p.phone}` : ""}
              </span>
              {p.intake && <span className="block text-xs text-sage-700">Group: {intakeSummary(p.intake)} (Perth)</span>}
            </span>
            <span className="flex items-center gap-2 text-stone-500">
              {money(p.amount, p.currency)} · {p.paidAt?.toLocaleDateString("en-AU", { timeZone: tz, day: "numeric", month: "short", year: "numeric" })}
              {!p.seenAt && <MarkSeenButton kind="courses" id={p.id} />}
            </span>
          </li>
        ))}
      </ul>
    );

  const students = (
    <TabPanel>
      {isBundle ? (
        <div className="space-y-3">
          <p className="text-sm text-stone-500">Bundle buyers are enrolled in each included class: manage them, their progress and certificates there.</p>
          {payments}
        </div>
      ) : (
        <EditorTabs
          variant="sub"
          label="Students and payments"
          initial={newSales ? "payments" : "enrolled"}
          tabs={[
            {
              id: "enrolled",
              label: "Enrolled students",
              count: enrollments.length,
              hint: "Everyone who can see this class: group, private and added by you. Upload each student's certificate when they finish.",
              content: (
                <>
                  <CourseStudents
                    courseId={id}
                    totalModules={course.modules.length}
                    students={enrollments.map((e) => ({
                      enrollmentId: e.id,
                      userId: e.user.id,
                      name: e.user.name || e.user.email,
                      email: e.user.email,
                      modulesDone: e._count.progress,
                      completed: Boolean(e.completedAt),
                      hasCertificate: Boolean(e.certificateKey),
                      startedAt: e.startedAt.toISOString(),
                      paid: paidBy.get(e.user.id) ?? null,
                    }))}
                    candidates={clients.filter((c) => !enrolledIds.has(c.id)).map((c) => ({ id: c.id, name: `${c.name || c.email} (${c.email})` }))}
                  />
                </>
              ),
            },
            { id: "payments", label: "Website payments", count: sales.length, alert: newSales > 0, content: payments },
          ]}
        />
      )}
    </TabPanel>
  );

  const tabs = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" />, content: overview },
    ...(content ? [{ id: "content", label: "Class content", icon: <BookOpen className="h-4 w-4" />, content }] : []),
    {
      id: "group",
      label: "Group classes",
      icon: <Users className="h-4 w-4" />,
      count: upcoming.length,
      alert: noLink > 0,
      content: (
        <GroupClasses
          courseId={course.id}
          intakes={course.intakes}
          defaultSeats={course.website.seats}
          dayPlan={fromFormat}
          candidates={clients.map((c) => ({ id: c.id, label: `${c.name || c.email} (${c.email})`, privateStudent: privateIds.has(c.id) }))}
        />
      ),
    },
    {
      id: "private",
      label: "Private classes",
      icon: <User className="h-4 w-4" />,
      alert: privateNeedsPrice,
      content: (
        <TabPanel>
          <EditorTabs
            variant="sub"
            label="Private classes"
            tabs={[
              {
                id: "settings",
                label: "Settings & price",
                alert: privateNeedsPrice,
                content: (
                  <PrivateClasses
                    courseId={course.id}
                    onWebsite={onWebsite}
                    settings={{
                      offered: extra.privateClasses,
                      days: opt?.sessions ?? fromFormat.days,
                      minutes: ps?.minutes ?? fromFormat.minutes,
                      price: opt?.price ?? null,
                      priceAed: opt?.priceAed ?? null,
                      students: privateStudents,
                    }}
                  />
                ),
              },
              { id: "students", label: "Private students", count: privateStudents.length, content: <PrivateStudents students={privateStudents} /> },
            ]}
          />
        </TabPanel>
      ),
    },
    {
      id: "selfpaced",
      label: "Self-paced pack",
      icon: <BookOpen className="h-4 w-4" />,
      content: (
        <TabPanel>
          <StudyPackPicker courseId={course.id} current={extra.studyPackId} packs={packs} />
        </TabPanel>
      ),
    },
    {
      id: "students",
      label: isBundle ? "Payments" : "Students",
      icon: <Receipt className="h-4 w-4" />,
      count: isBundle ? sales.length : enrollments.length,
      alert: newSales > 0,
      content: students,
    },
    {
      id: "website",
      label: "Website page",
      icon: <Globe className="h-4 w-4" />,
      alert: !onWebsite && !course.archived,
      content: (
        <TabPanel>
          <CourseWebsiteForm
            course={course}
            classOptions={classOptions.map((c) => ({ id: c.id, title: c.title, isBundle: c._count.includes > 0 }))}
            cover={<CoverUpload kind="course" id={course.id} url={course.coverUrl} />}
          />
        </TabPanel>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Link href="/admin/classes" className="inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800">
        <ArrowLeft className="h-4 w-4" /> All classes
      </Link>
      <section className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-stone-200">
        <CourseDetails course={course} />
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Chip on={onWebsite}>{onWebsite ? "On the website" : "Not on the website"}</Chip>
          {isBundle && <Chip on>Bundle of {course.includes.length}</Chip>}
          <Chip on={upcoming.length > 0}>
            {upcoming.length ? `${upcoming.length} upcoming group${upcoming.length === 1 ? "" : "s"}` : "No upcoming groups"}
          </Chip>
          <Chip on={extra.privateClasses}>{extra.privateClasses ? "Private classes offered" : "No private classes"}</Chip>
          <Chip on={Boolean(pack?.published)}>{pack ? `Study pack: ${pack.title}` : "No study pack"}</Chip>
          {onWebsite && course.website.slug && (
            <a
              href={`/reiki-training/${course.website.slug}`}
              target="_blank"
              rel="noreferrer"
              className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-sage-800 underline-offset-2 hover:underline"
            >
              View on website <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </section>
      <EditorTabs label="Training sections" initial={tab} tabs={tabs} />
    </div>
  );
}

function Chip({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium", on ? "bg-sage-100 text-sage-800" : "bg-stone-100 text-stone-600")}>
      {on && <CheckCircle2 className="h-3.5 w-3.5" />}
      {children}
    </span>
  );
}

/** One area of the training on the Overview: how it stands, and a button to its tab. */
function OverviewCard({ tab, icon, title, status, lines }: { tab: string; icon: ReactNode; title: string; status: "good" | "todo" | "idle"; lines: string[] }) {
  return (
    <button
      type="button"
      data-tab-link={tab}
      className={cn(
        "group flex flex-col gap-3 rounded-2xl bg-white p-5 text-left ring-1 transition hover:shadow-sm",
        status === "todo" ? "ring-amber-300 hover:ring-amber-400" : "ring-stone-200 hover:ring-sage-300",
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 font-serif text-lg text-stone-800">
          <span className={cn("rounded-lg p-1.5", status === "todo" ? "bg-amber-100 text-amber-800" : "bg-sage-100 text-sage-700")}>{icon}</span>
          {title}
        </span>
        {status === "todo" ? <AlertTriangle className="h-4 w-4 text-amber-600" /> : status === "good" ? <CheckCircle2 className="h-4 w-4 text-sage-600" /> : null}
      </span>
      <span className="space-y-0.5 text-sm text-stone-600">
        {lines.filter(Boolean).map((l) => (
          <span key={l} className="block">
            {l}
          </span>
        ))}
      </span>
      <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-sage-800">
        Manage <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
      </span>
    </button>
  );
}
