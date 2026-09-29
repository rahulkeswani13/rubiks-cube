import type { KPattern } from "cubing/kpuzzle";
import { ORIENTATION_ALGS } from "./orientations";

export type PreservePhase =
  | "whiteCross"
  | "whiteLayer"
  | "middleLayer"
  | "yellowCross"
  | "yellowEdges"
  | "yellowPlaced";

export type PhaseFlags = {
  solved: boolean;
  whiteFace: boolean;
  whiteEdgesUp: boolean;
  daisy?: boolean;
  whiteCross: boolean;
  whiteLayer: boolean;
  middleLayer: boolean;
  yellowCross: boolean;
  yellowEdges: boolean;
  yellowPlaced: boolean;
  yellowTwistedOnly: boolean;
};

export const emptyFlags: PhaseFlags = {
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

export function patternWithWhiteLayer(pattern: KPattern): KPattern | null {
  for (const alg of ORIENTATION_ALGS) {
    const oriented = alg ? pattern.applyAlg(alg) : pattern;
    if (hasWhiteLayer(oriented)) {
      return oriented;
    }
  }
  return null;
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

function isSolved(pattern: KPattern): boolean {
  return pattern.experimentalIsSolved({
    ignorePuzzleOrientation: true,
    ignoreCenterOrientation: true,
  });
}

function evaluate2x2(pattern: KPattern): PhaseFlags {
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
    solved: isSolved(pattern),
    whiteFace,
    whiteEdgesUp: false,
    whiteCross: false,
    whiteLayer,
    middleLayer: false,
    yellowCross: false,
    yellowEdges: false,
    yellowPlaced,
    yellowTwistedOnly,
  };
}

function centersHome(pattern: KPattern): boolean {
  const pieces = pattern.patternData.CENTERS.pieces;
  return [0, 1, 2, 3, 4, 5].every((index) => pieces[index] === index);
}

export function homeOrientation(pattern: KPattern): KPattern | null {
  for (const alg of ORIENTATION_ALGS) {
    const oriented = alg ? pattern.applyAlg(alg) : pattern;
    if (centersHome(oriented)) {
      return oriented;
    }
  }
  return null;
}

function evaluate3x3(pattern: KPattern): PhaseFlags {
  const none: PhaseFlags = {
    solved: isSolved(pattern),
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
  const home = homeOrientation(pattern);
  if (!home) {
    return none;
  }

  const edges = home.patternData.EDGES;
  const cornerOrbit = home.patternData.CORNERS;
  const edgeHome = (index: number) =>
    edges.pieces[index] === index && edges.orientation[index] === 0;
  const cornerHome = (index: number) =>
    cornerOrbit.pieces[index] === index && cornerOrbit.orientation[index] === 0;
  const cornerSlot = (index: number) => cornerOrbit.pieces[index] === index;

  const whiteEdgesUp = [0, 1, 2, 3].every(
    (index) => edges.pieces[index] <= 3 && edges.orientation[index] === 0,
  );
  const whiteCornersUp = [0, 1, 2, 3].every(
    (index) => cornerOrbit.pieces[index] <= 3 && cornerOrbit.orientation[index] === 0,
  );
  const whiteCross = [0, 1, 2, 3].every(edgeHome);
  const whiteLayer = whiteCross && [0, 1, 2, 3].every(cornerHome);
  const middleLayer = whiteLayer && [8, 9, 10, 11].every(edgeHome);
  const yellowCross =
    middleLayer &&
    [4, 5, 6, 7].every(
      (index) =>
        edges.pieces[index] >= 4 &&
        edges.pieces[index] <= 7 &&
        edges.orientation[index] === 0,
    );
  const yellowEdges = middleLayer && [4, 5, 6, 7].every(edgeHome);
  const yellowPlaced = yellowEdges && [4, 5, 6, 7].every(cornerSlot);
  const yellowTwistedOnly =
    yellowPlaced && [4, 5, 6, 7].some((index) => cornerOrbit.orientation[index] !== 0);

  return {
    solved: none.solved,
    daisy: daisyOnTop(pattern),
    whiteFace: whiteEdgesUp && whiteCornersUp,
    whiteEdgesUp,
    whiteCross,
    whiteLayer,
    middleLayer,
    yellowCross,
    yellowEdges,
    yellowPlaced,
    yellowTwistedOnly,
  };
}

export function daisyOnTop(pattern: KPattern): boolean {
  const centers = pattern.patternData.CENTERS;
  const edges = pattern.patternData.EDGES;
  return centers.pieces[0] === 5 && [0, 1, 2, 3].every(
    (index) => edges.pieces[index] <= 3 && edges.orientation[index] === 0,
  );
}

export function evaluatePhases(pattern: KPattern): PhaseFlags {
  if (pattern.kpuzzle.name() === "3x3x3") {
    return evaluate3x3(pattern);
  }
  return evaluate2x2(pattern);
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
  required: PreservePhase,
  flags: PhaseFlags,
  hadRequired: boolean,
): string | null {
  if (!hadRequired) {
    return null;
  }
  if (required === "whiteCross" && !flags.whiteCross) {
    if (flags.whiteEdgesUp) {
      return "White edge stickers meet on a face, but they no longer match the side centers. The cross is not complete.";
    }
    return "The white cross is no longer complete.";
  }
  if (required === "whiteLayer" && !flags.whiteLayer) {
    if (flags.whiteCross) {
      return "The white corners left their slots. The cross is still together.";
    }
    if (flags.whiteFace) {
      return "White stickers meet on a face, but the side colors around that layer no longer match. The white layer is not complete.";
    }
    return "The white layer is no longer complete.";
  }
  if (required === "middleLayer" && !flags.middleLayer) {
    if (!flags.whiteLayer) {
      return "The white layer was disturbed. Middle edges are judged only while that layer stays together.";
    }
    return "A middle edge left its slot.";
  }
  if (required === "yellowCross" && !flags.yellowCross) {
    if (!flags.middleLayer) {
      return "The first two layers were disturbed. The yellow cross is judged only while they stay together.";
    }
    return "The yellow cross is no longer complete.";
  }
  if (required === "yellowEdges" && !flags.yellowEdges) {
    if (flags.yellowCross) {
      return "The yellow edges still form a cross, but they no longer match the side centers.";
    }
    return "The yellow edges are no longer in place.";
  }
  if (required === "yellowPlaced" && !flags.yellowPlaced) {
    if (!flags.whiteLayer) {
      return "The white layer was disturbed. Yellow corners are judged only while that layer stays together.";
    }
    return "A yellow corner left its slot. Position is about which corner belongs where, not which way yellow points.";
  }
  return null;
}
