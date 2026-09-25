import { expect, test } from "@playwright/test";
import { inverseMoves, playMoves } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("welcome leads to the 3x3 lessons", async ({ page }) => {
  await page.goto("/");
  const mat = page.locator("[data-cube-mat]");
  await expect(mat).toHaveAttribute("data-ready", "true");
  const flags = await mat.getAttribute("data-flags");
  expect(flags).toBeTruthy();
  expect(JSON.parse(flags ?? "")).toHaveProperty("solved");
  await expect(mat).toHaveAttribute("data-last-move", "");
  await page.getByRole("button", { name: "Learn the 3×3" }).click();
  await expect(page).toHaveURL(/\/learn\/3x3\//);
});

test("meet the cube completes from the keyboard", async ({ page }) => {
  await page.goto("/learn/3x3/meet");
  const goal = page.locator(".lesson-card .goal");
  await page.locator("[data-ready='true']").waitFor();
  await page.keyboard.press("ArrowRight");
  await expect(goal).toContainText("Turn the top");
  await page.keyboard.press("u");
  await expect(goal).toContainText("other way");
  await page.keyboard.press("Shift+u");
  await expect(goal).toContainText("undo");
  await page.keyboard.press("z");
  await expect(page.locator(".done-stamp")).toHaveText("DONE");
  await expect(page.getByRole("button", { name: "Next: White cross" })).toBeVisible();
});

test("a new white-cross case changes the counter", async ({ page }) => {
  await page.goto("/learn/3x3/white-cross");
  await page.locator("[data-ready='true']").waitFor();
  await page.getByRole("button", { name: "New case" }).click();
  await expect(page.getByText("Case 1")).toBeVisible();
});

test("the example hint shows the sample label", async ({ page }) => {
  await page.goto("/learn/3x3/white-cross");
  await page.locator("[data-ready='true']").waitFor();
  await page.getByRole("button", { name: "New case" }).click();
  await expect(page.getByText("Case 1")).toBeVisible();
  await page.getByRole("button", { name: "3 · Example" }).click();
  await expect(page.getByText("Sample case, not your cube")).toBeVisible();
});

test("reloading keeps a completed lesson", async ({ page }) => {
  await page.goto("/learn/3x3/meet");
  await page.locator("[data-ready='true']").waitFor();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".lesson-card .goal")).toContainText("Turn the top");
  await page.keyboard.press("u");
  await expect(page.locator(".lesson-card .goal")).toContainText("other way");
  await page.keyboard.press("Shift+u");
  await expect(page.locator(".lesson-card .goal")).toContainText("undo");
  await page.keyboard.press("z");
  await expect(page.locator(".done-stamp")).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const raw = localStorage.getItem("cube-workbench-3x3-v1");
        if (!raw) {
          return [];
        }
        const parsed: { completedIds?: string[] } = JSON.parse(raw);
        return parsed.completedIds ?? [];
      }),
    )
    .toContain("meet");
  await page.reload();
  await expect(page.locator(".chip-num.is-filled")).toHaveCount(1);
});

test("the final lesson graduates after the inverse scramble", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium-desktop", "Half turns are on the desktop pad");
  test.setTimeout(120_000);
  await page.goto("/learn/3x3/solve");
  await page.locator("[data-ready='true']").waitFor();
  await page.getByRole("button", { name: "Start attempt" }).click();
  const scrambleLine = page.locator(".scramble");
  await expect(scrambleLine).toBeVisible();
  const scramble = (await scrambleLine.innerText()).replace(/^Scramble\s*/, "").trim();
  await playMoves(page, inverseMoves(scramble));
  await expect(page.getByRole("heading", { name: "You solved a 3×3 on your own" })).toBeVisible();
});
