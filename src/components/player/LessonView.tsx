"use client";

import Link from "next/link";
import { useState } from "react";
import VideoLesson from "./VideoLesson";
import ArticleLesson from "./ArticleLesson";
import QuizLesson, { type QuizData } from "./QuizLesson";

export type LessonData = {
  id: string;
  title: string;
  type: "VIDEO" | "ARTICLE" | "QUIZ";
  videoUrl: string | null;
  transcript: string | null;
  body: string | null;
  quiz: QuizData | null;
};

export default function LessonView({
  courseSlug,
  courseTitle,
  lesson,
  initiallyCompleted,
  resumePosition,
  prevHref,
  nextHref,
  courseHomeHref,
}: {
  courseSlug: string;
  courseTitle: string;
  lesson: LessonData;
  initiallyCompleted: boolean;
  resumePosition: number;
  prevHref: string | null;
  nextHref: string | null;
  courseHomeHref: string;
}) {
  const [completed, setCompleted] = useState(initiallyCompleted);
  const [showTranscript, setShowTranscript] = useState(false);
  const onComplete = () => setCompleted(true);

  return (
    <div className="flex min-h-[80vh] flex-col">
      <div className="flex-1 rounded-2xl border border-slate-200 bg-white p-6">
        {lesson.type === "VIDEO" && lesson.videoUrl && (
          <div className={showTranscript ? "grid gap-4 xl:grid-cols-[1fr_320px]" : ""}>
            <VideoLesson
              lessonId={lesson.id}
              videoUrl={lesson.videoUrl}
              resumePosition={resumePosition}
              completed={completed}
              onComplete={onComplete}
            />
            {showTranscript && (
              <div className="max-h-[60vh] overflow-y-auto rounded-xl bg-slate-50 p-4">
                <h3 className="mb-2 text-sm font-semibold text-slate-700">
                  Transcript
                </h3>
                <p className="whitespace-pre-line text-sm leading-6 text-slate-600">
                  {lesson.transcript ?? "No transcript available for this lesson."}
                </p>
              </div>
            )}
          </div>
        )}

        {lesson.type === "ARTICLE" && (
          <ArticleLesson
            lessonId={lesson.id}
            title={lesson.title}
            body={lesson.body ?? ""}
            completed={completed}
            onComplete={onComplete}
          />
        )}

        {lesson.type === "QUIZ" && lesson.quiz && (
          <QuizLesson
            quiz={lesson.quiz}
            completed={completed}
            onComplete={onComplete}
          />
        )}
      </div>

      {/* Player bar, Cornerstone-style */}
      <div className="sticky bottom-4 mt-4 flex items-center gap-3 rounded-full border border-slate-200 bg-white px-5 py-3 shadow-lg">
        <span className="relative hidden h-5 w-8 items-center sm:flex">
          <span className="absolute left-0 h-5 w-5 rounded-full bg-red-500" />
          <span className="absolute left-3 h-5 w-5 rounded-full bg-amber-400 mix-blend-multiply" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-slate-400">{courseTitle}</p>
          <p className="truncate text-sm font-medium">{lesson.title}</p>
        </div>

        {lesson.type === "VIDEO" && (
          <button
            onClick={() => setShowTranscript((s) => !s)}
            className={`rounded-full border px-4 py-1.5 text-sm ${
              showTranscript
                ? "border-orange-400 bg-orange-50 text-orange-700"
                : "border-slate-300 text-slate-600 hover:bg-slate-50"
            }`}
          >
            Transcript
          </button>
        )}

        {prevHref ? (
          <Link
            href={prevHref}
            className="rounded-full px-4 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            ‹ PREV
          </Link>
        ) : (
          <span className="rounded-full px-4 py-1.5 text-sm text-slate-300">
            ‹ PREV
          </span>
        )}

        {nextHref ? (
          completed ? (
            <Link
              href={nextHref}
              className="rounded-full bg-slate-900 px-5 py-1.5 text-sm font-medium text-white hover:bg-slate-700"
            >
              NEXT ›
            </Link>
          ) : (
            <span
              title="Complete this lesson to continue"
              className="cursor-not-allowed rounded-full bg-slate-200 px-5 py-1.5 text-sm font-medium text-slate-400"
            >
              NEXT ›
            </span>
          )
        ) : completed ? (
          <Link
            href={courseHomeHref}
            className="rounded-full bg-emerald-600 px-5 py-1.5 text-sm font-medium text-white hover:bg-emerald-500"
          >
            FINISH ✓
          </Link>
        ) : (
          <span className="cursor-not-allowed rounded-full bg-slate-200 px-5 py-1.5 text-sm font-medium text-slate-400">
            FINISH
          </span>
        )}
      </div>
    </div>
  );
}
