import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { enrollFree } from "@/app/actions/learning";

const TYPE_LABEL: Record<string, string> = {
  VIDEO: "Video",
  ARTICLE: "Reading",
  QUIZ: "Assessment",
};

export default async function CoursePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await prisma.course.findUnique({
    where: { slug },
    include: {
      modules: {
        orderBy: { sortOrder: "asc" },
        include: { lessons: { orderBy: { sortOrder: "asc" } } },
      },
    },
  });
  if (!course || course.status !== "PUBLISHED") notFound();

  const user = await getCurrentUser();
  const enrollment = user
    ? await prisma.enrollment.findUnique({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
      })
    : null;

  const price =
    course.priceInr === 0
      ? "Free"
      : `₹${(course.priceInr / 100).toLocaleString("en-IN")}`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="rounded-2xl bg-gradient-to-br from-amber-400 via-orange-400 to-red-500 p-8 text-white">
        <h1 className="text-3xl font-bold">{course.title}</h1>
        <p className="mt-2 max-w-2xl text-white/90">{course.description}</p>
        <div className="mt-6 flex items-center gap-4">
          {enrollment ? (
            <Link
              href={`/learn/${course.slug}`}
              className="rounded-full bg-white px-6 py-2.5 font-semibold text-orange-600 hover:bg-orange-50"
            >
              {enrollment.completedAt ? "Review course" : "Continue learning"}
            </Link>
          ) : user ? (
            <form action={enrollFree.bind(null, course.id)}>
              <button className="rounded-full bg-white px-6 py-2.5 font-semibold text-orange-600 hover:bg-orange-50">
                Enroll now — {price}
              </button>
            </form>
          ) : (
            <Link
              href="/login"
              className="rounded-full bg-white px-6 py-2.5 font-semibold text-orange-600 hover:bg-orange-50"
            >
              Sign in to enroll — {price}
            </Link>
          )}
          {!enrollment && course.priceInr > 0 && (
            <span className="text-sm text-white/80">
              Demo mode: enrollment is free until payments land in Phase 2
            </span>
          )}
        </div>
      </div>

      <h2 className="mt-10 text-xl font-semibold">What&apos;s inside</h2>
      <div className="mt-4 space-y-4">
        {course.modules.map((mod, mi) => (
          <div
            key={mod.id}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <h3 className="font-semibold">
              Module {mi + 1}: {mod.title}
            </h3>
            <ul className="mt-3 space-y-2">
              {mod.lessons.map((lesson) => (
                <li
                  key={lesson.id}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-slate-700">{lesson.title}</span>
                  <span className="flex items-center gap-2">
                    {lesson.isFreePreview && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700">
                        Free preview
                      </span>
                    )}
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                      {TYPE_LABEL[lesson.type] ?? lesson.type}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
