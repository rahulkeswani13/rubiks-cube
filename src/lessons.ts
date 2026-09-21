import type { KPattern } from "cubing/kpuzzle";
import { invertMove } from "./cube/moves";
import type { PhaseFlags } from "./engine/predicates";
import { sameCaseIgnoringOrientation } from "./engine/predicates";
import { getKPuzzle, patternFromAlg } from "./engine/puzzle";

export type LessonId =
  | "meet"
  | "white-layer"
  | "yellow-place"
  | "yellow-orient"
  | "solve";

export type DemoCase = {
  setup: string;
  alg: string;
  caption: string;
};

export type HintSet = {
  concept: string;
  target: string;
  demo: DemoCase;
};

export type LessonContext = {
  flags: PhaseFlags;
  history: string[];
  cameraMoved: boolean;
  quarterDone: boolean;
  inverseDone: boolean;
  undoCount: number;
  attemptOpen: boolean;
};

export type Lesson = {
  id: LessonId;
  order: number;
  title: string;
  stage: string;
  setupAlg: string;
  independent?: boolean;
  keepWhite?: boolean;
  keepYellowPlaced?: boolean;
  objective: (ctx: LessonContext) => string;
  instruction: (ctx: LessonContext) => string;
  predict?: string;
  complete: (ctx: LessonContext) => boolean;
  hints: HintSet;
};

