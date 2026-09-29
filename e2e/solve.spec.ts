import { expect, test } from "@playwright/test";
import { inverseMoves, playMoves } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("solving the inverse stops the timer and stamps a personal best", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium-desktop", "Half turns are on the desktop pad");
  test.setTimeout(120_000);
  await page.goto("/solve/2x2");
  const timer = page.locator(".solve-timer");
  const scrambleLine = page.locator(".solve-scramble");
  await page.locator("[data-ready='true']").waitFor();
  await expect(scrambleLine).toBeVisible();
  await expect(timer).toHaveText("0.00");
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(400);
  await expect(timer).toHaveText("0.00");
  const scramble = (await scrambleLine.innerText()).trim();
  const moves = inverseMoves(scramble);
  await playMoves(page, moves.slice(0, 1));
  await expect(timer).not.toHaveText("0.00");
  await playMoves(page, moves.slice(1));
  await expect(page.locator(".done-stamp").filter({ hasText: "BEST" }).first()).toBeVisible();
  await expect(page.locator(".solve-stats")).toContainText(/Best\s+\d/);
  await expect(page.locator(".solve-list")).toContainText(/\d/);
});

test("give up records a DNF", async ({ page }) => {
  await page.goto("/solve/3x3");
  const timer = page.locator(".solve-timer");
  await page.locator("[data-ready='true']").waitFor();
  await expect(page.locator(".solve-scramble")).toBeVisible();
  await expect(timer).toHaveText("0.00");
  await page.keyboard.press("r");
  await expect(timer).not.toHaveText("0.00");
  await page.getByRole("button", { name: "Give up" }).click();
  await expect(page.getByRole("heading", { name: "DNF" })).toBeVisible();
  await expect(page.locator(".solve-list")).toContainText("DNF");
});
