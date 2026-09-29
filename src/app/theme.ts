import { useEffect, useState } from "react";

export const THEME_KEY = "pocket-cube-theme";

export type TableTheme = "light" | "dark";

const listeners = new Set<() => void>();
let current: TableTheme = readStoredTheme();
let systemListening = false;

function readStoredTheme(): TableTheme {
  if (typeof document === "undefined") {
    return "dark";
  }
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function publish(next: TableTheme) {
  current = next;
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = next;
  }
  listeners.forEach((listener) => listener());
}

function ensureSystemListener() {
  if (systemListening || typeof window === "undefined") {
    return;
  }
  systemListening = true;
  const media = window.matchMedia("(prefers-color-scheme: light)");
  media.addEventListener("change", () => {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === "light" || stored === "dark") {
      return;
    }
    publish(media.matches ? "light" : "dark");
  });
}

export function toggleTheme() {
  const next: TableTheme = current === "dark" ? "light" : "dark";
  localStorage.setItem(THEME_KEY, next);
  publish(next);
}

export function useTheme(): TableTheme {
  const [theme, setTheme] = useState(current);
  useEffect(() => {
    ensureSystemListener();
    const sync = () => setTheme(current);
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, []);
  return theme;
}
