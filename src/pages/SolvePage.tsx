import { lazy, Suspense, useEffect, useReducer, useRef, useState } from "react";
import { focusHeading } from "../app/router";
import { useCubeKeyboard } from "../cube/keyboard";
import { legalScramble, prefetchScramble } from "../cube/scramble";
import { saveSize, sizeLabel, type PuzzleSize } from "../cube/size";
import { useCube } from "../cube/useCube";
import { useGestures } from "../cube/useGestures";
import { elapsedMs, initialTimer, reduceTimer, resultMs, timerFace } from "../solve/timer";
import {
  addSolve,
  ao5,
  best,
  clearSolves,
  deleteSolve,
  effectiveMs,
  formatStat,
  formatSolveTime,
  loadSolves,
  setPenalty,
  type SolveRecord,
} from "../solve/stats";
import { AppHeader } from "../ui/AppHeader";
import { TurnPad } from "../ui/TurnPad";
import { ShareButton } from "../share/ShareButton";
import { siteUrl, solveShareText } from "../share/share";

const MatWell = lazy(() => import("../ui/MatWell").then((module) => ({ default: module.MatWell })));

export function SolvePage({ size }: { size: PuzzleSize }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const clearRef = useRef<HTMLDialogElement>(null);
  const cube = useCube(hostRef, size, {
    setupAlg: "",
    onSettled: (settled) => {
      dispatch({
        type: "SETTLED",
        solved: settled.pattern.experimentalIsSolved({
          ignorePuzzleOrientation: true,
          ignoreCenterOrientation: true,
        }),
        lastMoveAt: settled.lastMoveAt,
      });
    },
  });
  const [timer, dispatch] = useReducer(reduceTimer, size, (puzzleSize) => ({
    ...initialTimer(),
    scramble: legalScramble(puzzleSize),
  }));
  const [inspection, setInspection] = useState(false);
  const [now, setNow] = useState(0);
  const [solves, setSolves] = useState<SolveRecord[]>(() => loadSolves(size));
  const [sheetOpen, setSheetOpen] = useState(false);
  const [bestStamp, setBestStamp] = useState(false);
  const savedStop = useRef<number | null>(null);
  const scrambleSeeded = useRef(true);
  const setupApplied = useRef("");
  const historyRef = useRef(cube.history);
  historyRef.current = cube.history;

  useEffect(() => {
    focusHeading();
    saveSize(size);
    prefetchScramble();
    setSolves(loadSolves(size));
    setupApplied.current = "";
    dispatch({ type: "NEW" });
    setSheetOpen(false);
    setBestStamp(false);
  }, [size]);

  useEffect(() => {
    if (scrambleSeeded.current) {
      scrambleSeeded.current = false;
      return;
    }
    dispatch({ type: "SCRAMBLED", scramble: legalScramble(size) });
  }, [size]);

  useEffect(() => {
    if (!cube.ready || !timer.scramble || setupApplied.current === timer.scramble) {
      return;
    }
    setupApplied.current = timer.scramble;
    void cube.api.setSetup(timer.scramble);
  }, [cube.api, cube.ready, timer.scramble]);

  useEffect(() => {
    if (timer.status !== "running" && timer.status !== "inspecting") {
      return;
    }
    const id = window.setInterval(() => {
      const time = performance.now();
      setNow(time);
      dispatch({ type: "TICK", now: time });
    }, 50);
    return () => window.clearInterval(id);
  }, [timer.status]);

  useEffect(() => {
    if (timer.status !== "solved" && timer.status !== "dnf") {
      savedStop.current = null;
      return;
    }
    if (timer.stoppedAt == null || savedStop.current === timer.stoppedAt) {
      return;
    }
    savedStop.current = timer.stoppedAt;
    const record: SolveRecord = {
      ms: timer.startedAt == null ? 0 : elapsedMs(timer, timer.stoppedAt),
      moves: historyRef.current.length,
      penalty: timer.penalty,
      at: Date.now(),
      scramble: timer.scramble,
    };
    const previous = best(loadSolves(size));
    const time = effectiveMs(record);
    const isBest = time !== "DNF" && (previous == null || time < previous);
    setSolves(addSolve(size, record));
    setSheetOpen(true);
    setBestStamp(isBest);
    if (isBest) {
      cube.api.celebrateSpin();
    }
  }, [cube.api, size, timer]);

  function turn(move: string) {
    if (!cube.ready) {
      return;
    }
    const time = performance.now();
    setNow(time);
    dispatch({ type: "MOVE", now: time });
    cube.api.applyMove(move);
  }

  async function nextScramble() {
    const next = await legalScramble(size);
    dispatch({ type: "SCRAMBLED", scramble: next });
    if (inspection) {
      dispatch({ type: "START_INSPECTION", now: performance.now() });
    }
    setSheetOpen(false);
    setBestStamp(false);
    await cube.api.setSetup(next);
  }

  function toggleInspection() {
    const next = !inspection;
    setInspection(next);
    if (next && timer.status === "idle" && timer.scramble) {
      dispatch({ type: "START_INSPECTION", now: performance.now() });
      return;
    }
    if (!next && timer.status === "inspecting") {
      dispatch({ type: "NEW" });
    }
  }

  useGestures(hostRef, size, cube.api, turn);
  useCubeKeyboard(size, {
    onMove: turn,
    onUndo: () => cube.api.undo(),
    onOrbit: (dLat, dLon) => cube.api.orbitBy(dLat, dLon),
    onSpace: () => void nextScramble(),
  });

  const face = timerFace(timer, now);
  const recent = solves.slice(0, 12);

  return (
    <main className="page solve-page">
      <AppHeader section="solve" size={size} />
      <div className="cockpit">
        <section className="stage solve-stage" aria-label="Virtual cube">
          <div className="solve-readout">
            <p className="solve-timer">{face}</p>
            <p className="solve-meta">
              {cube.history.length} {cube.history.length === 1 ? "move" : "moves"}
            </p>
            {timer.scramble ? <p className="solve-scramble">{timer.scramble}</p> : null}
          </div>
          <div className="mat">
            <Suspense fallback={<div className="mat-well" />}>
            <MatWell
              hostRef={hostRef}
              ready={cube.ready}
              webgl={cube.webgl}
              flags={cube.flags}
              lastMove={cube.history.at(-1) ?? ""}
              tools={{
                onZoomIn: () => cube.api.zoom(-0.7),
                onZoomOut: () => cube.api.zoom(0.7),
                onResetView: () => cube.api.resetView(),
                onUndo: () => cube.api.undo(),
                onRestart: () => cube.api.restart(),
              }}
            />
            </Suspense>
          </div>
        </section>
      </div>
      <aside className="lesson-card">
        <h2>Solve the {sizeLabel(size)}</h2>
        {bestStamp ? <p className="done-stamp is-fresh">BEST</p> : null}
        <div className="attempt-row">
          <button className="primary" type="button" onClick={() => void nextScramble()}>
            New scramble
          </button>
          {timer.status === "running" ? (
            <button type="button" onClick={() => dispatch({ type: "GIVE_UP", now: performance.now() })}>
              Give up
            </button>
          ) : null}
          <button type="button" aria-pressed={inspection} onClick={toggleInspection}>
            Inspection
          </button>
        </div>
        <div className="solve-stats">
          <p>
            Best <strong>{formatStat(best(solves))}</strong>
          </p>
          <p>
            ao5 <strong>{formatStat(ao5(solves))}</strong>
          </p>
        </div>
        {recent.length > 0 ? (
          <ol className="solve-list">
            {recent.map((record, index) => {
              const time = effectiveMs(record);
              return (
                <li key={`${record.at}-${index}`}>
                  <span>{time === "DNF" ? "DNF" : formatSolveTime(time)}</span>
                  <button
                    type="button"
                    aria-pressed={record.penalty === 2000}
                    onClick={() => setSolves(setPenalty(size, index, 2000))}
                  >
                    +2
                  </button>
                  <button
                    type="button"
                    aria-pressed={record.penalty === "DNF"}
                    onClick={() => setSolves(setPenalty(size, index, "DNF"))}
                  >
                    DNF
                  </button>
                  <button type="button" onClick={() => setSolves(deleteSolve(size, index))}>
                    Delete
                  </button>
                </li>
              );
            })}
          </ol>
        ) : null}
        {solves.length > 0 ? (
          <button type="button" onClick={() => clearRef.current?.showModal()}>
            Clear all
          </button>
        ) : null}
      </aside>
      <div className="pad-slot">
        <TurnPad onMove={turn} />
      </div>
      {sheetOpen ? (
        <section className="result-sheet is-fresh" role="dialog" aria-label="Solve result">
          {bestStamp ? <p className="done-stamp">BEST</p> : null}
          <h2>{timer.penalty === "DNF" ? "DNF" : timerFace(timer, timer.stoppedAt ?? now)}</h2>
          <p>
            {cube.history.length} {cube.history.length === 1 ? "move" : "moves"}
          </p>
          <div className="attempt-row">
            <ShareButton
              label="Share"
              text={() =>
                solveShareText(
                  sizeLabel(size),
                  timer.penalty === "DNF" ? "DNF" : formatSolveTime(resultMs(timer, timer.stoppedAt ?? now)),
                  cube.history.length,
                )
              }
              card={() => {
                const average = ao5(solves);
                const fastest = best(solves);
                return {
                  kind: "solve",
                  sizeLabel: sizeLabel(size),
                  time: timer.penalty === "DNF" ? "DNF" : formatSolveTime(resultMs(timer, timer.stoppedAt ?? now)),
                  moves: cube.history.length,
                  best: fastest == null ? undefined : formatSolveTime(fastest),
                  ao5: average == null ? undefined : average === "DNF" ? "DNF" : formatSolveTime(average),
                  date: new Date().toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  }),
                  url: siteUrl(),
                };
              }}
            />
            <button className="primary" type="button" onClick={() => void nextScramble()}>
              New scramble
            </button>
            <button type="button" onClick={() => setSheetOpen(false)}>
              Close
            </button>
          </div>
        </section>
      ) : null}
      <dialog ref={clearRef}>
        <h2>Delete every saved {sizeLabel(size)} solve?</h2>
        <p>This only clears solves stored in this browser.</p>
        <div className="attempt-row">
          <button
            className="primary"
            type="button"
            onClick={() => {
              clearSolves(size);
              setSolves([]);
              clearRef.current?.close();
            }}
          >
            Delete
          </button>
          <button type="button" onClick={() => clearRef.current?.close()}>
            Cancel
          </button>
        </div>
      </dialog>
    </main>
  );
}
