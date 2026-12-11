import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, GraduationCap, ImageIcon, ListOrdered } from "lucide-react";
import { requireAdminPage } from "@/lib/authz";
import { db } from "@/lib/db";
import { loadLibraryOptions } from "@/lib/admin-plans";
import { orderLessons } from "@/lib/learning";
import { LearningCertificateUpload, LessonsEditor, PackageDetailsForm } from "@/components/admin/learning-editor";
import { TabPanel } from "@/components/admin/editor-tabs";
import { Progress } from "@/components/ui/progress";
import { viewerTimezone } from "@/lib/viewer-tz";
import { CoverUpload } from "@/components/admin/cover-upload";
import { coverUrl } from "@/lib/covers";

/**
 * One Self-Paced Healing Journey in the admin, in tabs: lessons, details & price, cover photo, and learners.
 * /admin/self-paced-healing-journeys/<id>?tab=learners opens a tab directly.
 */
export default async function LearningPackageAdminPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  await requireAdminPage();
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  const [pkg, library, learners, tz] = await Promise.all([
    db.learningPackage.findUnique({
      where: { id },
      include: {
        sections: { orderBy: { order: "asc" } },
        lessons: { include: { resource: { select: { id: true, title: true, kind: true } } } },
        _count: { select: { enrollments: true } },
      },
    }),
    loadLibraryOptions(),
    db.packageEnrollment.findMany({
      where: { packageId: id },
      orderBy: [{ completedAt: "asc" }, { startedAt: "desc" }],
      include: { user: { select: { id: true, name: true, email: true } }, _count: { select: { progress: true } } },
    }),
    viewerTimezone(),
  ]);
  if (!pkg) {
    // Classes used to live at /admin/self-paced-healing-journeys/<id>: send old links there.
    if (await db.course.findUnique({ where: { id }, select: { id: true } })) redirect(`/admin/classes/${id}`);
    notFound();
  }
  const lessons = orderLessons(pkg.sections, pkg.lessons);
  const total = pkg.lessons.length;
  const when = (d: Date) => d.toLocaleDateString("en-AU", { timeZone: tz, day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="space-y-6">
      <Link href="/admin/self-paced-healing-journeys" className="inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800">
        <ArrowLeft className="h-4 w-4" /> All healing journeys
      </Link>
      <h1 className="font-serif text-3xl text-stone-800">{pkg.title}</h1>
      <PackageDetailsForm
        pkg={{
          id: pkg.id,
          slug: pkg.slug,
          title: pkg.title,
          summary: pkg.summary ?? "",
          description: pkg.description ?? "",
          price: pkg.price,
          priceAed: pkg.priceAed,
          published: pkg.published,
          archived: pkg.archived,
          lessons: pkg.lessons.length,
          learners: pkg._count.enrollments,
        }}
        openTab={tab}
        tabs={[
          {
            id: "lessons",
            label: "Lessons",
            icon: <ListOrdered className="h-4 w-4" />,
            count: total,
            alert: total === 0,
            content: (
              <LessonsEditor
                packageId={pkg.id}
                sections={pkg.sections.map((s) => ({ id: s.id, title: s.title }))}
                lessons={lessons.map((l) => ({ id: l.id, title: l.title, body: l.body ?? "", sectionId: l.sectionId, resource: l.resource }))}
                library={library}
              />
            ),
          },
          {
            id: "cover",
            label: "Cover photo",
            icon: <ImageIcon className="h-4 w-4" />,
            content: (
              <TabPanel title="Cover photo" hint="Shown on the list of healing journeys and at the top of its page.">
                <CoverUpload kind="package" id={pkg.id} url={coverUrl("package", pkg)} />
              </TabPanel>
            ),
          },
          {
            id: "learners",
            label: "Learners",
            icon: <GraduationCap className="h-4 w-4" />,
            count: learners.length,
            content: (
              <TabPanel title="Learners" hint="Everyone who has this healing journey, bought or given by you. Upload a certificate when they finish.">
                {learners.length === 0 ? (
                  <p className="text-sm text-stone-500">Nobody has this healing journey yet.</p>
                ) : (
                  <ul className="divide-y divide-stone-100 rounded-xl text-sm ring-1 ring-stone-200">
                    {learners.map((e) => {
                      const done = Math.min(e._count.progress, total);
                      return (
                        <li key={e.id} className="grid gap-2 px-3 py-3 sm:grid-cols-[1fr_12rem_auto] sm:items-center">
                          <Link href={`/admin/clients/${e.user.id}?tab=learning`} className="min-w-0 hover:underline">
                            <span className="font-medium text-stone-800">{e.user.name || e.user.email}</span>
                            <span className="block text-xs text-stone-500">
                              {e.user.email} · since {when(e.startedAt)}
                            </span>
                          </Link>
                          <span>
                            <Progress value={total ? (done / total) * 100 : 0} className="h-1.5 bg-sage-100 [&>div]:bg-sage-500" />
                            <span className="mt-1 block text-xs text-stone-600">
                              {done} of {total} lesson{total === 1 ? "" : "s"}
                              {e.completedAt ? ` · finished ${when(e.completedAt)}` : ""}
                            </span>
                          </span>
                          {e.completedAt || e.certificateKey ? (
                            <LearningCertificateUpload enrollmentId={e.id} hasCertificate={Boolean(e.certificateKey)} />
                          ) : (
                            <span className="text-xs text-stone-500">Certificate when they finish</span>
                          )}
                        </li>
                      );
                    })}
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