export const LESSONS: Lesson[] = [
  {
    id: "meet",
    order: 1,
    title: "Meet the cube",
    stage: "Corners and turns",
    setupAlg: "",
    objective: (ctx) => {
      if (!ctx.cameraMoved) {
        return "Orbit the cube until you have seen a corner’s three colors.";
      }
      if (!ctx.quarterDone) {
        return "Turn any face a quarter turn and watch those four corners travel together.";
      }
      if (!ctx.inverseDone) {
        return "Turn that same face the other way — the inverse of the quarter turn.";
      }
      if (ctx.undoCount < 1) {
        return "Make one more turn, then undo it.";
      }
      return "You can orbit, turn, invert, and undo.";
    },
    instruction: (ctx) => {
      if (!ctx.cameraMoved) {
        return "A 2×2 is eight corners. Each corner is a unique trio of colors that never split apart. Drag on the cube (not the buttons) to walk around it. Pick one corner and name its three stickers.";
      }
      if (!ctx.quarterDone) {
        return "A quarter turn takes four corners with it. The opposite face stays put. Before you press a button: will a top-face turn move the bottom stickers? Try a quarter turn and look.";
      }
      if (!ctx.inverseDone) {
        return "The inverse is the same face, opposite direction. It puts those four corners back. Notation waits until the motion is clear: a letter is a clockwise quarter turn as you look at that face; ' is the other way.";
      }
      if (ctx.undoCount < 1) {
        return "Undo is not a new face turn — it removes your last turn, even if that turn was a half turn. Use the Undo control.";
      }
      return "U is the face currently on top, R the face on the right, F the face toward you, and so on. 2 means a half turn. Orbiting only changes your view; it does not turn the cube.";
    },
    predict:
      "Before the first quarter turn: if you turn the top, do the bottom stickers move?",
    complete: (ctx) =>
      ctx.cameraMoved &&
      ctx.quarterDone &&
      ctx.inverseDone &&
      ctx.undoCount > 0,
    hints: {
      concept:
        "You are looking at corners, not centers. Drag to change the view; the colored buttons change the cube.",
      target:
        "Find any corner and list its three colors, then use a face button, the opposite button on that same face, then Undo.",
      demo: {
        setup: "",
        alg: "U U'",
        caption:
          "A quarter turn of the top, then its inverse. The rest of the cube never left home.",
      },
    },
  },
  {
    id: "white-layer",
    order: 2,
    title: "Build the white layer",
    stage: "White face and matching sides",
    setupAlg: "R U F R2 U' F'",
    keepWhite: false,
    objective: () =>
      "Join the four white corners so white is a full face and each side of that layer is one color.",
    instruction: () =>
      "White stickers belong together. A solid white face is not enough: the two stickers on each side of that layer must be the same color, wrapping around like a belt. Place one white corner, then bring the others next to it. The four-move trigger R U R' U' lifts a white corner up from the opposite layer; repeating it walks that corner around. Stop when the corner sits beside neighbors that share its side colors.",
    predict:
      "If four white stickers already meet, can the layer still be unsolved?",
    complete: (ctx) => ctx.flags.whiteLayer,
    hints: {
      concept:
        "Judge the layer from the corners’ side colors, not from a white square facing the camera.",
      target:
        "Hold any white corner. The slot it belongs in is the one where its other two colors match the sides already built.",
      demo: {
        setup: "R'",
        alg: "R U R' U' R U R' U'",
        caption:
          "The same four moves, twice. Watch one white corner climb and travel. This is a motion, not a promise that your next turn matches it.",
      },
    },
  },
  {
    id: "yellow-place",
    order: 3,
    title: "Position the yellow corners",
    stage: "Right slots, any twist",
    setupAlg: "x2 U R U' L' U R' U' L x2",
    keepWhite: true,
    objective: () =>
      "Keep the white layer. Put each yellow corner in the slot whose two side colors match, ignoring twist.",
    instruction: () =>
      "The opposite layer holds the four corners that include yellow. Ignore which way yellow points. Ask only: do this corner’s other two colors match the white-layer sides of this slot? The cycle U R U' L' U R' U' L walks three of those corners. White should stay solved; if it does not, undo toward the checkpoint.",
    complete: (ctx) => ctx.flags.yellowPlaced,
    hints: {
      concept:
        "Place and twist are different jobs. A corner can sit in the right doorway with yellow facing the side.",
      target:
        "Match each yellow corner to the pair of side colors already set by the white layer.",
      demo: {
        setup: "x2 U R U' L' U R' U' L x2",
        alg: "U R U' L' U R' U' L",
        caption:
          "Three corners trade places. Yellow stickers may still face the sides; that is fine for this stage.",
      },
    },
  },
  {
    id: "yellow-orient",
    order: 4,
    title: "Orient the yellow corners",
    stage: "Twist until yellow faces out",
    setupAlg: "x2 R U R' U R U2 R' L' U' L U' L' U2 L x2",
    keepWhite: true,
    keepYellowPlaced: true,
    objective: () =>
      "Twist each yellow corner in its slot until the whole cube is solved, including the layer alignment.",
    instruction: () =>
      "A corner can be in the right slot with yellow pointing the wrong way. Hold an unsolved yellow corner at the top-right of the face toward you and repeat R' D' R D until that yellow sticker faces out. The white layer will look shredded in the middle of the trigger; do not judge success from an in-between turn. Then turn only the yellow layer to bring the next twisted corner into that working slot. When the last corner is oriented, line the layers up. The cube is done only when every face is a solid color, from any camera angle.",
    complete: (ctx) => ctx.flags.solved,
    hints: {
      concept:
        "You are twisting one corner in place, then turning the yellow layer to select the next corner. You are not turning the whole cube over between repeats.",
      target:
        "Working slot: the unsolved corner at the top-right of the front face. Trigger: R' D' R D.",
      demo: {
        setup: "x2 R U R' U R U2 R' L' U' L U' L' U2 L x2",
        alg: "R' D' R D R' D' R D",
        caption:
          "Two repeats of the twist trigger on the working corner. White looks wrong until the trigger finishes.",
      },
    },
  },
  {
    id: "solve",
    order: 5,
    title: "Independent solve",
    stage: "A fresh scramble, no lesson hints",
    setupAlg: "",
    independent: true,
    objective: (ctx) =>
      ctx.attemptOpen
        ? "Solve this scramble. Lesson hints and demonstrations stay hidden until you end the attempt."
        : "Start an attempt to solve a new scramble without lesson-specific help.",
    instruction: (ctx) =>
      ctx.attemptOpen
        ? "Orbit, zoom, turn, undo, and restart are still yours. The notation strip is a memory aid, not a next-move coach. You may end the attempt to return to the lessons. Ending does not count as an unaided solve."
        : "When you start, a new legal scramble is loaded and the hint panel hides. Completing the cube during an open attempt is the goal of this course.",
    complete: (ctx) => ctx.attemptOpen && ctx.flags.solved,
    hints: {
      concept:
        "Hints stay off during an attempt so the solve is yours. End the attempt if you want the lessons back.",
      target: "Solve every face. Camera angle does not matter.",
      demo: {
        setup: "",
        alg: "",
        caption: "No demonstration during an independent attempt.",
      },
    },
  },
];

export function lessonById(id: string): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.id === id);
}

export function hasQuarter(history: string[]): boolean {
  return history.some((move) => !move.endsWith("2"));
}

export function hasInverse(history: string[]): boolean {
  const seen = new Set(history);
  return history.some((move) => {
    const inverse = invertMove(move);
    return inverse !== null && inverse !== move && seen.has(inverse);
  });
}

export async function demoMatchesCurrent(
  current: KPattern,
  demo: DemoCase,
): Promise<boolean> {
  if (!demo.setup && !demo.alg) {
    return false;
  }
  const kpuzzle = await getKPuzzle();
  const target = patternFromAlg(kpuzzle, demo.setup);
  return sameCaseIgnoringOrientation(current, target);
}
