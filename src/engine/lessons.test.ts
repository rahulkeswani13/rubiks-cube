import { describe, expect, test } from "vitest";
import { evaluatePhases } from "./predicates";
import { getKPuzzle, patternFromAlg } from "./puzzle";
import { LESSONS, hasTopInverse, hasTopQuarter, lookSlip } from "../lessons";
import { LESSONS_3X3 } from "../lessons-3x3";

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

  test("the top-face look slip asks, then answers, then leaves", () => {
    const meet = LESSONS[0];
    const flags = {
      solved: false,
      whiteFace: false,
      whiteEdgesUp: false,
      whiteCross: false,
      whiteLayer: false,
      middleLayer: false,
      yellowCross: false,
      yellowEdges: false,
      yellowPlaced: false,
      yellowTwistedOnly: false,
    };
    const base = { ...emptyCtx, flags };
    expect(hasTopQuarter(["R"])).toBe(false);
    expect(hasTopQuarter(["U2"])).toBe(false);
    expect(hasTopQuarter(["U"])).toBe(true);
    expect(hasTopQuarter(["U'"])).toBe(true);
    expect(hasTopInverse(["U"])).toBe(false);
    expect(hasTopInverse(["R", "R'"])).toBe(false);
    expect(hasTopInverse(["U", "U'"])).toBe(true);

    expect(lookSlip(meet, base)).toBeNull();
    expect(lookSlip(meet, { ...base, cameraMoved: true })).toEqual({
      label: "Look",
      text: "Do the bottom stickers move?",
    });
    expect(
      lookSlip(meet, { ...base, cameraMoved: true, quarterDone: true }),
    ).toEqual({
      label: "You saw",
      text: "The bottom stickers stayed put.",
    });
    expect(
      lookSlip(meet, {
        ...base,
        cameraMoved: true,
        quarterDone: true,
        inverseDone: true,
      }),
    ).toBeNull();

    const asking = { ...base, cameraMoved: true };
    expect(meet.instruction(asking)).not.toMatch(/stayed put|bottom stickers move/i);
    expect(LESSONS_3X3[0].instruction(asking)).not.toMatch(/stayed put|bottom edges move/i);
    expect(lookSlip(LESSONS_3X3[0], asking)?.text).toBe("Do the bottom edges move?");
    expect(LESSONS.some((lesson) => lesson.id !== "meet" && lesson.look)).toBe(false);
    expect(LESSONS_3X3.some((lesson) => lesson.id !== "meet" && lesson.look)).toBe(false);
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
