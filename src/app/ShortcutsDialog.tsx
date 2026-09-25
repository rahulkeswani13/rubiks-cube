import { useEffect, useRef } from "react";
import { NotationHelp } from "../ui/TurnPad";
import { subscribeShortcuts } from "./shortcuts";

export function ShortcutsDialog() {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    return subscribeShortcuts((open) => {
      const dialog = ref.current;
      if (!dialog) {
        return;
      }
      if (open && !dialog.open) {
        dialog.showModal();
      }
      if (!open && dialog.open) {
        dialog.close();
      }
    });
  }, []);

  return (
    <dialog aria-label="Shortcuts" ref={ref}>
      <h2>Shortcuts</h2>
      <dl className="shortcut-list">
        <div>
          <dt>U D L R F B</dt>
          <dd>Turn that face clockwise. Shift turns the other way.</dd>
        </div>
        <div>
          <dt>M E S</dt>
          <dd>Turn a middle slice on the 3×3.</dd>
        </div>
        <div>
          <dt>Z</dt>
          <dd>Undo. Command or Ctrl Z does the same.</dd>
        </div>
        <div>
          <dt>Arrows</dt>
          <dd>Orbit the cube.</dd>
        </div>
        <div>
          <dt>?</dt>
          <dd>Open this list.</dd>
        </div>
        <div>
          <dt>Esc</dt>
          <dd>Close it.</dd>
        </div>
        <div>
          <dt>Space</dt>
          <dd>New case while learning, or a new scramble when a solve is idle or finished.</dd>
        </div>
      </dl>
      <p>There is no half-turn key. Half turns are on the wide turn pad.</p>
      <NotationHelp />
    </dialog>
  );
}
