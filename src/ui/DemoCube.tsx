import { useEffect, useRef } from "react";
import { TwistyPlayer } from "cubing/twisty";
import type { CubePuzzleId } from "../cube/size";

type DemoCubeProps = {
  puzzle: CubePuzzleId;
  setup: string;
  alg: string;
  replayKey: number;
  reducedMotion: boolean;
};

export function DemoCube({
  puzzle,
  setup,
  alg,
  replayKey,
  reducedMotion,
}: DemoCubeProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !alg) {
      return;
    }
    const player = new TwistyPlayer({
      puzzle,
      experimentalSetupAlg: setup,
      alg,
      controlPanel: "none",
      background: "none",
      hintFacelets: "none",
      viewerLink: "none",
      experimentalDragInput: "none",
      cameraDistance: puzzle === "3x3x3" ? 5.6 : 7,
      tempoScale: reducedMotion ? 8 : 1,
    });
    player.setAttribute("aria-hidden", "true");
    host.replaceChildren(player);
    if (reducedMotion) {
      player.jumpToEnd();
    } else {
      player.play();
    }
    return () => {
      player.remove();
    };
  }, [puzzle, setup, alg, replayKey, reducedMotion]);

  return <div className="demo-host" ref={hostRef} />;
}
