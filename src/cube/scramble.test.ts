import { Alg } from "cubing/alg";
import { describe, expect, test } from "vitest";
import { getKPuzzle, patternFromAlg, solvedPattern } from "../engine/puzzle";
import { legalScramble } from "./scramble";

describe("legal scrambles", () => {
  test("a 3x3 scramble is 20 moves and the inverse solves it", async () => {
    const scramble = await legalScramble("3x3");
    const moves = scramble.split(" ");
    expect(moves).toHaveLength(20);
    expect(new Set(moves.map((move) => move[0])).size).toBeGreaterThan(1);
    const kpuzzle = await getKPuzzle("3x3");
    const scrambled = patternFromAlg(kpuzzle, scramble);
    expect(scrambled.isIdentical(solvedPattern(kpuzzle))).toBe(false);
    const solved = patternFromAlg(kpuzzle, `${scramble} ${new Alg(scramble).invert()}`);
    expect(solved.isIdentical(solvedPattern(kpuzzle))).toBe(true);
  });

  test("a 2x2 scramble never repeats an axis", async () => {
    const scramble = await legalScramble("2x2");
    const faces = scramble.split(" ").map((move) => move[0]);
    expect(faces).toHaveLength(11);
    const axis = (face: string | undefined) => (face === "U" || face === "D" ? "UD" : face === "L" || face === "R" ? "LR" : "FB");
    for (let index = 1; index < faces.length; index += 1) {
      expect(axis(faces[index])).not.toBe(axis(faces[index - 1]));
    }
  });
});
