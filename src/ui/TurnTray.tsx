import { amountLabel, FACE_LABELS, FACE_TURNS, MOVE_AMOUNTS, moveString } from "../cube/moves";

type TurnTrayProps = {
  disabled?: boolean;
  onMove: (move: string) => void;
};

export function TurnTray({ disabled, onMove }: TurnTrayProps) {
  return (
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
  );
}
