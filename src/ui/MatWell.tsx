import { useState, type ReactNode, type RefObject } from "react";
import type { PhaseFlags } from "../engine/predicates";
import type { ProgressCount } from "../engine/counts";

type MatTools = {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onUndo: () => void;
  onRestart: () => void;
};

type MatWellProps = {
  hostRef: RefObject<HTMLDivElement | null>;
  ready: boolean;
  webgl: boolean;
  tools?: MatTools | null;
  slip?: { label: string; text: string } | null;
  count?: ProgressCount | null;
  dipNote?: boolean;
  highlight?: boolean;
  onHighlight?: (on: boolean) => void;
  sequence?: ReactNode;
  flags?: PhaseFlags | null;
  lastMove?: string;
};

export function MatWell({
  hostRef,
  ready,
  webgl,
  tools,
  slip,
  count,
  dipNote = false,
  highlight,
  onHighlight,
  sequence,
  flags = null,
  lastMove = "",
}: MatWellProps) {
  const [localHighlight, setLocalHighlight] = useState(false);
  const highlightOn = highlight ?? localHighlight;

  function toggleHighlight() {
    const next = !highlightOn;
    if (onHighlight) {
      onHighlight(next);
      return;
    }
    setLocalHighlight(next);
  }

  return (
    <div
      className="mat-well"
      ref={hostRef}
      data-cube-mat=""
      data-ready={ready ? "true" : "false"}
      data-flags={flags ? JSON.stringify(flags) : undefined}
      data-last-move={lastMove}
      data-highlight={highlightOn ? "on" : "off"}
    >
      {webgl && !ready ? <CubePoster /> : null}
      {!webgl ? (
        <p className="webgl-note">Your browser can&apos;t draw the 3D cube. Try another browser.</p>
      ) : null}
      {tools ? (
        <div className="hud">
          <div className="hud-top">
            <div className="pips" aria-label={count ? `${count.label}, ${count.done} of ${count.total}` : "Progress"}>
              {count ? (
                <>
                  <span className="pip-row">
                    {Array.from({ length: count.total }, (_, index) => (
                      <span className={index < count.done ? "pip is-filled" : "pip"} key={index} />
                    ))}
                  </span>
                  <span className="pip-label">{count.label}</span>
                  <span className="sr-only">
                    {count.done} of {count.total}
                  </span>
                  {count.note ? <span className="pip-note">{count.note}</span> : null}
                  {dipNote ? (
                    <span className="pip-note">Counts dip in the middle of a sequence. That's normal.</span>
                  ) : null}
                </>
              ) : (
                <span className="sr-only">No progress marks yet.</span>
              )}
            </div>
            <div className="toolbar" role="group" aria-label="Cube tools">
              <ToolButton label="zoom in" onClick={tools.onZoomIn}>
                <ZoomIcon plus />
              </ToolButton>
              <ToolButton label="zoom out" onClick={tools.onZoomOut}>
                <ZoomIcon />
              </ToolButton>
              <ToolButton label="reset view" onClick={tools.onResetView}>
                <ResetIcon />
              </ToolButton>
              <ToolButton label="highlight toggle" pressed={highlightOn} onClick={toggleHighlight}>
                <HighlightIcon />
              </ToolButton>
              <ToolButton label="undo" onClick={tools.onUndo}>
                <UndoIcon />
              </ToolButton>
              <ToolButton label="restart" onClick={tools.onRestart}>
                <RestartIcon />
              </ToolButton>
            </div>
          </div>
          {slip ? (
            <p className="look-slip" aria-live="polite">
              <span className="look-slip-label">{slip.label}</span>
              <span>{slip.text}</span>
            </p>
          ) : (
            sequence
          )}
        </div>
      ) : null}
    </div>
  );
}

function ToolButton({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      className={pressed ? "tool is-pressed" : "tool"}
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {children}
      <span className="tool-label">{label}</span>
    </button>
  );
}

function CubePoster() {
  return (
    <div className="poster" aria-hidden="true">
      <svg className="poster-cube" viewBox="0 0 120 132">
        <polygon points="60,8 110,34 60,60 10,34" fill="var(--face-white)" />
        <polygon points="10,34 60,60 60,112 10,86" fill="var(--face-orange)" />
        <polygon points="60,60 110,34 110,86 60,112" fill="var(--face-green)" />
        <path d="M60 8 L110 34 L110 86 L60 112 L10 86 L10 34 Z M60 8 L60 60 L10 34 M60 60 L110 34 M60 60 L60 112" fill="none" stroke="#1A1814" strokeWidth="2" />
      </svg>
    </div>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18">
      {children}
    </svg>
  );
}

function ZoomIcon({ plus = false }: { plus?: boolean }) {
  return (
    <Icon>
      <circle cx="10.5" cy="10.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <path d="M14.5 14.5 L19 19" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <path d={plus ? "M10.5 8.2v4.6M8.2 10.5h4.6" : "M8.2 10.5h4.6"} fill="none" stroke="currentColor" strokeWidth="1.75" />
    </Icon>
  );
}

function ResetIcon() {
  return (
    <Icon>
      <path d="M5 9V5h4M19 15v4h-4M19 5l-5.5 5.5M5 19l5.5-5.5" fill="none" stroke="currentColor" strokeWidth="1.75" />
    </Icon>
  );
}

function HighlightIcon() {
  return (
    <Icon>
      <path d="M12 3.5l2.2 6.3L20.5 12l-6.3 2.2L12 20.5l-2.2-6.3L3.5 12l6.3-2.2z" fill="none" stroke="currentColor" strokeWidth="1.75" />
    </Icon>
  );
}

function UndoIcon() {
  return (
    <Icon>
      <path d="M8 8H4v4" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <path d="M4.5 8.5A7.5 7.5 0 1 1 6 17" fill="none" stroke="currentColor" strokeWidth="1.75" />
    </Icon>
  );
}

function RestartIcon() {
  return (
    <Icon>
      <path d="M19 8v5h-5" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <path d="M18 12.5A6.5 6.5 0 1 1 15.5 7" fill="none" stroke="currentColor" strokeWidth="1.75" />
    </Icon>
  );
}
