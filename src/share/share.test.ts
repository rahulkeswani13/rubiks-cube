import { describe, expect, test } from "vitest";
import { graduationShareText, solveShareText, xPostUrl } from "./share";

describe("share text", () => {
  test("a solve names the time, the moves, and the app", () => {
    expect(solveShareText("3×3", "1:42.37", 87, "Rubik’s Cube Workbench")).toBe(
      "I solved a 3×3 in 1:42.37 (87 moves) on Rubik’s Cube Workbench",
    );
  });

  test("graduation names the size and the app", () => {
    expect(graduationShareText("3×3", "Rubik’s Cube Workbench")).toBe(
      "I just learned to solve a 3×3 on Rubik’s Cube Workbench. It checks every step on the cube itself.",
    );
  });

  test("the X link carries the text and the site url", () => {
    const url = xPostUrl("Hello", "https://example.com");
    expect(url.startsWith("https://x.com/intent/post?")).toBe(true);
    expect(url).toContain(encodeURIComponent("Hello"));
    expect(url).toContain(encodeURIComponent("https://example.com"));
  });
});
