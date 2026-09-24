import { describe, expect, test } from "vitest";
import { LESSONS } from "../lessons";
import { countFor } from "./counts";
import { getKPuzzle, patternFromAlg } from "./puzzle";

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
    const lesson = LESSONS.find((item) => item.id === "white-layer");
    if (!lesson) {
      throw new Error("missing white-layer lesson");
    }
    const kpuzzle = await getKPuzzle("2x2");
    const before = countFor(
      "white-layer",
      "2x2",
      patternFromAlg(kpuzzle, lesson.hints.demo.setup),
    );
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
