import { useEffect, useRef } from "react";
import type { PuzzleSize } from "./size";
import { closeOpenLayers, openShortcuts } from "../app/shortcuts";

const FACE_KEYS = ["u", "d", "l", "r", "f", "b"] as const;
const SLICE_KEYS = ["m", "e", "s"] as const;

const SPOKEN: Record<string, string> = {
  U: "Top",
  D: "Bottom",
  L: "Left",
  R: "Right",
  F: "Front",
  B: "Back",
  M: "Middle",
  E: "Equator",
  S: "Standing",
};

export type KeyInput = {
  key: string;
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  targetTag: string;
  activeTag: string;
  activeIsMat: boolean;
};

export type KeyCommand =
  | { type: "move"; move: string }
  | { type: "undo" }
  | { type: "orbit"; dLat: number; dLon: number }
  | { type: "shortcuts" }
  | { type: "close" }
  | { type: "space" };

export function keyCommand(input: KeyInput, size: PuzzleSize): KeyCommand | null {
  if (input.targetTag === "INPUT" || input.targetTag === "TEXTAREA") {
    return null;
  }
  if (input.altKey) {
    return null;
  }
  const key = input.key.length === 1 ? input.key.toLowerCase() : input.key;
  const undo = key === "z" && !input.shiftKey;
  if ((input.ctrlKey || input.metaKey) && !undo) {
    return null;
  }
  if (undo) {
    return { type: "undo" };
  }
  if (input.key === "Escape") {
    return { type: "close" };
  }
  if (input.key === "?") {
    return { type: "shortcuts" };
  }
  if (input.key === " ") {
    const onMat = input.activeIsMat;
    const onBody = input.activeTag === "BODY";
    return onMat || onBody ? { type: "space" } : null;
  }
  if (input.key === "ArrowUp") {
    return { type: "orbit", dLat: 15, dLon: 0 };
  }
  if (input.key === "ArrowDown") {
    return { type: "orbit", dLat: -15, dLon: 0 };
  }
  if (input.key === "ArrowLeft") {
    return { type: "orbit", dLat: 0, dLon: -15 };
  }
  if (input.key === "ArrowRight") {
    return { type: "orbit", dLat: 0, dLon: 15 };
  }
  if (SLICE_KEYS.includes(key as (typeof SLICE_KEYS)[number])) {
    if (size !== "3x3") {
      return null;
    }
    return { type: "move", move: input.shiftKey ? `${key.toUpperCase()}'` : key.toUpperCase() };
  }
  if (!FACE_KEYS.includes(key as (typeof FACE_KEYS)[number])) {
    return null;
  }
  return { type: "move", move: input.shiftKey ? `${key.toUpperCase()}'` : key.toUpperCase() };
}

export function turnAnnouncement(move: string): string {
  if (move === "y") return "Rotate whole cube left";
  if (move === "y'") return "Rotate whole cube right";
  if (move === "x2") return "Flip whole cube";
  const face = move[0] ?? "";
  const direction = move.endsWith("2")
    ? "half turn"
    : move.endsWith("'")
      ? "counterclockwise"
      : "clockwise";
  return `${SPOKEN[face] ?? face}, ${direction}`;
}

let announcedAt = 0;
let pending: string | null = null;
let pendingTimer = 0;

export function announceTurn(move: string): void {
  const region = document.getElementById("live-region");
  if (!region) {
    return;
  }
  const text = turnAnnouncement(move);
  const now = performance.now();
  const wait = 400 - (now - announcedAt);
  if (wait <= 0) {
    region.textContent = text;
    announcedAt = now;
    return;
  }
  pending = text;
  if (pendingTimer) {
    return;
  }
  pendingTimer = window.setTimeout(() => {
    pendingTimer = 0;
    if (!pending) {
      return;
    }
    region.textContent = pending;
    pending = null;
    announcedAt = performance.now();
  }, wait);
}

export function resetAnnouncements(): void {
  announcedAt = 0;
  pending = null;
  window.clearTimeout(pendingTimer);
  pendingTimer = 0;
}

type KeyboardActions = {
  onMove: (move: string) => void;
  onUndo: () => void;
  onOrbit: (dLat: number, dLon: number) => void;
  onSpace: () => void;
};

export function useCubeKeyboard(size: PuzzleSize, actions: KeyboardActions): void {
  const actionsRef = useRef(actions);
  actionsRef.current = actions;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      const active = document.activeElement;
      const command = keyCommand(
        {
          key: event.key,
          shiftKey: event.shiftKey,
          altKey: event.altKey,
          ctrlKey: event.ctrlKey,
          metaKey: event.metaKey,
          targetTag: target instanceof HTMLElement ? target.tagName : "",
          activeTag: active instanceof HTMLElement ? active.tagName : "",
          activeIsMat: active instanceof Element && Boolean(active.closest("[data-cube-mat]")),
        },
        size,
      );
      if (!command) {
        return;
      }
      event.preventDefault();
      if (command.type === "move") {
        announceTurn(command.move);
        actionsRef.current.onMove(command.move);
        return;
      }
      if (command.type === "undo") {
        actionsRef.current.onUndo();
        return;
      }
      if (command.type === "orbit") {
        actionsRef.current.onOrbit(command.dLat, command.dLon);
        return;
      }
      if (command.type === "shortcuts") {
        openShortcuts();
        return;
      }
      if (command.type === "close") {
        closeOpenLayers();
        return;
      }
      actionsRef.current.onSpace();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [size]);
}
