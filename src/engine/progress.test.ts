/** @vitest-environment jsdom */
import { afterEach, describe, expect, test } from "vitest";
import { loadProgress, markComplete, saveProgress } from "./progress";

afterEach(() => {
  localStorage.clear();
});

describe("progress", () => {
  test("round-trips completed ids and last lesson", () => {
    saveProgress({ completedIds: ["meet"], lastLessonId: "white-layer" });
    expect(loadProgress()).toEqual({
      completedIds: ["meet"],
      lastLessonId: "white-layer",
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
