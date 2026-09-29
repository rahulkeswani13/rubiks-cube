import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial } from "three";
import { describe, expect, test } from "vitest";
import { dimColor, STICKERS } from "./palette";
import { paintPuzzle } from "./stickerColors";

describe("sticker colors", () => {
  test("recolors a shared Cube3D material once, including the dim sticker", () => {
    const regular = new MeshBasicMaterial({
      color: new Color("#ffffff").convertLinearToSRGB(),
    });
    const dim = new MeshBasicMaterial({
      color: new Color("#00ff00").convertLinearToSRGB(),
    });
    const root = new Group();
    root.add(new Mesh(new BufferGeometry(), regular));
    root.add(new Mesh(new BufferGeometry(), regular));
    root.add(new Mesh(new BufferGeometry(), dim));

    expect(paintPuzzle(root)).toBe(2);
    expect(same(regular.color, STICKERS.white)).toBe(true);
    expect(same(dim.color, STICKERS.green)).toBe(true);
  });

  test("remaps PG3D vertex colors and leaves the shared white multiplier alone", () => {
    const geometry = new BufferGeometry();
    const colors = new BufferAttribute(new Uint8Array([255, 255, 255, 68, 238, 0, 1, 2, 3]), 3, true);
    geometry.setAttribute("color", colors);
    const material = new MeshBasicMaterial({
      color: new Color("#ffffff").convertLinearToSRGB(),
      vertexColors: true,
    });
    const root = new Group();
    root.add(new Mesh(geometry, material));

    expect(paintPuzzle(root)).toBe(2);
    expect(same(material.color, "#ffffff")).toBe(true);
    expect(channel(colors, 0)).toEqual(bytes(STICKERS.white));
    expect(channel(colors, 1)).toEqual(bytes(STICKERS.green));
    expect(channel(colors, 2)).toEqual([1, 2, 3]);
  });

  test("maps a dim Cube3D green to the dimmed palette green", () => {
    const material = new MeshBasicMaterial({
      color: new Color("#008800").convertLinearToSRGB(),
    });
    const root = new Group();
    root.add(new Mesh(new BufferGeometry(), material));
    paintPuzzle(root);
    expect(same(material.color, dimColor(STICKERS.green))).toBe(true);
  });
});

function same(color: Color, hex: string): boolean {
  const expected = new Color(hex).convertLinearToSRGB();
  return Math.abs(color.r - expected.r) < 0.004 && Math.abs(color.g - expected.g) < 0.004 && Math.abs(color.b - expected.b) < 0.004;
}

function channel(attribute: BufferAttribute, index: number): number[] {
  return [
    Math.round(attribute.getX(index) * 255),
    Math.round(attribute.getY(index) * 255),
    Math.round(attribute.getZ(index) * 255),
  ];
}

function bytes(hex: string): number[] {
  const value = hex.replace("#", "");
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
}
