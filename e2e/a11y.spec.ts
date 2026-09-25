import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routes = ["/", "/learn/2x2", "/learn/3x3/middle-layer", "/solve/3x3"];

for (const theme of ["dark", "light"] as const) {
  for (const route of routes) {
    test(`${route} in the ${theme} theme has no axe violations`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.addInitScript((value) => {
        localStorage.setItem("pocket-cube-theme", value);
      }, theme);
      await page.goto(route);
      await page.locator("[data-ready='true']").waitFor();
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }
}
