import { expect, test } from "@playwright/test";

const shots = [
  { slug: "home", path: "/" },
  { slug: "learn-2x2", path: "/learn/2x2" },
  { slug: "middle-layer", path: "/learn/3x3/middle-layer" },
  { slug: "yellow-cross", path: "/learn/3x3/yellow-cross" },
  { slug: "solve-3x3", path: "/solve/3x3" },
];

const sizes = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844 },
  { name: "landscape", width: 844, height: 390 },
];

for (const size of sizes) {
  for (const shot of shots) {
    test(`${shot.slug} at ${size.name}`, async ({ page }) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.addInitScript(() => localStorage.setItem("pocket-cube-theme", "dark"));
      await page.goto(shot.path);
      await page.locator("[data-ready='true']").waitFor();
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      const mask = [page.locator(".solve-timer")];
      if (shot.path.startsWith("/solve")) {
        await page.addStyleTag({ content: ".solve-scramble { height: 2.4rem; overflow: hidden; }" });
        mask.push(page.locator(".solve-scramble"), page.locator("twisty-player"));
      }
      await expect(page).toHaveScreenshot(`${shot.slug}-${size.name}.png`, {
        animations: "disabled",
        mask,
        maxDiffPixelRatio: 0.02,
      });
    });
  }
}
