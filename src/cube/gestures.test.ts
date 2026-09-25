import { describe, expect, test } from "vitest";
import { chooseDragAxis, faceFromPoint, moveFor, type SignedAxis, type Vec3 } from "./gestures";

const front: SignedAxis = { axis: "z", sign: 1 };
const top: SignedAxis = { axis: "y", sign: 1 };
const rightFace: SignedAxis = { axis: "x", sign: 1 };
const up: SignedAxis = { axis: "y", sign: 1 };
const down: SignedAxis = { axis: "y", sign: -1 };
const left: SignedAxis = { axis: "x", sign: -1 };
const right: SignedAxis = { axis: "x", sign: 1 };

describe("moveFor", () => {
  test("turns the front face columns and rows", () => {
    expect(moveFor(front, up, { x: 0.8, y: 0, z: 1 }, "3x3")).toBe("R");
    expect(moveFor(front, down, { x: 0.8, y: 0, z: 1 }, "3x3")).toBe("R'");
    expect(moveFor(front, up, { x: -0.8, y: 0, z: 1 }, "3x3")).toBe("L'");
    expect(moveFor(front, left, { x: 0, y: 0.8, z: 1 }, "3x3")).toBe("U");
    expect(moveFor(front, right, { x: 0, y: 0.8, z: 1 }, "3x3")).toBe("U'");
  });

  test("turns the top and right faces", () => {
    expect(moveFor(top, right, { x: 0, y: 1, z: 0.8 }, "3x3")).toBe("F");
    expect(moveFor(rightFace, up, { x: 1, y: 0, z: 0.8 }, "3x3")).toBe("F'");
  });

  test("turns a 3x3 middle slice and keeps 2x2 on outer layers", () => {
    expect(moveFor(front, up, { x: 0, y: 0, z: 1 }, "3x3")).toBe("M'");
    expect(moveFor(front, up, { x: 0.05, y: 0, z: 1 }, "2x2")).toBe("R");
  });
});

describe("chooseDragAxis", () => {
  test("rejects a 45 degree diagonal", () => {
    const project = (axis: Vec3) => ({ x: axis.x, y: axis.y });
    expect(chooseDragAxis(front, { x: 1, y: 1 }, project)).toBeNull();
  });
});

describe("faceFromPoint", () => {
  test("uses the largest axis as the outward normal", () => {
    expect(faceFromPoint({ x: 0.2, y: -0.4, z: 1 }, 1)).toEqual(front);
    expect(faceFromPoint({ x: 2, y: 0.2, z: 0.2 }, 2)).toEqual(rightFace);
  });
});
