import type { KPattern, KPuzzle } from "cubing/kpuzzle";
import { cube2x2x2 } from "cubing/puzzles";

let puzzlePromise: Promise<KPuzzle> | null = null;

export function getKPuzzle(): Promise<KPuzzle> {
  puzzlePromise ??= cube2x2x2.kpuzzle();
  return puzzlePromise;
}

export function solvedPattern(kpuzzle: KPuzzle): KPattern {
  return kpuzzle.defaultPattern();
}

export function patternFromAlg(kpuzzle: KPuzzle, alg: string): KPattern {
  const start = kpuzzle.defaultPattern();
  return alg.trim() ? start.applyAlg(alg) : start;
}
