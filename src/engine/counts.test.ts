import { describe, expect, test } from "vitest";
import { LESSONS } from "../lessons";
import { LESSONS_3X3 } from "../lessons-3x3";
import { countFor } from "./counts";
import { getKPuzzle, patternFromAlg } from "./puzzle";
import type { PuzzleSize } from "../cube/size";

describe("2x2 white-corner counts", () => {
  test("a solved cube has four white corners placed", async () => {
    const kpuzzle = await getKPuzzle("2x2");
    expect(countFor("white-layer", "2x2", patternFromAlg(kpuzzle, ""))).toEqual({
      done: 4,
      total: 4,
      label: "White corners placed",
    });
  });

  test("the white-layer example places more white corners than its setup", async () => {
    const { LESSONS } = await import("../lessons");
    const lesson = LESSONS.find((item) => item.id === "white-layer");
    if (!lesson) {
      throw new Error("missing white-layer lesson");
    }
    const kpuzzle = await getKPuzzle("2x2");
    const before = countFor("white-layer", "2x2", patternFromAlg(kpuzzle, lesson.hints.demo.setup));
    const after = countFor(
      "white-layer",
      "2x2",
      patternFromAlg(kpuzzle, `${lesson.hints.demo.setup} ${lesson.hints.demo.alg}`),
    );
    if (!before || !after) {
      throw new Error("white-layer count is missing");
    }
    expect(after.done).toBeGreaterThan(before.done);
  });
});

describe("lesson counters", () => {
  test("authored setups are unfinished", async () => {
    const courses = [
      ["2x2", LESSONS],
      ["3x3", LESSONS_3X3],
    ] as const;
    for (const [size, lessons] of courses) {
      const kpuzzle = await getKPuzzle(size);
      for (const lesson of lessons) {
        if (!lesson.counter || !lesson.setupAlg) {
          continue;
        }
        const count = countFor(lesson.counter, size, patternFromAlg(kpuzzle, lesson.setupAlg));
        expect(count?.done, `${size} ${lesson.id}`).toBeLessThan(4);
      }
    }
  });

  test("solved cubes are complete and a single turn is a near miss", async () => {
    await expectDone("3x3", "white-cross", "", 4);
    await expectDone("3x3", "white-cross", "L2 B2 R2 F2 x2", 0);
    await expectBetween("3x3", "white-cross", "F");
    await expectDone("3x3", "white-corners", "", 4);
    await expectBetween("3x3", "white-corners", "R U R' U'");
    await expectDone("3x3", "middle-layer", "", 4);
    await expectBetween("3x3", "middle-layer", "R U R' U'");
    await expectDone("3x3", "yellow-cross", "", 4);
    await expectBetween("3x3", "yellow-cross", "x2 F U R U' R' F'");
    await expectDone("3x3", "yellow-edges", "", 4);
    await expectBetween("3x3", "yellow-edges", "x2 R U' R U R U R U' R' U' R2'");
    await expectDone("3x3", "yellow-corners", "", 4);
    await expectBetween("3x3", "yellow-corners", "x2 U R U' L' U R' U' L");
    await expectDone("3x3", "yellow-orient", "", 4);
    await expectBetween("3x3", "yellow-orient", "R' D' R D R' D' R D");
    await expectDone("2x2", "yellow-place", "", 4);
    await expectBetween("2x2", "yellow-place", "x2 U R U' L' U R' U' L x2");
    await expectDone("2x2", "yellow-orient", "", 4);
    await expectBetween("2x2", "yellow-orient", "x2 R U R' U R U2 R' L' U' L U' L' U2 L x2");
  });
});

async function expectDone(size: PuzzleSize, lessonId: string, alg: string, done: number) {
  const kpuzzle = await getKPuzzle(size);
  const count = countFor(lessonId, size, patternFromAlg(kpuzzle, alg));
  expect(count?.total).toBe(4);
  expect(count?.done).toBe(done);
}

async function expectBetween(size: PuzzleSize, lessonId: string, alg: string) {
  const kpuzzle = await getKPuzzle(size);
  const count = countFor(lessonId, size, patternFromAlg(kpuzzle, alg));
  expect(count?.done).toBeGreaterThan(0);
  expect(count?.done, `${size} ${lessonId} ${alg}`).toBeLessThan(4);
}
