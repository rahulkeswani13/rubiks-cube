import { describe, expect, test } from "vitest";
import { parsePath } from "./router";

describe("parsePath", () => {
  test("routes the welcome page, lessons, and solves", () => {
    expect(parsePath("/")).toEqual({ name: "welcome", path: "/" });
    expect(parsePath("/learn/2x2")).toEqual({
      name: "learn",
      path: "/learn/2x2",
      size: "2x2",
      lessonId: null,
    });
    expect(parsePath("/learn/3x3/white-cross")).toEqual({
      name: "learn",
      path: "/learn/3x3/white-cross",
      size: "3x3",
      lessonId: "white-cross",
    });
    expect(parsePath("/solve/3x3")).toEqual({
      name: "solve",
      path: "/solve/3x3",
      size: "3x3",
    });
  });

  test("sends unknown paths back to welcome", () => {
    expect(parsePath("/learn/4x4")).toEqual({ name: "welcome", path: "/" });
    expect(parsePath("/solve")).toEqual({ name: "welcome", path: "/" });
    expect(parsePath("/nope")).toEqual({ name: "welcome", path: "/" });
  });
});
