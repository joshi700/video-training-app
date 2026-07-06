import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import {
  firstAvailableLessonId,
  getCourseState,
  isUnlocked,
} from "@/lib/progress";
import LessonView, { type LessonData } from "@/components/player/LessonView";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ courseSlug: string; lessonId: string }>;
}) {
  const { courseSlug, lessonId } = await params;
  const user = await requireUser();
  const state = await getCourseState(courseSlug, user.id);
  if (!state) notFound();
  const { course, enrollment, flat, progressMap } = state;
  if (!enrollment) redirect(`/courses/${course.slug}`);

  const index = flat.findIndex((l) => l.id === lessonId);
  if (index === -1) notFound();

  // Server-side gating: jumping ahead by URL lands you on the next open lesson.
  if (!isUnlocked(flat, progressMap, lessonId)) {
    const fallback = firstAvailableLessonId(flat, progressMap);
    redirect(`/learn/${course.slug}/${fallback}`);
  }

  const lesson = flat[index];
  const progress = progressMap.get(lesson.id);
  const prev = index > 0 ? flat[index - 1] : null;
  const next = index < flat.length - 1 ? flat[index + 1] : null;

  // Only pass learner-safe quiz data to the client — no isCorrect flags.
  const lessonData: LessonData = {
    id: lesson.id,
    title: lesson.title,
    type: lesson.type as LessonData["type"],
    videoUrl: lesson.videoUrl,
    transcript: lesson.transcript,
    body: lesson.body,
    quiz: lesson.quiz
      ? {
          id: lesson.quiz.id,
          passPct: lesson.quiz.passPct,
          questions: lesson.quiz.questions.map((q) => ({
            id: q.id,
            prompt: q.prompt,
            options: q.options.map((o) => ({ id: o.id, text: o.text })),
          })),
        }
      : null,
  };

  return (
    <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
      {/* Sidebar: module / lesson menu */}
      <aside className="hidden w-72 shrink-0 lg:block">
        <Link
          href={`/learn/${course.slug}`}
          className="text-sm text-slate-500 hover:text-slate-800"
        >
          ← {course.title}
        </Link>
        <nav className="mt-4 space-y-5">
          {course.modules.map((mod, mi) => (
            <div key={mod.id}>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Module {mi + 1} · {mod.title}
              </p>
              <ul className="mt-2 space-y-1">
                {mod.lessons.map((l) => {
                  const st = progressMap.get(l.id)?.status;
                  const open = isUnlocked(flat, progressMap, l.id);
                  const isCurrent = l.id === lesson.id;
                  return (
                    <li key={l.id}>
                      {open ? (
                        <Link
                          href={`/learn/${course.slug}/${l.id}`}
                          className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm ${
                            isCurrent
                              ? "bg-orange-50 font-medium text-orange-700"
                              : "text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          <span
                            className={`text-xs ${
                              st === "COMPLETED"
                                ? "text-emerald-500"
                                : "text-slate-400"
                            }`}
                          >
                            {st === "COMPLETED" ? "✓" : "○"}
                          </span>
                          {l.title}
                        </Link>
                      ) : (
                        <span className="flex items-center gap-2 px-2.5 py-2 text-sm text-slate-400">
                          <span className="text-xs">🔒</span>
                          {l.title}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      {/* Player */}
      <div className="min-w-0 flex-1">
        <LessonView
          courseSlug={course.slug}
          courseTitle={course.title}
          lesson={lessonData}
          initiallyCompleted={progress?.status === "COMPLETED"}
          resumePosition={progress?.resumePosition ?? 0}
          prevHref={prev ? `/learn/${course.slug}/${prev.id}` : null}
          nextHref={next ? `/learn/${course.slug}/${next.id}` : null}
          courseHomeHref={`/learn/${course.slug}`}
        />
      </div>
    </div>
  );
}
