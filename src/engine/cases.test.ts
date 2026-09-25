import { describe, expect, test } from "vitest";
import { courseFor } from "../courses";
import { generateCase } from "./cases";
import { evaluatePhases } from "./predicates";
import { getKPuzzle, patternFromAlg } from "./puzzle";
import type { PuzzleSize } from "../cube/size";

const SIZES: PuzzleSize[] = ["2x2", "3x3"];

describe("practice cases", () => {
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
  if (lessonId === "white-cross") {
    const edges = pattern.patternData.EDGES;
    const daisy = [0, 1, 2, 3].every((index) => edges.pieces[index] <= 3 && edges.orientation[index] === 0);
    return daisy && !flags.whiteCross;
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
