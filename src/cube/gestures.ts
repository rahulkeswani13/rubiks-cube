import type { PuzzleSize } from "./size";

export type AxisName = "x" | "y" | "z";
export type AxisSign = 1 | -1;

export type Vec3 = {
  x: number;
  y: number;
  z: number;
};

export type ScreenPoint = {
  x: number;
  y: number;
};

export type SignedAxis = {
  axis: AxisName;
  sign: AxisSign;
};

const AXES: AxisName[] = ["x", "y", "z"];

export function faceFromPoint(point: Vec3, half: number): SignedAxis {
  const scale = half === 0 ? 1 : half;
  let best: AxisName = "x";
  let bestAbs = Math.abs(point.x) / scale;
  for (const axis of AXES) {
    const value = Math.abs(point[axis]) / scale;
    if (value > bestAbs) {
      best = axis;
      bestAbs = value;
    }
  }
  return { axis: best, sign: point[best] >= 0 ? 1 : -1 };
}

export function chooseDragAxis(
  normal: SignedAxis,
  screenDelta: ScreenPoint,
  projectAxis: (axis: Vec3) => ScreenPoint,
): SignedAxis | null {
  let best: SignedAxis | null = null;
  let bestAngle = 35;
  for (const axis of AXES) {
    if (axis === normal.axis) {
      continue;
    }
    for (const sign of [1, -1] as const) {
      const projected = projectAxis(vec({ axis, sign }));
      const angle = angleBetween(screenDelta, projected);
      if (angle <= bestAngle) {
        best = { axis, sign };
        bestAngle = angle;
      }
    }
  }
  return best;
}

/**
 * `point` is in units of the cube's half-extent, so the cube runs from -1 to 1.
 * Returns null when the drag axis is parallel to the face.
 */
export function moveFor(
  normal: SignedAxis,
  drag: SignedAxis,
  point: Vec3,
  size: PuzzleSize,
): string | null {
  const rotation = snap(cross(vec(normal), vec(drag)));
  if (!rotation) {
    return null;
  }
  const layer = layerOf(point[rotation.axis], size);
  const face = layer === 0 ? SLICE[rotation.axis] : OUTER[rotation.axis][layer];
  return face.sign === rotation.sign ? `${face.letter}'` : face.letter;
}

const OUTER: Record<AxisName, Record<AxisSign, { letter: string; sign: AxisSign }>> = {
  x: {
    1: { letter: "R", sign: 1 },
    [-1]: { letter: "L", sign: -1 },
  },
  y: {
    1: { letter: "U", sign: 1 },
    [-1]: { letter: "D", sign: -1 },
  },
  z: {
    1: { letter: "F", sign: 1 },
    [-1]: { letter: "B", sign: -1 },
  },
};

const SLICE: Record<AxisName, { letter: string; sign: AxisSign }> = {
  x: { letter: "M", sign: -1 },
  y: { letter: "E", sign: -1 },
  z: { letter: "S", sign: 1 },
};

function layerOf(coordinate: number, size: PuzzleSize): AxisSign | 0 {
  if (size === "2x2") {
    return coordinate < 0 ? -1 : 1;
  }
  if (coordinate > 1 / 3) {
    return 1;
  }
  if (coordinate < -1 / 3) {
    return -1;
  }
  return 0;
}

function vec(axis: SignedAxis): Vec3 {
  return {
    x: axis.axis === "x" ? axis.sign : 0,
    y: axis.axis === "y" ? axis.sign : 0,
    z: axis.axis === "z" ? axis.sign : 0,
  };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function snap(value: Vec3): SignedAxis | null {
  const magnitude = Math.max(Math.abs(value.x), Math.abs(value.y), Math.abs(value.z));
  if (magnitude < 1e-6) {
    return null;
  }
  if (Math.abs(value.x) === magnitude) {
    return { axis: "x", sign: value.x > 0 ? 1 : -1 };
  }
  if (Math.abs(value.y) === magnitude) {
    return { axis: "y", sign: value.y > 0 ? 1 : -1 };
  }
  return { axis: "z", sign: value.z > 0 ? 1 : -1 };
}

function angleBetween(a: ScreenPoint, b: ScreenPoint): number {
  const magnitude = Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y);
  if (magnitude === 0) {
    return 180;
  }
  const cosine = Math.min(1, Math.max(-1, (a.x * b.x + a.y * b.y) / magnitude));
  return (Math.acos(cosine) * 180) / Math.PI;
}
