import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export default async function DashboardPage() {
  const user = await requireUser();

  const enrollments = await prisma.enrollment.findMany({
    where: { userId: user.id },
    include: {
      course: { include: { modules: { include: { lessons: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  const progress = await prisma.lessonProgress.findMany({
    where: { userId: user.id, status: "COMPLETED" },
  });
  const completedIds = new Set(progress.map((p) => p.lessonId));

  const certificates = await prisma.certificate.findMany({
    where: { userId: user.id },
  });
  const certByCourse = new Map(certificates.map((c) => [c.courseId, c]));

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-2xl font-bold">My learning</h1>

      {enrollments.length === 0 && (
        <p className="mt-6 text-slate-600">
          You haven&apos;t enrolled in anything yet.{" "}
          <Link href="/" className="font-medium text-orange-600">
            Browse the catalog
          </Link>
        </p>
      )}

      <div className="mt-6 space-y-4">
        {enrollments.map((enrollment) => {
          const lessons = enrollment.course.modules.flatMap((m) => m.lessons);
          const done = lessons.filter((l) => completedIds.has(l.id)).length;
          const pct = lessons.length
            ? Math.round((done / lessons.length) * 100)
            : 0;
          const cert = certByCourse.get(enrollment.courseId);

          return (
            <div
              key={enrollment.id}
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{enrollment.course.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {done} of {lessons.length} lessons complete
                  </p>
                </div>
                <Link
                  href={`/learn/${enrollment.course.slug}`}
                  className="rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                  {enrollment.completedAt
                    ? "Review"
                    : pct > 0
                      ? "Continue"
                      : "Start"}
                </Link>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              {cert && (
                <p className="mt-3 text-sm text-emerald-700">
                  ✓ Completed — certificate {cert.serial}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
