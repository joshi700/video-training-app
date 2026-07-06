import "server-only";
import { prisma } from "./db";

/**
 * Loads a course with its full module/lesson tree, the user's enrollment,
 * and a per-lesson progress map. The single source of truth for the
 * player, the course home page, and gating checks.
 */
export async function getCourseState(courseSlug: string, userId: string) {
  const course = await prisma.course.findUnique({
    where: { slug: courseSlug },
    include: {
      modules: {
        orderBy: { sortOrder: "asc" },
        include: {
          lessons: {
            orderBy: { sortOrder: "asc" },
            include: {
              quiz: {
                include: {
                  questions: {
                    orderBy: { sortOrder: "asc" },
                    include: { options: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!course) return null;

  const [enrollment, progress] = await Promise.all([
    prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId: course.id } },
    }),
    prisma.lessonProgress.findMany({
      where: { userId, lesson: { module: { courseId: course.id } } },
    }),
  ]);

  const flat = course.modules.flatMap((m) => m.lessons);
  const progressMap = new Map(progress.map((p) => [p.lessonId, p]));

  return { course, enrollment, flat, progressMap };
}

type HasId = { id: string };
type ProgressLike = { status: string };

/** A lesson is unlocked when every lesson before it is completed. */
export function isUnlocked(
  flat: HasId[],
  progressMap: Map<string, ProgressLike>,
  lessonId: string
): boolean {
  for (const lesson of flat) {
    if (lesson.id === lessonId) return true;
    if (progressMap.get(lesson.id)?.status !== "COMPLETED") return false;
  }
  return false;
}

/** Where "Continue" should land: the first not-yet-completed lesson. */
export function firstAvailableLessonId(
  flat: HasId[],
  progressMap: Map<string, ProgressLike>
): string | null {
  for (const lesson of flat) {
    if (progressMap.get(lesson.id)?.status !== "COMPLETED") return lesson.id;
  }
  return flat.length ? flat[flat.length - 1].id : null;
}

export function completedCount(
  flat: HasId[],
  progressMap: Map<string, ProgressLike>
): number {
  return flat.filter((l) => progressMap.get(l.id)?.status === "COMPLETED").length;
}
