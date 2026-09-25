import { Alg } from "cubing/alg";
import type { Page } from "@playwright/test";

const FACE_LABELS: Record<string, string> = {
  U: "Top white",
  D: "Bottom yellow",
  L: "Left orange",
  R: "Right red",
  F: "Front green",
  B: "Back blue",
};

export function inverseMoves(scramble: string): string[] {
  return new Alg(scramble)
    .invert()
    .toString()
    .split(/\s+/)
    .filter(Boolean)
    .map((move) => (move.endsWith("2'") || move.endsWith("'2") ? `${move[0]}2` : move));
}

export async function playMoves(page: Page, moves: string[]): Promise<void> {
  for (const move of moves) {
    const face = move[0] ?? "";
    const label = FACE_LABELS[face];
    if (!label) {
      throw new Error(`No pad button for ${move}`);
    }
    if (move.endsWith("2")) {
      await page.getByRole("button", { name: `${label} half turn`, exact: true }).click();
    } else if (move.endsWith("'")) {
      await page.keyboard.press(`Shift+${face.toLowerCase()}`);
    } else {
      await page.keyboard.press(face.toLowerCase());
    }
    await page.waitForTimeout(180);
  }
}

export async function visibleBox(
  page: Page,
  selector: string,
): Promise<{ x: number; y: number; width: number; height: number }> {
  const box = await page.locator(selector).locator("visible=true").first().boundingBox();
  if (!box) {
    throw new Error(`${selector} is not visible`);
  }
  return box;
}
