import type { Rng } from "./rng";

const SEXY = "R U R' U'";
const INSERT = "U R U' R' U' F' U F";
const INSERT_LEFT = "U' L' U L U F U' F'";
const YELLOW_CROSS = "F R U R' U' F'";
const YELLOW_EDGES = "R2 U R U R' U' R' U' R' U R'";
const YELLOW_CORNERS = "U R U' L' U R' U' L";
const TWIST = "R' D' R D";
const FACES = ["U", "D", "L", "R", "F", "B"] as const;
const AMOUNTS = ["", "'", "2"] as const;
const TURNS = ["", "U", "U'", "U2"] as const;
const YAWS = ["", "y", "y'", "y2"] as const;

export function whiteCrossCase(rng: Rng): string {
  const sides = shuffle(["F2", "R2", "B2", "L2"], rng);
  const extra = rng.int(4);
  const prefix = Array.from({ length: extra }, () => rng.pick(["U", "U'", "U2"])).join(" ");
  return `${sides.join(" ")} x2${prefix ? ` ${prefix}` : ""}`;
}

export function daisyCase(rng: Rng): string {
  const sides = shuffle(["F", "R", "B", "L"], rng);
  const kind = rng.int(3);
  let body: string;
  if (kind === 0) {
    body = sides.slice(0, 1 + rng.int(3)).map((side) => `${side}2`).join(" ");
  } else if (kind === 1) {
    body = `${sides[0]}2 ${sides[1]}2 ${sides[2]}${rng.pick(["", "'"])}`;
  } else {
    // This short legal setup leaves one white edge on top with white facing sideways.
    body = "F2 B R'";
  }
  return ["x2", body, turn(rng), yaw(rng)].filter(Boolean).join(" ");
}

export function whiteCornersCase(rng: Rng): string {
  return `x2 ${blocks(rng, 3, 6, () => `${turn(rng)} ${yaw(rng)} ${repeat(SEXY, 1 + rng.int(3))}`)}`;
}

export function middleLayerCase(rng: Rng): string {
  return `x2 ${blocks(rng, 3, 6, () => `${turn(rng)} ${yaw(rng)} ${rng.int(2) === 0 ? INSERT : INSERT_LEFT}`)}`;
}

export function yellowCrossCase(rng: Rng): string {
  return `x2 ${blocks(rng, 1, 4, () => `${turn(rng)} ${YELLOW_CROSS}`)}`;
}

export function yellowEdgesCase(rng: Rng): string {
  return `x2 ${blocks(rng, 1, 3, () => `${turn(rng)} ${YELLOW_EDGES}`)}`;
}

export function yellowCornersCase(rng: Rng): string {
  return `x2 ${blocks(rng, 1, 2, () => `${yaw(rng)} ${YELLOW_CORNERS}`)}`;
}

export function yellowOrientCase(rng: Rng): string {
  const pairs = 1 + rng.int(2);
  const parts = Array.from({ length: pairs }, () => twistPair(rng));
  return `x2 ${parts.join(" ")}`;
}

export function pocketScramble(rng: Rng): string {
  const moves: string[] = [];
  let last = "";
  for (let index = 0; index < 11; index += 1) {
    let face: string = rng.pick(FACES);
    while (face === last) {
      face = rng.pick(FACES);
    }
    last = face;
    moves.push(`${face}${rng.pick(AMOUNTS)}`);
  }
  return moves.join(" ");
}

export function yellowPlaceCase(rng: Rng): string {
  return `x2 ${blocks(rng, 1, 3, () => `${turn(rng)} ${yaw(rng)} ${YELLOW_CORNERS}`)} x2`;
}

export function pocketOrientCase(rng: Rng): string {
  const pairs = 1 + rng.int(2);
  const parts = Array.from({ length: pairs }, () => twistPair(rng));
  return `x2 ${parts.join(" ")} x2`;
}

function twistPair(rng: Rng): string {
  const first = rng.int(4);
  let second = rng.int(4);
  while (second === first) {
    second = rng.int(4);
  }
  const start = TURNS[first] ?? "";
  const between = uPower(second - first);
  const end = uPower(-second);
  return [start, repeat(TWIST, 2), between, repeat(TWIST, 4), end].filter(Boolean).join(" ");
}

function uPower(amount: number): string {
  const turn = ((amount % 4) + 4) % 4;
  return ["", "U", "U2", "U'"][turn] ?? "";
}

function blocks(rng: Rng, min: number, max: number, block: () => string): string {
  const count = min + rng.int(max - min + 1);
  return Array.from({ length: count }, block).join(" ");
}

function turn(rng: Rng): string {
  return TURNS[rng.int(TURNS.length)] ?? "";
}

function yaw(rng: Rng): string {
  return YAWS[rng.int(YAWS.length)] ?? "";
}

function repeat(alg: string, times: number): string {
  return Array.from({ length: times }, () => alg).join(" ");
}

function shuffle(items: string[], rng: Rng): string[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = rng.int(index + 1);
    const current = copy[index];
    const other = copy[swap];
    if (current === undefined || other === undefined) {
      continue;
    }
    copy[index] = other;
    copy[swap] = current;
  }
  return copy;
}
