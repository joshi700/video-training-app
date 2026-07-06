"use client";

import { useRef } from "react";
import { completeLesson, saveVideoProgress } from "@/app/actions/learning";

const SAVE_INTERVAL_SEC = 8;
const COMPLETE_AT = 0.95; // watched 95% counts as complete

export default function VideoLesson({
  lessonId,
  videoUrl,
  resumePosition,
  completed,
  onComplete,
}: {
  lessonId: string;
  videoUrl: string;
  resumePosition: number;
  completed: boolean;
  onComplete: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastSaved = useRef(0);
  const done = useRef(completed);

  async function markDone() {
    if (done.current) return;
    done.current = true;
    try {
      await completeLesson(lessonId);
      onComplete();
    } catch {
      done.current = false;
    }
  }

  return (
    <video
      ref={videoRef}
      src={videoUrl}
      controls
      playsInline
      className="aspect-video w-full rounded-xl bg-black"
      onLoadedMetadata={() => {
        const v = videoRef.current;
        if (!v) return;
        if (resumePosition > 3 && resumePosition < v.duration - 5) {
          v.currentTime = resumePosition;
        }
      }}
      onTimeUpdate={() => {
        const v = videoRef.current;
        if (!v || !v.duration) return;
        if (Math.abs(v.currentTime - lastSaved.current) > SAVE_INTERVAL_SEC) {
          lastSaved.current = v.currentTime;
          void saveVideoProgress(lessonId, Math.floor(v.currentTime));
        }
        if (v.currentTime / v.duration >= COMPLETE_AT) void markDone();
      }}
      onEnded={() => void markDone()}
    />
  );
}
