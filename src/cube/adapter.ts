import type { KPattern } from "cubing/kpuzzle";
import type { CubePuzzleId } from "./size";
import { applyPalette } from "./stickerColors";
import { regularMask, type StickeringMask } from "./masks";

const DEFAULT_ORBIT = {
  latitude: 32,
  longitude: 28,
  distance: 6.2,
};

const CAMERA_DISTANCE: Record<CubePuzzleId, number> = {
  "2x2x2": 6.2,
  "3x3x3": 6.55,
};

type TwistyPlayer = import("cubing/twisty").TwistyPlayer;
type Vantage = Awaited<ReturnType<TwistyPlayer["experimentalCurrentVantages"]>> extends Iterable<infer Item>
  ? Item
  : never;

export type CubeScene = {
  canvas: HTMLCanvasElement;
  camera: import("three").PerspectiveCamera;
  puzzleObject: import("three").Object3D;
};

export type SettledCube = {
  pattern: KPattern;
  history: string[];
  cameraMoved: boolean;
  undoCount: number;
  lastMoveAt: number | null;
};

export type CubeAdapterOptions = {
  puzzle: CubePuzzleId;
  onSettled: (state: SettledCube) => void;
  reducedMotion: boolean;
  setupAlg?: string;
};

type Orbit = {
  latitude: number;
  longitude: number;
  distance: number;
};

/**
 * Owns the learner TwistyPlayer. All experimental cubing.js listeners
 * stay in this file so a package upgrade has one place to re-verify.
 */
export class CubeAdapter {
  readonly player: TwistyPlayer;
  private readonly puzzle: CubePuzzleId;
  private readonly onSettled: (state: SettledCube) => void;
  private readonly homeDistance: number;
  private reducedMotion: boolean;
  private cameraMoved = false;
  private undoCount = 0;
  private lastMoveAt: number | null = null;
  private moveLog: string[] = [];
  private disposed = false;
  private generation = 0;
  private spinFrame = 0;
  private scene: CubeScene | null = null;
  private readonly onPattern: (pattern: KPattern) => void;
  private readonly onOrbit: (orbit: Orbit) => void;
  private readonly onMoves: (info: { currentMoves: unknown[] }) => void;

  constructor(host: HTMLElement, options: CubeAdapterOptions, Player: new (config: object) => TwistyPlayer) {
    this.onSettled = options.onSettled;
    this.puzzle = options.puzzle;
    this.reducedMotion = options.reducedMotion;
    this.homeDistance = CAMERA_DISTANCE[options.puzzle];
    this.player = new Player({
      puzzle: options.puzzle,
      controlPanel: "none",
      background: "none",
      hintFacelets: "none",
      viewerLink: "none",
      cameraLatitude: DEFAULT_ORBIT.latitude,
      cameraLongitude: DEFAULT_ORBIT.longitude,
      cameraDistance: this.homeDistance,
      experimentalDragInput: "auto",
      experimentalMovePressInput: "none",
      tempoScale: this.reducedMotion ? 8 : 1,
    });
    this.player.setAttribute("aria-hidden", "true");
    host.append(this.player);

    this.onPattern = () => {
      void this.emitIfSettled();
    };
    this.onMoves = () => {
      void this.emitIfSettled();
    };
    this.onOrbit = (orbit) => {
      const lat = Math.abs(orbit.latitude - DEFAULT_ORBIT.latitude);
      const lon = Math.abs(orbit.longitude - DEFAULT_ORBIT.longitude);
      if (lat > 3 || lon > 3) {
        this.cameraMoved = true;
        void this.emitIfSettled();
      }
    };

    this.player.experimentalModel.currentPattern.addFreshListener(this.onPattern);
    this.player.experimentalModel.currentMoveInfo.addFreshListener(this.onMoves);
    this.player.experimentalModel.twistySceneModel.orbitCoordinates.addFreshListener(
      this.onOrbit,
    );
  }

  setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
    this.player.tempoScale = value ? 8 : 1;
    if (value) {
      this.player.jumpToEnd();
    }
  }

  async setSetup(setupAlg: string): Promise<void> {
    const generation = ++this.generation;
    this.player.experimentalSetupAlg = setupAlg;
    this.player.alg = "";
    this.cameraMoved = false;
    this.undoCount = 0;
    this.moveLog = [];
    this.resetView();
    if (this.reducedMotion) {
      this.player.jumpToEnd();
    }
    await this.emitIfSettled(generation);
  }

  applyMove(move: string): void {
    this.lastMoveAt = performance.now();
    this.moveLog.push(move);
    this.player.experimentalAddMove(move, { cancel: { directional: "none" } });
    if (this.reducedMotion) {
      this.player.jumpToEnd();
    }
  }

  undo(): void {
    this.undoCount += 1;
    this.moveLog = this.moveLog.slice(0, -1);
    this.player.experimentalModel.experimentalRemoveFinalChild();
    if (this.reducedMotion) {
      this.player.jumpToEnd();
    }
  }

  restart(): void {
    this.resetToSetup();
  }

  resetToSetup(): void {
    this.moveLog = [];
    this.player.alg = "";
    if (this.reducedMotion) {
      this.player.jumpToEnd();
    }
  }

  resetView(): void {
    this.player.experimentalModel.twistySceneModel.orbitCoordinatesRequest.set({
      latitude: DEFAULT_ORBIT.latitude,
      longitude: DEFAULT_ORBIT.longitude,
      distance: this.homeDistance,
    });
  }

  zoom(delta: number): void {
    void this.readOrbit().then((orbit) => {
      const distance = Math.min(
        this.homeDistance + 3.2,
        Math.max(this.homeDistance - 2, orbit.distance + delta),
      );
      this.writeOrbit({ ...orbit, distance });
    });
  }

  getScene(): CubeScene | null {
    return this.scene;
  }

  async initScene(): Promise<void> {
    let schedule = () => {};
    const puzzleObject = await this.player.experimentalCurrentThreeJSPuzzleObject(() => {
      schedule();
    });
    const deadline = performance.now() + 4000;
    let canvas: HTMLCanvasElement | undefined;
    let vantage: Vantage | undefined;
    while (performance.now() < deadline) {
      const found = firstOrNull(await this.player.experimentalCurrentVantages());
      if (found) {
        vantage = found;
        canvas = (await this.player.experimentalCurrentCanvases())[0];
        if (canvas) {
          break;
        }
      }
      await new Promise((resolve) => {
        requestAnimationFrame(() => resolve(undefined));
      });
    }
    if (!canvas || !vantage) {
      throw new Error("No cube canvas");
    }
    schedule = () => vantage.scheduleRender();
    const camera = await vantage.camera();
    this.scene = { canvas, camera, puzzleObject };
  }

  orbitBy(dLat: number, dLon: number): void {
    void this.readOrbit().then((orbit) => {
      const latitude = Math.max(-89, Math.min(89, orbit.latitude + dLat));
      this.writeOrbit({
        latitude,
        longitude: orbit.longitude + dLon,
        distance: orbit.distance,
      });
      this.cameraMoved = true;
      void this.emitIfSettled();
    });
  }

  celebrateSpin(): void {
    if (this.reducedMotion) {
      return;
    }
    const started = performance.now();
    void this.readOrbit().then((orbit) => {
      const from = orbit.longitude;
      const step = (now: number) => {
        if (this.disposed) {
          return;
        }
        const t = Math.min(1, (now - started) / 900);
        const eased = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
        this.writeOrbit({
          latitude: orbit.latitude,
          longitude: from + 360 * eased,
          distance: orbit.distance,
        });
        if (t < 1) {
          this.spinFrame = requestAnimationFrame(step);
        }
      };
      this.spinFrame = requestAnimationFrame(step);
    });
  }

  setMask(mask: StickeringMask | null): void {
    this.player.experimentalStickeringMaskOrbits = (mask ?? regularMask(this.puzzle)) as never;
    void applyPalette(this.player).catch(() => undefined);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    cancelAnimationFrame(this.spinFrame);
    this.player.experimentalModel.currentPattern.removeFreshListener(this.onPattern);
    this.player.experimentalModel.currentMoveInfo.removeFreshListener(this.onMoves);
    this.player.experimentalModel.twistySceneModel.orbitCoordinates.removeFreshListener(
      this.onOrbit,
    );
    this.player.remove();
  }

  private readOrbit(): Promise<Orbit> {
    return this.player.experimentalModel.twistySceneModel.orbitCoordinates.get();
  }

  private writeOrbit(orbit: Orbit): void {
    this.player.experimentalModel.twistySceneModel.orbitCoordinatesRequest.set(orbit);
  }

  private async emitIfSettled(generation = this.generation): Promise<void> {
    if (this.disposed) {
      return;
    }
    const [moveInfo, pattern] = await Promise.all([
      this.player.experimentalModel.currentMoveInfo.get(),
      this.player.experimentalModel.currentPattern.get(),
    ]);
    if (this.disposed || generation !== this.generation) {
      return;
    }
    if (moveInfo.currentMoves.length > 0) {
      return;
    }
    const history = [...this.moveLog];
    this.onSettled({
      pattern,
      history,
      cameraMoved: this.cameraMoved,
      undoCount: this.undoCount,
      lastMoveAt: this.lastMoveAt,
    });
  }
}

export async function createCubeAdapter(
  host: HTMLElement,
  options: CubeAdapterOptions,
): Promise<CubeAdapter> {
  const { TwistyPlayer } = await import("cubing/twisty");
  const adapter = new CubeAdapter(host, options, TwistyPlayer);
  if (options.setupAlg !== undefined) {
    await adapter.setSetup(options.setupAlg);
  }
  void adapter.initScene().catch((error: unknown) => {
    if (import.meta.env.DEV) {
      console.warn("Cube swipes unavailable", error);
    }
  });
  void applyPalette(adapter.player).catch((error: unknown) => {
    if (import.meta.env.DEV) {
      console.warn("Sticker colors unchanged", error);
    }
  });
  return adapter;
}

function firstOrNull<T>(items: Iterable<T>): T | null {
  for (const item of items) {
    return item;
  }
  return null;
}
