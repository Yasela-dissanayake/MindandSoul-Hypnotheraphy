"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/authz";
import { deleteObject } from "@/lib/storage";
import { isSiteImage } from "@/lib/covers";
import { uniqueCourseSlug } from "@/lib/course-sales";
import { enrollInClass } from "@/lib/class-enroll";
import { classStudents, notify } from "@/lib/notifications";
import { blank, fail, refreshAll, type ActionResult } from "./common";
import { DATE_RE, TIME_RE, perthMoment } from "@/lib/booking";
import { optimizeCover } from "@/lib/cover-optimize";
import { intakeDatesInclude, intakeLabel, intakeMembers } from "@/lib/class-intakes";
import { PRACTITIONER_EMAIL, classAddedEmail, classMessageEmail, sendMail } from "@/lib/mail";

// Courses are shared: content added here is seen by every enrolled student.

const courseSchema = z.object({
  title: z.string().trim().min(1, "Please enter a title.").max(150),
  description: z.string().max(3000).optional().nullable(),
});

const newClassSchema = z.object({
  title: z.string().trim().min(1, "Please enter the class name.").max(150),
  track: z.enum(["REIKI", "ANIMAL"]),
  summary: z.string().max(200).optional().nullable(),
  details: z.string().max(10000).optional().nullable(),
  format: z.string().max(120).optional().nullable(),
  schedule: z.string().max(200).optional().nullable(),
  prerequisite: z.string().max(120).optional().nullable(),
  highlights: z.string().max(5000).optional().nullable(),
  price: z.number({ invalid_type_error: "Please enter the AUD price." }).min(0.5, "Please enter the AUD price.").max(100000),
  priceAed: z.number({ invalid_type_error: "Please enter the AED price." }).min(2, "Please enter the AED price (at least AED 2).").max(500000),
  seats: z.number().int().min(0).max(10000).nullable().optional(),
  // The cover photo, already uploaded (R2 key).
  imageKey: z
    .string()
    .regex(/^covers\/[\w.\-\/]+$/, "The photo upload didn't work. Please choose it again.")
    .nullable()
    .optional(),
  // The class days, in Perth time.
  dates: z
    .array(z.object({ date: z.string().regex(DATE_RE, "Pick a date for every class day."), start: z.string().regex(TIME_RE, "Pick a start time for every class day."), end: z.string().regex(TIME_RE, "Pick an end time for every class day.") }))
    .max(30, "That's a lot of class days. Please keep it to 30.")
    .optional(),
  // A bundle: the classes it includes (empty = an ordinary class).
  includeIds: z.array(z.string().min(1).max(50)).max(20).optional(),
  published: z.boolean().optional(),
});

/**
 * A new Reiki Training class with everything the class page needs (website text, prices, class days,
 * cover photo, bundle), saved in one go. Modules and material are added on the class's page afterwards.
 */
export async function createCourse(input: z.input<typeof newClassSchema>): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const parsed = newClassSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the details.");
  const d = parsed.data;
  for (const x of d.dates ?? []) if (x.end <= x.start) return fail(`The class on ${x.date} ends before it starts.`);
  const includeIds = [...new Set(d.includeIds ?? [])];
  if (includeIds.length) {
    if (includeIds.length < 2) return fail("A bundle needs at least two classes.");
    const parts = await db.course.findMany({ where: { id: { in: includeIds } }, select: { id: true, _count: { select: { includes: true } } } });
    if (parts.length !== includeIds.length) return fail("One of the chosen classes no longer exists.");
    if (parts.some((p) => p._count.includes)) return fail("A bundle can't include another bundle.");
  }
  const count = await db.course.count();
  const c = await db.course.create({
    data: {
      title: d.title,
      slug: await uniqueCourseSlug(d.title),
      track: d.track,
      summary: blank(d.summary),
      description: blank(d.summary),
      details: blank(d.details),
      format: blank(d.format),
      schedule: blank(d.schedule),
      prerequisite: blank(d.prerequisite),
      highlights: blank(d.highlights),
      price: Math.round(d.price * 100),
      priceAed: Math.round(d.priceAed * 100),
      seats: d.seats ?? null,
      imageKey: d.imageKey ? await optimizeCover(d.imageKey) : null,
      published: d.published ?? false,
      order: count + 1,
      ...(includeIds.length ? { includes: { connect: includeIds.map((x) => ({ id: x })) } } : {}),
    },
  });
  // The days typed in the form become the class's first intake (students choose from its intakes).
  if (d.dates?.length) await writeIntake(c.id, null, { seats: d.seats ?? null, note: null, dates: d.dates });
  refreshAll();
  revalidatePath("/reiki-training", "layout");
  return { ok: true, data: { id: c.id } };
}

