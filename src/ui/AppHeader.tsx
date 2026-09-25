import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { APP_NAME } from "../brand";
import { findLesson } from "../courses";
import { loadProgress } from "../engine/progress";
import { navigate } from "../app/router";
import { toggleTheme, useTheme } from "../app/theme";
import { PUZZLE_SIZES, saveSize, sizeLabel, type PuzzleSize } from "../cube/size";

type Section = "learn" | "solve";

export function AppHeader({
  section,
  size,
  graduated = false,
}: {
  section: Section;
  size: PuzzleSize;
  graduated?: boolean;
}) {
  const theme = useTheme();
  const sizeButtonRef = useRef<Record<PuzzleSize, HTMLButtonElement | null>>({
    "2x2": null,
    "3x3": null,
  });
  const [narrow, setNarrow] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches,
  );
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const sync = () => setNarrow(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  function chooseSize(next: PuzzleSize) {
    if (next === size) {
      return;
    }
    saveSize(next);
    setMenuOpen(false);
    if (section === "solve") {
      navigate(`/solve/${next}`);
      return;
    }
    const lesson = findLesson(next, loadProgress(next).lastLessonId);
    navigate(`/learn/${next}/${lesson.id}`);
  }

  function onSizeKey(event: KeyboardEvent<HTMLButtonElement>, option: PuzzleSize) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const next: PuzzleSize = option === "2x2" ? "3x3" : "2x2";
    chooseSize(next);
    sizeButtonRef.current[next]?.focus();
  }

  function openSection(next: Section) {
    if (next === section) {
      return;
    }
    if (next === "solve") {
      navigate(`/solve/${size}`);
      return;
    }
    const lesson = findLesson(size, loadProgress(size).lastLessonId);
    navigate(`/learn/${size}/${lesson.id}`);
  }

  const themeLabel = theme === "dark" ? "Light table" : "Dark table";

  return (
    <header className="mast">
      <h1 className="wordmark" tabIndex={-1}>
        {APP_NAME}
        {graduated ? <span className="graduated-badge">Graduated</span> : null}
      </h1>
      <nav className="section-tabs" aria-label="Section">
        <button
          className={section === "learn" ? "section-tab is-current" : "section-tab"}
          type="button"
          aria-current={section === "learn" ? "page" : undefined}
          onClick={() => openSection("learn")}
        >
          Learn
        </button>
        <button
          className={section === "solve" ? "section-tab is-current" : "section-tab"}
          type="button"
          aria-current={section === "solve" ? "page" : undefined}
          onClick={() => openSection("solve")}
        >
          Solve
        </button>
      </nav>
      <div className="mast-end">
        {narrow ? (
          <button
            className="more-button"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="size-theme"
            onClick={() => setMenuOpen((open) => !open)}
          >
            More
          </button>
        ) : null}
        <div className={menuOpen ? "mast-tools is-open" : "mast-tools"} hidden={narrow && !menuOpen} id="size-theme">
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
          <button
            type="button"
            onClick={() => {
              toggleTheme();
              setMenuOpen(false);
            }}
            aria-pressed={theme === "light"}
          >
            {themeLabel}
          </button>
        </div>
      </div>
    </header>
  );
}
