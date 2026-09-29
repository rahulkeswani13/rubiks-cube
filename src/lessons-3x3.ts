import type { Lesson } from "./lessons";
import { FOCUS } from "./cube/masks";
import {
  daisyCase,
  middleLayerCase,
  whiteCornersCase,
  whiteCrossCase,
  yellowCornersCase,
  yellowCrossCase,
  yellowEdgesCase,
  yellowOrientCase,
} from "./engine/caseBodies";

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
    goal: (ctx) => {
      if (!ctx.cameraMoved) {
        return "Orbit until you have seen one corner’s three colors.";
      }
      if (!ctx.quarterDone) {
        return "Turn the top one quarter and watch the bottom edges.";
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
          "A 3×3 has centers, edges, and corners.",
          "A center is the single sticker in the middle of a face, and it names that face.",
          "An edge carries two colors. A corner carries three.",
          "U is top, D bottom, F front, B back, R right, and L left. The letters follow the cube after a whole-cube rotation.",
          "A plain letter turns that face clockwise as you look straight at it. ' reverses the turn; 2 is a half turn.",
          "Drag the cube, not the buttons. Name one corner, then find the edge that shares two of its colors.",
        ];
      }
      if (!ctx.quarterDone) {
        return [
          "A quarter turn takes four edges and four corners with it.",
          "The center stays on that face.",
        ];
      }
      if (!ctx.inverseDone) {
        return [
          "The inverse is the same face, opposite direction.",
          "It puts those edges and corners back.",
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
        "U and D are the top and bottom faces. F and B are front and back.",
        "R and L are right and left.",
        "Orbiting only changes your view. Rotate cube left or right, or flip the cube, to change which face the letters name.",
      ];
    },
    why: "Centers stay on their faces, so the center color names the face while edges and corners travel.",
    look: {
      ask: "Do the bottom edges move?",
      saw: "The bottom edges stayed put.",
    },
    complete: (ctx) =>
      ctx.cameraMoved && ctx.quarterDone && ctx.inverseDone && ctx.undoCount > 0,
    hints: {
      concept:
        "Centers name the faces. Edges have two colors, corners have three. Drag to change the view; the face-letter buttons change the cube.",
      target:
        "Find any corner and list its three colors, then turn the top, turn it the other way, then Undo.",
      demo: {
        setup: "",
        alg: "U U'",
        caption:
          "A quarter turn of the top, then its inverse. The centers never left their faces.",
      },
    },
  },
  {
    id: "daisy",
    order: 2,
    title: "Build the daisy",
    stage: "Four white petals around yellow",
    setupAlg: "x2 F2 R2 B2",
    focus: FOCUS.whiteCross,
    newCase: daisyCase,
    sequences: [{ label: "Lift a petal", moves: ["L2"] }],
    goal: () => "Put all four white edges around the yellow center on top.",
    steps: () => [
      "Keep yellow on top and white underneath. Find an edge with a white sticker.",
      "White facing down? Turn U to clear its landing spot, then turn that side twice.",
      "White facing sideways? Use a side quarter turn to bring the edge to the bottom or middle.",
      "Lift it with white facing up. Turn U to move each finished petal aside.",
      "Stop when four white petals surround yellow. Their side colors need not match yet.",
    ],
    why: "The daisy gathers white edges where you can see and line them up for the cross.",
    complete: (ctx) => ctx.flags.daisy === true,
    hints: {
      concept: "A petal is a white edge on top with white facing up. Corners do not count.",
      target: "Fill the four top edge spots around yellow. Move a petal aside before lifting another.",
      demo: {
        setup: "x2 F2 R2 B2",
        alg: "L2",
        caption: "Three white petals are already up. L2 lifts the last white edge beside the yellow center.",
      },
    },
  },
  {
    id: "white-cross",
    order: 3,
    title: "White cross",
    stage: "Four white edges, matching sides",
    setupAlg: "L2 B2 R2 F2 x2",
    preserve: ["whiteCross"],
    counter: "white-cross",
    focus: FOCUS.whiteCross,
    newCase: whiteCrossCase,
    sequences: [{ label: "Drop the edges", moves: ["B2", "R2", "F2", "L2"] }],
    goal: () => "Match each petal's side color, then drop it to the white face.",
    steps: () => [
      "Keep yellow on top and white underneath. Start with four white petals around yellow.",
      "Turn U until one petal's side color matches the center on that side.",
      "Turn that matching side twice to drop the petal onto white underneath.",
      "Repeat for each petal. Stop when all four white edges match their side centers.",
    ],
    why: "A half turn drops a matched white edge from the yellow face onto white.",
    complete: (ctx) => ctx.flags.whiteCross,
    hints: {
      concept:
        "Match the petal to its side center before turning that side twice. A white plus alone is incomplete.",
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
    order: 4,
    title: "White corners",
    stage: "White face and matching sides",
    setupAlg: `x2 ${SEXY_THREE}`,
    preserve: ["whiteCross"],
    counter: "white-corners",
    focus: FOCUS.whiteCorners,
    newCase: whiteCornersCase,
    sequences: [{ label: "Seat a corner", moves: ["R", "U", "R'", "U'"] }],
    goal: () => "Keep the white cross. Seat the four white corners so each side is one color.",
    steps: () => [
      "The cross stays the ruler.",
      "A white corner belongs between the two side centers that match its other colors.",
      "Turn U to put that corner above its front bottom-right home slot.",
      "Hold the home slot at front bottom-right. Repeat R U R' U' until the corner is seated.",
      "If a white corner is stuck below in the wrong slot, use the trigger to lift it first.",
    ],
    why: "Each repeat turns the corner in the working slot. Stop when white is a full face and the side colors match all the way around.",
    complete: (ctx) => ctx.flags.whiteLayer,
    hints: {
      concept:
        "Keep white underneath. The trigger lifts and turns a corner above its home slot. Judge it after each full repeat.",
      target:
        "Home slot: front bottom-right, under the corner's two matching side centers. Repeat R U R' U'.",
      demo: {
        setup: `x2 ${SEXY_THREE}`,
        alg: SEXY_THREE,
        caption:
          "The same four moves, three times. Watch the white corner settle underneath. This example finishes the cube; your goal is the white layer.",
      },
    },
  },
  {
    id: "middle-layer",
    order: 5,
    title: "Middle layer",
    stage: "Edges between the centers",
    setupAlg: MIDDLE_SETUP,
    preserve: ["whiteLayer"],
    counter: "middle-layer",
    focus: FOCUS.middleLayer,
    newCase: middleLayerCase,
    sequences: [
      { label: "Right", moves: ["U", "R", "U'", "R'", "U'", "F'", "U", "F"] },
      { label: "Left", moves: ["U'", "L'", "U", "L", "U", "F", "U'", "F'"] },
    ],
    goal: () => "Fill the four middle edges. Keep the white layer on the bottom.",
    steps: () => [
      "Find a top edge with no yellow on it.",
      "Turn the top until its front color matches the front center.",
      "Its top color says where it goes. Right: U R U' R' U' F' U F. Left: U' L' U L U F U' F'.",
      "An edge stuck in its slot the wrong way? Run either sequence there to pop it out, then repeat step 1.",
    ],
    why: "Each sequence lifts the slot's corner out of the way, drops the edge in, and puts the corner back. The white layer breaks for a moment and returns.",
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
    order: 6,
    title: "Yellow cross",
    stage: "Yellow edges facing up",
    setupAlg: YELLOW_CROSS_SETUP,
    preserve: ["whiteLayer", "middleLayer"],
    counter: "yellow-cross",
    focus: FOCUS.yellowEdges,
    newCase: yellowCrossCase,
    sequences: [{ label: "Flip edges", moves: ["F", "R", "U", "R'", "U'", "F'"] }],
    goal: () => "Turn the yellow edges so yellow faces up. Seats can wait.",
    steps: () => [
      "You are turning yellow edges, not placing them.",
      "Hold a line flat, left to right. Hold an L in the back-left. A dot can face any way.",
      "Do F R U R' U' F', then check again.",
      "A cross can take a second pass. Corners can still look wrong.",
    ],
    why: "The sequence flips yellow edges. It does not promise that their side colors already match.",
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
    order: 7,
    title: "Yellow edges",
    stage: "Cross edges in the right seats",
    setupAlg: YELLOW_EDGES_SETUP,
    preserve: ["whiteLayer", "middleLayer", "yellowCross"],
    counter: "yellow-edges",
    focus: FOCUS.yellowEdges,
    newCase: yellowEdgesCase,
    sequences: [{ label: "Cycle edges", moves: ["R2", "U", "R", "U", "R'", "U'", "R'", "U'", "R'", "U", "R'"] }],
    goal: () => "Keep the yellow cross. Match each yellow edge to the center below it.",
    steps: () => [
      "Turn U and compare all four yellow edge side colors with their centers.",
      "Hold one matching edge at the back. If none match, run the cycle once and check again.",
      "The other three edges move front → left → right → front.",
      "Cycle: R2 U R U R' U' R' U' R' U R'. Recheck after the full sequence.",
      "Turn U to align the layer and repeat until all four sides match.",
    ],
    why: "The cycle walks three yellow edges and leaves the cross facing up.",
    complete: (ctx) => ctx.flags.yellowEdges,
    hints: {
      concept:
        "You are permuting edges that are already flipped the right way. A top turn before the cycle chooses which three move.",
      target:
        "Keep one matched yellow edge at the back. Cycle the other three, then align U and check again.",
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
    order: 8,
    title: "Yellow corners",
    stage: "Right slots, any twist",
    setupAlg: YELLOW_CORNERS_SETUP,
    preserve: ["whiteLayer", "middleLayer", "yellowEdges"],
    counter: "yellow-corners",
    focus: FOCUS.yellowCorners,
    newCase: yellowCornersCase,
    sequences: [{ label: "Cycle corners", moves: ["U", "R", "U'", "L'", "U", "R'", "U'", "L"] }],
    goal: () => "Put each yellow corner in the slot that matches its side colors.",
    steps: () => [
      "Ignore which way yellow points.",
      "Ask whether its three colors belong between the centers around that slot.",
      "Hold one correctly placed corner at front top-right. If none is placed, cycle once from any angle.",
      "Cycle: U R U' L' U R' U' L. Recheck slots; yellow can still face sideways.",
    ],
    why: "The cycle walks three corners and leaves the yellow edges where they are.",
    complete: (ctx) => ctx.flags.yellowPlaced,
    hints: {
      concept:
        "Place and twist are different jobs. A corner can sit in the right doorway with yellow facing the side.",
      target:
        "Keep one correctly placed corner at front top-right. Cycle the others until every corner has its home slot.",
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
    order: 9,
    title: "Twist corners",
    stage: "Yellow facing up",
    setupAlg: YELLOW_TWIST_SETUP,
    preserve: ["whiteLayer", "middleLayer", "yellowEdges", "yellowPlaced"],
    counter: "yellow-orient",
    newCase: yellowOrientCase,
    sequences: [{ label: "Twist", moves: ["R'", "D'", "R", "D"] }],
    goal: () => "Twist each yellow corner in its slot until every face is one color.",
    steps: () => [
      "Hold a twisted yellow corner at the front top-right.",
      "Repeat R' D' R D until yellow faces up.",
      "Finish each R' D' R D repeat, even while white looks broken.",
      "Turn only U to bring the next twisted corner to front top-right. Keep the cube facing you.",
      "After the last twist, turn U until the side colors line up.",
    ],
    why: "The trigger twists one corner in place. A yellow-face turn selects the next corner. Do not turn the whole cube over between repeats.",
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
    order: 10,
    title: "Full solve",
    stage: "Practice with reference or try independently",
    setupAlg: "",
    independent: true,
    goal: (ctx) =>
      ctx.attemptOpen
        ? "Solve this scramble without the lesson hints."
        : ctx.solveMode === "practice"
          ? "Solve this scramble with the full-solve reference when you need it."
        : "Practice with the reference, or start an independent attempt.",
    steps: (ctx) =>
      ctx.attemptOpen
        ? [
            "Orbit, zoom, turn, undo, and restart are still yours.",
            "The notation strip is a memory aid, not a next-move coach.",
            "You may end the attempt and return to the lessons.",
            "Ending does not count as an unaided solve.",
          ]
        : ctx.solveMode === "practice"
          ? [
              "Open the full-solve reference below whenever you need a stage reminder.",
              "Keep this same cube through all eight stages. Restart returns to this scramble.",
              "A practice solve does not award independent graduation.",
            ]
        : [
            "Practice with reference shows the full beginner sequence beside a fresh scramble.",
            "Independent attempt hides the reference and counts when you solve that scramble.",
          ],
    why: "Practice builds recall; an independent attempt checks whether you can solve without guidance.",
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