export async function updateCourse(id: string, input: z.input<typeof courseSchema>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = courseSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the details.");
  await db.course.update({ where: { id }, data: { title: parsed.data.title, description: blank(parsed.data.description) } });
  refreshAll();
  return { ok: true };
}

/** Archived courses are hidden from students but nothing is deleted. */
export async function setCourseArchived(id: string, archived: boolean): Promise<ActionResult> {
  await requireAdmin();
  await db.course.update({ where: { id }, data: { archived } });
  refreshAll();
  return { ok: true };
}

// --- On the website ----------------------------------------------------------

const websiteSchema = z.object({
  summary: z.string().max(200).optional().nullable(),
  details: z.string().max(10000).optional().nullable(),
  format: z.string().max(120).optional().nullable(),
  schedule: z.string().max(200).optional().nullable(),
  price: z.number().min(0, "The price can't be negative.").max(100000),
  // Shown (and paid) in the UAE; empty = they see the AUD price.
  priceAed: z.number().min(0, "The price can't be negative.").max(500000).nullable().optional(),
  prerequisite: z.string().max(120).optional().nullable(),
  highlights: z.string().max(5000).optional().nullable(),
  // Reiki Training menu: "Reiki" (Usui levels) or "Animal Reiki".
  track: z.enum(["REIKI", "ANIMAL"]).optional(),
  // For a bundle: the classes it includes (empty = an ordinary class).
  includeIds: z.array(z.string().min(1).max(50)).max(20).optional(),
  seats: z.number().int().min(0).max(10000).nullable(),
  published: z.boolean(),
});

/** Price, dates and text for the class's Reiki Training page, and whether it is on the website. */
export async function updateCourseWebsite(id: string, input: z.input<typeof websiteSchema>): Promise<ActionResult<{ slug: string }>> {
  await requireAdmin();
  const parsed = websiteSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the details.");
  const d = parsed.data;
  const course = await db.course.findUnique({
    where: { id },
    select: { title: true, slug: true, archived: true, _count: { select: { enrollments: true, includedIn: true } } },
  });
  if (!course) return fail("Class not found.");
  const price = Math.round(d.price * 100);
  const priceAed = d.priceAed ? Math.round(d.priceAed * 100) : null;
  if (priceAed !== null && priceAed < 200) return fail("The AED price must be at least AED 2.");

  // Bundle checks: only ordinary classes can go in a bundle, and a bundle has no students of its own.
  const includeIds = [...new Set((d.includeIds ?? []).filter((x) => x !== id))];
  if (includeIds.length) {
    if (includeIds.length < 2) return fail("A bundle needs at least two classes.");
    if (course._count.includedIn) return fail("This class is part of a bundle, so it can't be a bundle itself.");
    if (course._count.enrollments) return fail("Students are enrolled in this class directly, so it can't become a bundle. Create a new class for the bundle.");
    const parts = await db.course.findMany({ where: { id: { in: includeIds } }, select: { id: true, _count: { select: { includes: true } } } });
    if (parts.length !== includeIds.length) return fail("One of the chosen classes no longer exists.");
    if (parts.some((p) => p._count.includes)) return fail("A bundle can't include another bundle.");
  }
  if (d.published && price < 50) return fail("Add a price before putting the class on the website.");
  // Bundles are priced too. Both currencies are needed before it goes on the website.
  if (d.published && priceAed === null) return fail("Add the AED price too before putting the class on the website (visitors in the UAE see it).");
  if (d.published && course.archived) return fail("This class is hidden. Show it to students again first.");
  const slug = course.slug ?? (await uniqueCourseSlug(course.title, id));
  await db.course.update({
    where: { id },
    data: {
      slug,
      summary: blank(d.summary),
      details: blank(d.details),
      format: blank(d.format),
      schedule: blank(d.schedule),
      price,
      priceAed,
      prerequisite: blank(d.prerequisite),
      highlights: blank(d.highlights),
      ...(d.track ? { track: d.track } : {}),
      seats: d.seats,
      published: d.published,
      ...(d.includeIds ? { includes: { set: includeIds.map((x) => ({ id: x })) } } : {}),
    },
  });
  refreshAll();
  revalidatePath("/reiki-training", "layout");
  return { ok: true, data: { slug } };
}

