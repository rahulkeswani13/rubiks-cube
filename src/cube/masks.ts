import type { KPattern } from "cubing/kpuzzle";

export type OrbitName = "EDGES" | "CORNERS" | "CENTERS";
export type PieceSet = Partial<Record<OrbitName, number[]>>;
export type MaskRole = "regular" | "dim" | "ignored";

export type FocusSpec = {
  regular: PieceSet;
  dim: PieceSet;
  ignored: PieceSet;
};

export type StickeringMask = {
  orbits: Record<string, { pieces: Array<{ facelets: MaskRole[] }> }>;
};

const FACELETS = 5;

// Cube3D (3x3) and PG3D (2x2) both honor stickering masks.
// Cube3D stores one mesh per piece identity. onPositionChange copies the slot
// matrix onto pieces[identity], so a mask painted on EDGES piece 0 travels
// with that piece when F moves it. Masks are identity masks, built once.
// PG3D also indexes stickers by piece identity and recolors vertices.

const range = (start: number, end: number) =>
  Array.from({ length: end - start + 1 }, (_, index) => start + index);

const WHITE_EDGES = range(0, 3);
const YELLOW_EDGES = range(4, 7);
const MIDDLE_EDGES = range(8, 11);
const WHITE_CORNERS = range(0, 3);
const YELLOW_CORNERS = range(4, 7);
const CENTERS = range(0, 5);

export const FOCUS = {
  whiteCross: spec({
    regular: { EDGES: WHITE_EDGES, CENTERS },
    dim: { EDGES: [...YELLOW_EDGES, ...MIDDLE_EDGES], CORNERS: [...WHITE_CORNERS, ...YELLOW_CORNERS] },
    ignored: {},
  }),
  whiteCorners: spec({
    regular: { EDGES: WHITE_EDGES, CORNERS: WHITE_CORNERS, CENTERS },
    dim: { EDGES: [...YELLOW_EDGES, ...MIDDLE_EDGES], CORNERS: YELLOW_CORNERS },
    ignored: {},
  }),
  middleLayer: spec({
    regular: { EDGES: [...WHITE_EDGES, ...MIDDLE_EDGES], CORNERS: WHITE_CORNERS, CENTERS },
    dim: { EDGES: YELLOW_EDGES, CORNERS: YELLOW_CORNERS },
    ignored: {},
  }),
  yellowEdges: spec({
    regular: { EDGES: YELLOW_EDGES, CENTERS },
    dim: { EDGES: [...WHITE_EDGES, ...MIDDLE_EDGES], CORNERS: WHITE_CORNERS },
    ignored: { CORNERS: YELLOW_CORNERS },
  }),
  yellowCorners: spec({
    regular: { CORNERS: YELLOW_CORNERS },
    dim: { EDGES: [...WHITE_EDGES, ...YELLOW_EDGES, ...MIDDLE_EDGES], CORNERS: WHITE_CORNERS, CENTERS },
    ignored: {},
  }),
  whiteLayer2: spec({
    regular: { CORNERS: WHITE_CORNERS },
    dim: { CORNERS: YELLOW_CORNERS },
    ignored: {},
  }),
  yellowPlace2: spec({
    regular: { CORNERS: YELLOW_CORNERS },
    dim: { CORNERS: WHITE_CORNERS },
    ignored: {},
  }),
};

export function buildMask(focus: FocusSpec, pattern: KPattern | null = null): StickeringMask {
  void pattern;
  const roles = new Map<string, MaskRole[]>();
  for (const role of ["regular", "dim", "ignored"] as const) {
    for (const [orbit, indexes] of Object.entries(focus[role])) {
      const list = roles.get(orbit) ?? [];
      for (const index of indexes ?? []) {
        list[index] = role;
      }
      roles.set(orbit, list);
    }
  }
  const orbits: StickeringMask["orbits"] = {};
  for (const [orbit, list] of roles) {
    const length = orbit === "EDGES" ? 12 : orbit === "CENTERS" ? 6 : 8;
    orbits[orbit] = {
      pieces: Array.from({ length }, (_, index) => ({
        facelets: Array.from({ length: FACELETS }, () => list[index] ?? "dim"),
      })),
    };
  }
  return { orbits };
}

export function regularMask(puzzle: "2x2x2" | "3x3x3"): StickeringMask {
  if (puzzle === "2x2x2") {
    return buildMask({
      regular: { CORNERS: range(0, 7) },
      dim: {},
      ignored: {},
    });
  }
  return buildMask({
    regular: { EDGES: range(0, 11), CORNERS: range(0, 7), CENTERS },
    dim: {},
    ignored: {},
  });
}

function spec(focus: FocusSpec): FocusSpec {
  return focus;
}
