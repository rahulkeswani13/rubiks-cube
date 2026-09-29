import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useCube } from "../cube/useCube";
import { legalScramble, prefetchScramble } from "../cube/scramble";
import { buildMask } from "../cube/masks";
import { ShareButton } from "../share/ShareButton";
import { graduationShareText, siteUrl } from "../share/share";
import { puzzleId, sizeLabel, type PuzzleSize } from "../cube/size";
import { courseFor, findLesson } from "../courses";
import { countFor } from "../engine/counts";
import { evaluatePhases } from "../engine/predicates";
import { loadProgress } from "../engine/progress";
import { demoMatchesCurrent, lookSlip } from "../lessons";
import { lessonContext, type SolveMode } from "../learn/lessonReducer";
import { SOLVE_REFERENCE } from "../learn/solveReference";
import { useLessonSession } from "../learn/useLessonSession";
import { focusHeading, navigate } from "../app/router";
import { useCubeKeyboard } from "../cube/keyboard";
import { useGestures } from "../cube/useGestures";
import { AppHeader } from "../ui/AppHeader";
import { SequenceStrip } from "../ui/SequenceStrip";
import { TurnPad } from "../ui/TurnPad";
import { YellowCrossPatterns } from "../ui/YellowCrossPatterns";

const MatWell = lazy(() => import("../ui/MatWell").then((module) => ({ default: module.MatWell })));
const DemoCube = lazy(() => import("../ui/DemoCube").then((module) => ({ default: module.DemoCube })));

const FOCUS_KEY = "cube-focus-v1";

function resolveLesson(size: PuzzleSize, lessonId: string | null): string {
  const course = courseFor(size);
  if (lessonId && course.some((lesson) => lesson.id === lessonId)) {
    return lessonId;
  }
  const stored = loadProgress(size).lastLessonId;
  if (course.some((lesson) => lesson.id === stored)) {
    return stored;
  }
  return course[0].id;
}

