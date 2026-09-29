import { describe, expect, test } from "vitest";
import { generateCase } from "./cases";
import { countFor } from "./counts";
import { getKPuzzle, patternFromAlg, solvedPattern } from "./puzzle";
import { mulberry32 } from "./rng";
import { matchProgress } from "./sequence";

describe("remaining engine branches", () => {
  test("meet has no generated case, and a scrambled 2x2 has no yellow progress yet", async () => {
    expect(await generateCase("3x3", "meet", 1)).toBe("");
    const pocket = await getKPuzzle("2x2");
    const scrambled = patternFromAlg(pocket, "R U F");
    expect(countFor("yellow-place", "2x2", scrambled)?.done).toBe(0);
    expect(countFor("nope", "3x3", solvedPattern(await getKPuzzle("3x3")))).toBeNull();
    expect(countFor("nope", "2x2", scrambled)).toBeNull();
  });

  test("an empty sequence and an empty pick are rejected", () => {
    expect(matchProgress(["R"], []).reps).toBe(0);
    expect(() => mulberry32(1).pick([])).toThrow(/empty/);
  });
});
