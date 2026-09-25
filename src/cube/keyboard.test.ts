import { describe, expect, test } from "vitest";
import { keyCommand, turnAnnouncement, type KeyInput } from "./keyboard";

function key(overrides: Partial<KeyInput> & Pick<KeyInput, "key">): KeyInput {
  return {
    shiftKey: false,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    targetTag: "BODY",
    activeTag: "BODY",
    activeIsMat: false,
    ...overrides,
  };
}

describe("keyCommand", () => {
  test("turns faces, slices, and the other direction", () => {
    expect(keyCommand(key({ key: "r" }), "2x2")).toEqual({ type: "move", move: "R" });
    expect(keyCommand(key({ key: "R", shiftKey: true }), "2x2")).toEqual({ type: "move", move: "R'" });
    expect(keyCommand(key({ key: "m" }), "3x3")).toEqual({ type: "move", move: "M" });
    expect(keyCommand(key({ key: "m" }), "2x2")).toBeNull();
  });

  test("undoes without a half-turn key and orbits with the arrows", () => {
    expect(keyCommand(key({ key: "z" }), "3x3")).toEqual({ type: "undo" });
    expect(keyCommand(key({ key: "z", metaKey: true }), "3x3")).toEqual({ type: "undo" });
    expect(keyCommand(key({ key: "2" }), "3x3")).toBeNull();
    expect(keyCommand(key({ key: "ArrowLeft" }), "3x3")).toEqual({ type: "orbit", dLat: 0, dLon: -15 });
    expect(keyCommand(key({ key: "ArrowUp" }), "3x3")).toEqual({ type: "orbit", dLat: 15, dLon: 0 });
  });

  test("opens shortcuts, closes dialogs, and limits space to the body or mat", () => {
    expect(keyCommand(key({ key: "?" }), "3x3")).toEqual({ type: "shortcuts" });
    expect(keyCommand(key({ key: "Escape" }), "3x3")).toEqual({ type: "close" });
    expect(keyCommand(key({ key: " " }), "3x3")).toEqual({ type: "space" });
    expect(keyCommand(key({ key: " ", activeTag: "BUTTON" }), "3x3")).toBeNull();
    expect(keyCommand(key({ key: " ", activeTag: "DIV", activeIsMat: true }), "3x3")).toEqual({
      type: "space",
    });
    expect(keyCommand(key({ key: "r", targetTag: "INPUT" }), "3x3")).toBeNull();
    expect(keyCommand(key({ key: "r", ctrlKey: true }), "3x3")).toBeNull();
    expect(keyCommand(key({ key: "r", altKey: true }), "3x3")).toBeNull();
  });
});

describe("turnAnnouncement", () => {
  test("names the face and the direction", () => {
    expect(turnAnnouncement("R")).toBe("Right, clockwise");
    expect(turnAnnouncement("U'")).toBe("Top, counterclockwise");
    expect(turnAnnouncement("F2")).toBe("Front, half turn");
  });
});
