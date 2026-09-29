import { lazy, Suspense, useEffect, useRef } from "react";
import { APP_NAME, SITE_URL, TAGLINE } from "../brand";
import { useCube } from "../cube/useCube";
import { findLesson } from "../courses";
import { loadProgress } from "../engine/progress";
import { focusHeading, LAST_ROUTE_KEY, navigate } from "../app/router";
import { saveSize, type PuzzleSize } from "../cube/size";

const MatWell = lazy(() => import("../ui/MatWell").then((module) => ({ default: module.MatWell })));

const ogMode = new URLSearchParams(window.location.search).get("og") === "1";

export function Welcome() {
  const hostRef = useRef<HTMLDivElement>(null);
  const cube = useCube(hostRef, "3x3", { setupAlg: "" });

  useEffect(() => {
    if (ogMode) {
      return;
    }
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

  if (ogMode) {
    return (
      <div className="og-frame" data-og-ready={cube.ready ? "true" : "false"}>
        <div className="og-cube">
          <Suspense fallback={<div className="mat-well" />}>
            <MatWell
              hostRef={hostRef}
              ready={cube.ready}
              webgl={cube.webgl}
              flags={cube.flags}
              lastMove={cube.history.at(-1) ?? ""}
            />
          </Suspense>
        </div>
        <div className="og-copy">
          <p className="wordmark">{APP_NAME}</p>
          <h1>{TAGLINE}</h1>
          {SITE_URL ? <p className="og-url">{SITE_URL}</p> : null}
        </div>
      </div>
    );
  }

  return (
    <main className="page welcome-page">
      <div className="mat welcome-mat">
        <Suspense fallback={<div className="mat-well" />}>
          <MatWell
            hostRef={hostRef}
            ready={cube.ready}
            webgl={cube.webgl}
            flags={cube.flags}
            lastMove={cube.history.at(-1) ?? ""}
          />
        </Suspense>
        <section className="card welcome-card">
          <h1 tabIndex={-1}>{TAGLINE}</h1>
          <p>Every step checks your virtual cube. No video to pause.</p>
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
          <p className="welcome-foot">Free. No account. Progress stays in your browser.</p>
        </section>
      </div>
    </main>
  );
}
