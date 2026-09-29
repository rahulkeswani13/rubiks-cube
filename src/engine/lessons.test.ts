import { describe, expect, test } from "vitest";
import { evaluatePhases } from "./predicates";
import { getKPuzzle, patternFromAlg } from "./puzzle";
import { LESSONS, hasTopInverse, hasTopQuarter, lookSlip } from "../lessons";
import { LESSONS_3X3 } from "../lessons-3x3";

const emptyFlags = {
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

const emptyCtx = {
  flags: emptyFlags,
  history: [] as string[],
  cameraMoved: false,
  quarterDone: false,
  inverseDone: false,
  undoCount: 0,
  attemptOpen: false,
};

describe("lesson completion predicates", () => {
  test("3x3 adds the daisy without changing established lesson IDs", () => {
    expect(LESSONS_3X3.map((lesson) => lesson.id)).toEqual([
      "meet", "daisy", "white-cross", "white-corners", "middle-layer",
      "yellow-cross", "yellow-edges", "yellow-corners", "yellow-orient", "solve",
    ]);
    expect(LESSONS_3X3.map((lesson) => lesson.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  test("daisy completion requires four petals around yellow", async () => {
    const lesson = LESSONS_3X3[1];
    const kpuzzle = await getKPuzzle("3x3");
    const partial = evaluatePhases(patternFromAlg(kpuzzle, lesson.setupAlg));
    const finished = evaluatePhases(patternFromAlg(kpuzzle, `${lesson.setupAlg} L2`));
    expect(lesson.complete({ ...emptyCtx, flags: partial })).toBe(false);
    expect(lesson.complete({ ...emptyCtx, flags: finished })).toBe(true);
  });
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
    expect(meet.steps(asking).join(" ")).not.toMatch(/stayed put|bottom stickers move/i);
    expect(LESSONS_3X3[0].steps(asking).join(" ")).not.toMatch(/stayed put|bottom edges move/i);
    expect(lookSlip(LESSONS_3X3[0], asking)?.text).toBe("Do the bottom edges move?");
    expect(LESSONS.some((lesson) => lesson.id !== "meet" && lesson.look)).toBe(false);
    expect(LESSONS_3X3.some((lesson) => lesson.id !== "meet" && lesson.look)).toBe(false);
  });

  test("lesson sentences stay under twenty words and skip simply or just", () => {
    const contexts = [
      emptyCtx,
      { ...emptyCtx, cameraMoved: true },
      { ...emptyCtx, cameraMoved: true, quarterDone: true },
      { ...emptyCtx, cameraMoved: true, quarterDone: true, inverseDone: true },
      { ...emptyCtx, cameraMoved: true, quarterDone: true, inverseDone: true, undoCount: 1 },
      { ...emptyCtx, attemptOpen: true },
    ];
    for (const lesson of [...LESSONS, ...LESSONS_3X3]) {
      expect(lesson.why).not.toMatch(/\b(simply|just)\b/i);
      for (const ctx of contexts) {
        const withFlags = { ...ctx, flags: emptyFlags };
        for (const text of [lesson.goal(withFlags), ...lesson.steps(withFlags), lesson.why]) {
          expect(text).not.toMatch(/\b(simply|just)\b/i);
          for (const sentence of text.split(/(?<=[.!?])\s+/)) {
            const words = sentence.trim().split(/\s+/).filter(Boolean);
            expect(words.length, `${lesson.id}: ${sentence}`).toBeLessThanOrEqual(20);
          }
        }
      }
    }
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
