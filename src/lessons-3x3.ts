import type { Lesson } from "./lessons";

const SEXY = "R U R' U'";
const SEXY_THREE = `${SEXY} ${SEXY} ${SEXY}`;

const MIDDLE_INSERT = "U R U' R' U' F' U F";
const MIDDLE_SETUP = "x2 F' U' F U R U R' U'";

const YELLOW_CROSS = "F R U R' U' F'";
const YELLOW_CROSS_SETUP = "x2 F U R U' R' F'";

const YELLOW_EDGES = "R2 U R U R' U' R' U' R' U R'";
const YELLOW_EDGES_SETUP = "x2 R U' R U R U R U' R' U' R2'";

const YELLOW_CORNERS = "U R U' L' U R' U' L";
const YELLOW_CORNERS_SETUP = "x2 L' U R U' L U R' U'";

const YELLOW_TWIST =
  "R' D' R D R' D' R D U R' D' R D R' D' R D R' D' R D R' D' R D U'";
const YELLOW_TWIST_SETUP =
  "x2 U D' R' D R D' R' D R D' R' D R D' R' D R U' D' R' D R D' R' D R";

export const LESSONS_3X3: Lesson[] = [
  {
    id: "meet",
    order: 1,
    title: "Meet the cube",
    stage: "Centers, edges, and corners",
    setupAlg: "",
    objective: (ctx) => {
      if (!ctx.cameraMoved) {
        return "Orbit the cube until you have seen a corner’s three colors.";
      }
      if (!ctx.quarterDone) {
        return "Turn any face a quarter turn and watch the edges and corners travel together.";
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
        return "A 3×3 has three kinds of pieces. A center is the single sticker in the middle of a face. A face turn leaves that center on the face, so the center color names the face. An edge carries two colors. A corner carries three. Drag on the cube (not the buttons) to walk around it. Pick one corner and name its three stickers, then find the edge that shares two of them.";
      }
      if (!ctx.quarterDone) {
        return "A quarter turn takes four edges and four corners with it. The center stays on that face. The opposite face stays put. Before you press a button: will a top-face turn move the bottom edges? Try a quarter turn and look.";
      }
      if (!ctx.inverseDone) {
        return "The inverse is the same face, opposite direction. It puts those edges and corners back. Notation waits until the motion is clear: a letter is a clockwise quarter turn as you look at that face; ' is the other way.";
      }
      if (ctx.undoCount < 1) {
        return "Undo is not a new face turn — it removes your last turn, even if that turn was a half turn. Use the Undo control.";
      }
      return "U is the face currently on top, R the face on the right, F the face toward you, and so on. 2 means a half turn. Orbiting only changes your view; it does not turn the cube.";
    },
    predict: "Before the first quarter turn: if you turn the top, do the bottom edges move?",
    complete: (ctx) =>
      ctx.cameraMoved && ctx.quarterDone && ctx.inverseDone && ctx.undoCount > 0,
    hints: {
      concept:
        "Centers name the faces. Edges have two colors, corners have three. Drag to change the view; the colored buttons change the cube.",
      target:
        "Find any corner and list its three colors, then use a face button, the opposite button on that same face, then Undo.",
      demo: {
        setup: "",
        alg: "U U'",
        caption:
          "A quarter turn of the top, then its inverse. The centers never left their faces.",
      },
    },
  },
  {
    id: "white-cross",
    order: 2,
    title: "White cross",
    stage: "Four white edges, matching sides",
    setupAlg: "L2 B2 R2 F2 x2",
    preserve: ["whiteCross"],
    objective: () =>
      "Bring the four white edges onto the white face so each edge’s other color matches the center beside it.",
    instruction: () =>
      "Ignore corners for now. A white edge belongs on the white face, and its second sticker must match the center of the side it sits on. White stickers in a plus sign are not enough if the sides disagree. One way there: park the white edges on the yellow face with white facing out, turn the yellow face until an edge’s side color matches a center, then give that side a half turn. This cube opens with yellow on top and that daisy already lined up. White is on the bottom.",
    predict: "If four white edge stickers already meet, can the cross still be unsolved?",
    complete: (ctx) => ctx.flags.whiteCross,
    hints: {
      concept:
        "Judge the cross from the side colors, not from a white plus facing the camera.",
      target:
        "Each white edge’s second color has to sit next to the center of that same color.",
      demo: {
        setup: "L2 B2 R2 F2 x2",
        alg: "B2 R2 F2 L2",
        caption:
          "Four half turns, one per side. The white edge stickers are already aimed at the matching centers, so each half turn drops one into the cross. Corners move too; they are the next lesson.",
      },
    },
  },
  {
    id: "white-corners",
    order: 3,
    title: "White corners",
    stage: "White face and matching sides",
    setupAlg: SEXY_THREE,
    preserve: ["whiteCross"],
    objective: () =>
      "Keep the white cross. Seat the four white corners so each side of that layer is one color.",
    instruction: () =>
      "The cross stays the ruler. A white corner belongs between the two side centers that match its other colors. Hold that slot at the top-right of the face toward you and repeat R U R' U' until the corner sits there with white facing the white center. The cross comes apart in the middle of the trigger and returns when the corner is in. Stop when white is a full face and the side colors of that layer match all the way around.",
    predict: "While R U R' U' is unfinished, should the cross still look solved?",
    complete: (ctx) => ctx.flags.whiteLayer,
    hints: {
      concept:
        "The trigger lifts a corner and turns it. Repeating it walks that corner until white faces up and the sides agree. A broken cross mid-trigger is part of the motion.",
      target:
        "Working slot: top-right of the front face. Trigger: R U R' U', repeated until the cross is back and the corner matches.",
      demo: {
        setup: SEXY_THREE,
        alg: SEXY_THREE,
        caption:
          "The same four moves, three times. Watch the cross break and return as the white corners settle. This example’s other pieces were already home, so the cube finishes; your goal is the white layer.",
      },
    },
  },
  {
    id: "middle-layer",
    order: 4,
    title: "Middle layer",
    stage: "Edges between the centers",
    setupAlg: MIDDLE_SETUP,
    preserve: ["whiteLayer"],
    objective: () =>
      "Keep the white layer on the bottom. Fill the four middle edges so each one matches the two centers it touches.",
    instruction: () =>
      "This lesson opens with white on the bottom. Leave it there; top turns move the yellow face and do not touch the white layer. Find an edge on top that has no yellow. Turn the top until its side sticker matches the center of the face you are looking at. If it belongs in the right-hand slot, do U R U' R' U' F' U F. If it belongs on the left, do the mirror U' L' U L U F U' F'. The white layer can look wrong for a moment. It is done when every middle edge agrees with both centers beside it.",
    predict: "Can a middle edge be in its slot and still be the wrong way around?",
    complete: (ctx) => ctx.flags.middleLayer,
    hints: {
      concept:
        "Match the side color first, then insert toward the slot that wants the color on top. Right slot and left slot are mirrors.",
      target:
        "Edge’s side color matches the front center, and the other color belongs on the right: U R U' R' U' F' U F.",
      demo: {
        setup: MIDDLE_SETUP,
        alg: MIDDLE_INSERT,
        caption:
          "White stays on the bottom. The sequence parks the waiting edge in the right-hand middle slot. Yellow returns home in this example because the case was built by undoing these same moves; on a scramble, judge only the middle.",
      },
    },
  },
  {
    id: "yellow-cross",
    order: 5,
    title: "Yellow cross",
    stage: "Yellow edges facing up",
    setupAlg: YELLOW_CROSS_SETUP,
    preserve: ["whiteLayer", "middleLayer"],
    objective: () =>
      "Keep the first two layers. Turn the yellow edges so yellow faces up, even if those edges are in the wrong seats.",
    instruction: () =>
      "White stays on the bottom. You are only turning yellow edges, not placing them. Look at the yellow face: a dot, an L, or a line of yellow edge stickers. Hold the line flat (left to right). If you see an L, hold it in the back-left. Then do F R U R' U' F'. Check again. A cross can take a second pass. Corners do not have to look right yet.",
    predict: "If the yellow edges form a cross, do they already have to sit between the matching side centers?",
    complete: (ctx) => ctx.flags.yellowCross,
    hints: {
      concept:
        "Facing up and sitting in the right seat are different jobs. This sequence flips edges. It does not promise their side colors.",
      target:
        "Line held flat, or the L tucked into the back-left. Sequence: F R U R' U' F'.",
      demo: {
        setup: YELLOW_CROSS_SETUP,
        alg: YELLOW_CROSS,
        caption:
          "One pass flips the two opposite yellow edges that were turned sideways. Corners come home in this example because they were part of the setup. Stop when you have a yellow cross.",
      },
    },
  },
  {
    id: "yellow-edges",
    order: 6,
    title: "Yellow edges",
    stage: "Cross edges in the right seats",
    setupAlg: YELLOW_EDGES_SETUP,
    preserve: ["whiteLayer", "middleLayer", "yellowCross"],
    objective: () =>
      "Keep the yellow cross. Cycle the yellow edges until each one matches the side center underneath it.",
    instruction: () =>
      "The cross can be aimed the wrong way around the yellow face. Turn the top until as many side colors as possible already match. Then cycle the ones that don’t: R2 U R U R' U' R' U' R' U R'. That walks three edges and leaves corners where they were. If one edge is still out, turn the top and run it again. Done when every yellow edge’s side color matches the center below it.",
    predict: "After the cycle, can the cross still be a cross if the edges moved?",
    complete: (ctx) => ctx.flags.yellowEdges,
    hints: {
      concept:
        "You are permuting edges that are already flipped the right way. A top turn before the cycle chooses which three move.",
      target:
        "Align what you can with a top turn, then R2 U R U R' U' R' U' R' U R'.",
      demo: {
        setup: YELLOW_EDGES_SETUP,
        alg: YELLOW_EDGES,
        caption:
          "Three yellow edges trade seats. The cross stays a cross, and corners stay put. In this example the corners were already home.",
      },
    },
  },
  {
    id: "yellow-corners",
    order: 7,
    title: "Yellow corners",
    stage: "Right slots, any twist",
    setupAlg: YELLOW_CORNERS_SETUP,
    preserve: ["whiteLayer", "middleLayer", "yellowEdges"],
    objective: () =>
      "Keep the yellow edges in place. Put each yellow corner in the slot whose two side colors match, ignoring twist.",
    instruction: () =>
      "Ignore which way yellow points. Ask only whether this corner’s other two colors match the two side centers of this slot. The cycle U R U' L' U R' U' L walks three corners and leaves the edges where they are. If the corners are still in the wrong slots, turn only the yellow face and run the cycle again. Twist is the next lesson.",
    predict: "Can a yellow corner sit in the right slot with yellow facing a side?",
    complete: (ctx) => ctx.flags.yellowPlaced,
    hints: {
      concept:
        "Place and twist are different jobs. A corner can sit in the right doorway with yellow facing the side.",
      target:
        "Match each yellow corner to the pair of side colors already set under that slot. Cycle: U R U' L' U R' U' L.",
      demo: {
        setup: YELLOW_CORNERS_SETUP,
        alg: YELLOW_CORNERS,
        caption:
          "Three corners trade places. Yellow stickers may still face the sides; that is fine for this stage. The edges do not move.",
      },
    },
  },
  {
    id: "yellow-orient",
    order: 8,
    title: "Twist corners",
    stage: "Yellow facing up",
    setupAlg: YELLOW_TWIST_SETUP,
    preserve: ["whiteLayer", "middleLayer", "yellowEdges", "yellowPlaced"],
    objective: () =>
      "Twist each yellow corner in its slot until the whole cube is solved.",
    instruction: () =>
      "A corner can be in the right slot with yellow pointing the wrong way. Hold an unsolved yellow corner at the top-right of the face toward you and repeat R' D' R D until that yellow sticker faces up. The white layer will look shredded in the middle of the trigger; do not judge success from an in-between turn. Then turn only the yellow layer to bring the next twisted corner into that working slot. When the last corner is oriented, the layers line up. The cube is done only when every face is a solid color, from any camera angle.",
    predict: "During R' D' R D, is a messy white layer a reason to restart?",
    complete: (ctx) => ctx.flags.solved,
    hints: {
      concept:
        "You are twisting one corner in place, then turning the yellow layer to select the next corner. You are not turning the whole cube over between repeats.",
      target:
        "Working slot: the unsolved corner at the top-right of the front face. Trigger: R' D' R D.",
      demo: {
        setup: YELLOW_TWIST_SETUP,
        alg: YELLOW_TWIST,
        caption:
          "The trigger runs on one corner, the top turns, then the trigger runs on the next. White looks wrong until both corners finish. This example has two twisted corners.",
      },
    },
  },
  {
    id: "solve",
    order: 9,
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
