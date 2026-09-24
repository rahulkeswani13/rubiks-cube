import { useEffect, useReducer } from "react";
import type { PuzzleSize } from "../cube/size";
import { saveProgress } from "../engine/progress";
import { initialLessonState, lessonReducer, type LessonAction } from "./lessonReducer";

export function useLessonSession(size: PuzzleSize, lessonId: string) {
  const [state, dispatch] = useReducer(lessonReducer, undefined, () =>
    initialLessonState(size, lessonId),
  );

  useEffect(() => {
    saveProgress(size, { ...state.progress, lastLessonId: state.lessonId });
  }, [size, state.progress, state.lessonId]);

  return { state, dispatch: dispatch as (action: LessonAction) => void };
}
