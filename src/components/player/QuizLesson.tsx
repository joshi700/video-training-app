"use client";

import { useState } from "react";
import { answerQuestion, submitQuiz } from "@/app/actions/learning";

export type QuizData = {
  id: string;
  passPct: number;
  questions: {
    id: string;
    prompt: string;
    options: { id: string; text: string }[];
  }[];
};

type Feedback = {
  optionId: string;
  correct: boolean;
  feedback: string | null;
  correctOptionId: string;
};

export default function QuizLesson({
  quiz,
  completed,
  onComplete,
}: {
  quiz: QuizData;
  completed: boolean;
  onComplete: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<
    { questionId: string; optionId: string }[]
  >([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [result, setResult] = useState<{
    scorePct: number;
    passed: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const question = quiz.questions[index];
  const isLast = index === quiz.questions.length - 1;

  async function choose(optionId: string) {
    if (feedback || busy) return;
    setBusy(true);
    try {
      const res = await answerQuestion(question.id, optionId);
      setFeedback({ optionId, ...res });
      setAnswers((a) => [...a, { questionId: question.id, optionId }]);
    } finally {
      setBusy(false);
    }
  }

  async function next() {
    if (!isLast) {
      setIndex(index + 1);
      setFeedback(null);
      return;
    }
    setBusy(true);
    try {
      const r = await submitQuiz(quiz.id, answers);
      setResult(r);
      if (r.passed) onComplete();
    } finally {
      setBusy(false);
    }
  }

  function retry() {
    setIndex(0);
    setAnswers([]);
    setFeedback(null);
    setResult(null);
  }

  if (completed && !result && answers.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="text-4xl">✅</p>
        <h2 className="mt-3 text-xl font-semibold">Assessment passed</h2>
        <p className="mt-1 text-slate-600">
          You have already completed this assessment. Use NEXT to continue.
        </p>
        <button
          onClick={retry}
          className="mt-6 rounded-full border border-slate-300 px-5 py-2 text-sm text-slate-600 hover:bg-slate-50"
        >
          Retake for practice
        </button>
      </div>
    );
  }

  if (result) {
    return (
      <div className="py-16 text-center">
        <p className="text-4xl">{result.passed ? "🎉" : "😅"}</p>
        <h2 className="mt-3 text-xl font-semibold">
          {result.passed ? "You passed!" : "Not quite there yet"}
        </h2>
        <p className="mt-1 text-slate-600">
          Your score: <span className="font-semibold">{result.scorePct}%</span>{" "}
          · pass mark {quiz.passPct}%
        </p>
        {result.passed ? (
          <p className="mt-4 text-sm text-slate-500">
            Use the NEXT button below to continue.
          </p>
        ) : (
          <button
            onClick={retry}
            className="mt-6 rounded-full bg-slate-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl py-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-lg font-bold uppercase tracking-wide text-orange-500">
          Assessment
        </h1>
        <p className="text-sm text-slate-500">
          Question {index + 1} of {quiz.questions.length}
        </p>
      </div>

      <h2 className="mt-6 text-center text-xl font-semibold leading-8">
        {question.prompt}
      </h2>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {question.options.map((option) => {
          const chosen = feedback?.optionId === option.id;
          const isCorrectOne = feedback?.correctOptionId === option.id;
          let style = "border-slate-300 bg-white hover:border-slate-400";
          if (feedback) {
            if (chosen && feedback.correct)
              style = "border-emerald-500 bg-emerald-50";
            else if (chosen && !feedback.correct)
              style = "border-red-400 bg-red-50";
            else if (isCorrectOne) style = "border-emerald-400 bg-emerald-50/50";
            else style = "border-slate-200 bg-white opacity-60";
          }
          return (
            <button
              key={option.id}
              onClick={() => choose(option.id)}
              disabled={!!feedback || busy}
              className={`flex items-center gap-3 rounded-full border-2 px-5 py-4 text-left text-sm transition ${style}`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${
                  feedback && (chosen || isCorrectOne)
                    ? feedback.correct || isCorrectOne
                      ? "bg-emerald-500"
                      : "bg-red-400"
                    : "bg-slate-200"
                }`}
              >
                {feedback && isCorrectOne
                  ? "✓"
                  : feedback && chosen && !feedback.correct
                    ? "✕"
                    : ""}
              </span>
              {option.text}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="mt-6 text-center">
          <p
            className={`text-sm font-medium ${
              feedback.correct ? "text-emerald-600" : "text-red-500"
            }`}
          >
            {feedback.feedback}
          </p>
          <button
            onClick={next}
            disabled={busy}
            className="mt-4 rounded-full bg-slate-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {busy
              ? "Submitting…"
              : isLast
                ? "Finish assessment"
                : "Click to continue"}
          </button>
        </div>
      )}
    </div>
  );
}
