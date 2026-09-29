import type { PuzzleSize } from "./size";

const AXES = [
  ["U", "D"],
  ["L", "R"],
  ["F", "B"],
] as const;

const AMOUNTS = ["", "'", "2"] as const;

const LENGTH: Record<PuzzleSize, number> = {
  "2x2": 11,
  "3x3": 20,
};

export function legalScramble(size: PuzzleSize): string {
  const moves: string[] = [];
  let previousAxis = -1;
  while (moves.length < LENGTH[size]) {
    let axis = Math.floor(Math.random() * AXES.length);
    if (axis === previousAxis) {
      axis = (axis + 1) % AXES.length;
    }
    previousAxis = axis;
    const faces = AXES[axis] ?? AXES[0];
    const face = faces[Math.floor(Math.random() * faces.length)] ?? "U";
    const amount = AMOUNTS[Math.floor(Math.random() * AMOUNTS.length)] ?? "";
    moves.push(`${face}${amount}`);
  }
  return moves.join(" ");
}

export function prefetchScramble(): void {
  // Move scrambles are built here, so there is no search worker to warm up.
}