/** Only courses with no students and no payments can be deleted; others are hidden instead. */
/**
 * Deletes a class with its modules, material list and class days (Library files stay in the Library).
 * A class with students or payments is hidden instead, so nobody loses what they paid for.
 * Unfinished checkouts are removed with it; one started in the last 2 hours may still be paid, so it waits.
 */
export async function deleteCourse(id: string): Promise<ActionResult> {
  await requireAdmin();
  const c = await db.course.findUnique({
    where: { id },
    select: { imageKey: true, _count: { select: { enrollments: true, purchases: { where: { status: "PAID" } } } } },
  });
  if (!c) return fail("This class was already deleted.");
  if (c._count.enrollments || c._count.purchases) return fail("This class has students or payments, so it can't be deleted. Hide it instead.");
  const recent = await db.coursePurchase.count({ where: { courseId: id, status: "PENDING", createdAt: { gt: new Date(Date.now() - 2 * 60 * 60 * 1000) } } });
  if (recent) return fail("Someone started paying for this class in the last 2 hours. Please try again later, or hide it now.");
  await db.$transaction([db.coursePurchase.deleteMany({ where: { courseId: id, status: { not: "PAID" } } }), db.course.delete({ where: { id } })]);
  if (c.imageKey && !isSiteImage(c.imageKey)) await deleteObject(c.imageKey);
  refreshAll();
  revalidatePath("/reiki-training", "layout");
  return { ok: true };
}

/** Sets (or removes, with null) the cover photo shown on the website. */
export async function setCourseCover(id: string, key: string | null): Promise<ActionResult> {
  await requireAdmin();
  if (key !== null && !/^covers\/[\w.\-\/]+$/.test(key)) return fail("Upload failed. Please try again.");
  const c = await db.course.findUnique({ where: { id }, select: { imageKey: true } });
  if (!c) return fail("Class not found.");
  if (key) key = await optimizeCover(key); // resized to a small WebP for visitors
  await db.course.update({ where: { id }, data: { imageKey: key } });
  if (c.imageKey && c.imageKey !== key && !isSiteImage(c.imageKey)) await deleteObject(c.imageKey);
  refreshAll();
  revalidatePath("/reiki-training", "layout");
  return { ok: true };
}

// --- Modules -----------------------------------------------------------------

export async function saveCourseModule(courseId: string, input: { id?: string; title: string; description?: string | null }): Promise<ActionResult> {
  await requireAdmin();
  const title = input.title.trim();
  if (!title) return fail("Please enter a module title.");
  if (input.id) {
    await db.courseModule.update({ where: { id: input.id, courseId }, data: { title, description: blank(input.description) } });
  } else {
    const count = await db.courseModule.count({ where: { courseId } });
    await db.courseModule.create({ data: { courseId, title, description: blank(input.description), order: count } });
  }
  refreshAll();
  return { ok: true };
}

