import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { emptyFlags, evaluatePhases, type PhaseFlags } from "../engine/predicates";
import type { KPattern } from "cubing/kpuzzle";
import type { CubeAdapter, SettledCube } from "./adapter";
import type { StickeringMask } from "./masks";
import { puzzleId, type PuzzleSize } from "./size";
import { supportsWebGL } from "./webgl";

export type CubeApi = {
  applyMove: (move: string) => void;
  undo: () => void;
  restart: () => void;
  setSetup: (setupAlg: string) => Promise<void>;
  zoom: (delta: number) => void;
  resetView: () => void;
  orbitBy: (dLat: number, dLon: number) => void;
  setMask: (mask: StickeringMask | null) => void;
  celebrateSpin: () => void;
  setReducedMotion: (value: boolean) => void;
  getScene: () => import("./adapter").CubeScene | null;
};

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useCube(
  hostRef: RefObject<HTMLDivElement | null>,
  size: PuzzleSize,
  options?: { setupAlg?: string; onSettled?: (state: SettledCube) => void },
) {
  const onSettledRef = useRef(options?.onSettled);
  const setupRef = useRef(options?.setupAlg ?? "");
  if (options?.setupAlg !== undefined) {
    setupRef.current = options.setupAlg;
  }
  const adapterRef = useRef<CubeAdapter | null>(null);
  const [ready, setReady] = useState(false);
  const [pattern, setPattern] = useState<KPattern | null>(null);
  const [flags, setFlags] = useState<PhaseFlags>(emptyFlags);
  const [history, setHistory] = useState<string[]>([]);
  const [cameraMoved, setCameraMoved] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const [lastMoveAt, setLastMoveAt] = useState<number | null>(null);
  const [webgl] = useState(supportsWebGL);

  onSettledRef.current = options?.onSettled;

  useEffect(() => {
    if (!webgl) {
      return;
    }
    let adapter: CubeAdapter | null = null;
    let cancelled = false;
    let wait = 0;
    const boot = () => {
      if (cancelled) {
        return;
      }
      const node = hostRef.current;
      if (!node) {
        wait = window.setTimeout(boot, 50);
        return;
      }
      void import("./adapter").then(({ createCubeAdapter }) =>
        createCubeAdapter(node, {
          puzzle: puzzleId(size),
          reducedMotion: prefersReducedMotion(),
          setupAlg: setupRef.current,
          onSettled: (state) => {
            setReady(true);
            setPattern(state.pattern);
            setFlags(evaluatePhases(state.pattern));
            setHistory(state.history);
            setCameraMoved(state.cameraMoved);
            setUndoCount(state.undoCount);
            setLastMoveAt(state.lastMoveAt);
            onSettledRef.current?.(state);
          },
        }),
      ).then((created) => {
        if (cancelled) {
          created.dispose();
          return;
        }
        adapter = created;
        adapterRef.current = created;
      });
    };
    boot();
    return () => {
      cancelled = true;
      window.clearTimeout(wait);
      adapter?.dispose();
      adapterRef.current = null;
      setReady(false);
    };
  }, [hostRef, size, webgl]);

  const api = useMemo<CubeApi>(() => {
    return {
      applyMove: (move) => adapterRef.current?.applyMove(move),
      undo: () => adapterRef.current?.undo(),
      restart: () => adapterRef.current?.restart(),
      setSetup: async (setupAlg) => {
        setupRef.current = setupAlg;
        await adapterRef.current?.setSetup(setupAlg);
      },
      zoom: (delta) => adapterRef.current?.zoom(delta),
      resetView: () => adapterRef.current?.resetView(),
      orbitBy: (dLat, dLon) => adapterRef.current?.orbitBy(dLat, dLon),
      setMask: (mask) => adapterRef.current?.setMask(mask),
      celebrateSpin: () => adapterRef.current?.celebrateSpin(),
      setReducedMotion: (value) => adapterRef.current?.setReducedMotion(value),
      getScene: () => adapterRef.current?.getScene() ?? null,
    };
  }, []);

  return { ready, webgl, pattern, flags, history, cameraMoved, undoCount, lastMoveAt, api };
}
