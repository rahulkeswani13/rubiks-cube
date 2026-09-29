import { describe, expect, test } from "vitest";
import { courseFor } from "../courses";
import { generateCase } from "./cases";
import { daisyOnTop, evaluatePhases, homeOrientation } from "./predicates";
import { getKPuzzle, patternFromAlg } from "./puzzle";
import type { PuzzleSize } from "../cube/size";

const SIZES: PuzzleSize[] = ["2x2", "3x3"];

describe("practice cases", () => {
  test("yellow-cross practice includes dot, L, and line patterns", async () => {
    const kpuzzle = await getKPuzzle("3x3");
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed += 1) {
      const pattern = patternFromAlg(kpuzzle, await generateCase("3x3", "yellow-cross", seed));
      const { pieces, orientation } = pattern.patternData.EDGES;
      const up = [0, 1, 2, 3].filter((index) =>
        pieces[index] >= 4 && pieces[index] <= 7 && orientation[index] === 0,
      );
      if (up.length === 0) seen.add("dot");
      const [first, second] = up;
      if (first !== undefined && second !== undefined && up.length === 2) {
        seen.add(Math.abs(first - second) === 2 ? "line" : "L");
      }
    }
    expect(seen).toEqual(new Set(["dot", "L", "line"]));
  });

  test("daisy seeds include bottom, middle, and sideways top white edges", async () => {
    const kpuzzle = await getKPuzzle("3x3");
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed += 1) {
      const pattern = patternFromAlg(kpuzzle, await generateCase("3x3", "daisy", seed));
      const { pieces, orientation } = pattern.patternData.EDGES;
      const whiteAt = (index: number) => pieces[index] <= 3;
      const petals = [0, 1, 2, 3].filter((index) => whiteAt(index) && orientation[index] === 0);
      expect(pattern.patternData.CENTERS.pieces[0]).toBe(5);
      expect(petals.length).toBeGreaterThan(0);
      expect(petals.length).toBeLessThan(4);
      if ([4, 5, 6, 7].some(whiteAt)) seen.add("bottom");
      if ([8, 9, 10, 11].some(whiteAt)) seen.add("middle");
      if ([0, 1, 2, 3].some((index) => whiteAt(index) && orientation[index] !== 0)) {
        seen.add("sideways-top");
      }
    }
    expect(seen).toEqual(new Set(["bottom", "middle", "sideways-top"]));
  });

  test("white-corner practice includes different sticker directions and trapped corners", async () => {
    const kpuzzle = await getKPuzzle("3x3");
    const solvedBottom = patternFromAlg(kpuzzle, "x2").patternData.CORNERS.pieces;
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed += 1) {
      const { pieces, orientation } = patternFromAlg(
        kpuzzle,
        await generateCase("3x3", "white-corners", seed),
      ).patternData.CORNERS;
      for (let index = 0; index < 4; index += 1) {
        if (pieces[index] <= 3) seen.add(`top-${orientation[index]}`);
      }
      if ([4, 5, 6, 7].some((index) => pieces[index] <= 3 && pieces[index] !== solvedBottom[index])) {
        seen.add("trapped-bottom");
      }
    }
    expect(seen).toEqual(new Set(["top-0", "top-1", "top-2", "trapped-bottom"]));
  });

  test("middle-layer practice exercises both insertion directions", async () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed += 1) {
      const alg = await generateCase("3x3", "middle-layer", seed);
      if (alg.includes("U R U' R' U' F' U F")) seen.add("right");
      if (alg.includes("U' L' U L U F U' F'")) seen.add("left");
    }
    expect(seen).toEqual(new Set(["right", "left"]));
  });

  test("yellow-edge practice includes cases with and without a matched edge", async () => {
    const kpuzzle = await getKPuzzle("3x3");
    const home = patternFromAlg(kpuzzle, "x2").patternData.EDGES.pieces;
    const seen = new Set<number>();
    for (let seed = 1; seed <= 200; seed += 1) {
      const { pieces } = patternFromAlg(
        kpuzzle,
        await generateCase("3x3", "yellow-edges", seed),
      ).patternData.EDGES;
      seen.add([0, 1, 2, 3].filter((index) => pieces[index] === home[index]).length);
    }
    expect(seen.has(0)).toBe(true);
    expect(seen.has(1)).toBe(true);
  });

  test("yellow-corner practice includes no-anchor and one-anchor cases", async () => {
    const kpuzzle = await getKPuzzle("3x3");
    const seen = new Set<number>();
    for (let seed = 1; seed <= 200; seed += 1) {
      const pattern = patternFromAlg(kpuzzle, await generateCase("3x3", "yellow-corners", seed));
      const home = homeOrientation(pattern);
      if (!home) throw new Error(`No home orientation for yellow-corners seed ${seed}`);
      const pieces = home.patternData.CORNERS.pieces;
      seen.add([4, 5, 6, 7].filter((index) => pieces[index] === index).length);
    }
    expect(seen.has(0)).toBe(true);
    expect(seen.has(1)).toBe(true);
  });

  test("last-corner practice includes more than one twisting pattern", async () => {
    const kpuzzle = await getKPuzzle("3x3");
    const seen = new Set<number>();
    for (let seed = 1; seed <= 200; seed += 1) {
      const { orientation } = patternFromAlg(
        kpuzzle,
        await generateCase("3x3", "yellow-orient", seed),
      ).patternData.CORNERS;
      seen.add([0, 1, 2, 3].filter((index) => orientation[index] !== 0).length);
    }
    expect(seen.size).toBeGreaterThanOrEqual(2);
  });

  test("each lesson's seeds are valid and not all the same", async () => {
    for (const size of SIZES) {
      const kpuzzle = await getKPuzzle(size);
      for (const lesson of courseFor(size)) {
        if (!lesson.newCase) {
          continue;
        }
        const algs = new Set<string>();
        for (let seed = 1; seed <= 200; seed += 1) {
          const alg = await generateCase(size, lesson.id, seed);
          algs.add(alg);
          const flags = evaluatePhases(patternFromAlg(kpuzzle, alg));
          if (size === "3x3") {
            expect(patternFromAlg(kpuzzle, alg).patternData.CENTERS.pieces[0], `${lesson.id} seed ${seed}`).toBe(5);
          }
          expect(flags.solved && lesson.id !== "white-layer").toBe(false);
          expect(valid(size, lesson.id, flags, patternFromAlg(kpuzzle, alg))).toBe(true);
        }
        expect(algs.size, `${size} ${lesson.id}`).toBeGreaterThanOrEqual(20);
      }
    }
  }, 20000);
});