export async function deleteCourseModule(id: string): Promise<ActionResult> {
  await requireAdmin();
  await db.courseModule.delete({ where: { id } });
  refreshAll();
  return { ok: true };
}

export async function moveCourseModule(id: string, dir: -1 | 1): Promise<ActionResult> {
  await requireAdmin();
  const m = await db.courseModule.findUnique({ where: { id } });
  if (!m) return fail("Not found.");
  const rows = await db.courseModule.findMany({ where: { courseId: m.courseId }, orderBy: [{ order: "asc" }, { title: "asc" }] });
  const idx = rows.findIndex((r) => r.id === id);
  const j = idx + dir;
  if (j < 0 || j >= rows.length) return { ok: true };
  [rows[idx], rows[j]] = [rows[j], rows[idx]];
  await Promise.all(rows.map((r, i) => db.courseModule.update({ where: { id: r.id }, data: { order: i } })));
  refreshAll();
  return { ok: true };
}

// --- Material and extras ---------------------------------------------------------

export async function addCourseItems(courseId: string, resourceIds: string[], moduleId: string | null, extra: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (!resourceIds.length) return fail("Choose at least one item.");
  const count = await db.courseItem.count({ where: { courseId } });
  await db.courseItem.createMany({
    data: resourceIds.map((resourceId, i) => ({ courseId, resourceId, moduleId: extra ? null : moduleId, extra, order: count + i })),
    skipDuplicates: true,
  });
  const [course, students, items] = await Promise.all([
    db.course.findUnique({ where: { id: courseId }, select: { title: true } }),
    classStudents(courseId),
    db.resource.findMany({ where: { id: { in: resourceIds } }, select: { title: true } }),
  ]);
  for (const r of items) {
    await notify(students, {
      kind: "CLASS_MATERIAL",
      title: `New material in ${course?.title ?? "your training"}`,
      body: r.title,
      href: `/portal/classes/${courseId}`,
      merge: { many: (n) => `${n} new items in ${course?.title ?? "your training"}` },
    });
  }
  refreshAll();
  return { ok: true };
}

export async function updateCourseItem(id: string, input: { moduleId: string | null; note: string | null; extra: boolean }): Promise<ActionResult> {
  await requireAdmin();
  await db.courseItem.update({
    where: { id },
    data: { moduleId: input.extra ? null : input.moduleId, note: blank(input.note), extra: input.extra },
  });
  refreshAll();
  return { ok: true };
}

export async function removeCourseItem(id: string): Promise<ActionResult> {
  await requireAdmin();
  await db.courseItem.delete({ where: { id } });
  refreshAll();
  return { ok: true };
}

export async function moveCourseItem(id: string, dir: -1 | 1): Promise<ActionResult> {
  await requireAdmin();
  const item = await db.courseItem.findUnique({ where: { id } });
  if (!item) return fail("Not found.");
  const rows = await db.courseItem.findMany({ where: { courseId: item.courseId }, orderBy: [{ order: "asc" }, { createdAt: "asc" }] });
  const idx = rows.findIndex((r) => r.id === id);
  const j = idx + dir;
  if (j < 0 || j >= rows.length) return { ok: true };
  [rows[idx], rows[j]] = [rows[j], rows[idx]];
  await Promise.all(rows.map((r, i) => db.courseItem.update({ where: { id: r.id }, data: { order: i } })));
  refreshAll();
  return { ok: true };
}

// --- Students ------------------------------------------------------------------

