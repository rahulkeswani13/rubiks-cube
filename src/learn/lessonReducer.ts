import { findLesson } from "../courses";
import type { PuzzleSize } from "../cube/size";
import {
  disturbanceMessage,
  emptyFlags,
  type PhaseFlags,
  type PreservePhase,
} from "../engine/predicates";
import { loadProgress, markComplete, type Progress } from "../engine/progress";
import { hasTopInverse, hasTopQuarter, type LessonContext } from "../lessons";

export type MeetLatch = {
  camera: boolean;
  quarter: boolean;
  inverse: boolean;
  undo: boolean;
};

export type HintTier = 0 | 1 | 2 | 3;
export type SolveMode = "idle" | "practice" | "independent";

export type LessonState = {
  lessonId: string;
  hintTier: HintTier;
  achieved: Partial<Record<PreservePhase, boolean>>;
  note: string | null;
  solveMode: SolveMode;
  practiceCompleted: boolean;
  meetLatch: MeetLatch;
  caseSeed: number;
  progress: Progress;
  justCompleted: boolean;
  flags: PhaseFlags;
  history: string[];
  cameraMoved: boolean;
  undoCount: number;
};

export type LessonAction =
  | { type: "OPEN_LESSON"; lessonId: string; progress: Progress }
  | {
      type: "SETTLED";
      size: PuzzleSize;
      flags: PhaseFlags;
      history: string[];
      cameraMoved: boolean;
      undoCount: number;
      ready: boolean;
    }
  | { type: "SHOW_HINT"; tier: HintTier }
  | { type: "NEW_CASE"; seed: number }
  | { type: "START_SESSION"; mode: Exclude<SolveMode, "idle">; phase: "prepare" | "open" }
  | { type: "END_SESSION" }
  | { type: "RESTART_SESSION" }
  | { type: "DISMISS_COMPLETE" };

const freshLatch = (): MeetLatch => ({
  camera: false,
  quarter: false,
  inverse: false,
  undo: false,
});

export function initialLessonState(size: PuzzleSize, lessonId: string): LessonState {
  return {
    lessonId,
    hintTier: 0,
    achieved: {},
    note: null,
    solveMode: "idle",
    practiceCompleted: false,
    meetLatch: freshLatch(),
    caseSeed: 0,
    progress: loadProgress(size),
    justCompleted: false,
    flags: emptyFlags,
    history: [],
    cameraMoved: false,
    undoCount: 0,
  };
}

export function lessonContext(state: LessonState): LessonContext {
  return {
    flags: state.flags,
    history: state.history,
    cameraMoved: state.cameraMoved || state.meetLatch.camera,
    quarterDone: state.meetLatch.quarter || hasTopQuarter(state.history),
    inverseDone: state.meetLatch.inverse || hasTopInverse(state.history),
    undoCount: Math.max(state.undoCount, state.meetLatch.undo ? 1 : 0),
    attemptOpen: state.solveMode === "independent",
    solveMode: state.solveMode,
  };
}

function cleared(state: LessonState, lessonId: string, progress: Progress): LessonState {
  return {
    ...state,
    lessonId,
    progress,
    hintTier: 0,
    achieved: {},
    note: null,
    solveMode: "idle",
    practiceCompleted: false,
    meetLatch: freshLatch(),
    caseSeed: 0,
    justCompleted: false,
    flags: emptyFlags,
    history: [],
    cameraMoved: false,
    undoCount: 0,
  };
}

export function lessonReducer(state: LessonState, action: LessonAction): LessonState {
  switch (action.type) {
    case "OPEN_LESSON":
      return cleared(state, action.lessonId, action.progress);
    case "SHOW_HINT":
      return { ...state, hintTier: action.tier };
    case "NEW_CASE":
      return { ...cleared(state, state.lessonId, state.progress), caseSeed: action.seed };
    case "START_SESSION":
      if (action.phase === "prepare") {
        return {
          ...state,
          solveMode: "idle",
          practiceCompleted: false,
          hintTier: 0,
          note: null,
          achieved: {},
          justCompleted: false,
        };
      }
      return {
        ...state,
        solveMode: action.mode,
        practiceCompleted: false,
        hintTier: 0,
        note: null,
        achieved: {},
        justCompleted: false,
      };
    case "END_SESSION":
      return {
        ...state,
        solveMode: "idle",
        practiceCompleted: false,
        hintTier: 0,
        note: "Session ended. Start a fresh scramble when you are ready.",
      };
    case "RESTART_SESSION":
      return { ...state, practiceCompleted: false, justCompleted: false, note: null };
    case "DISMISS_COMPLETE":
      return { ...state, justCompleted: false };
    case "SETTLED":
      return settle(state, action);
    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}

function settle(
  state: LessonState,
  action: Extract<LessonAction, { type: "SETTLED" }>,
): LessonState {
  const meetLatch: MeetLatch = {
    camera: state.meetLatch.camera || action.cameraMoved,
    quarter: state.meetLatch.quarter || hasTopQuarter(action.history),
    inverse: state.meetLatch.inverse || hasTopInverse(action.history),
    undo: state.meetLatch.undo || action.undoCount > 0,
  };
  const lesson = findLesson(action.size, state.lessonId);
  const achieved = { ...state.achieved };
  for (const phase of lesson.preserve ?? []) {
    if (action.flags[phase]) {
      achieved[phase] = true;
    }
  }
  let note = state.note;
  if (!lesson.independent) {
    note = null;
    for (const phase of lesson.preserve ?? []) {
      const message = disturbanceMessage(phase, action.flags, achieved[phase] === true);
      if (message) {
        note = message;
        break;
      }
    }
  }
  const next: LessonState = {
    ...state,
    meetLatch,
    achieved,
    note,
    flags: action.flags,
    history: action.history,
    cameraMoved: action.cameraMoved,
    undoCount: action.undoCount,
  };
  if (lesson.independent && next.solveMode === "practice") {
    return action.ready && action.flags.solved
      ? { ...next, practiceCompleted: true }
      : next;
  }
  if (!action.ready || !lesson.complete(lessonContext(next))) {
    return next;
  }
  if (lesson.independent && next.solveMode !== "independent") {
    return next;
  }
  if (next.progress.completedIds.includes(lesson.id)) {
    return next;
  }
  const completed = markComplete(next.progress, lesson.id);
  return {
    ...next,
    progress: lesson.independent
      ? { ...completed, graduatedAt: new Date().toISOString() }
      : completed,
    justCompleted: true,
  };
}
