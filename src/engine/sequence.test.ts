import { describe, expect, test } from "vitest";
import { matchProgress } from "./sequence";

describe("sequence progress", () => {
  const moves = ["R", "U", "R'", "U'"];

  test("matches a prefix at the end of the history", () => {
    expect(matchProgress(["F", "R", "U"], moves)).toEqual({ matched: 2, reps: 0 });
  });

  test("treats a trailing 2' as a half turn", () => {
    expect(matchProgress(["R2'"], ["R2"])).toEqual({ matched: 1, reps: 1 });
  });

  test("counts back-to-back finishes and keeps the next partial", () => {
    expect(matchProgress([...moves, ...moves, "R"], moves)).toEqual({ matched: 1, reps: 2 });
  });

  test("does not call an earlier sequence a match when the tail disagrees", () => {
    expect(matchProgress(["R", "U", "F"], moves).matched).toBe(0);
  });

  test("whole-cube rotations do not advance or interrupt move highlighting", () => {
    expect(matchProgress(["R", "y", "U", "x2"], moves)).toEqual({ matched: 2, reps: 0 });
  });
});
