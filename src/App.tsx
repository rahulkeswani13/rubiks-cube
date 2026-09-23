import type { KPattern } from "cubing/kpuzzle";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { CubeAdapter } from "./cube/adapter";
import { legalScramble } from "./cube/scramble";
import {
  loadSize,
  PUZZLE_SIZES,
  puzzleId,
  saveSize,
  sizeLabel,
  type PuzzleSize,
} from "./cube/size";
import { courseFor, findLesson } from "./courses";
import {
  disturbanceMessage,
  evaluatePhases,
  type PhaseFlags,
  type PreservePhase,
} from "./engine/predicates";
import { loadProgress, markComplete, saveProgress, type Progress } from "./engine/progress";
import { demoMatchesCurrent, hasTopInverse, hasTopQuarter, lookSlip } from "./lessons";
import { DemoCube } from "./ui/DemoCube";
import { TurnTray } from "./ui/TurnTray";

const emptyFlags: PhaseFlags = {
  solved: false,
  whiteFace: false,
  whiteEdgesUp: false,
  whiteCross: false,
  whiteLayer: false,
  middleLayer: false,
  yellowCross: false,
  yellowEdges: false,
  yellowPlaced: false,
  yellowTwistedOnly: false,
};

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const adapterRef = useRef<CubeAdapter | null>(null);
  const patternRef = useRef<KPattern | null>(null);
  const achieved = useRef<Partial<Record<PreservePhase, boolean>>>({});
  const sizeButtonRef = useRef<Record<PuzzleSize, HTMLButtonElement | null>>({
    "2x2": null,
    "3x3": null,
  });
  const currentTabRef = useRef<HTMLButtonElement | null>(null);

  const [size, setSize] = useState(loadSize);
  const [progress, setProgress] = useState<Progress>(() => loadProgress(size));
  const [lessonId, setLessonId] = useState(() => findLesson(size, progress.lastLessonId).id);
  const [flags, setFlags] = useState<PhaseFlags>(emptyFlags);
  const [history, setHistory] = useState<string[]>([]);
  const [cameraMoved, setCameraMoved] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const [meetLatch, setMeetLatch] = useState({
    camera: false,
    quarter: false,
    inverse: false,
    undo: false,
  });
  const [hintTier, setHintTier] = useState<0 | 1 | 2 | 3>(0);
  const [demoOk, setDemoOk] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [attemptOpen, setAttemptOpen] = useState(false);
  const [scramble, setScramble] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [cubeReady, setCubeReady] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    document.documentElement.dataset.theme === "light" ? "light" : "dark",
  );

  const course = courseFor(size);
  const lesson = findLesson(size, lessonId);
  const lessonRef = useRef(lesson);
  lessonRef.current = lesson;

  const ctx = useMemo(
    () => ({
      flags,
      history,
      cameraMoved: cameraMoved || meetLatch.camera,
      quarterDone: meetLatch.quarter || hasTopQuarter(history),
      inverseDone: meetLatch.inverse || hasTopInverse(history),
      undoCount: Math.max(undoCount, meetLatch.undo ? 1 : 0),
      attemptOpen,
    }),
    [flags, history, cameraMoved, undoCount, attemptOpen, meetLatch],
  );

  useEffect(() => {
    setMeetLatch((current) => ({
      camera: current.camera || cameraMoved,
      quarter: current.quarter || hasTopQuarter(history),
      inverse: current.inverse || hasTopInverse(history),
      undo: current.undo || undoCount > 0,
    }));
  }, [cameraMoved, history, undoCount]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    document.title = `${sizeLabel(size)} beginner course`;
  }, [size]);

  useEffect(() => {
    currentTabRef.current?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [lessonId, size]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const sync = () => {
      const stored = localStorage.getItem("pocket-cube-theme");
      if (stored === "light" || stored === "dark") {
        return;
      }
      setTheme(media.matches ? "light" : "dark");
    };
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  function toggleTheme() {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      localStorage.setItem("pocket-cube-theme", next);
      return next;
    });
  }

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      const value = media.matches;
      setReducedMotion(value);
      adapterRef.current?.setReducedMotion(value);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }
    const adapter = new CubeAdapter(host, {
      puzzle: puzzleId(size),
      reducedMotion: prefersReducedMotion(),
      onSettled: (state) => {
        patternRef.current = state.pattern;
        setFlags(evaluatePhases(state.pattern));
        setHistory(state.history);
        setCameraMoved(state.cameraMoved);
        setUndoCount(state.undoCount);
        setCubeReady(true);
      },
    });
    adapterRef.current = adapter;
    void adapter.setSetup(lessonRef.current.setupAlg);
    return () => {
      adapter.dispose();
      adapterRef.current = null;
    };
  }, [size]);

  useEffect(() => {
    saveProgress(size, { ...progress, lastLessonId: lessonId });
  }, [progress, lessonId, size]);

  useEffect(() => {
    if (lesson.independent) {
      return;
    }
    achieved.current = {};
    setAttemptOpen(false);
    setHintTier(0);
    setNote(null);
  }, [lesson]);

  useEffect(() => {
    const phases = lesson.preserve ?? [];
    for (const phase of phases) {
      if (flags[phase]) {
        achieved.current[phase] = true;
      }
    }
    if (lesson.independent) {
      return;
    }
    let nextNote: string | null = null;
    for (const phase of phases) {
      const message = disturbanceMessage(phase, flags, achieved.current[phase] === true);
      if (message) {
        nextNote = message;
        break;
      }
    }
    setNote(nextNote);
  }, [flags, lesson]);

  useEffect(() => {
    if (!cubeReady || !lesson.complete(ctx)) {
      return;
    }
    if (lesson.independent && !attemptOpen) {
      return;
    }
    if (progress.completedIds.includes(lesson.id)) {
      return;
    }
    setProgress((current) => {
      const next = markComplete(current, lesson.id);
      saveProgress(size, next);
      return next;
    });
  }, [cubeReady, ctx, lesson, attemptOpen, progress.completedIds, size]);

  useEffect(() => {
    const pattern = patternRef.current;
    if (!pattern || hintTier < 3) {
      return;
    }
    setDemoOk(demoMatchesCurrent(pattern, lesson.hints.demo));
  }, [hintTier, lesson, flags, history]);

  function resetPracticeState() {
    achieved.current = {};
    setCubeReady(false);
    setFlags(emptyFlags);
    setHintTier(0);
    setNote(null);
    setCameraMoved(false);
    setUndoCount(0);
    setHistory([]);
    setMeetLatch({ camera: false, quarter: false, inverse: false, undo: false });
    setAttemptOpen(false);
    setDemoOk(false);
  }

  function openLesson(id: string) {
    const next = findLesson(size, id);
    resetPracticeState();
    setLessonId(next.id);
    if (!next.independent) {
      void adapterRef.current?.setSetup(next.setupAlg);
    }
  }

  function chooseSize(next: PuzzleSize) {
    if (next === size) {
      return;
    }
    const saved = loadProgress(next);
    const nextLesson = findLesson(next, saved.lastLessonId);
    saveSize(next);
    resetPracticeState();
    setScramble("");
    setSize(next);
    setProgress(saved);
    setLessonId(nextLesson.id);
  }

  function onSizeKey(event: KeyboardEvent<HTMLButtonElement>, option: PuzzleSize) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
      return;
    }
    event.preventDefault();
    const next: PuzzleSize = option === "2x2" ? "3x3" : "2x2";
    chooseSize(next);
    sizeButtonRef.current[next]?.focus();
  }

  async function startAttempt() {
    setCubeReady(false);
    setFlags(emptyFlags);
    const nextScramble = await legalScramble(size);
    setScramble(nextScramble);
    setHintTier(0);
    setNote(null);
    achieved.current = {};
    await adapterRef.current?.setSetup(nextScramble);
    setAttemptOpen(true);
  }

  function endAttempt() {
    setAttemptOpen(false);
    setHintTier(0);
    setNote(
      "Attempt ended. Lesson help is back. That does not count as an unaided solve.",
    );
  }

  const hideHelp = Boolean(lesson.independent && attemptOpen);
  const slip = hideHelp ? null : lookSlip(lesson, ctx);
  const done = progress.completedIds.includes(lesson.id);
  const activePuzzle = puzzleId(size);

  return (
    <div className="page">
      <header className="mast">
        <div>
          <p className="eyebrow">Cube workbench</p>
          <h1>{sizeLabel(size)} beginner course</h1>
        </div>
        <div className="mast-side">
          <div className="size-toggle" role="radiogroup" aria-label="Cube size">
            {PUZZLE_SIZES.map((option) => {
              const selected = option === size;
              return (
                <button
                  key={option}
                  ref={(node) => {
                    sizeButtonRef.current[option] = node;
                  }}
                  className={selected ? "size-option is-current" : "size-option"}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => chooseSize(option)}
                  onKeyDown={(event) => onSizeKey(event, option)}
                >
                  {sizeLabel(option)}
                </button>
              );
            })}
          </div>
          <p className="mast-stage">
            {done ? <span className="mast-mark" aria-hidden="true" /> : null}
            Lesson {lesson.order} of {course.length}
            {done ? <span className="sr-only">, complete</span> : null}
          </p>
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

      <nav className="lesson-nav" aria-label="Lessons">
        {course.map((item) => {
          const selected = item.id === lesson.id;
          const complete = progress.completedIds.includes(item.id);
          return (
            <button
              className={selected ? "lesson-tab is-current" : "lesson-tab"}
              key={item.id}
              ref={selected ? currentTabRef : undefined}
              onClick={() => openLesson(item.id)}
              type="button"
              aria-current={selected ? "page" : undefined}
            >
              <span className={complete ? "lesson-tab-order is-complete" : "lesson-tab-order"}>
                {item.order}
                {complete ? <span className="sr-only">, complete</span> : null}
              </span>
              <span>{item.title}</span>
            </button>
          );
        })}
      </nav>

      <main className="workbench">
        <section className="stage" aria-label="Virtual cube">
          <div className="mat">
            <div className="mat-well" ref={hostRef} />
            {slip ? (
              <p className="look-slip" aria-live="polite">
                <span className="look-slip-label">{slip.label}</span>
                <span>{slip.text}</span>
              </p>
            ) : null}
          </div>
          <div className="stage-tools">
            <div className="view-tools" role="group" aria-label="View">
              <button type="button" onClick={() => adapterRef.current?.zoom(-0.7)}>
                Zoom in
              </button>
              <button type="button" onClick={() => adapterRef.current?.zoom(0.7)}>
                Zoom out
              </button>
              <button type="button" onClick={() => adapterRef.current?.resetView()}>
                Reset view
              </button>
            </div>
            <div className="edit-tools" role="group" aria-label="Cube edits">
              <button type="button" onClick={() => adapterRef.current?.undo()}>
                Undo
              </button>
              <button
                type="button"
                onClick={() => adapterRef.current?.resetToSetup()}
              >
                Restart cube
              </button>
            </div>
          </div>
        </section>

        <section className="card" aria-live="polite">
          <p className="card-kicker">{lesson.stage}</p>
          <h2>{lesson.title}</h2>
          <p className="objective">
            <strong>Now: </strong>
            {lesson.objective(ctx)}
          </p>
          <p className="instruction">{lesson.instruction(ctx)}</p>
          {note ? <p className="note">{note}</p> : null}
          {done && !lesson.independent ? (
            <p className="complete-flag">This lesson is marked complete. Browse any lesson; exploratory turns are still allowed.</p>
          ) : null}
          {done && lesson.independent ? (
            <p className="complete-flag">You solved a scramble without lesson hints. That is the course goal.</p>
          ) : null}

          {lesson.independent ? (
            <div className="attempt-row">
              {!attemptOpen ? (
                <button className="primary" type="button" onClick={() => void startAttempt()}>
                  Start attempt
                </button>
              ) : (
                <button type="button" onClick={endAttempt}>
                  End attempt
                </button>
              )}
              {scramble && attemptOpen ? (
                <p className="scramble">Scramble {scramble}</p>
              ) : null}
            </div>
          ) : null}

          {!hideHelp ? (
            <div className="hints">
              <p className="hints-label">Hints stay off until you ask.</p>
              <div className="hint-buttons">
                <button type="button" onClick={() => setHintTier(1)}>
                  1 · Concept
                </button>
                <button type="button" onClick={() => setHintTier(2)}>
                  2 · Target
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHintTier(3);
                    setReplayKey((value) => value + 1);
                  }}
                >
                  3 · Example
                </button>
              </div>
              {hintTier >= 1 ? <p>{lesson.hints.concept}</p> : null}
              {hintTier >= 2 ? <p>{lesson.hints.target}</p> : null}
              {hintTier >= 3 ? (
                demoOk && lesson.hints.demo.alg ? (
                  <div className="demo-block">
                    <p>{lesson.hints.demo.caption}</p>
                    <DemoCube
                      puzzle={activePuzzle}
                      alg={lesson.hints.demo.alg}
                      reducedMotion={reducedMotion}
                      replayKey={replayKey}
                      setup={lesson.hints.demo.setup}
                    />
                    <button
                      type="button"
                      onClick={() => setReplayKey((value) => value + 1)}
                    >
                      Replay example
                    </button>
                  </div>
                ) : (
                  <p className="note">
                    This example starts from a different case than your cube. Undo toward the lesson checkpoint or restart the cube, then ask for the example again. It is not the exact next move from here.
                  </p>
                )
              ) : null}
            </div>
          ) : null}
        </section>
        <TurnTray onMove={(move) => adapterRef.current?.applyMove(move)} />
      </main>
    </div>
  );
}
