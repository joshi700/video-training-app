"use client";

import { useState, type ReactNode } from "react";
import { completeLesson } from "@/app/actions/learning";

/** Minimal markdown-ish renderer: ## headings, - bullets, paragraphs. */
function renderBody(body: string): ReactNode[] {
  const blocks: ReactNode[] = [];
  let bullets: string[] = [];

  const flush = () => {
    if (bullets.length) {
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="list-disc space-y-1.5 pl-6">
          {bullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      );
      bullets = [];
    }
  };

  body.split("\n").forEach((line, i) => {
    const t = line.trim();
    if (!t) {
      flush();
    } else if (t.startsWith("## ")) {
      flush();
      blocks.push(
        <h2 key={i} className="mt-6 text-lg font-semibold first:mt-0">
          {t.slice(3)}
        </h2>
      );
    } else if (t.startsWith("- ")) {
      bullets.push(t.slice(2));
    } else {
      flush();
      blocks.push(<p key={i}>{t}</p>);
    }
  });
  flush();
  return blocks;
}

export default function ArticleLesson({
  lessonId,
  title,
  body,
  completed,
  onComplete,
}: {
  lessonId: string;
  title: string;
  body: string;
  completed: boolean;
  onComplete: () => void;
}) {
  const [busy, setBusy] = useState(false);

  async function markComplete() {
    setBusy(true);
    try {
      await completeLesson(lessonId);
      onComplete();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl py-4">
      <h1 className="text-2xl font-bold">{title}</h1>
      <div className="mt-5 space-y-4 leading-7 text-slate-700">
        {renderBody(body)}
      </div>
      <div className="mt-8">
        {completed ? (
          <p className="text-sm font-medium text-emerald-600">
            ✓ Lesson complete
          </p>
        ) : (
          <button
            onClick={markComplete}
            disabled={busy}
            className="rounded-full bg-slate-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {busy ? "Saving…" : "Mark as complete"}
          </button>
        )}
      </div>
    </div>
  );
}