export function LearnPage({ size, lessonId: routeLessonId }: { size: PuzzleSize; lessonId: string | null }) {
  const lessonId = resolveLesson(size, routeLessonId);
  const hostRef = useRef<HTMLDivElement>(null);
  const currentTabRef = useRef<HTMLButtonElement | null>(null);
  const caseSeed = useRef(0);
  const { state, dispatch } = useLessonSession(size, lessonId);
  const lesson = findLesson(size, state.lessonId);
  const cube = useCube(hostRef, size, {
    setupAlg: lesson.setupAlg,
    onSettled: (settled) => {
      dispatch({
        type: "SETTLED",
        size,
        flags: evaluatePhases(settled.pattern),
        history: settled.history,
        cameraMoved: settled.cameraMoved,
        undoCount: settled.undoCount,
        ready: true,
      });
    },
  });
  const [replayKey, setReplayKey] = useState(0);
  const [demoOk, setDemoOk] = useState(false);
  const [scramble, setScramble] = useState("");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [focusOn, setFocusOn] = useState(loadFocus);
  const celebrated = useRef(false);
  const course = courseFor(size);
  const ctx = lessonContext(state);

  useEffect(() => {
    if (lesson.independent) {
      prefetchScramble();
    }
  }, [lesson.independent]);

  useEffect(() => {
    focusHeading();
  }, [size, lessonId]);

  useEffect(() => {
    const target = `/learn/${size}/${lessonId}`;
    if (window.location.pathname !== target) {
      navigate(target, { replace: true });
      return;
    }
    dispatch({ type: "OPEN_LESSON", lessonId, progress: loadProgress(size) });
    caseSeed.current = 0;
    const next = findLesson(size, lessonId);
    if (!next.independent) {
      void cube.api.setSetup(next.setupAlg);
    }
    setScramble("");
  }, [cube.api, dispatch, lessonId, size]);

  useEffect(() => {
    currentTabRef.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [state.lessonId, size]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReducedMotion(media.matches);
      cube.api.setReducedMotion(media.matches);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [cube.api]);

  useEffect(() => {
    if (!cube.pattern || state.hintTier < 3) {
      return;
    }
    const pattern = cube.pattern;
    let cancel = false;
    void demoMatchesCurrent(pattern, lesson.hints.demo).then((matches) => {
      if (!cancel) {
        setDemoOk(matches);
      }
    });
    return () => {
      cancel = true;
    };
  }, [cube.pattern, lesson, state.hintTier]);

  useEffect(() => {
    cube.api.setMask(focusOn && state.solveMode === "idle" && lesson.focus ? buildMask(lesson.focus) : null);
  }, [cube.api, cube.ready, focusOn, lesson.focus, state.solveMode]);

  useEffect(() => {
    const region = document.getElementById("live-region");
    if (region) {
      region.textContent = state.justCompleted ? "Lesson complete" : "";
    }
    if (state.justCompleted && lesson.independent && !celebrated.current) {
      celebrated.current = true;
      cube.api.celebrateSpin();
    }
    if (!state.justCompleted) {
      celebrated.current = false;
    }
  }, [cube.api, lesson.independent, state.justCompleted]);

  function openLesson(id: string) {
    const next = findLesson(size, id);
    if (next.id === lessonId && window.location.pathname === `/learn/${size}/${next.id}`) {
      dispatch({ type: "OPEN_LESSON", lessonId: next.id, progress: state.progress });
      if (!next.independent) {
        void cube.api.setSetup(next.setupAlg);
      }
      setScramble("");
      return;
    }
    navigate(`/learn/${size}/${next.id}`);
  }

  async function newCase() {
    if (lesson.independent) {
      void startSession(state.solveMode === "practice" ? "practice" : "independent");
      return;
    }
    if (!lesson.newCase) {
      return;
    }
    const seed = caseSeed.current + 1;
    caseSeed.current = seed;
    dispatch({ type: "NEW_CASE", seed });
    const { generateCase } = await import("../engine/cases");
    const alg = await generateCase(size, lesson.id, seed);
    await cube.api.setSetup(alg);
  }

  async function fullScramble() {
    const seed = caseSeed.current + 1;
    caseSeed.current = seed;
    dispatch({ type: "NEW_CASE", seed });
    const alg = await legalScramble(size);
    await cube.api.setSetup(alg);
  }

  async function startSession(mode: Exclude<SolveMode, "idle">) {
    dispatch({ type: "START_SESSION", mode, phase: "prepare" });
    const nextScramble = await legalScramble(size);
    setScramble(nextScramble);
    await cube.api.setSetup(nextScramble);
    dispatch({ type: "START_SESSION", mode, phase: "open" });
  }

  useGestures(hostRef, size, cube.api);
  useCubeKeyboard(size, {
    onMove: (move) => cube.api.applyMove(move),
    onUndo: () => cube.api.undo(),
    onOrbit: (dLat, dLon) => cube.api.orbitBy(dLat, dLon),
    onSpace: newCase,
  });

  const hideHelp = Boolean(lesson.independent && state.solveMode !== "idle");
  const slip = hideHelp ? null : lookSlip(lesson, ctx);
  const done = state.progress.completedIds.includes(lesson.id);
  const goal = lesson.goal(ctx);
  const steps = lesson.steps(ctx);
  const count = lesson.counter && cube.pattern ? countFor(lesson.counter, size, cube.pattern) : null;
  const nextLesson = course.find((item) => item.order === lesson.order + 1);
  const showGraduation = state.justCompleted && lesson.independent;

  return (
    <main className="page learn-page">
      <AppHeader graduated={Boolean(state.progress.graduatedAt)} section="learn" size={size} />
      <div className="cockpit">
        <nav className="lesson-strip" aria-label="Lessons">
          {course.map((item) => {
            const selected = item.id === lesson.id;
            const complete = state.progress.completedIds.includes(item.id);
            return (
              <button
                className={selected ? "chip is-current" : "chip"}
                key={item.id}
                ref={selected ? currentTabRef : undefined}
                onClick={() => openLesson(item.id)}
                type="button"
                title={item.title}
                aria-label={item.title}
                aria-current={selected ? "page" : undefined}
              >
                <span className={complete ? "chip-num is-filled" : "chip-num"}>
                  {item.order}
                  {complete ? <span className="sr-only">, complete</span> : null}
                </span>
                <span className="chip-title">{item.title}</span>
              </button>
            );
          })}
        </nav>
        <p className="goal-line">{goal}</p>
        <section className="stage" aria-label="Virtual cube">
          <div className="mat">
            <Suspense fallback={<div className="mat-well" />}>
            <MatWell
              hostRef={hostRef}
              ready={cube.ready}
              webgl={cube.webgl}
              flags={cube.flags}
              lastMove={cube.history.at(-1) ?? ""}
              slip={slip}
              count={count}
              dipNote={Boolean(lesson.sequences?.length)}
              highlight={focusOn}
              onHighlight={(on) => {
                setFocusOn(on);
                try {
                  localStorage.setItem(FOCUS_KEY, on ? "1" : "0");
                } catch {
                  // The toggle still changes for this visit when storage is blocked.
                }
              }}
              sequence={
                lesson.sequences ? (
                  <SequenceStrip history={cube.history} sequences={lesson.sequences} />
                ) : null
              }
              tools={{
                onZoomIn: () => cube.api.zoom(-0.7),
                onZoomOut: () => cube.api.zoom(0.7),
                onResetView: () => cube.api.resetView(),
                onUndo: () => cube.api.undo(),
                onRestart: () => {
                  dispatch({ type: "RESTART_SESSION" });
                  cube.api.restart();
                },
              }}
            />
            </Suspense>
          </div>
        </section>
      </div>
      <aside className="lesson-card">
        <p className="card-kicker">{lesson.stage}</p>
        <h2>{lesson.title}</h2>
        <p className="goal">{goal}</p>
        <ol className="steps">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        {size === "3x3" && lesson.id === "yellow-cross" ? <YellowCrossPatterns /> : null}
        <details className="why">
          <summary>Why this works</summary>
          <p>{lesson.why}</p>
        </details>
        <div className="attempt-row">
          {lesson.newCase ? (
            <button className="primary" type="button" onClick={() => void newCase()}>
              New case
            </button>
          ) : null}
          {lesson.id === "white-cross" ? (
            <button type="button" onClick={() => void fullScramble()}>
              Try from a full scramble
            </button>
          ) : null}
          {state.caseSeed > 0 ? <p className="case-count">Case {state.caseSeed}</p> : null}
          {lesson.independent && state.solveMode === "idle" ? (
            <>
              {size === "3x3" ? (
                <button className="primary" type="button" onClick={() => void startSession("practice")}>
                  Practice with reference
                </button>
              ) : null}
              <button className={size === "2x2" ? "primary" : undefined} type="button" onClick={() => void startSession("independent")}>
                {size === "2x2" ? "Start attempt" : "Independent attempt"}
              </button>
            </>
          ) : null}
          {lesson.independent && state.solveMode !== "idle" ? (
            <button type="button" onClick={() => dispatch({ type: "END_SESSION" })}>
              End {state.solveMode === "practice" ? "practice" : "attempt"}
            </button>
          ) : null}
        </div>
        {scramble && state.solveMode !== "idle" ? <p className="scramble">Scramble {scramble}</p> : null}
        {lesson.independent && state.solveMode === "practice" ? (
          <details className="solve-reference">
            <summary>Full-solve reference</summary>
            <p>Keep using this cube. Opening the reference does not change your scramble.</p>
            <ol>
              {SOLVE_REFERENCE.map((stage) => (
                <li key={stage.title}>
                  <h3>{stage.title}</h3>
                  <p><strong>Goal:</strong> {stage.goal}</p>
                  <p><strong>Hold:</strong> {stage.hold}</p>
                  <p><strong>Moves:</strong> {stage.moves}</p>
                  <p><strong>Stop when:</strong> {stage.stop}</p>
                </li>
              ))}
            </ol>
            <p>If a piece is in the wrong slot, use that stage’s sequence to move it out, then line it up again. Finish an entire algorithm before judging the cube; the last corner step temporarily disrupts solved pieces.</p>
          </details>
        ) : null}
        {state.practiceCompleted ? <p className="note" role="status">Practice solve complete. Try another scramble or start an independent attempt when you are ready.</p> : null}
        {state.note ? <p className="note">{state.note}</p> : null}
        {done && !lesson.independent ? (
          <p className={state.justCompleted && !reducedMotion ? "done-stamp is-fresh" : "done-stamp"}>DONE</p>
        ) : null}
        {done && nextLesson && !lesson.independent ? (
          <button className="primary" type="button" onClick={() => openLesson(nextLesson.id)}>
            Next: {nextLesson.title}
          </button>
        ) : null}
        {!hideHelp ? (
          <div className="hints">
            <p className="hints-label">Hints stay off until you ask.</p>
            <div className="hint-buttons">
              <button type="button" onClick={() => dispatch({ type: "SHOW_HINT", tier: 1 })}>
                1 · Concept
              </button>
              <button type="button" onClick={() => dispatch({ type: "SHOW_HINT", tier: 2 })}>
                2 · Target
              </button>
              <button
                type="button"
                onClick={() => {
                  dispatch({ type: "SHOW_HINT", tier: 3 });
                  setReplayKey((value) => value + 1);
                }}
              >
                3 · Example
              </button>
            </div>
            {state.hintTier >= 1 ? (
              <p className="hint-copy">
                <span className="tier-label">Concept</span>
                {lesson.hints.concept}
              </p>
            ) : null}
            {state.hintTier >= 2 ? (
              <p className="hint-copy">
                <span className="tier-label">Target</span>
                {lesson.hints.target}
              </p>
            ) : null}
            {state.hintTier >= 3 && lesson.hints.demo.alg ? (
              <div className="demo-block">
                <p className="hint-copy">
                  <span className="tier-label">Example</span>
                  {demoOk ? "This matches your cube: these are your next moves" : "Sample case, not your cube"}
                </p>
                <p>{lesson.hints.demo.caption}</p>
                <Suspense fallback={null}>
                  <DemoCube
                    puzzle={puzzleId(size)}
                    alg={lesson.hints.demo.alg}
                    reducedMotion={reducedMotion}
                    replayKey={replayKey}
                    setup={lesson.hints.demo.setup}
                  />
                </Suspense>
                <button type="button" onClick={() => setReplayKey((value) => value + 1)}>
                  Replay example
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </aside>
      <div className="pad-slot">
        <TurnPad onMove={(move) => cube.api.applyMove(move)} rotations={size === "3x3"} />
      </div>
      {showGraduation ? (
        <section className={reducedMotion ? "result-sheet" : "result-sheet is-fresh"} role="dialog" aria-label="Solved">
          <h2>You solved a {sizeLabel(size)} on your own</h2>
          <p>{cube.history.length} moves</p>
          <div className="attempt-row">
            <ShareButton
              label="Share"
              text={() => graduationShareText(sizeLabel(size))}
              card={() => ({
                kind: "graduation",
                sizeLabel: sizeLabel(size),
                moves: cube.history.length,
                url: siteUrl(),
              })}
            />
            <button type="button" onClick={() => navigate(`/solve/${size}`)}>
              Try Solve mode
            </button>
            <button type="button" onClick={() => dispatch({ type: "DISMISS_COMPLETE" })}>
              Close
            </button>
          </div>
        </section>
      ) : null}
    </main>
  );
}

function loadFocus(): boolean {
  try {
    return localStorage.getItem(FOCUS_KEY) !== "0";
  } catch {
    return true;
  }
}
