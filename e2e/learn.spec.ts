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
  await expect(page.getByRole("button", { name: "Next: Build the daisy" })).toBeVisible();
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
  await expect(page.locator(".demo-block twisty-player")).toBeVisible();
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
  await page.getByRole("button", { name: "Independent attempt" }).click();
  const scrambleLine = page.locator(".scramble");
  await expect(scrambleLine).toBeVisible();
  const scramble = (await scrambleLine.innerText()).replace(/^Scramble\s*/, "").trim();
  await page.keyboard.press("u");
  await expect(page.locator("[data-cube-mat]")).toHaveAttribute("data-last-move", "U");
  await page.getByRole("button", { name: "restart" }).click();
  await expect(page.locator("[data-cube-mat]")).toHaveAttribute("data-last-move", "");
  await expect(scrambleLine).toHaveText(`Scramble ${scramble}`);
  await playMoves(page, inverseMoves(scramble));
  await expect(page.getByRole("heading", { name: "You solved a 3×3 on your own" })).toBeVisible();
});

test("reference practice keeps one scramble and never grants graduation", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium-desktop", "Half turns are on the desktop pad");
  test.setTimeout(120_000);
  await page.goto("/learn/3x3/solve");
  await page.locator("[data-ready='true']").waitFor();
  await page.getByRole("button", { name: "Practice with reference" }).click();
  await expect(page).toHaveURL(/\/learn\/3x3\/solve$/);
  const scrambleLine = page.locator(".scramble");
  await expect(scrambleLine).toBeVisible();
  const scramble = (await scrambleLine.innerText()).replace(/^Scramble\s*/, "").trim();
  const mat = page.locator("[data-cube-mat]");
  await page.keyboard.press("u");
  await expect(mat).toHaveAttribute("data-last-move", "U");
  await page.getByRole("button", { name: "undo" }).click();
  await expect(mat).toHaveAttribute("data-last-move", "");
  await page.getByText("Full-solve reference", { exact: true }).click();
  await expect(page.getByRole("heading", { name: "Build the daisy" })).toBeVisible();
  await expect(scrambleLine).toHaveText(`Scramble ${scramble}`);
  await playMoves(page, inverseMoves(scramble));
  await expect(page.getByText(/Practice solve complete/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /You solved a 3×3 on your own/ })).toHaveCount(0);
  const progress = await page.evaluate(() => JSON.parse(localStorage.getItem("cube-workbench-3x3-v1") ?? "{}") as { completedIds?: string[]; graduatedAt?: string });
  expect(progress.completedIds ?? []).not.toContain("solve");
  expect(progress.graduatedAt).toBeUndefined();
  await page.getByRole("button", { name: "restart" }).click();
  await expect(page.getByText(/Practice solve complete/)).toHaveCount(0);
  await expect(scrambleLine).toHaveText(`Scramble ${scramble}`);
  await expect(page.locator("[data-cube-mat]")).toHaveAttribute("data-flags", /"solved":false/);
});

test("whole-cube rotations change the cube and can be undone", async ({ page }) => {
  await page.goto("/learn/3x3/white-cross");
  const mat = page.locator("[data-cube-mat]");
  await expect(mat).toHaveAttribute("data-ready", "true");
  await page.getByRole("button", { name: "Rotate cube left" }).click();
  await expect(mat).toHaveAttribute("data-last-move", "y");
  await page.getByRole("button", { name: "undo" }).click();
  await expect(mat).not.toHaveAttribute("data-last-move", "y");
});

test("the daisy lesson opens directly and survives refresh", async ({ page }) => {
  await page.goto("/learn/3x3/daisy");
  await expect(page.getByRole("heading", { name: "Build the daisy" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Build the daisy" })).toBeVisible();
});

test("yellow-cross lesson shows the three top-view holds", async ({ page }) => {
  await page.goto("/learn/3x3/yellow-cross");
  const patterns = page.getByLabel("Yellow-cross patterns seen from above");
  await expect(patterns).toContainText("DotAny angle");
  await expect(patterns).toContainText("LBack-left");
  await expect(patterns).toContainText("LineHorizontal");
});

test("phone practice reference can be read above the turn pad", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.endsWith("-mobile"), "Phone layout only");
  await page.goto("/learn/3x3/solve");
  await page.locator("[data-ready='true']").waitFor();
  await page.getByRole("button", { name: "Practice with reference" }).click();
  await page.getByText("Full-solve reference", { exact: true }).click();
  const lastHelp = page.getByText("If a piece is in the wrong slot", { exact: false });
  await lastHelp.evaluate((element) => {
    const pad = document.querySelector(".turn-pad");
    if (pad) {
      window.scrollBy(0, element.getBoundingClientRect().bottom - pad.getBoundingClientRect().top + 8);
    }
  });
  const helpBox = await lastHelp.boundingBox();
  const padBox = await page.locator(".turn-pad").boundingBox();
  const cockpitBox = await page.locator(".cockpit").boundingBox();
  if (!helpBox || !padBox || !cockpitBox) {
    throw new Error("Reference, cube, and turn pad must be rendered");
  }
  expect(helpBox.y).toBeGreaterThanOrEqual(cockpitBox.y + cockpitBox.height);
  expect(helpBox.y + helpBox.height).toBeLessThanOrEqual(padBox.y);
});
