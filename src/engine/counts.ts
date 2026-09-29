import type { KPattern } from "cubing/kpuzzle";
import type { PuzzleSize } from "../cube/size";
import { homeOrientation, patternWithWhiteLayer } from "./predicates";
import { ORIENTATION_ALGS } from "./orientations";

export type ProgressCount = {
  done: number;
  total: 4;
  label: string;
  note?: string;
};

const U_SHIFTS = [
  [0, 1, 2, 3],
  [1, 2, 3, 0],
  [2, 3, 0, 1],
  [3, 0, 1, 2],
] as const;

const U_TURNS = ["", "U", "U2", "U'"] as const;

export function countFor(
  lessonId: string,
  size: PuzzleSize,
  pattern: KPattern,
): ProgressCount | null {
  if (size === "2x2") {
    return count2x2(lessonId, pattern);
  }
  return count3x3(lessonId, pattern);
}

function count3x3(lessonId: string, pattern: KPattern): ProgressCount | null {
  const home = homeOrientation(pattern);
  if (!home) {
    return countOrNull(lessonId, 0);
  }
  switch (lessonId) {
    case "white-cross":
      return pack("White edges placed", countWhere(home, "EDGES", [0, 1, 2, 3], true));
    case "white-corners":
      return pack("White corners placed", countWhere(home, "CORNERS", [0, 1, 2, 3], true));
    case "middle-layer":
      return pack("Middle edges placed", countWhere(home, "EDGES", [8, 9, 10, 11], true));
    case "yellow-cross":
      return pack("Yellow edges facing up", yellowFacingUp(home));
    case "yellow-edges":
      return yellowEdges(home);
    case "yellow-corners":
      return pack("Yellow corners placed", countWhere(home, "CORNERS", [4, 5, 6, 7], false));
    case "yellow-orient":
      return pack(
        "Yellow corners turned",
        [4, 5, 6, 7].filter((index) => home.patternData.CORNERS.orientation[index] === 0).length,
      );
    default:
      return null;
  }
}

function count2x2(lessonId: string, pattern: KPattern): ProgressCount | null {
  if (lessonId === "white-layer") {
    return pack("White corners placed", placedWhiteCorners(pattern));
  }
  const oriented = patternWithWhiteLayer(pattern);
  if (!oriented) {
    return countOrNull(lessonId, 0);
  }
  if (lessonId === "yellow-place") {
    return pack("Yellow corners placed", yellowSlots(oriented));
  }
  if (lessonId === "yellow-orient") {
    return pack(
      "Yellow corners turned",
      [4, 5, 6, 7].filter((index) => oriented.patternData.CORNERS.orientation[index] === 0).length,
    );
  }
  return null;
}

function countOrNull(lessonId: string, done: number): ProgressCount | null {
  if (lessonId === "yellow-place") {
    return pack("Yellow corners placed", done);
  }
  if (lessonId === "yellow-orient") {
    return pack("Yellow corners turned", done);
  }
  return null;
}

function yellowEdges(home: KPattern): ProgressCount {
  let best = 0;
  let current = 0;
  for (const turn of U_TURNS) {
    const next = turn ? home.applyAlg(turn) : home;
    const placed = countWhere(next, "EDGES", [4, 5, 6, 7], true);
    if (turn === "") {
      current = placed;
    }
    if (placed > best) {
      best = placed;
    }
  }
  return {
    done: best,
    total: 4,
    label: "Yellow edges placed",
    ...(best > current ? { note: "turn the top to line them up" } : {}),
  };
}

function yellowFacingUp(home: KPattern): number {
  const edges = home.patternData.EDGES;
  return [4, 5, 6, 7].filter((index) => {
    const piece = edges.pieces[index];
    return piece >= 4 && piece <= 7 && edges.orientation[index] === 0;
  }).length;
}

function countWhere(
  pattern: KPattern,
  orbit: "EDGES" | "CORNERS",
  indexes: number[],
  requireOrientation: boolean,
): number {
  const data = pattern.patternData[orbit];
  return indexes.filter((index) => {
    const placed = data.pieces[index] === index;
    return requireOrientation ? placed && data.orientation[index] === 0 : placed;
  }).length;
}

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

function yellowSlots(pattern: KPattern): number {
  const pieces = pattern.patternData.CORNERS.pieces;
  return [0, 1, 2, 3].filter((index) => pieces[index + 4] === pieces[index] + 4).length;
}

function pack(label: string, done: number): ProgressCount {
  return { done, total: 4, label };
}
