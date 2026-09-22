import { amountLabel, FACE_LABELS, FACE_TURNS, MOVE_AMOUNTS, moveString } from "../cube/moves";

type TurnTrayProps = {
  disabled?: boolean;
  onMove: (move: string) => void;
};

export function TurnTray({ disabled, onMove }: TurnTrayProps) {
  return (
    <div className="turn-block">
      <div className="turn-tray" role="group" aria-label="Face turns">
        {FACE_TURNS.map((face) => {
          const meta = FACE_LABELS[face];
          return (
            <div
              className={`turn-face turn-${face.toLowerCase()}`}
              key={face}
              style={{ ["--chip" as string]: meta.color }}
            >
              <span className="turn-face-name">
                {meta.title}
                <span className="sr-only"> ({meta.colorName})</span>
              </span>
              {MOVE_AMOUNTS.map((amount) => {
                const move = moveString(face, amount);
                return (
                  <button
                    className="turn-btn"
                    disabled={disabled}
                    key={move}
                    onClick={() => onMove(move)}
                    type="button"
                    aria-label={`${meta.title} ${meta.colorName} ${amountLabel(amount)}`}
                  >
                    <span aria-hidden="true">{move}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
      <section className="move-key">
        <h3>How a turn is written</h3>
        <p>
          A quarter turn rotates one face 90°. Clockwise is the direction a
          clock hand moves when you look straight at that face.
        </p>
        <dl>
          <div>
            <dt>U</dt>
            <dd>Top, one quarter turn clockwise.</dd>
          </div>
          <div>
            <dt>U'</dt>
            <dd>Top, one quarter turn the other way.</dd>
          </div>
          <div>
            <dt>U2</dt>
            <dd>Top, a half turn. That is two quarter turns.</dd>
          </div>
        </dl>
        <p>
          The letter is the face. Bottom is D, front is F, back is B, right is
          R, and left is L. ' and 2 mean the same thing on every letter.
        </p>
      </section>
    </div>
  );
}
