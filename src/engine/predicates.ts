import type { KPattern } from "cubing/kpuzzle";
import { ORIENTATION_ALGS } from "./orientations";

export type PhaseFlags = {
  solved: boolean;
  whiteFace: boolean;
  whiteLayer: boolean;
  yellowPlaced: boolean;
  yellowTwistedOnly: boolean;
};

const U_SHIFTS = [
  [0, 1, 2, 3],
  [1, 2, 3, 0],
  [2, 3, 0, 1],
  [3, 0, 1, 2],
];

function corners(pattern: KPattern): { pieces: number[]; orientation: number[] } {
  const orbit = pattern.patternData.CORNERS;
  return { pieces: orbit.pieces, orientation: orbit.orientation };
}

function isCyclicU(uPieces: number[]): boolean {
  return U_SHIFTS.some((shift) => shift.every((value, index) => uPieces[index] === value));
}

function hasWhiteFace(pattern: KPattern): boolean {
  const { pieces, orientation } = corners(pattern);
  return [0, 1, 2, 3].every((index) => pieces[index] < 4 && orientation[index] === 0);
}

function hasWhiteLayer(pattern: KPattern): boolean {
  const { pieces } = corners(pattern);
  return hasWhiteFace(pattern) && isCyclicU(pieces.slice(0, 4));
}

function hasYellowPlaced(pattern: KPattern): boolean {
  if (!hasWhiteLayer(pattern)) {
    return false;
  }
  const { pieces } = corners(pattern);
  return [0, 1, 2, 3].every((index) => pieces[index + 4] === pieces[index] + 4);
}

function hasYellowTwistedOnly(pattern: KPattern): boolean {
  if (!hasYellowPlaced(pattern)) {
    return false;
  }
  const { orientation } = corners(pattern);
  return [4, 5, 6, 7].some((index) => orientation[index] !== 0);
}

export function evaluatePhases(pattern: KPattern): PhaseFlags {
  let whiteFace = false;
  let whiteLayer = false;
  let yellowPlaced = false;
  let yellowTwistedOnly = false;

  for (const alg of ORIENTATION_ALGS) {
    const oriented = alg ? pattern.applyAlg(alg) : pattern;
    if (hasWhiteFace(oriented)) {
      whiteFace = true;
    }
    if (hasWhiteLayer(oriented)) {
      whiteLayer = true;
    }
    if (hasYellowPlaced(oriented)) {
      yellowPlaced = true;
    }
    if (hasYellowTwistedOnly(oriented)) {
      yellowTwistedOnly = true;
    }
  }

  return {
    solved: pattern.experimentalIsSolved({
      ignorePuzzleOrientation: true,
      ignoreCenterOrientation: true,
    }),
    whiteFace,
    whiteLayer,
    yellowPlaced,
    yellowTwistedOnly,
  };
}

export function sameCaseIgnoringOrientation(
  current: KPattern,
  target: KPattern,
): boolean {
  for (const alg of ORIENTATION_ALGS) {
    const oriented = alg ? current.applyAlg(alg) : current;
    if (oriented.isIdentical(target)) {
      return true;
    }
  }
  return false;
}

export function disturbanceMessage(
  required: "whiteLayer" | "yellowPlaced" | "solved",
  flags: PhaseFlags,
  hadRequired: boolean,
): string | null {
  if (!hadRequired) {
    return null;
  }
  if (required === "whiteLayer" && !flags.whiteLayer) {
    if (flags.whiteFace) {
      return "White stickers meet on a face, but the side colors around that layer no longer match. The white layer is not complete.";
    }
    return "The white layer is no longer complete.";
  }
  if (required === "yellowPlaced" && !flags.yellowPlaced) {
    if (!flags.whiteLayer) {
      return "The white layer was disturbed. Yellow corners are judged only while that layer stays together.";
    }
    return "A yellow corner left its slot. Position is about which corner belongs where, not which way yellow points.";
  }
  if (required === "solved" && !flags.solved) {
    return "The cube is not fully solved yet. Keep going, or restart this scramble.";
  }
  return null;
}
