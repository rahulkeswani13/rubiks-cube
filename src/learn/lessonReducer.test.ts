import { describe, expect, test } from "vitest";
import { evaluatePhases } from "../engine/predicates";
import { getKPuzzle, patternFromAlg } from "../engine/puzzle";
import { LESSONS_3X3 } from "../lessons-3x3";
import { LESSONS, lookSlip } from "../lessons";
import {
  initialLessonState,
  lessonContext,
  lessonReducer,
  type LessonState,
} from "./lessonReducer";

const solvedFlags = {
  solved: true,
  whiteFace: true,
  whiteEdgesUp: false,
  whiteCross: false,
  whiteLayer: true,
  middleLayer: false,
  yellowCross: false,
  yellowEdges: false,
  yellowPlaced: true,
  yellowTwistedOnly: false,
};

function settle(
  state: LessonState,
  input: {
    flags: LessonState["flags"];
    history?: string[];
    cameraMoved?: boolean;
    undoCount?: number;
    ready?: boolean;
    size?: "2x2" | "3x3";
  },
) {
  return lessonReducer(state, {
    type: "SETTLED",
    size: input.size ?? "2x2",
    flags: input.flags,
    history: input.history ?? [],
    cameraMoved: input.cameraMoved ?? false,
    undoCount: input.undoCount ?? 0,
    ready: input.ready ?? true,
  });
}

describe("lesson reducer", () => {
  test("meet the cube waits for orbit, quarter, inverse, and undo", () => {
    let state = initialLessonState("2x2", "meet");
    state = settle(state, {
      flags: solvedFlags,
      ready: false,
      cameraMoved: true,
      history: ["U", "U'"],
      undoCount: 1,
    });
    expect(state.progress.completedIds).not.toContain("meet");
    expect(state.justCompleted).toBe(false);

    state = initialLessonState("2x2", "meet");
    state = settle(state, { flags: solvedFlags });
    expect(state.progress.completedIds).not.toContain("meet");

    state = settle(state, { flags: solvedFlags, cameraMoved: true });
    state = settle(state, { flags: solvedFlags, cameraMoved: true, history: ["U"] });
    state = settle(state, { flags: solvedFlags, cameraMoved: true, history: ["U", "U'"] });
    expect(state.progress.completedIds).not.toContain("meet");

    state = settle(state, {
      flags: solvedFlags,
      cameraMoved: true,
      history: ["U", "U'"],
      undoCount: 1,
    });
    expect(state.progress.completedIds).toContain("meet");
    expect(state.justCompleted).toBe(true);
    expect(LESSONS[0].complete(lessonContext(state))).toBe(true);
  });

  test("white-layer lesson completes from cube state, not move count", async () => {
    const kpuzzle = await getKPuzzle();
    const unsolved = evaluatePhases(patternFromAlg(kpuzzle, "R U F R2 U' F'"));
    const layered = evaluatePhases(patternFromAlg(kpuzzle, "U"));
    let state = initialLessonState("2x2", "white-layer");
    state = settle(state, { flags: unsolved, history: ["R", "U", "R'", "U'"] });
    expect(state.progress.completedIds).not.toContain("white-layer");
    state = settle(state, { flags: layered, history: [] });
    expect(state.progress.completedIds).toContain("white-layer");
    expect(LESSONS[1].complete(lessonContext(state))).toBe(true);
  });

  test("the top-face look slip asks, then answers, then leaves", () => {
    let state = initialLessonState("2x2", "meet");
    expect(lookSlip(LESSONS[0], lessonContext(state))).toBeNull();
    state = settle(state, { flags: solvedFlags, cameraMoved: true });
    const asking = lessonContext(state);
    expect(lookSlip(LESSONS[0], asking)).toEqual({
      label: "Look",
      text: "Do the bottom stickers move?",
    });
    expect(lookSlip(LESSONS_3X3[0], asking)?.text).toBe("Do the bottom edges move?");
    state = settle(state, { flags: solvedFlags, cameraMoved: true, history: ["U"] });
    expect(lookSlip(LESSONS[0], lessonContext(state))).toEqual({
      label: "You saw",
      text: "The bottom stickers stayed put.",
    });
    state = settle(state, { flags: solvedFlags, cameraMoved: true, history: ["U", "U'"] });
    expect(lookSlip(LESSONS[0], lessonContext(state))).toBeNull();
  });

  test("independent solve only counts during an open attempt", async () => {
    const kpuzzle = await getKPuzzle();
    const solved = evaluatePhases(patternFromAlg(kpuzzle, ""));
    let state = initialLessonState("2x2", "solve");
    state = settle(state, { flags: solved });
    expect(state.progress.completedIds).not.toContain("solve");
    state = lessonReducer(state, { type: "START_SESSION", mode: "independent", phase: "open" });
    state = settle(state, { flags: solved });
    expect(state.progress.completedIds).toContain("solve");
    expect(LESSONS[4].complete(lessonContext(state))).toBe(true);
  });

  test("ending an attempt restores the help note and does not dismiss a later completion", () => {
    let state = initialLessonState("2x2", "solve");
    state = lessonReducer(state, { type: "START_SESSION", mode: "independent", phase: "prepare" });
    expect(state.solveMode).toBe("idle");
    state = lessonReducer(state, { type: "END_SESSION" });
    expect(state.solveMode).toBe("idle");
    expect(state.note).toMatch(/Session ended/);
    state = lessonReducer(state, { type: "DISMISS_COMPLETE" });
    expect(state.justCompleted).toBe(false);
  });

  test("a disturbed white layer explains which condition failed", async () => {
    const kpuzzle = await getKPuzzle();
    const layered = evaluatePhases(patternFromAlg(kpuzzle, "U"));
    const broken = evaluatePhases(patternFromAlg(kpuzzle, "R U F R2 U' F'"));
    let state = initialLessonState("2x2", "white-layer");
    state = settle(state, { flags: layered });
    state = settle(state, { flags: broken });
    expect(state.note).toMatch(/white layer is not complete|no longer complete/i);
  });

  test("practice solves show completion without graduation or independent progress", async () => {
    const kpuzzle = await getKPuzzle();
    const solved = evaluatePhases(patternFromAlg(kpuzzle, ""));
    let state = initialLessonState("3x3", "solve");
    state = lessonReducer(state, { type: "START_SESSION", mode: "practice", phase: "open" });
    state = settle(state, { size: "3x3", flags: solved });
    expect(state.practiceCompleted).toBe(true);
    expect(state.progress.completedIds).not.toContain("solve");
    expect(state.progress.graduatedAt).toBeUndefined();
    state = lessonReducer(state, { type: "RESTART_SESSION" });
    expect(state.practiceCompleted).toBe(false);
    expect(state.solveMode).toBe("practice");
  });

  test("a new case resets hints and stores the seed", () => {
    let state = initialLessonState("2x2", "white-layer");
    state = lessonReducer(state, { type: "SHOW_HINT", tier: 2 });
    state = lessonReducer(state, { type: "NEW_CASE", seed: 7 });
    expect(state.hintTier).toBe(0);
    expect(state.note).toBeNull();
    expect(state.caseSeed).toBe(7);
  });
});
