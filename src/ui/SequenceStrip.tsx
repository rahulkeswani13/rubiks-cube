import { useState } from "react";
import type { LessonSequence } from "../lessons";
import { matchProgress } from "../engine/sequence";

export function SequenceStrip({
  sequences,
  history,
}: {
  sequences: LessonSequence[];
  history: string[];
}) {
  const [index, setIndex] = useState(0);
  const sequence = sequences[index] ?? sequences[0];
  if (!sequence) {
    return null;
  }
  const progress = matchProgress(history, sequence.moves);

  return (
    <div className="sequence" aria-label="Move sequence">
      {sequences.length > 1 ? (
        <div className="sequence-switch" role="group" aria-label="Sequence">
          {sequences.map((item, itemIndex) => (
            <button
              className={itemIndex === index ? "sequence-choice is-current" : "sequence-choice"}
              key={item.label}
              type="button"
              aria-pressed={itemIndex === index}
              onClick={() => setIndex(itemIndex)}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : (
        <span className="sequence-name">{sequence.label}</span>
      )}
      <ol className="sequence-moves" tabIndex={0} aria-label="Moves in this sequence">
        {sequence.moves.map((move, moveIndex) => {
          const state = moveIndex < progress.matched ? "is-done" : moveIndex === progress.matched ? "is-next" : "";
          return (
            <li className={state} key={`${move}-${moveIndex}`}>
              {move}
            </li>
          );
        })}
      </ol>
      {progress.reps > 1 ? <span className="sequence-reps">x{progress.reps}</span> : null}
    </div>
  );
}
