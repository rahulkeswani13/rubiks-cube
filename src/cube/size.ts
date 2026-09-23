export const PUZZLE_SIZES = ["2x2", "3x3"] as const;

export type PuzzleSize = (typeof PUZZLE_SIZES)[number];

export type CubePuzzleId = "2x2x2" | "3x3x3";

export const SIZE_STORAGE_KEY = "cube-workbench-size";

export function puzzleId(size: PuzzleSize): CubePuzzleId {
  switch (size) {
    case "2x2":
      return "2x2x2";
    case "3x3":
      return "3x3x3";
    default: {
      const exhaustive: never = size;
      return exhaustive;
    }
  }
}

export function sizeLabel(size: PuzzleSize): "2×2" | "3×3" {
  switch (size) {
    case "2x2":
      return "2×2";
    case "3x3":
      return "3×3";
    default: {
      const exhaustive: never = size;
      return exhaustive;
    }
  }
}

export function loadSize(): PuzzleSize {
  try {
    const stored = localStorage.getItem(SIZE_STORAGE_KEY);
    if (stored === "2x2" || stored === "3x3") {
      return stored;
    }
  } catch {
    return "2x2";
  }
  return "2x2";
}

export function saveSize(size: PuzzleSize): void {
  localStorage.setItem(SIZE_STORAGE_KEY, size);
}
