import { expect, test } from "@playwright/test";
import { visibleBox } from "./helpers";

const sizes = [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
];

test.describe("the goal, the mat, and the turn pad stay in view", () => {
  for (const size of sizes) {
    test(`${size.width}x${size.height}`, async ({ page }, testInfo) => {
      test.skip(
        size.width >= 768 && testInfo.project.name !== "chromium-desktop",
        "The desktop project checks 1280x720",
      );
      await page.setViewportSize(size);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/learn/3x3/meet");
      await page.locator("[data-ready='true']").waitFor();
      const goal = size.width >= 768 ? ".lesson-card .goal" : ".goal-line";
      for (const selector of [goal, "[data-cube-mat]", ".turn-pad .turn-btn"]) {
        const box = await visibleBox(page, selector);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(size.width + 1);
        expect(box.y + box.height).toBeLessThanOrEqual(size.height + 1);
      }
    });
  }
});
