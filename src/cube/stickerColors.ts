import { Color, type BufferAttribute, type InterleavedBufferAttribute, type Mesh, type Object3D } from "three";
import { dimColor, STICKERS, type StickerName } from "./palette";

type ColorAttribute = BufferAttribute | InterleavedBufferAttribute;

type Vantage = {
  scheduleRender: () => void;
};

type PaintablePlayer = {
  experimentalCurrentThreeJSPuzzleObject: (onRender?: () => void) => Promise<Object3D>;
  experimentalCurrentVantages: () => Promise<Iterable<Vantage>>;
};

const CUBE3D: Array<{ source: string; dimSource: string; face: StickerName }> = [
  { source: "#ffffff", dimSource: "#dddddd", face: "white" },
  { source: "#ffff00", dimSource: "#888800", face: "yellow" },
  { source: "#ff0000", dimSource: "#660000", face: "red" },
  { source: "#ff8000", dimSource: "#885500", face: "orange" },
  { source: "#00ff00", dimSource: "#008800", face: "green" },
  { source: "#2266ff", dimSource: "#113388", face: "blue" },
];

const PG3D: Array<{ bytes: [number, number, number]; face: StickerName }> = [
  { bytes: [255, 255, 255], face: "white" },
  { bytes: [244, 244, 0], face: "yellow" },
  { bytes: [255, 0, 0], face: "red" },
  { bytes: [255, 128, 0], face: "orange" },
  { bytes: [68, 238, 0], face: "green" },
  { bytes: [34, 102, 255], face: "blue" },
];

let loggedMiss = false;
let painted = false;

export async function applyPalette(player: PaintablePlayer): Promise<void> {
  const puzzle = await player.experimentalCurrentThreeJSPuzzleObject(() => undefined);
  const matched = paintPuzzle(puzzle);
  if (matched === 0) {
    if (!painted) {
      logMiss("no sticker materials or vertices matched the palette");
    }
    return;
  }
  painted = true;
  await scheduleRepaint(player);
}

export function paintPuzzle(puzzle: Object3D): number {
  const materials = new Set<object>();
  let matched = 0;
  puzzle.traverse((object) => {
    if (!isMesh(object)) {
      return;
    }
    const material = object.material;
    const list = Array.isArray(material) ? material : [material];
    let vertexColored = false;
    for (const entry of list) {
      if (!entry) {
        continue;
      }
      if ("vertexColors" in entry && entry.vertexColors) {
        vertexColored = true;
        materials.add(entry);
        continue;
      }
      if (materials.has(entry)) {
        continue;
      }
      if (!("color" in entry) || !isColor(entry.color)) {
        continue;
      }
      const next = matchMaterial(entry.color);
      if (!next) {
        continue;
      }
      entry.color.r = next.r;
      entry.color.g = next.g;
      entry.color.b = next.b;
      materials.add(entry);
      matched += 1;
    }
    if (!vertexColored) {
      return;
    }
    const attribute = object.geometry.getAttribute("color");
    if (attribute) {
      matched += paintVertices(attribute);
    }
  });
  return matched;
}

function matchMaterial(color: { r: number; g: number; b: number }): Color | null {
  for (const entry of CUBE3D) {
    if (sameColor(color, linear(entry.source))) {
      return linear(STICKERS[entry.face]);
    }
    if (sameColor(color, linear(entry.dimSource))) {
      return linear(dimColor(STICKERS[entry.face]));
    }
  }
  return null;
}

function paintVertices(attribute: ColorAttribute): number {
  const scale = attribute.normalized ? 255 : 1;
  let changed = 0;
  for (let index = 0; index < attribute.count; index += 1) {
    const current: [number, number, number] = [
      Math.round(attribute.getX(index) * scale),
      Math.round(attribute.getY(index) * scale),
      Math.round(attribute.getZ(index) * scale),
    ];
    const next = PG3D.find((entry) => bytesEqual(entry.bytes, current));
    if (!next) {
      continue;
    }
    const value = bytes(STICKERS[next.face]);
    attribute.setXYZ(index, value[0] / scale, value[1] / scale, value[2] / scale);
    changed += 1;
  }
  if (changed > 0) {
    attribute.needsUpdate = true;
  }
  return changed;
}

async function scheduleRepaint(player: PaintablePlayer): Promise<void> {
  const deadline = performance.now() + 1500;
  while (performance.now() < deadline) {
    try {
      const vantages = await player.experimentalCurrentVantages();
      for (const vantage of vantages) {
        vantage.scheduleRender();
        return;
      }
    } catch {
      return;
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });
  }
}

function linear(hex: string): Color {
  return new Color(hex).convertLinearToSRGB();
}

function sameColor(left: { r: number; g: number; b: number }, right: { r: number; g: number; b: number }): boolean {
  return Math.abs(left.r - right.r) < 0.004 && Math.abs(left.g - right.g) < 0.004 && Math.abs(left.b - right.b) < 0.004;
}

function bytes(hex: string): [number, number, number] {
  const value = hex.replace("#", "");
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
}

function bytesEqual(left: [number, number, number], right: [number, number, number]): boolean {
  return left[0] === right[0] && left[1] === right[1] && left[2] === right[2];
}

function isMesh(object: Object3D): object is Mesh {
  return (object as Mesh).isMesh === true;
}

function isColor(value: unknown): value is { r: number; g: number; b: number } {
  if (!value || typeof value !== "object") {
    return false;
  }
  const color = value as { r?: unknown; g?: unknown; b?: unknown };
  return typeof color.r === "number" && typeof color.g === "number" && typeof color.b === "number";
}

function logMiss(message: string): void {
  if (!import.meta.env.DEV || loggedMiss) {
    return;
  }
  loggedMiss = true;
  console.info(message);
}
