import type { KPattern } from "cubing/kpuzzle";
import type { PuzzleSize } from "../cube/size";
import { ORIENTATION_ALGS } from "./orientations";

export type ProgressCount = {
  done: number;
  total: 4;
  label: string;
};

const U_SHIFTS = [
  [0, 1, 2, 3],
  [1, 2, 3, 0],
  [2, 3, 0, 1],
  [3, 0, 1, 2],
] as const;

function placedWhiteCorners(pattern: KPattern): number {
  let best = 0;
  for (const alg of ORIENTATION_ALGS) {
    const oriented = alg ? pattern.applyAlg(alg) : pattern;
    const orbit = oriented.patternData.CORNERS;
    for (const shift of U_SHIFTS) {
      let placed = 0;
      for (let index = 0; index < 4; index += 1) {
        if (orbit.pieces[index] === shift[index] && orbit.orientation[index] === 0) {
          placed += 1;
        }
      }
      if (placed > best) {
        best = placed;
      }
    }
  }
  return best;
}

/** 2×2 white-layer progress. The other lesson counters land with the Learn progress work. */
export function countFor(
  lessonId: string,
  size: PuzzleSize,
  pattern: KPattern,
): ProgressCount | null {
  if (size !== "2x2" || lessonId !== "white-layer") {
    return null;
  }
  return {
    done: placedWhiteCorners(pattern),
    total: 4,
    label: "White corners placed",
  };
}
