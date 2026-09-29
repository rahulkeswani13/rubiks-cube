import { expect, type Page, test } from "@playwright/test";

test.describe("cube gestures", () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/learn/3x3/meet");
    await page.locator("[data-scene-ready='true']").waitFor();
  });

  test("swiping up on the right of the front face turns R", async ({ page }) => {
    await swipe(page, 0, -90);
    await expect(page.locator("[data-cube-mat]")).toHaveAttribute("data-last-move", "R");
  });

  test("swiping left on the top row turns U", async ({ page }) => {
    await swipe(page, -90, 0);
    await expect(page.locator("[data-cube-mat]")).toHaveAttribute("data-last-move", "U");
  });

  test("the keyboard turns a face and opens shortcuts", async ({ page }) => {
    await page.keyboard.press("r");
    await expect(page.locator("#live-region")).toHaveText("Right, clockwise");
    await page.keyboard.press("?");
    const dialog = page.getByRole("dialog", { name: "Shortcuts" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("There is no half-turn key.")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Right half turn" })).toBeVisible();
  });
});

test("the phone pad drops half turns and can collapse", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/learn/2x2/meet");
  const quarter = page.getByRole("button", { name: "Right clockwise" });
  await expect(quarter).toBeVisible();
  const box = await quarter.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await expect(page.getByRole("button", { name: "Right half turn" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Rotate cube left" })).toHaveCount(0);
  await quarter.click();
  await expect(page.locator("[data-cube-mat]")).toHaveAttribute("data-last-move", "R");
  await page.getByRole("button", { name: "undo" }).click();
  await expect(page.locator("[data-cube-mat]")).toHaveAttribute("data-last-move", "");
  await page.getByRole("button", { name: "Hide turn pad" }).click();
  await expect(quarter).toBeHidden();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("cube-pad-collapsed-v1"))).toBe("1");
});

async function swipe(page: Page, dx: number, dy: number): Promise<void> {
  const box = await page.locator("twisty-player").boundingBox();
  if (!box) {
    throw new Error("The cube viewer has no box");
  }
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + dx, startY + dy, { steps: 8 });
  await page.mouse.up();
}
