import type { KPattern } from "cubing/kpuzzle";
import { useEffect, useMemo, useRef, useState } from "react";
import { CubeAdapter } from "./cube/adapter";
import { legal2x2Scramble } from "./cube/scramble";
import {
  disturbanceMessage,
  evaluatePhases,
  type PhaseFlags,
} from "./engine/predicates";
import { loadProgress, markComplete, saveProgress, type Progress } from "./engine/progress";
import {
  demoMatchesCurrent,
  hasInverse,
  hasQuarter,
  LESSONS,
  lessonById,
  type LessonId,
} from "./lessons";
import { DemoCube } from "./ui/DemoCube";
import { TurnTray } from "./ui/TurnTray";

const emptyFlags: PhaseFlags = {
  solved: false,
  whiteFace: false,
  whiteLayer: false,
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
  const hadWhite = useRef(false);
  const hadYellow = useRef(false);

  const [progress, setProgress] = useState<Progress>(() =>
    typeof localStorage === "undefined"
      ? { completedIds: [], lastLessonId: "meet" }
      : loadProgress(),
  );
  const [lessonId, setLessonId] = useState<LessonId>(
    () => (lessonById(progress.lastLessonId)?.id ?? "meet") as LessonId,
  );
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

  const lesson = lessonById(lessonId) ?? LESSONS[0];
  const ctx = useMemo(
    () => ({
      flags,
      history,
      cameraMoved: cameraMoved || meetLatch.camera,
      quarterDone: meetLatch.quarter || hasQuarter(history),
      inverseDone: meetLatch.inverse || hasInverse(history),
      undoCount: Math.max(undoCount, meetLatch.undo ? 1 : 0),
      attemptOpen,
    }),
    [flags, history, cameraMoved, undoCount, attemptOpen, meetLatch],
  );

  useEffect(() => {
    setMeetLatch((current) => ({
      camera: current.camera || cameraMoved,
      quarter: current.quarter || hasQuarter(history),
      inverse: current.inverse || hasInverse(history),
      undo: current.undo || undoCount > 0,
    }));
  }, [cameraMoved, history, undoCount]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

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
      reducedMotion: prefersReducedMotion(),
      onSettled: (state) => {
        patternRef.current = state.pattern;
        const nextFlags = evaluatePhases(state.pattern);
        setFlags(nextFlags);
        setHistory(state.history);
        setCameraMoved(state.cameraMoved);
        setUndoCount(state.undoCount);
        setCubeReady(true);
      },
    });
    adapterRef.current = adapter;
    void adapter.setSetup(lesson.setupAlg);
    return () => {
      adapter.dispose();
      adapterRef.current = null;
    };
    // Mount once. Later lesson changes call setSetup from openLesson.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    saveProgress({ ...progress, lastLessonId: lessonId });
  }, [progress, lessonId]);

  useEffect(() => {
    if (lesson.independent) {
      return;
    }
    hadWhite.current = false;
    hadYellow.current = false;
    setAttemptOpen(false);
    setHintTier(0);
    setNote(null);
  }, [lesson]);

  useEffect(() => {
    if (flags.whiteLayer) {
      hadWhite.current = true;
    }
    if (flags.yellowPlaced) {
      hadYellow.current = true;
    }
    if (lesson.keepWhite) {
      setNote(
        disturbanceMessage("whiteLayer", flags, hadWhite.current),
      );
    } else if (lesson.keepYellowPlaced) {
      setNote(
        disturbanceMessage("yellowPlaced", flags, hadYellow.current) ??
          disturbanceMessage("whiteLayer", flags, hadWhite.current),
      );
    } else if (lesson.id === "white-layer" && hadWhite.current && !flags.whiteLayer) {
      setNote(disturbanceMessage("whiteLayer", flags, true));
    } else if (!(lesson.independent && attemptOpen)) {
      setNote(null);
    }
  }, [flags, lesson, attemptOpen]);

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
      saveProgress(next);
      return next;
    });
  }, [cubeReady, ctx, lesson, attemptOpen, progress.completedIds]);

  useEffect(() => {
    const pattern = patternRef.current;
    if (!pattern || hintTier < 3) {
      return;
    }
    void demoMatchesCurrent(pattern, lesson.hints.demo).then(setDemoOk);
  }, [hintTier, lesson, flags, history]);

  async function openLesson(id: LessonId) {
    const next = lessonById(id) ?? LESSONS[0];
    setCubeReady(false);
    setFlags(emptyFlags);
    setLessonId(id);
    setHintTier(0);
    setNote(null);
    setCameraMoved(false);
    setUndoCount(0);
    setHistory([]);
    setMeetLatch({ camera: false, quarter: false, inverse: false, undo: false });
    setAttemptOpen(false);
    if (!next.independent) {
      void adapterRef.current?.setSetup(next.setupAlg);
    }
  }

  async function startAttempt() {
    setCubeReady(false);
    setFlags(emptyFlags);
    const nextScramble = await legal2x2Scramble();
    setScramble(nextScramble);
    setHintTier(0);
    setNote(null);
    hadWhite.current = false;
    hadYellow.current = false;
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
  const done = progress.completedIds.includes(lesson.id);

  return (
    <div className="page">
      <header className="mast">
        <div>
          <p className="eyebrow">Pocket cube workbench</p>
          <h1>2×2 beginner course</h1>
        </div>
        <div className="mast-side">
          <p className="mast-stage">
            {done ? <span className="mast-mark" aria-hidden="true" /> : null}
            Lesson {lesson.order} of {LESSONS.length}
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
        {LESSONS.map((item) => {
          const selected = item.id === lesson.id;
          const complete = progress.completedIds.includes(item.id);
          return (
            <button
              className={selected ? "lesson-tab is-current" : "lesson-tab"}
              key={item.id}
              onClick={() => void openLesson(item.id)}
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
          {lesson.predict && !hideHelp ? (
            <p className="predict">{lesson.predict}</p>
          ) : null}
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
