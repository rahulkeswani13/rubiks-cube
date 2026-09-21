import { useEffect, useRef } from "react";
import { TwistyPlayer } from "cubing/twisty";

type DemoCubeProps = {
  setup: string;
  alg: string;
  replayKey: number;
  reducedMotion: boolean;
};

export function DemoCube({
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
      puzzle: "2x2x2",
      experimentalSetupAlg: setup,
      alg,
      controlPanel: "none",
      background: "none",
      hintFacelets: "none",
      viewerLink: "none",
      experimentalDragInput: "none",
      cameraDistance: 7,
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
  }, [setup, alg, replayKey, reducedMotion]);

  return <div className="demo-host" ref={hostRef} />;
}
