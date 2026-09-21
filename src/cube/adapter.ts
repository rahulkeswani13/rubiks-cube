import type { KPattern } from "cubing/kpuzzle";
import { TwistyPlayer } from "cubing/twisty";

const DEFAULT_ORBIT = {
  latitude: 32,
  longitude: 28,
  distance: 6.2,
};

export type SettledCube = {
  pattern: KPattern;
  history: string[];
  cameraMoved: boolean;
  undoCount: number;
};

export type CubeAdapterOptions = {
  onSettled: (state: SettledCube) => void;
  reducedMotion: boolean;
};

/**
 * Owns the learner TwistyPlayer. All experimental cubing.js listeners
 * stay in this file so a package upgrade has one place to re-verify.
 */
export class CubeAdapter {
  readonly player: TwistyPlayer;
  private readonly host: HTMLElement;
  private readonly onSettled: (state: SettledCube) => void;
  private reducedMotion: boolean;
  private cameraMoved = false;
  private undoCount = 0;
  private moveLog: string[] = [];
  private disposed = false;
  private pointerStart: { x: number; y: number } | null = null;
  private readonly onPattern: (pattern: KPattern) => void;
  private readonly onOrbit: (orbit: {
    latitude: number;
    longitude: number;
    distance: number;
  }) => void;
  private readonly onMoves: (info: { currentMoves: unknown[] }) => void;
  private readonly onPointerDown: (event: PointerEvent) => void;
  private readonly onPointerMove: (event: PointerEvent) => void;

  constructor(host: HTMLElement, options: CubeAdapterOptions) {
    this.host = host;
    this.onSettled = options.onSettled;
    this.reducedMotion = options.reducedMotion;
    this.player = new TwistyPlayer({
      puzzle: "2x2x2",
      controlPanel: "none",
      background: "none",
      hintFacelets: "none",
      viewerLink: "none",
      cameraLatitude: DEFAULT_ORBIT.latitude,
      cameraLongitude: DEFAULT_ORBIT.longitude,
      cameraDistance: DEFAULT_ORBIT.distance,
      experimentalDragInput: "none",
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
    this.onPointerDown = (event: PointerEvent) => {
      this.pointerStart = { x: event.clientX, y: event.clientY };
    };
    this.onPointerMove = (event: PointerEvent) => {
      if (!this.pointerStart || event.buttons === 0) {
        return;
      }
      const dx = event.clientX - this.pointerStart.x;
      const dy = event.clientY - this.pointerStart.y;
      if (dx * dx + dy * dy > 256) {
        this.cameraMoved = true;
        void this.emitIfSettled();
      }
    };

    this.player.experimentalModel.currentPattern.addFreshListener(this.onPattern);
    this.player.experimentalModel.currentMoveInfo.addFreshListener(this.onMoves);
    this.player.experimentalModel.twistySceneModel.orbitCoordinates.addFreshListener(
      this.onOrbit,
    );
    this.host.addEventListener("pointerdown", this.onPointerDown, true);
    this.host.addEventListener("pointermove", this.onPointerMove, true);
  }

  setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
    this.player.tempoScale = value ? 8 : 1;
  }

  async setSetup(setupAlg: string): Promise<void> {
    this.player.experimentalSetupAlg = setupAlg;
    this.player.alg = "";
    this.cameraMoved = false;
    this.undoCount = 0;
    this.moveLog = [];
    this.resetView();
    await this.emitIfSettled();
  }

  applyMove(move: string): void {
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

  resetToSetup(): void {
    this.moveLog = [];
    this.player.alg = "";
    if (this.reducedMotion) {
      this.player.jumpToEnd();
    }
  }

  resetView(): void {
    this.player.experimentalModel.twistySceneModel.orbitCoordinatesRequest.set({
      ...DEFAULT_ORBIT,
    });
  }

  zoom(delta: number): void {
    void this.player.experimentalModel.twistySceneModel.orbitCoordinates
      .get()
      .then((orbit) => {
        const distance = Math.min(10, Math.max(4.2, orbit.distance + delta));
        this.player.experimentalModel.twistySceneModel.orbitCoordinatesRequest.set(
          {
            latitude: orbit.latitude,
            longitude: orbit.longitude,
            distance,
          },
        );
      });
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.player.experimentalModel.currentPattern.removeFreshListener(
      this.onPattern,
    );
    this.player.experimentalModel.currentMoveInfo.removeFreshListener(
      this.onMoves,
    );
    this.player.experimentalModel.twistySceneModel.orbitCoordinates.removeFreshListener(
      this.onOrbit,
    );
    this.host.removeEventListener("pointerdown", this.onPointerDown, true);
    this.host.removeEventListener("pointermove", this.onPointerMove, true);
    this.player.remove();
  }

  private async emitIfSettled(): Promise<void> {
    if (this.disposed) {
      return;
    }
    const [moveInfo, pattern] = await Promise.all([
      this.player.experimentalModel.currentMoveInfo.get(),
      this.player.experimentalModel.currentPattern.get(),
    ]);
    if (this.disposed) {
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
    });
  }
}