export async function enrollStudent(userId: string, courseId: string): Promise<ActionResult> {
  await requireAdmin();
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || user.role !== "CLIENT") return fail("Person not found.");
  if (!(await db.course.findUnique({ where: { id: courseId }, select: { id: true } }))) return fail("Class not found.");
  const ids = await enrollInClass(userId, courseId); // a bundle enrolls them in each of its classes
  const c = await db.course.findUnique({ where: { id: courseId }, select: { title: true } });
  await notify(userId, { kind: "CLASS", title: `You're enrolled in ${c?.title ?? "Reiki Training"}`, body: "Your training material is in My training.", href: ids.length === 1 ? `/portal/classes/${ids[0]}` : "/portal/classes" });
  refreshAll();
  return { ok: true };
}

/** Remove a student from a course (their progress and certificate for it are removed too). */
export async function unenrollStudent(enrollmentId: string): Promise<ActionResult> {
  await requireAdmin();
  const e = await db.enrollment.findUnique({ where: { id: enrollmentId } });
  if (!e) return fail("Not found.");
  await db.enrollment.delete({ where: { id: enrollmentId } });
  await deleteObject(e.certificateKey);
  refreshAll();
  return { ok: true };
}

export async function setEnrollmentCompleted(enrollmentId: string, completed: boolean): Promise<ActionResult> {
  await requireAdmin();
  await db.enrollment.update({ where: { id: enrollmentId }, data: { completedAt: completed ? new Date() : null } });
  refreshAll();
  return { ok: true };
}

/** Attach the scanned, signed certificate (uploaded to storage first). */
export async function setCertificate(enrollmentId: string, input: { key: string; name: string; contentType: string }): Promise<ActionResult> {
  await requireAdmin();
  if (!input.key.startsWith("certificates/")) return fail("Upload is not valid.");
  const e = await db.enrollment.findUnique({ where: { id: enrollmentId } });
  if (!e) return fail("Not found.");
  await db.enrollment.update({
    where: { id: enrollmentId },
    data: {
      certificateKey: input.key,
      certificateName: input.name.slice(0, 200),
      certificateType: input.contentType,
      certificateAt: new Date(),
      completedAt: e.completedAt ?? new Date(),
    },
  });
  if (e.certificateKey && e.certificateKey !== input.key) await deleteObject(e.certificateKey);
  if (!e.certificateKey) {
    const c = await db.course.findUnique({ where: { id: e.courseId }, select: { title: true } });
    await notify(e.userId, { kind: "CERTIFICATE", title: "Your certificate is ready", body: c?.title ?? null, href: `/portal/classes/${e.courseId}` });
  }
  refreshAll();
  return { ok: true };
}

export async function removeCertificate(enrollmentId: string): Promise<ActionResult> {
  await requireAdmin();
  const e = await db.enrollment.findUnique({ where: { id: enrollmentId } });
  if (!e) return fail("Not found.");
  await db.enrollment.update({ where: { id: enrollmentId }, data: { certificateKey: null, certificateName: null, certificateType: null, certificateAt: null } });
  await deleteObject(e.certificateKey);
  refreshAll();
  return { ok: true };
}

// --- Client uploads (submissions) ----------------------------------------------------

export async function markSubmissionsSeen(userId: string): Promise<ActionResult> {
  await requireAdmin();
  await db.submission.updateMany({ where: { userId, seenAt: null }, data: { seenAt: new Date() } });
  return { ok: true };
}

export async function deleteSubmission(id: string): Promise<ActionResult> {
  await requireAdmin();
  const s = await db.submission.findUnique({ where: { id } });
  if (!s) return fail("Not found.");
  await db.submission.delete({ where: { id } });
  await deleteObject(s.storageKey);
  refreshAll();
  return { ok: true };
}

// --- Class dates (intakes) ----------------------------------------------------

