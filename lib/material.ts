import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export const resourceSelect = { id: true, title: true, description: true, kind: true, url: true } satisfies Prisma.ResourceSelect;

/** A session client's plans with weeks, material, tasks and trackers, plus personal files not in any plan. */
export async function getSessionMaterial(userId: string) {
  const plans = await db.plan.findMany({
    where: { userId },
    orderBy: [{ completedAt: "asc" }, { createdAt: "asc" }],
    include: {
      modules: { orderBy: [{ order: "asc" }, { title: "asc" }] },
      items: { orderBy: { order: "asc" }, include: { resource: { select: resourceSelect } } },
      tasks: { where: { paused: false }, select: { id: true, moduleId: true, title: true, instructions: true, recurrence: true, startDay: true, endDay: true } },
      trackers: { where: { active: true }, orderBy: { order: "asc" }, select: { id: true, title: true, description: true } },
    },
  });
  const inPlans = new Set(plans.flatMap((p) => p.items.map((i) => i.resourceId)));
  const personal = await db.resource.findMany({
    where: { personalForUserId: userId, id: { notIn: [...inPlans] } },
    select: resourceSelect,
    orderBy: { createdAt: "desc" },
  });
  return { plans, personal };
}

/** A student's courses with modules, material, their progress and certificate. */
export async function getStudentCourses(userId: string) {
  const enrollments = await db.enrollment.findMany({
    where: { userId, course: { archived: false } },
    orderBy: { startedAt: "asc" },
    include: {
      progress: { select: { moduleId: true } },
      // Their group class: its days, class link and Rangika's messages to the group.
      intake: {
        select: {
          note: true,
          zoomUrl: true,
          dates: { orderBy: { startsAt: "asc" }, select: { startsAt: true, endsAt: true } },
          messages: { orderBy: { createdAt: "desc" }, take: 10, select: { id: true, subject: true, body: true, createdAt: true, reads: { where: { userId }, select: { readAt: true } } } },
        },
      },
      course: {
        include: {
          modules: { orderBy: [{ order: "asc" }, { title: "asc" }] },
          items: { orderBy: [{ order: "asc" }, { createdAt: "asc" }], include: { resource: { select: resourceSelect } } },
          dates: { orderBy: { startsAt: "asc" } },
        },
      },
    },
  });
  // Private classes they bought for these trainings: the class days still to book.
  const privatePlans = await db.plan.findMany({
    where: { userId, completedAt: null, selfPaced: false, sessionService: { courseId: { in: enrollments.map((e) => e.courseId) } } },
    select: {
      id: true,
      totalSessions: true,
      sessionService: { select: { courseId: true } },
      _count: { select: { bookings: { where: { status: "CONFIRMED", recorded: false } } } },
    },
  });
  return enrollments.map((e) => {
    const done = new Set(e.progress.map((p) => p.moduleId));
    const pp = privatePlans.find((p) => p.sessionService?.courseId === e.courseId);
    return {
      enrollmentId: e.id,
      course: e.course,
      myDates: e.intake?.dates ?? null,
      group: e.intake
        ? {
            note: e.intake.note,
            zoomUrl: e.intake.zoomUrl,
            // read = they pressed "Mark as read"
            messages: e.intake.messages.map(({ reads, ...m }) => ({ ...m, read: reads.length > 0 })),
          }
        : null,
      privateClasses: pp ? { planId: pp.id, left: Math.max(0, (pp.totalSessions ?? 0) - pp._count.bookings), total: pp.totalSessions ?? 0 } : null,
      completedAt: e.completedAt,
      certificate: e.certificateKey ? { name: e.certificateName ?? "Certificate", at: e.certificateAt } : null,
      doneModules: done,
      modulesDone: e.course.modules.filter((m) => done.has(m.id)).length,
    };
  });
}
