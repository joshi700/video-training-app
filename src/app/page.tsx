import Link from "next/link";
import { prisma } from "@/lib/db";

function formatPrice(paise: number) {
  if (paise === 0) return "Free";
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

export default async function HomePage() {
  const courses = await prisma.course.findMany({
    where: { status: "PUBLISHED" },
    include: { modules: { include: { lessons: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="mx-auto max-w-6xl px-4">
      <section className="py-16 text-center">
        <h1 className="mx-auto max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
          Training your team will actually finish
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600">
          Video lessons with transcripts, inline assessments, progress
          tracking, and certificates on completion.
        </p>
      </section>

      <section className="pb-20">
        <h2 className="mb-6 text-xl font-semibold">Course catalog</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const lessonCount = course.modules.reduce(
              (n, m) => n + m.lessons.length,
              0
            );
            return (
              <Link
                key={course.id}
                href={`/courses/${course.slug}`}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <div className="mb-4 flex h-32 items-end rounded-xl bg-gradient-to-br from-amber-400 via-orange-400 to-red-500 p-4">
                  <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-slate-800">
                    {course.modules.length} modules · {lessonCount} lessons
                  </span>
                </div>
                <h3 className="font-semibold group-hover:text-orange-600">
                  {course.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                  {course.description}
                </p>
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  {formatPrice(course.priceInr)}
                </p>
              </Link>
            );
          })}
          {courses.length === 0 && (
            <p className="text-slate-500">
              No courses published yet. Run the seed script to load the demo
              course.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
