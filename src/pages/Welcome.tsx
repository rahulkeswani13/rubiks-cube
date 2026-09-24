import { useEffect, useRef } from "react";
import { APP_NAME, TAGLINE } from "../brand";
import { useCube } from "../cube/useCube";
import { findLesson } from "../courses";
import { loadProgress } from "../engine/progress";
import { focusHeading, LAST_ROUTE_KEY, navigate } from "../app/router";
import { saveSize, type PuzzleSize } from "../cube/size";

export function Welcome() {
  const hostRef = useRef<HTMLDivElement>(null);
  useCube(hostRef, "3x3", { setupAlg: "" });

  useEffect(() => {
    const stored = localStorage.getItem(LAST_ROUTE_KEY);
    if (stored && stored !== "/") {
      navigate(stored, { replace: true });
      return;
    }
    focusHeading();
  }, []);

  function openLearn(size: PuzzleSize) {
    const lesson = findLesson(size, loadProgress(size).lastLessonId);
    saveSize(size);
    navigate(`/learn/${size}/${lesson.id}`);
  }

  return (
    <div className="page">
      <div className="mat">
        <div className="mat-well" ref={hostRef} />
      </div>
      <section className="card">
        <p className="card-kicker">{APP_NAME}</p>
        <h1 tabIndex={-1}>{TAGLINE}</h1>
        <p>Every step checks your real cube. No video to pause.</p>
        <div className="attempt-row">
          <button className="primary" type="button" onClick={() => openLearn("3x3")}>
            Learn the 3×3
          </button>
          <button type="button" onClick={() => openLearn("2x2")}>
            Start with a 2×2 (quicker)
          </button>
          <button type="button" onClick={() => navigate("/solve/3x3")}>
            I can solve: time me
          </button>
        </div>
        <p>Free. No account. Progress stays in your browser.</p>
      </section>
    </div>
  );
}
