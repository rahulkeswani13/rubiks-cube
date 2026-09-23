import { describe, expect, test } from "vitest";
import { evaluatePhases } from "./predicates";
import { getKPuzzle, patternFromAlg } from "./puzzle";
import { LESSONS } from "../lessons";

const emptyCtx = {
  history: [] as string[],
  cameraMoved: false,
  quarterDone: false,
  inverseDone: false,
  undoCount: 0,
  attemptOpen: false,
};

describe("lesson completion predicates", () => {
  test("meet the cube waits for orbit, quarter, inverse, and undo", () => {
    const meet = LESSONS[0];
    const flags = {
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
    expect(
      meet.complete({ ...emptyCtx, flags }),
    ).toBe(false);
    expect(
      meet.complete({
        ...emptyCtx,
        flags,
        cameraMoved: true,
        quarterDone: true,
        inverseDone: true,
        undoCount: 1,
      }),
    ).toBe(true);
  });

  test("white-layer lesson completes from cube state, not move count", async () => {
    const lesson = LESSONS[1];
    const kpuzzle = await getKPuzzle();
    const unsolved = evaluatePhases(patternFromAlg(kpuzzle, "R U F R2 U' F'"));
    const layered = evaluatePhases(patternFromAlg(kpuzzle, "U"));
    expect(lesson.complete({ ...emptyCtx, flags: unsolved })).toBe(false);
    expect(lesson.complete({ ...emptyCtx, flags: layered })).toBe(true);
  });

  test("independent solve only counts during an open attempt", async () => {
    const lesson = LESSONS[4];
    const kpuzzle = await getKPuzzle();
    const solved = evaluatePhases(patternFromAlg(kpuzzle, ""));
    expect(lesson.complete({ ...emptyCtx, flags: solved, attemptOpen: false })).toBe(
      false,
    );
    expect(lesson.complete({ ...emptyCtx, flags: solved, attemptOpen: true })).toBe(
      true,
    );
  });
});
