import { describe, expect, test } from "vitest";
import cubingPackage from "../../node_modules/cubing/package.json?raw";
import { contrastRatio, CUBING_PIN, dimColor, FELT, STICKERS, textPairs } from "./palette";

describe("palette contrast", () => {
  test("text on each surface meets WCAG AA in both themes", () => {
    for (const theme of ["dark", "light"] as const) {
      for (const pair of textPairs(theme)) {
        expect(contrastRatio(pair.foreground, pair.background)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  test("sticker green stays distinct from the felt", () => {
    expect(STICKERS.green).not.toBe(FELT);
    expect(contrastRatio(STICKERS.green, FELT)).toBeGreaterThan(1.4);
  });

  test("dims each sticker 65 percent toward the ink", () => {
    expect(dimColor("#FFFFFF")).toBe("#757875");
  });
});

describe("cubing pin", () => {
  test("the installed cubing version is the sticker-color pin", () => {
    const installed = JSON.parse(cubingPackage) as { version: string };
    expect(installed.version).toBe(CUBING_PIN);
  });
});
