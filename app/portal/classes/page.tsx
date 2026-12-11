import Link from "next/link";
import { ArrowRight, Award, BookOpen, CalendarPlus, GraduationCap, User } from "lucide-react";
import { requireClientPage } from "@/lib/authz";
import { getStudentCourses } from "@/lib/material";
import { Progress } from "@/components/ui/progress";
import { upcomingClassTimes } from "@/lib/class-dates";
import { ClassDates } from "@/components/site/class-dates";
import { GroupClassPanel } from "@/components/portal/group-class-panel";

/**
 * My Reiki training: one card per training. Its header has the class material and progress; below it the
 * group class (next class day, Zoom, every day) or the private classes. Rangika's messages are under Messages.
 */
export default async function CoursesPage() {
  const user = await requireClientPage();
  const courses = await getStudentCourses(user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-stone-800">My Reiki training</h1>
        <p className="text-stone-500">Your class days, class link and class material.</p>
      </div>
      {courses.length === 0 && (
        <p className="rounded-2xl bg-white p-6 text-stone-500 ring-1 ring-stone-200">You&apos;re not enrolled in a class yet.</p>
      )}
      {courses.map((c) => {
        const total = c.course.modules.length;
        const href = `/portal/classes/${c.course.id}`;
        const groupDays = (c.myDates ?? []).map((d) => ({ startsAt: d.startsAt.toISOString(), endsAt: d.endsAt.toISOString() }));
        const otherDays = upcomingClassTimes(c.course);
        const pct = total ? Math.round((c.modulesDone / total) * 100) : 0;

        return (
          <section key={c.enrollmentId} className="overflow-hidden rounded-2xl bg-white ring-1 ring-stone-200">
            {/* The training, its material and progress */}
            <div className="space-y-4 border-b border-stone-100 p-5">
              <div className="flex flex-wrap items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sage-50 text-sage-600">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1 basis-[calc(100%-3.5rem)] sm:basis-0">
                  <h2 className="font-serif text-2xl text-stone-800">{c.course.title}</h2>
                  {c.course.description && <p className="text-sm text-stone-500">{c.course.description}</p>}
                </div>
                <Link
                  href={href}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sage-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sage-700 sm:w-auto"
                >
                  <BookOpen className="h-4 w-4" /> Class material <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              {(total > 0 || c.certificate || c.completedAt) && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  {total > 0 && (
                    <div className="min-w-[12rem] flex-1 space-y-1">
                      <Progress value={pct} className="h-2 bg-sage-100 [&>div]:bg-sage-500" />
                      <p className="text-xs text-stone-500">
                        {c.modulesDone} of {total} module{total === 1 ? "" : "s"} done
                      </p>
                    </div>
                  )}
                  {c.completedAt && <span className="rounded-full bg-sage-100 px-3 py-1 text-xs font-medium text-sage-800">Completed</span>}
                  {c.certificate && (
                    <Link href={href} className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
                      <Award className="h-3.5 w-3.5" /> Your certificate is ready
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* Group class (Rangika's messages to the group are under Messages) */}
            {c.group && groupDays.length > 0 && (
              <div className="p-5">
                <GroupClassPanel name={c.group.note} zoomUrl={c.group.zoomUrl} days={groupDays} />
              </div>
            )}

            {/* Private 1-to-1 classes: their class days are booked like sessions */}
            {c.privateClasses && (
              <div className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-sage-50/60 p-4 ring-1 ring-sage-200">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-sage-600 ring-1 ring-sage-200">
                      <User className="h-5 w-5" />
                    </span>
                    <div className="text-sm">
                      <p className="font-medium text-stone-800">Your private 1-to-1 classes</p>
                      <p className="text-stone-600">
                        {c.privateClasses.left > 0
                          ? `${c.privateClasses.total - c.privateClasses.left} of ${c.privateClasses.total} class day${c.privateClasses.total === 1 ? "" : "s"} booked · ${c.privateClasses.left} still to book`
                          : "All your class days are booked. You'll find them under My sessions."}
                      </p>
                    </div>
                  </div>
                  {c.privateClasses.left > 0 ? (
                    <Link
                      href={`/portal/sessions/book?plan=${c.privateClasses.planId}`}
                      className="inline-flex items-center gap-2 rounded-lg bg-sage-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sage-700"
                    >
                      <CalendarPlus className="h-4 w-4" /> Book a class day
                    </Link>
                  ) : (
                    <Link href="/portal/sessions" className="text-sm font-medium text-sage-800 underline-offset-2 hover:underline">
                      See my class days
                    </Link>
                  )}
                </div>
              </div>
            )}

            {/* Classes without a group: their days (if any) or Rangika's note about them */}
            {!(c.group && groupDays.length > 0) && !c.privateClasses && !c.completedAt && (otherDays.length > 0 || c.course.schedule) && (
              <div className="p-5">
                <ClassDates dates={otherDays} note={c.course.schedule} />
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
