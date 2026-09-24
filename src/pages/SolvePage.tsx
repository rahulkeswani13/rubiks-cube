import { useEffect, useRef, useState } from "react";
import { APP_NAME } from "../brand";
import { focusHeading, navigate } from "../app/router";
import { toggleTheme, useTheme } from "../app/theme";
import { useCube } from "../cube/useCube";
import { legalScramble } from "../cube/scramble";
import { findLesson } from "../courses";
import { loadProgress } from "../engine/progress";
import { saveSize, sizeLabel, type PuzzleSize } from "../cube/size";
import { TurnTray } from "../ui/TurnTray";

export function SolvePage({ size }: { size: PuzzleSize }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const cube = useCube(hostRef, size, { setupAlg: "" });
  const theme = useTheme();
  const [scramble, setScramble] = useState("");

  useEffect(() => {
    focusHeading();
    saveSize(size);
  }, [size]);

  async function nextScramble() {
    const next = await legalScramble(size);
    setScramble(next);
    await cube.api.setSetup(next);
  }

  function backToLessons() {
    const lesson = findLesson(size, loadProgress(size).lastLessonId);
    navigate(`/learn/${size}/${lesson.id}`);
  }

  return (
    <div className="page">
      <header className="mast">
        <div>
          <p className="eyebrow">{APP_NAME}</p>
          <h1 tabIndex={-1}>Solve the {sizeLabel(size)}</h1>
        </div>
        <div className="mast-side">
          <button type="button" onClick={backToLessons}>
            Lessons
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={theme === "light"}
            aria-label={theme === "dark" ? "Switch to light table" : "Switch to dark table"}
          >
            {theme === "dark" ? "Light" : "Dark"}
          </button>
        </div>
      </header>
      <main className="workbench">
        <section className="stage" aria-label="Virtual cube">
          <div className="mat">
            <div className="mat-well" ref={hostRef} />
          </div>
          <div className="stage-tools">
            <button className="primary" type="button" onClick={() => void nextScramble()}>
              New scramble
            </button>
            <button type="button" onClick={() => cube.api.undo()}>
              Undo
            </button>
            <button type="button" onClick={() => cube.api.resetView()}>
              Reset view
            </button>
          </div>
          {scramble ? <p className="scramble">Scramble {scramble}</p> : null}
        </section>
        <TurnTray onMove={(move) => cube.api.applyMove(move)} />
      </main>
    </div>
  );
}