function valid(
  size: PuzzleSize,
  lessonId: string,
  flags: ReturnType<typeof evaluatePhases>,
  pattern: ReturnType<typeof patternFromAlg>,
): boolean {
  if (lessonId === "daisy") {
    return pattern.patternData.CENTERS.pieces[0] === 5 && !daisyOnTop(pattern);
  }
  if (lessonId === "white-cross") {
    return daisyOnTop(pattern) && !flags.whiteCross;
  }
  if (lessonId === "white-corners") {
    return flags.whiteCross && !flags.whiteLayer;
  }
  if (lessonId === "middle-layer") {
    return flags.whiteLayer && !flags.middleLayer;
  }
  if (lessonId === "yellow-cross") {
    return flags.middleLayer && !flags.yellowCross;
  }
  if (lessonId === "yellow-edges") {
    return flags.yellowCross && !["", "U", "U2", "U'"].some((turn) => evaluatePhases(turn ? pattern.applyAlg(turn) : pattern).yellowEdges);
  }
  if (lessonId === "yellow-corners") {
    return flags.yellowEdges && !flags.yellowPlaced;
  }
  if (lessonId === "yellow-orient") {
    return flags.yellowPlaced && !flags.solved;
  }
  if (lessonId === "white-layer") {
    return !flags.whiteLayer;
  }
  if (lessonId === "yellow-place") {
    return flags.whiteLayer && !flags.yellowPlaced;
  }
  return size === "2x2";
}
