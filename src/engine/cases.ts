import type { KPattern } from "cubing/kpuzzle";
import { findLesson } from "../courses";
import type { PuzzleSize } from "../cube/size";
import { daisyOnTop, evaluatePhases } from "./predicates";
import { getKPuzzle, patternFromAlg } from "./puzzle";
import { mulberry32 } from "./rng";

export async function generateCase(size: PuzzleSize, lessonId: string, seed: number): Promise<string> {
  const lesson = findLesson(size, lessonId);
  if (!lesson.newCase) {
    return lesson.setupAlg;
  }
  const rng = mulberry32(seed);
  const kpuzzle = await getKPuzzle(size);
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const alg = lesson.newCase(rng).replace(/\s+/g, " ").trim();
    const pattern = patternFromAlg(kpuzzle, alg);
    if (accepts(size, lessonId, pattern)) {
      return alg;
    }
  }
  return lesson.setupAlg;
}

function accepts(size: PuzzleSize, lessonId: string, pattern: KPattern): boolean {
  const flags = evaluatePhases(pattern);
  if (size === "3x3" && lessonId === "daisy") {
    const edges = pattern.patternData.EDGES;
    const petals = [0, 1, 2, 3].filter(
      (index) => edges.pieces[index] <= 3 && edges.orientation[index] === 0,
    ).length;
    return pattern.patternData.CENTERS.pieces[0] === 5 && petals > 0 && petals < 4;
  }
  if (size === "3x3" && lessonId === "white-cross") {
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
    return flags.yellowCross && !yellowEdgesSolvableByTop(pattern);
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
  if (size === "2x2" && lessonId === "yellow-orient") {
    return flags.yellowPlaced && !flags.solved;
  }
  return false;
}

function yellowEdgesSolvableByTop(pattern: KPattern): boolean {
  return ["", "U", "U2", "U'"].some((turn) => {
    const next = turn ? pattern.applyAlg(turn) : pattern;
    return evaluatePhases(next).yellowEdges;
  });
}
