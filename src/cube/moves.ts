export const FACE_TURNS = ["U", "D", "L", "R", "F", "B"] as const;
export type FaceTurn = (typeof FACE_TURNS)[number];
export type MoveAmount = "" | "'" | "2";

export const MOVE_AMOUNTS: readonly MoveAmount[] = ["", "'", "2"];

export function moveString(face: FaceTurn, amount: MoveAmount): string {
  return `${face}${amount}`;
}

export const FACE_LABELS: Record<
  FaceTurn,
  { title: string }
> = {
  U: { title: "Top" },
  D: { title: "Bottom" },
  F: { title: "Front" },
  B: { title: "Back" },
  R: { title: "Right" },
  L: { title: "Left" },
};

export function amountLabel(amount: MoveAmount): string {
  if (amount === "'") {
    return "counterclockwise";
  }
  if (amount === "2") {
    return "half turn";
  }
  return "clockwise";
}

export function invertMove(move: string): string | null {
  if (move.endsWith("2")) {
    return move;
  }
  if (move.endsWith("'")) {
    return move.slice(0, -1);
  }
  return `${move}'`;
}

export function facesOf(move: string): string {
  return move.replace(/[2']/g, "");
}
