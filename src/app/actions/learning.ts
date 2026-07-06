"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/** Loads a lesson with its course tree and verifies the user is enrolled. */
async function getLessonForUser(userId: string, lessonId: string) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: {
      module: {
        include: {
          course: {
            include: {
              modules: {
                orderBy: { sortOrder: "asc" },
                include: { lessons: { orderBy: { sortOrder: "asc" } } },
              },
            },
          },
        },
      },
    },
  });
  if (!lesson) throw new Error("Lesson not found");

  const course = lesson.module.course;
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId: course.id } },
  });
  if (!enrollment) throw new Error("Not enrolled in this course");

  return { lesson, course, enrollment };
}

async function completeLessonForUser(userId: string, lessonId: string) {
  const { lesson, course, enrollment } = await getLessonForUser(userId, lessonId);

  const flat = course.modules.flatMap((m) => m.lessons);
  const progress = await prisma.lessonProgress.findMany({
    where: { userId, lesson: { module: { courseId: course.id } } },
  });
  const progressMap = new Map(progress.map((p) => [p.lessonId, p]));

  // Sequential gating: every lesson before this one must already be complete.
  for (const l of flat) {
    if (l.id === lesson.id) break;
    if (progressMap.get(l.id)?.status !== "COMPLETED") {
      throw new Error("Previous lessons must be completed first");
    }
  }

  await prisma.lessonProgress.upsert({
    where: { userId_lessonId: { userId, lessonId } },
    create: { userId, lessonId, status: "COMPLETED", completedAt: new Date() },
    update: { status: "COMPLETED", completedAt: new Date() },
  });

  // Course completion: this was the last remaining lesson.
  const remaining = flat.filter(
    (l) => l.id !== lesson.id && progressMap.get(l.id)?.status !== "COMPLETED"
  );
  let courseCompleted = false;
  if (remaining.length === 0) {
    courseCompleted = true;
    if (!enrollment.completedAt) {
      await prisma.enrollment.update({
        where: { id: enrollment.id },
        data: { completedAt: new Date() },
      });
      const serial = `CERT-${Date.now().toString(36).toUpperCase()}-${crypto
        .randomBytes(3)
        .toString("hex")
        .toUpperCase()}`;
      await prisma.certificate.upsert({
        where: { userId_courseId: { userId, courseId: course.id } },
        create: { userId, courseId: course.id, serial },
        update: {},
      });
    }
  }

  revalidatePath("/", "layout");
  return { courseCompleted };
}

// ---------- Actions callable from the client ----------

export async function enrollFree(courseId: string) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course || course.status !== "PUBLISHED") throw new Error("Course not available");

  // Phase 2 replaces this with Razorpay checkout + webhook-created enrollment.
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
    create: { userId: user.id, courseId: course.id, source: "FREE" },
    update: {},
  });

  revalidatePath("/", "layout");
  redirect(`/learn/${course.slug}`);
}

export async function saveVideoProgress(lessonId: string, seconds: number) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) return;

  await getLessonForUser(user.id, lessonId); // enrollment check

  const existing = await prisma.lessonProgress.findUnique({
    where: { userId_lessonId: { userId: user.id, lessonId } },
  });
  await prisma.lessonProgress.upsert({
    where: { userId_lessonId: { userId: user.id, lessonId } },
    create: {
      userId: user.id,
      lessonId,
      status: "IN_PROGRESS",
      resumePosition: Math.floor(seconds),
    },
    update: {
      // Never downgrade a completed lesson; keep updating the resume point.
      status: existing?.status === "COMPLETED" ? "COMPLETED" : "IN_PROGRESS",
      resumePosition: Math.floor(seconds),
    },
  });
}

export async function completeLesson(lessonId: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");
  return completeLessonForUser(user.id, lessonId);
}

/** Answers one quiz question; correctness lives server-side only. */
export async function answerQuestion(questionId: string, optionId: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: {
      options: true,
      quiz: { include: { lesson: true } },
    },
  });
  if (!question) throw new Error("Question not found");
  await getLessonForUser(user.id, question.quiz.lessonId); // enrollment check

  const chosen = question.options.find((o) => o.id === optionId);
  const correct = question.options.find((o) => o.isCorrect);
  if (!chosen || !correct) throw new Error("Invalid option");

  return {
    correct: chosen.isCorrect,
    feedback:
      chosen.feedback ??
      (chosen.isCorrect
        ? "That's right! You selected the correct response."
        : "Not quite — review the highlighted answer."),
    correctOptionId: correct.id,
  };
}

export async function submitQuiz(
  quizId: string,
  answers: { questionId: string; optionId: string }[]
) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      questions: { include: { options: true } },
      lesson: true,
    },
  });
  if (!quiz) throw new Error("Quiz not found");
  await getLessonForUser(user.id, quiz.lessonId); // enrollment check

  const answerMap = new Map(answers.map((a) => [a.questionId, a.optionId]));
  const correctCount = quiz.questions.filter((q) => {
    const chosenId = answerMap.get(q.id);
    return q.options.some((o) => o.id === chosenId && o.isCorrect);
  }).length;

  const scorePct = Math.round((correctCount / quiz.questions.length) * 100);
  const passed = scorePct >= quiz.passPct;

  await prisma.quizAttempt.create({
    data: {
      userId: user.id,
      quizId,
      scorePct,
      passed,
      answers: JSON.stringify(answers),
    },
  });

  let courseCompleted = false;
  if (passed) {
    const result = await completeLessonForUser(user.id, quiz.lessonId);
    courseCompleted = result.courseCompleted;
  }

  return { scorePct, passed, courseCompleted };
}
