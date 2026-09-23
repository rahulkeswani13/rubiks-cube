/** @vitest-environment jsdom */
import { afterEach, describe, expect, test } from "vitest";
import { loadProgress, markComplete, saveProgress } from "./progress";

afterEach(() => {
  localStorage.clear();
});

describe("progress", () => {
  test("round-trips completed ids and last lesson", () => {
    saveProgress("2x2", { completedIds: ["meet"], lastLessonId: "white-layer" });
    expect(loadProgress("2x2")).toEqual({
      completedIds: ["meet"],
      lastLessonId: "white-layer",
    });
  });

  test("2x2 and 3x3 progress stay in separate stores", () => {
    saveProgress("2x2", { completedIds: ["meet"], lastLessonId: "white-layer" });
    saveProgress("3x3", { completedIds: ["white-cross"], lastLessonId: "middle-layer" });
    expect(loadProgress("2x2").lastLessonId).toBe("white-layer");
    expect(loadProgress("3x3")).toEqual({
      completedIds: ["white-cross"],
      lastLessonId: "middle-layer",
    });
  });

  test("markComplete does not duplicate ids", () => {
    const once = markComplete(
      { completedIds: [], lastLessonId: "meet" },
      "meet",
    );
    const twice = markComplete(once, "meet");
    expect(twice.completedIds).toEqual(["meet"]);
  });
});
