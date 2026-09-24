import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { APP_NAME } from "../brand";
import { useCube } from "../cube/useCube";
import { legalScramble } from "../cube/scramble";
import { PUZZLE_SIZES, puzzleId, saveSize, sizeLabel, type PuzzleSize } from "../cube/size";
import { courseFor, findLesson } from "../courses";
import { evaluatePhases } from "../engine/predicates";
import { loadProgress } from "../engine/progress";
import { demoMatchesCurrent, lookSlip } from "../lessons";
import { lessonContext } from "../learn/lessonReducer";
import { useLessonSession } from "../learn/useLessonSession";
import { focusHeading, navigate } from "../app/router";
import { toggleTheme, useTheme } from "../app/theme";
import { DemoCube } from "../ui/DemoCube";
import { TurnTray } from "../ui/TurnTray";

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
  const sizeButtonRef = useRef<Record<PuzzleSize, HTMLButtonElement | null>>({
    "2x2": null,
    "3x3": null,
  });
  const currentTabRef = useRef<HTMLButtonElement | null>(null);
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
  const theme = useTheme();
  const [replayKey, setReplayKey] = useState(0);
  const [demoOk, setDemoOk] = useState(false);
  const [scramble, setScramble] = useState("");
  const [reducedMotion, setReducedMotion] = useState(false);
  const course = courseFor(size);
  const ctx = lessonContext(state);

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
    const next = findLesson(size, lessonId);
    if (!next.independent) {
      void cube.api.setSetup(next.setupAlg);
    }
    setScramble("");
  }, [cube.api, dispatch, lessonId, size]);

  useEffect(() => {
    currentTabRef.current?.scrollIntoView({ inline: "nearest", block: "nearest" });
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
    setDemoOk(demoMatchesCurrent(cube.pattern, lesson.hints.demo));
  }, [cube.pattern, lesson, state.hintTier]);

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

  function chooseSize(next: PuzzleSize) {
    if (next === size) {
      return;
    }
    const saved = loadProgress(next);
    const nextLesson = findLesson(next, saved.lastLessonId);
    saveSize(next);
    navigate(`/learn/${next}/${nextLesson.id}`);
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
    dispatch({ type: "START_ATTEMPT", phase: "prepare" });
    const nextScramble = await legalScramble(size);
    setScramble(nextScramble);
    await cube.api.setSetup(nextScramble);
    dispatch({ type: "START_ATTEMPT", phase: "open" });
  }

  const hideHelp = Boolean(lesson.independent && state.attemptOpen);
  const slip = hideHelp ? null : lookSlip(lesson, ctx);
  const done = state.progress.completedIds.includes(lesson.id);

  return (
    <div className="page">
      <header className="mast">
        <div>
          <p className="eyebrow">{APP_NAME}</p>
          <h1 tabIndex={-1}>{sizeLabel(size)} beginner course</h1>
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
          const complete = state.progress.completedIds.includes(item.id);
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
              <button type="button" onClick={() => cube.api.zoom(-0.7)}>
                Zoom in
              </button>
              <button type="button" onClick={() => cube.api.zoom(0.7)}>
                Zoom out
              </button>
              <button type="button" onClick={() => cube.api.resetView()}>
                Reset view
              </button>
            </div>
            <div className="edit-tools" role="group" aria-label="Cube edits">
              <button type="button" onClick={() => cube.api.undo()}>
                Undo
              </button>
              <button type="button" onClick={() => cube.api.restart()}>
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
          {state.note ? <p className="note">{state.note}</p> : null}
          {done && !lesson.independent ? (
            <p className="complete-flag">This lesson is marked complete. Browse any lesson; exploratory turns are still allowed.</p>
          ) : null}
          {done && lesson.independent ? (
            <p className="complete-flag">You solved a scramble without lesson hints. That is the course goal.</p>
          ) : null}

          {lesson.independent ? (
            <div className="attempt-row">
              {!state.attemptOpen ? (
                <button className="primary" type="button" onClick={() => void startAttempt()}>
                  Start attempt
                </button>
              ) : (
                <button type="button" onClick={() => dispatch({ type: "END_ATTEMPT" })}>
                  End attempt
                </button>
              )}
              {scramble && state.attemptOpen ? <p className="scramble">Scramble {scramble}</p> : null}
            </div>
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
              {state.hintTier >= 1 ? <p>{lesson.hints.concept}</p> : null}
              {state.hintTier >= 2 ? <p>{lesson.hints.target}</p> : null}
              {state.hintTier >= 3 && lesson.hints.demo.alg ? (
                <div className="demo-block">
                  <p>
                    {demoOk
                      ? "This matches your cube: these are your next moves"
                      : "Sample case, not your cube"}
                  </p>
                  <p>{lesson.hints.demo.caption}</p>
                  <DemoCube
                    puzzle={puzzleId(size)}
                    alg={lesson.hints.demo.alg}
                    reducedMotion={reducedMotion}
                    replayKey={replayKey}
                    setup={lesson.hints.demo.setup}
                  />
                  <button type="button" onClick={() => setReplayKey((value) => value + 1)}>
                    Replay example
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
        <TurnTray onMove={(move) => cube.api.applyMove(move)} />
      </main>
    </div>
  );
}
