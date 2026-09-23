import type { PuzzleSize } from "../cube/size";

export type Progress = {
  completedIds: string[];
  lastLessonId: string;
};

const KEY: Record<PuzzleSize, string> = {
  "2x2": "pocket-cube-workbench-v2",
  "3x3": "cube-workbench-3x3-v1",
};

const empty: Progress = {
  completedIds: [],
  lastLessonId: "meet",
};

export function loadProgress(size: PuzzleSize): Progress {
  try {
    const raw = localStorage.getItem(KEY[size]);
    if (!raw) {
      return { ...empty, completedIds: [] };
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return { ...empty, completedIds: [] };
    }
    const completedRaw = "completedIds" in parsed ? parsed.completedIds : undefined;
    const completedIds = Array.isArray(completedRaw)
      ? completedRaw.filter((id): id is string => typeof id === "string")
      : [];
    const lastRaw = "lastLessonId" in parsed ? parsed.lastLessonId : undefined;
    const lastLessonId = typeof lastRaw === "string" ? lastRaw : "meet";
    return { completedIds, lastLessonId };
  } catch {
    return { ...empty, completedIds: [] };
  }
}

export function saveProgress(size: PuzzleSize, progress: Progress): void {
  localStorage.setItem(
    KEY[size],
    JSON.stringify({
      completedIds: [...new Set(progress.completedIds)],
      lastLessonId: progress.lastLessonId,
    }),
  );
}

export function markComplete(progress: Progress, lessonId: string): Progress {
  if (progress.completedIds.includes(lessonId)) {
    return { ...progress, lastLessonId: lessonId };
  }
  return {
    completedIds: [...progress.completedIds, lessonId],
    lastLessonId: lessonId,
  };
}
