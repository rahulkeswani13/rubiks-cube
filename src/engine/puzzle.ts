import type { KPattern, KPuzzle } from "cubing/kpuzzle";
import { cube2x2x2, cube3x3x3 } from "cubing/puzzles";
import type { PuzzleSize } from "../cube/size";

const loaders = {
  "2x2": cube2x2x2,
  "3x3": cube3x3x3,
} as const;

const cache = new Map<PuzzleSize, Promise<KPuzzle>>();

export function getKPuzzle(size: PuzzleSize = "2x2"): Promise<KPuzzle> {
  const existing = cache.get(size);
  if (existing) {
    return existing;
  }
  const pending = loaders[size].kpuzzle();
  cache.set(size, pending);
  return pending;
}

export function solvedPattern(kpuzzle: KPuzzle): KPattern {
  return kpuzzle.defaultPattern();
}

export function patternFromAlg(kpuzzle: KPuzzle, alg: string): KPattern {
  const start = kpuzzle.defaultPattern();
  return alg.trim() ? start.applyAlg(alg) : start;
}
