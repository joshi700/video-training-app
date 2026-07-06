import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import {
  completedCount,
  firstAvailableLessonId,
  getCourseState,
  isUnlocked,
} from "@/lib/progress";

export default async function CourseHomePage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const user = await requireUser();
  const state = await getCourseState(courseSlug, user.id);
  if (!state) notFound();
  const { course, enrollment, flat, progressMap } = state;
  if (!enrollment) redirect(`/courses/${course.slug}`);

  const done = completedCount(flat, progressMap);
  const pct = flat.length ? Math.round((done / flat.length) * 100) : 0;
  const continueId = firstAvailableLessonId(flat, progressMap);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <p className="text-sm text-slate-500">Course</p>
      <h1 className="mt-1 text-2xl font-bold">{course.title}</h1>

      {enrollment.completedAt ? (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-800">
          <p className="font-semibold">🎉 Course complete!</p>
          <p className="mt-1 text-sm">
            Your certificate is on your{" "}
            <Link href="/dashboard" className="font-medium underline">
              dashboard
            </Link>
            . You can revisit any lesson below.
          </p>
        </div>
      ) : (
        <div className="mt-6 flex items-center gap-4">
          {continueId && (
            <Link
              href={`/learn/${course.slug}/${continueId}`}
              className="rounded-full bg-slate-900 px-6 py-2.5 font-medium text-white hover:bg-slate-700"
            >
              {done === 0 ? "Start course" : "Continue"}
            </Link>
          )}
          <div className="flex-1">
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {done} of {flat.length} lessons · {pct}%
            </p>
          </div>
        </div>
      )}

      <div className="mt-8 space-y-4">
        {course.modules.map((mod, mi) => (
          <div
            key={mod.id}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <h2 className="font-semibold">
              Module {mi + 1}: {mod.title}
            </h2>
            <ul className="mt-3 divide-y divide-slate-100">
              {mod.lessons.map((lesson) => {
                const status = progressMap.get(lesson.id)?.status;
                const unlocked = isUnlocked(flat, progressMap, lesson.id);
                return (
                  <li key={lesson.id} className="flex items-center gap-3 py-2.5">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                        status === "COMPLETED"
                          ? "bg-emerald-500 text-white"
                          : unlocked
                            ? "border-2 border-orange-400 text-orange-500"
                            : "bg-slate-100 text-slate-400"
                      }`}
                    >
                      {status === "COMPLETED" ? "✓" : unlocked ? "▸" : "🔒"}
                    </span>
                    {unlocked ? (
                      <Link
                        href={`/learn/${course.slug}/${lesson.id}`}
                        className="text-sm text-slate-800 hover:text-orange-600"
                      >
                        {lesson.title}
                      </Link>
                    ) : (
                      <span className="text-sm text-slate-400">
                        {lesson.title}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
