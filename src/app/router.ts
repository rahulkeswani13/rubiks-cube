import { useEffect, useLayoutEffect, useState } from "react";
import { APP_NAME } from "../brand";
import { sizeLabel, type PuzzleSize } from "../cube/size";

export const LAST_ROUTE_KEY = "cube-last-route-v1";

export type AppRoute =
  | { name: "welcome"; path: "/" }
  | { name: "learn"; path: string; size: PuzzleSize; lessonId: string | null }
  | { name: "solve"; path: string; size: PuzzleSize };

const listeners = new Set<() => void>();

function isSize(value: string): value is PuzzleSize {
  return value === "2x2" || value === "3x3";
}

export function parsePath(pathname: string): AppRoute {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 0) {
    return { name: "welcome", path: "/" };
  }
  if (parts[0] === "learn" && parts[1] && isSize(parts[1]) && parts.length <= 3) {
    return {
      name: "learn",
      path: parts[2] ? `/learn/${parts[1]}/${parts[2]}` : `/learn/${parts[1]}`,
      size: parts[1],
      lessonId: parts[2] ?? null,
    };
  }
  if (parts[0] === "solve" && parts[1] && isSize(parts[1]) && parts.length === 2) {
    return { name: "solve", path: `/solve/${parts[1]}`, size: parts[1] };
  }
  return { name: "welcome", path: "/" };
}

function currentPath(): string {
  if (typeof window === "undefined") {
    return "/";
  }
  return window.location.pathname;
}

export function readRoute(): AppRoute {
  return parsePath(currentPath());
}

function titleFor(route: AppRoute): string {
  if (route.name === "learn") {
    return `${sizeLabel(route.size)} beginner course`;
  }
  if (route.name === "solve") {
    return `Solve ${sizeLabel(route.size)}`;
  }
  return APP_NAME;
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function navigate(path: string, options?: { replace?: boolean }) {
  const route = parsePath(path);
  const next = route.path;
  if (next !== "/") {
    localStorage.setItem(LAST_ROUTE_KEY, next);
  }
  if (options?.replace) {
    window.history.replaceState(null, "", next);
  } else {
    window.history.pushState(null, "", next);
  }
  document.title = titleFor(route);
  notify();
}

export function focusHeading() {
  const heading = document.querySelector("h1");
  if (heading instanceof HTMLElement) {
    heading.tabIndex = -1;
    heading.focus();
  }
}

export function useRoute(): AppRoute {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const sync = () => setRoute(readRoute());
    listeners.add(sync);
    window.addEventListener("popstate", sync);
    return () => {
      listeners.delete(sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  useLayoutEffect(() => {
    if (window.location.pathname !== route.path) {
      window.history.replaceState(null, "", route.path);
    }
  }, [route]);
  useEffect(() => {
    document.title = titleFor(route);
    focusHeading();
  }, [route]);
  return route;
}
