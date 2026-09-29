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

  test("adding the daisy preserves progress saved by the earlier 3x3 course", () => {
    const legacy = {
      completedIds: ["meet", "white-cross", "white-corners"],
      lastLessonId: "white-corners",
      graduatedAt: "2026-01-01T00:00:00.000Z",
    };
    localStorage.setItem("cube-workbench-3x3-v1", JSON.stringify(legacy));
    const updated = markComplete(loadProgress("3x3"), "daisy");
    saveProgress("3x3", updated);
    expect(loadProgress("3x3")).toEqual({
      ...legacy,
      completedIds: [...legacy.completedIds, "daisy"],
      lastLessonId: "daisy",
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