const daySchema = z.object({
  date: z.string().regex(DATE_RE, "Pick a date for every class day."),
  start: z.string().regex(TIME_RE, "Pick a start time for every class day."),
  end: z.string().regex(TIME_RE, "Pick an end time for every class day."),
});
const intakeSchema = z.object({
  seats: z.number().int().min(1, "Places must be at least 1, or leave it empty for no limit.").max(10000).nullable(),
  note: z.string().max(120).optional().nullable(),
  zoomUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https:\/\/\S+$/i.test(v), "The Zoom link should start with https://")
    .optional()
    .nullable(),
  dates: z.array(daySchema).min(1, "Add at least one class day.").max(30, "That's a lot of class days. Please keep it to 30."),
});

/** Saves an intake's places, note and days (its days are replaced). Perth has no daylight saving, so a Perth date + time is one exact moment. */
async function writeIntake(
  courseId: string,
  intakeId: string | null,
  d: { seats: number | null; note?: string | null; zoomUrl?: string | null; dates: z.infer<typeof daySchema>[] },
) {
  const rows = [...d.dates].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const data = { seats: d.seats, note: blank(d.note), zoomUrl: blank(d.zoomUrl) };
  return db.$transaction(async (tx) => {
    const intake = intakeId ? await tx.classIntake.update({ where: { id: intakeId }, data }) : await tx.classIntake.create({ data: { courseId, ...data } });
    await tx.classDate.deleteMany({ where: { intakeId: intake.id } });
    await tx.classDate.createMany({
      data: rows.map((x) => ({ courseId, intakeId: intake.id, date: x.date, start: x.start, end: x.end, startsAt: perthMoment(x.date, x.start), endsAt: perthMoment(x.date, x.end) })),
    });
    return intake;
  });
}

const refreshClassDates = () => {
  refreshAll();
  revalidatePath("/reiki-training", "layout");
};

/** Adds (intakeId null) or changes a set of class dates that students can choose when they enroll. */
export async function saveIntake(courseId: string, intakeId: string | null, input: z.input<typeof intakeSchema>): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const parsed = intakeSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the class days.");
  const d = parsed.data;
  for (const x of d.dates) if (x.end <= x.start) return fail(`The class on ${x.date} ends before it starts.`);
  const seen = new Set<string>();
  for (const x of d.dates) {
    if (seen.has(x.date)) return fail(`${x.date} is entered twice. Each class day needs its own date.`);
    seen.add(x.date);
  }
  const course = await db.course.findUnique({ where: { id: courseId }, select: { id: true } });
  if (!course) return fail("Class not found.");
  const before = intakeId ? await db.classIntake.findFirst({ where: { id: intakeId, courseId }, include: intakeDatesInclude }) : null;
  if (intakeId && !before) return fail("Those class dates were already deleted.");
  const saved = await writeIntake(courseId, intakeId, d);
  // Tell the group in their portal when their days or class link change.
  if (before) {
    const members = await intakeMembers(before.id);
    const key = (x: { date: string; start: string; end: string }) => `${x.date} ${x.start}-${x.end}`;
    const daysChanged = before.dates.map(key).join() !== [...d.dates].map(key).sort().join();
    const zoom = blank(d.zoomUrl);
    if (members.length && daysChanged) {
      await notify(members.map((m) => m.id), { kind: "CLASS", title: "Your class days have changed", body: before.note || null, href: "/portal/classes" });
    }
    if (members.length && zoom && zoom !== before.zoomUrl) {
      await notify(members.map((m) => m.id), {
        kind: "ZOOM_LINK",
        title: before.zoomUrl ? "Your class link has changed" : "Your class link is ready",
        body: before.note || null,
        href: "/portal/classes",
      });
    }
  }
  refreshClassDates();
  return { ok: true, data: { id: saved.id } };
}

