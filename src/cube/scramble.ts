import { randomScrambleForEvent } from "cubing/scramble";
import type { PuzzleSize } from "./size";

const SCRAMBLE_EVENT = {
  "2x2": "222",
  "3x3": "333",
} as const;

export async function legalScramble(size: PuzzleSize): Promise<string> {
  const alg = await randomScrambleForEvent(SCRAMBLE_EVENT[size]);
  return String(alg);
}
