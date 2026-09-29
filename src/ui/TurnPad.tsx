import { useEffect, useState } from "react";
import { amountLabel, FACE_LABELS, FACE_TURNS, type MoveAmount } from "../cube/moves";
import { announceTurn } from "../cube/keyboard";

const PAD_KEY = "cube-pad-collapsed-v1";

type TurnPadProps = {
  disabled?: boolean;
  onMove: (move: string) => void;
  rotations?: boolean;
};

export function TurnPad({ disabled, onMove, rotations = false }: TurnPadProps) {
  const [collapsed, setCollapsed] = useState(readCollapsed);

  useEffect(() => {
    document.documentElement.dataset.pad = collapsed ? "collapsed" : "open";
  }, [collapsed]);

  useEffect(() => {
    document.documentElement.dataset.rotations = rotations ? "on" : "off";
  }, [rotations]);

  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(PAD_KEY, next ? "1" : "0");
    } catch {
      // The pad still collapses for this visit when storage is blocked.
    }
  }

  function press(move: string) {
    announceTurn(move);
    onMove(move);
  }

  return (
    <div className={collapsed ? "turn-pad is-collapsed" : "turn-pad"}>
      <div className="turn-pad-tools">
        <button
          className="turn-pad-grip"
          type="button"
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Show turn pad" : "Hide turn pad"}
          onClick={toggle}
        >
          Turns
        </button>
        <button
          className="turn-pad-help"
          type="button"
          popoverTarget="notation-help"
          aria-label="How turns are written"
        >
          ?
        </button>
      </div>
      <div className="turn-pad-faces" role="group" aria-label="Face turns">
        {FACE_TURNS.map((face) => {
          const meta = FACE_LABELS[face];
          return (
            <div
              className={`turn-face turn-${face.toLowerCase()}`}
              key={face}
            >
              <span className="sr-only">{meta.title}</span>
              {(["", "'", "2"] as const).map((amount) => (
                <PadButton
                  key={amount}
                  amount={amount}
                  disabled={disabled}
                  face={face}
                  onPress={press}
                />
              ))}
            </div>
          );
        })}
      </div>
      {rotations ? (
        <div className="cube-rotation-controls" role="group" aria-label="Whole-cube rotations">
          <button disabled={disabled} type="button" onClick={() => press("y")}>
            Rotate cube left
          </button>
          <button disabled={disabled} type="button" onClick={() => press("y'")}>
            Rotate cube right
          </button>
          <button disabled={disabled} type="button" onClick={() => press("x2")}>
            Flip cube
          </button>
        </div>
      ) : null}
      <div className="move-key" id="notation-help" popover="auto">
        <NotationHelp />
      </div>
    </div>
  );
}

function PadButton({
  face,
  amount,
  disabled,
  onPress,
}: {
  face: (typeof FACE_TURNS)[number];
  amount: MoveAmount;
  disabled?: boolean;
  onPress: (move: string) => void;
}) {
  const meta = FACE_LABELS[face];
  const move = `${face}${amount}`;
  return (
    <button
      className={amount === "2" ? "turn-btn turn-half" : "turn-btn"}
      disabled={disabled}
      type="button"
      aria-label={`${meta.title} ${amountLabel(amount)}`}
      onClick={() => onPress(move)}
    >
      <span aria-hidden="true">{move}</span>
    </button>
  );
}

export function NotationHelp() {
  return (
    <>
      <h3>How turns are written</h3>
      <p>
        A quarter turn rotates one face 90°. Clockwise is the direction a clock hand moves when
        you look straight at that face.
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
        The letter is the face. Bottom is D, front is F, back is B, right is R, and left is L. '
        and 2 mean the same thing on every letter.
      </p>
    </>
  );
}

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(PAD_KEY) === "1";
  } catch {
    return false;
  }
}
