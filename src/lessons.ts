import type { KPattern } from "cubing/kpuzzle";
import type { FocusSpec } from "./cube/masks";
import { FOCUS } from "./cube/masks";
import {
  pocketOrientCase,
  pocketScramble,
  yellowPlaceCase,
} from "./engine/caseBodies";
import type { PhaseFlags, PreservePhase } from "./engine/predicates";
import { sameCaseIgnoringOrientation } from "./engine/predicates";
import type { Rng } from "./engine/rng";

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
  solveMode?: "idle" | "practice" | "independent";
};

export type Look = {
  ask: string;
  saw: string;
};

export type LookSlip = {
  label: "Look" | "You saw";
  text: string;
};

export type LessonSequence = {
  label: string;
  moves: string[];
};

export type CounterId =
  | "white-cross"
  | "white-corners"
  | "middle-layer"
  | "yellow-cross"
  | "yellow-edges"
  | "yellow-corners"
  | "yellow-orient"
  | "white-layer"
  | "yellow-place";

export type Lesson = {
  id: string;
  order: number;
  title: string;
  stage: string;
  setupAlg: string;
  independent?: boolean;
  preserve?: readonly PreservePhase[];
  goal: (ctx: LessonContext) => string;
  steps: (ctx: LessonContext) => string[];
  why: string;
  sequences?: LessonSequence[];
  focus?: FocusSpec;
  counter?: CounterId;
  newCase?: (rng: Rng) => string;
  look?: Look;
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
    goal: (ctx) => {
      if (!ctx.cameraMoved) {
        return "Orbit until you have seen one corner’s three colors.";
      }
      if (!ctx.quarterDone) {
        return "Turn the top face one quarter and watch the bottom.";
      }
      if (!ctx.inverseDone) {
        return "Turn that same face the other way.";
      }
      if (ctx.undoCount < 1) {
        return "Make one more turn, then undo it.";
      }
      return "You can orbit, turn, invert, and undo.";
    },
    steps: (ctx) => {
      if (!ctx.cameraMoved) {
        return [
          "A 2×2 is eight corners.",
          "Each corner is a unique trio of colors that never split apart.",
          "Drag the cube, not the buttons, and name one corner’s three stickers.",
        ];
      }
      if (!ctx.quarterDone) {
        return ["A quarter turn takes four corners with it.", "Turn the top and watch those corners travel."];
      }
      if (!ctx.inverseDone) {
        return [
          "The inverse is the same face, opposite direction.",
          "It puts those four corners back.",
          "A letter is a clockwise quarter turn as you look at that face.",
          "The ' mark means the other way.",
        ];
      }
      if (ctx.undoCount < 1) {
        return [
          "Undo is not a new face turn.",
          "It removes your last turn, even a half turn.",
          "Use the Undo control.",
        ];
      }
      return [
        "U is the face currently on top.",
        "R is the face on the right, and F is the face toward you.",
        "2 means a half turn.",
        "Orbiting only changes your view. It does not turn the cube.",
      ];
    },
    why: "A corner’s three colors stay together, so one turn moves four corners and the inverse puts them back.",
    look: {
      ask: "Do the bottom stickers move?",
      saw: "The bottom stickers stayed put.",
    },
    complete: (ctx) =>
      ctx.cameraMoved &&
      ctx.quarterDone &&
      ctx.inverseDone &&
      ctx.undoCount > 0,
    hints: {
      concept:
        "You are looking at corners, not centers. Drag to change the view; the colored buttons change the cube.",
      target:
        "Find any corner and list its three colors, then turn the top, turn it the other way, then Undo.",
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
    preserve: ["whiteLayer"],
    counter: "white-layer",
    focus: FOCUS.whiteLayer2,
    newCase: pocketScramble,
    sequences: [{ label: "Lift a corner", moves: ["R", "U", "R'", "U'"] }],
    goal: () => "Join the four white corners so each side of that layer is one color.",
    steps: () => [
      "White stickers belong together.",
      "A solid white face is not enough.",
      "The two stickers on each side of that layer must match, like a belt.",
      "Repeat R U R' U' until a white corner sits beside neighbors that share its side colors.",
    ],
    why: "R U R' U' lifts a white corner from the opposite layer. Repeating it walks that corner into its slot.",
    complete: (ctx) => ctx.flags.whiteLayer,
    hints: {
      concept:
        "Judge the layer from the corners’ side colors, not from a white square facing the camera.",
      target:
        "Hold any white corner. The slot it belongs in is the one where its other two colors match the sides already built.",
      demo: {
        setup: "U R U' R' U R U' R'",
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
    preserve: ["whiteLayer"],
    counter: "yellow-place",
    focus: FOCUS.yellowPlace2,
    newCase: yellowPlaceCase,
    sequences: [{ label: "Cycle three corners", moves: ["U", "R", "U'", "L'", "U", "R'", "U'", "L"] }],
    goal: () => "Keep the white layer. Put each yellow corner in the slot that matches its side colors.",
    steps: () => [
      "The opposite layer holds the four corners that include yellow.",
      "Ignore which way yellow points.",
      "Ask whether this corner’s other two colors match the white-layer sides of this slot.",
      "The cycle U R U' L' U R' U' L walks three of those corners. Undo if white breaks.",
    ],
    why: "The cycle swaps three yellow corners and leaves the white layer in place when you finish it.",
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
    preserve: ["whiteLayer", "yellowPlaced"],
    counter: "yellow-orient",
    newCase: pocketOrientCase,
    sequences: [{ label: "Twist", moves: ["R'", "D'", "R", "D"] }],
    goal: () => "Twist each yellow corner in its slot until every face is one color.",
    steps: () => [
      "A corner can sit in the right slot with yellow pointing the wrong way.",
      "Hold an unsolved yellow corner at the front top-right.",
      "Repeat R' D' R D until that yellow sticker faces out.",
      "The last corner may need that trigger up to four times. Then line the layers up.",
    ],
    why: "The trigger twists one corner in place. White looks broken until the trigger finishes, then the yellow layer selects the next corner.",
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
    goal: (ctx) =>
      ctx.attemptOpen
        ? "Solve this scramble without the lesson hints."
        : "Start an attempt when you want a scramble with no lesson hints.",
    steps: (ctx) =>
      ctx.attemptOpen
        ? [
            "Orbit, zoom, turn, undo, and restart are still yours.",
            "The notation strip is a memory aid, not a next-move coach.",
            "You may end the attempt and return to the lessons.",
            "Ending does not count as an unaided solve.",
          ]
        : [
            "Starting loads a new legal scramble and hides the hint panel.",
            "Solving the cube during an open attempt is the goal of this course.",
          ],
    why: "An open attempt hides lesson help so the solve is yours.",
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

export function hasTopQuarter(history: string[]): boolean {
  return history.some((move) => move === "U" || move === "U'");
}

export function hasTopInverse(history: string[]): boolean {
  return history.includes("U") && history.includes("U'");
}

export function lookSlip(lesson: Lesson, ctx: LessonContext): LookSlip | null {
  if (!lesson.look || !ctx.cameraMoved || ctx.inverseDone) {
    return null;
  }
  if (!ctx.quarterDone) {
    return { label: "Look", text: lesson.look.ask };
  }
  return { label: "You saw", text: lesson.look.saw };
}

export async function demoMatchesCurrent(current: KPattern, demo: DemoCase): Promise<boolean> {
  if (!demo.alg) {
    return false;
  }
  const { patternFromAlg } = await import("./engine/puzzle");
  const target = patternFromAlg(current.kpuzzle, demo.setup);
  return sameCaseIgnoringOrientation(current, target);
}
