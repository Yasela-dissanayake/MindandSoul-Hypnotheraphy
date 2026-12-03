import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { parseTrackerFields } from "@/lib/catalog";
import { coverUrl } from "@/lib/covers";

const include = {
  modules: { orderBy: [{ order: "asc" }, { title: "asc" }] },
  items: { orderBy: { order: "asc" }, include: { resource: { select: { id: true, title: true, kind: true } } } },
  tasks: { orderBy: [{ order: "asc" }, { createdAt: "asc" }], include: { resource: { select: { id: true, title: true, kind: true } } } },
  prompts: { orderBy: { day: "asc" } },
  trackers: { orderBy: [{ order: "asc" }, { createdAt: "asc" }], include: { _count: { select: { entries: true } } } },
} satisfies Prisma.PlanInclude;

/** Session plans (a client's or ready-made packages) with everything the editor needs, as plain objects. */
export async function loadPlansForEditor(where: Prisma.PlanWhereInput) {
  const plans = await db.plan.findMany({ where, include, orderBy: [{ completedAt: "asc" }, { createdAt: "asc" }] });
  return plans.map((p) => ({
    id: p.id,
    userId: p.userId,
    title: p.title,
    description: p.description,
    service: p.service,
    sessionServiceId: p.sessionServiceId, // linked = the client books their sessions online
    totalSessions: p.totalSessions,
    currentSession: p.currentSession,
    startDate: p.startDate,
    clientNote: p.clientNote,
    meetingLink: p.meetingLink,
    completed: Boolean(p.completedAt),
    modules: p.modules.map((m) => ({ id: m.id, title: m.title, description: m.description })),
    items: p.items.map((i) => ({ id: i.id, moduleId: i.moduleId, note: i.note, resource: i.resource })),
    tasks: p.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      instructions: t.instructions,
      moduleId: t.moduleId,
      resourceId: t.resourceId,
      resource: t.resource,
      recurrence: t.recurrence,
      startDay: t.startDay,
      endDay: t.endDay,
      paused: t.paused,
    })),
    prompts: p.prompts.map((x) => ({ id: x.id, day: x.day, text: x.text })),
    trackers: p.trackers.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      fields: parseTrackerFields(t.fields),
      active: t.active,
      entries: t._count.entries,
    })),
  }));
}

export type EditorPlan = Awaited<ReturnType<typeof loadPlansForEditor>>[number];

/** Library items for pickers. Personal files only for their owner. */
export async function loadLibraryOptions(forUserId?: string) {
  return db.resource.findMany({
    where: forUserId ? { OR: [{ personalForUserId: null }, { personalForUserId: forUserId }] } : { personalForUserId: null },
    select: { id: true, title: true, kind: true, tag: true, personalForUserId: true },
    orderBy: [{ kind: "asc" }, { title: "asc" }],
  });
}

export type LibraryOption = Awaited<ReturnType<typeof loadLibraryOptions>>[number];

/** Courses with modules and items for the course editor. */
export async function loadCourseForEditor(courseId: string) {
  const c = await db.course.findUnique({
    where: { id: courseId },
    include: {
      modules: { orderBy: [{ order: "asc" }, { title: "asc" }] },
      items: { orderBy: [{ order: "asc" }, { createdAt: "asc" }], include: { resource: { select: { id: true, title: true, kind: true } } } },
      _count: { select: { enrollments: true, purchases: { where: { status: "PAID" } } } },
      includes: { select: { id: true, title: true }, orderBy: { order: "asc" } },
      includedIn: { select: { id: true, title: true }, orderBy: { order: "asc" } },
      intakes: {
        orderBy: { createdAt: "asc" },
        include: {
          dates: { orderBy: { startsAt: "asc" }, select: { date: true, start: true, end: true, startsAt: true } },
          // The group's students (a bundle's students are enrolled in each of its classes: listed once).
          enrollments: { distinct: ["userId"], orderBy: { startedAt: "asc" }, select: { user: { select: { id: true, name: true, email: true } } } },
          messages: { orderBy: { createdAt: "desc" }, take: 20, select: { id: true, subject: true, body: true, sentTo: true, createdAt: true } },
        },
      },
    },
  });
  if (!c) return null;
  // Class dates soonest first; ones that have finished go to the end.
  const now = Date.now();
  const intakes = c.intakes
    .map((i) => ({
      id: i.id,
      seats: i.seats,
      note: i.note ?? "",
      zoomUrl: i.zoomUrl ?? "",
      dates: i.dates.map(({ date, start, end }) => ({ date, start, end })),
      firstAt: i.dates[0]?.startsAt.toISOString() ?? null,
      past: i.dates.length > 0 && i.dates[i.dates.length - 1].startsAt.getTime() < now,
      students: i.enrollments.map((e) => ({ id: e.user.id, name: e.user.name || e.user.email, email: e.user.email })),
      messages: i.messages.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })),
    }))
    .sort((a, b) => Number(a.past) - Number(b.past) || (a.firstAt ?? "").localeCompare(b.firstAt ?? ""));
  return {
    id: c.id,
    title: c.title,
    description: c.description,
    archived: c.archived,
    // Nothing to lose: no students and no payments.
    canDelete: c._count.enrollments === 0 && c._count.purchases === 0,
    students: c._count.enrollments,
    coverUrl: coverUrl("course", c),
    website: {
      slug: c.slug,
      summary: c.summary ?? "",
      details: c.details ?? "",
      format: c.format ?? "",
      schedule: c.schedule ?? "",
      price: c.price,
      priceAed: c.priceAed,
      prerequisite: c.prerequisite ?? "",
      highlights: c.highlights ?? "",
      track: c.track,
      seats: c.seats,
      published: c.published,
    },
    // The scheduled class dates students choose from (Perth time).
    intakes,
    // A bundle enrolls students in these classes instead of having content of its own.
    includes: c.includes,
    includedIn: c.includedIn,
    hasStudents: c._count.enrollments > 0,
    modules: c.modules.map((m) => ({ id: m.id, title: m.title, description: m.description })),
    items: c.items.map((i) => ({ id: i.id, moduleId: i.moduleId, note: i.note, extra: i.extra, resource: i.resource, createdAt: i.createdAt.toISOString() })),
  };
}

export type EditorCourse = NonNullable<Awaited<ReturnType<typeof loadCourseForEditor>>>;