/** Deletes a set of class dates. Not while anyone has booked (or is paying for) a place on them. */
export async function deleteIntake(intakeId: string): Promise<ActionResult> {
  await requireAdmin();
  const intake = await db.classIntake.findUnique({ where: { id: intakeId }, select: { id: true } });
  if (!intake) return fail("Those class dates were already deleted.");
  const [members, paying] = await Promise.all([
    intakeMembers(intakeId),
    db.coursePurchase.count({ where: { intakeId, status: "PENDING", createdAt: { gt: new Date(Date.now() - 2 * 3600_000) } } }),
  ]);
  const booked = members.length + paying;
  if (booked) {
    return fail(
      `${booked} student${booked === 1 ? " is" : "s are"} in this group, so it can't be deleted. Change the days instead (and send the group a message), or move the students first.`,
    );
  }
  await db.classIntake.delete({ where: { id: intakeId } });
  refreshClassDates();
  return { ok: true };
}

/** Adds a student to a group class (e.g. someone from a private class joining the group). No payment is taken. */
export async function addIntakeStudent(intakeId: string, userId: string): Promise<ActionResult> {
  await requireAdmin();
  const [intake, user] = await Promise.all([
    db.classIntake.findUnique({ where: { id: intakeId }, include: { ...intakeDatesInclude, course: { select: { id: true, title: true } } } }),
    db.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, role: true } }),
  ]);
  if (!intake) return fail("That group was deleted.");
  if (!user || user.role !== "CLIENT") return fail("Client not found.");
  const members = await intakeMembers(intakeId);
  if (members.some((m) => m.id === userId)) return fail(`${user.name || user.email} is already in this group.`);
  // Their access to the class material (each class of a bundle), linked to this group.
  const ids = await enrollInClass(userId, intake.course.id);
  await db.enrollment.updateMany({ where: { userId, courseId: { in: ids } }, data: { intakeId } });
  const label = intakeLabel(intake);
  await notify(userId, { kind: "CLASS", title: `You've joined the ${intake.course.title} group class`, body: label, href: "/portal/classes" });
  const sent = await sendMail({
    to: user.email,
    replyTo: PRACTITIONER_EMAIL,
    ...classAddedEmail({ name: user.name || "there", courseTitle: intake.course.title, group: label, zoomUrl: intake.zoomUrl }),
  });
  if (!sent.ok) console.error("Group class email failed for", userId);
  refreshClassDates();
  return { ok: true };
}

/** Takes a student out of a group. They keep their access to the class material. */
export async function removeIntakeStudent(intakeId: string, userId: string): Promise<ActionResult> {
  await requireAdmin();
  const r = await db.enrollment.updateMany({ where: { intakeId, userId }, data: { intakeId: null } });
  if (!r.count) return fail("They're not in this group any more.");
  refreshClassDates();
  return { ok: true };
}

const messageSchema = z.object({
  subject: z.string().trim().min(1, "Please add a subject.").max(150),
  body: z.string().trim().min(1, "Please write the message.").max(5000),
});

/** Emails a message to everyone in a group (a cancelled or moved class, what to prepare…) and keeps it in their portal. */
export async function sendIntakeMessage(intakeId: string, input: z.input<typeof messageSchema>): Promise<ActionResult<{ sent: number }>> {
  await requireAdmin();
  const parsed = messageSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the message.");
  const intake = await db.classIntake.findUnique({ where: { id: intakeId }, include: { ...intakeDatesInclude, course: { select: { title: true } } } });
  if (!intake) return fail("That group was deleted.");
  const members = await intakeMembers(intakeId);
  if (!members.length) return fail("There are no students in this group yet.");
  const { subject, body } = parsed.data;
  const label = intakeLabel(intake);
  const results = await Promise.all(
    members.map((m) =>
      sendMail({
        to: m.email,
        replyTo: PRACTITIONER_EMAIL,
        ...classMessageEmail({ name: m.name || "there", courseTitle: intake.course.title, group: label, subject, body }),
      }),
    ),
  );
  const sent = results.filter((r) => r.ok).length;
  await db.classMessage.create({ data: { intakeId, subject, body, sentTo: sent } });
  await notify(members.map((m) => m.id), { kind: "CLASS", title: `Message from Rangika: ${subject}`, body: intake.course.title, href: "/portal/classes" });
  refreshClassDates();
  return { ok: true, data: { sent } };
}

