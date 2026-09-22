export type Progress = {
  completedIds: string[];
  lastLessonId: string;
};

const KEY = "pocket-cube-workbench-v2";

const empty: Progress = {
  completedIds: [],
  lastLessonId: "meet",
};

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      return { ...empty, completedIds: [] };
    }
    const parsed = JSON.parse(raw) as Partial<Progress>;
    const completedIds = Array.isArray(parsed.completedIds)
      ? parsed.completedIds.filter((id): id is string => typeof id === "string")
      : [];
    const lastLessonId =
      typeof parsed.lastLessonId === "string" ? parsed.lastLessonId : "meet";
    return { completedIds, lastLessonId };
  } catch {
    return { ...empty, completedIds: [] };
  }
}

export function saveProgress(progress: Progress): void {
  localStorage.setItem(
    KEY,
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