// --- Private 1-to-1 classes ---------------------------------------------------

const privateSchema = z.object({
  offered: z.boolean(),
  days: z.number().int().min(1, "A private class needs at least 1 class day.").max(20),
  // Length of each class day, in minutes.
  minutes: z.number().int().min(30, "Each class day should be at least 30 minutes.").max(480, "Each class day can be at most 8 hours."),
  price: z.number().min(0, "The price can't be negative.").max(100000),
  priceAed: z.number().min(0, "The price can't be negative.").max(500000).nullable(),
});

const hoursText = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} hour${h === 1 ? "" : "s"}`, m && `${m} minutes`].filter(Boolean).join(" ");
};

/**
 * Private 1-to-1 classes of a training: booked on the session calendar like a session package (one booking per
 * class day). Behind it is a hidden session service (never listed with the sessions) with one package.
 */
export async function savePrivateClasses(courseId: string, input: z.input<typeof privateSchema>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = privateSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the private class details.");
  const d = parsed.data;
  const price = Math.round(d.price * 100);
  const priceAed = d.priceAed ? Math.round(d.priceAed * 100) : null;
  if (d.offered && price < 50) return fail("Add the AUD price before offering private classes.");
  if (priceAed !== null && priceAed < 200) return fail("The AED price must be at least AED 2.");
  const course = await db.course.findUnique({ where: { id: courseId }, include: { privateService: { include: { options: { orderBy: { order: "asc" } } } } } });
  if (!course) return fail("Class not found.");

  const category = course.track === "ANIMAL" ? ("ANIMAL_REIKI" as const) : ("REIKI_HEALING" as const);
  const base = {
    title: `${course.title} · Private class`,
    summary: `One-to-one with Rangika online: ${d.days} class day${d.days === 1 ? "" : "s"} of ${hoursText(d.minutes)}.`,
    category,
    planService: category,
    minutes: d.minutes,
    lengthLabel: `${hoursText(d.minutes)} per class day`,
    inPerson: false,
    online: true,
    enquiryOnly: false,
    published: false, // never listed with the sessions; sold from the training's page
  };
  const option = { title: `Private class · ${d.days} day${d.days === 1 ? "" : "s"}`, sessions: d.days, price, priceAed, mode: null, recorded: false };
  let service = course.privateService;
  if (service) {
    await db.sessionService.update({ where: { id: service.id }, data: base });
    if (service.options[0]) await db.sessionOption.update({ where: { id: service.options[0].id }, data: option });
    else await db.sessionOption.create({ data: { serviceId: service.id, ...option } });
  } else {
    let slug = `private-${course.slug ?? course.id}`.slice(0, 90);
    if (await db.sessionService.findUnique({ where: { slug }, select: { id: true } })) slug = `${slug}-${course.id.slice(-6)}`;
    service = await db.sessionService.create({ data: { ...base, slug, courseId: course.id, options: { create: option } }, include: { options: true } });
  }
  await db.course.update({ where: { id: course.id }, data: { privateClasses: d.offered } });
  refreshClassDates();
  return { ok: true };
}

/** The self-paced study pack offered with this training (a Self-Paced Healing Journey), or none. */
export async function setStudyPack(courseId: string, packageId: string | null): Promise<ActionResult> {
  await requireAdmin();
  if (packageId) {
    const pack = await db.learningPackage.findUnique({ where: { id: packageId }, select: { id: true } });
    if (!pack) return fail("That study pack was deleted.");
  }
  const r = await db.course.updateMany({ where: { id: courseId }, data: { studyPackId: packageId } });
  if (!r.count) return fail("Class not found.");
  refreshClassDates();
  return { ok: true };
}
