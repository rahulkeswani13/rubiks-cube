export type SolveReferenceStage = {
  title: string;
  goal: string;
  hold: string;
  moves: string;
  stop: string;
};

/** A compact memory aid for practice on one uninterrupted scramble. */
export const SOLVE_REFERENCE: readonly SolveReferenceStage[] = [
  {
    title: "Build the daisy",
    goal: "Bring the four white edge stickers around the yellow center.",
    hold: "Turn the whole cube so yellow is on top.",
    moves: "Move white edges from the top, middle, and bottom into free petal spots. Move finished petals aside with U when needed.",
    stop: "Four white petals face up around yellow.",
  },
  {
    title: "White cross",
    goal: "Move each petal into its matching white-cross position.",
    hold: "Keep yellow on top. Use U until a petal’s side color matches its side center.",
    moves: "Turn that matching side face twice, such as F2. Repeat for each petal.",
    stop: "White cross is underneath and all four side colors match their centers.",
  },
  {
    title: "White corners",
    goal: "Finish the white bottom layer.",
    hold: "Place a white corner above its front bottom-right home slot. If one is stuck below in the wrong place, lift it out first.",
    moves: "Repeat R U R' U' until that corner is seated; then find the next one.",
    stop: "The white face and the first row of every side are complete.",
  },
  {
    title: "Middle layer",
    goal: "Insert the four edges without yellow into the middle.",
    hold: "Match a top edge’s front color to the front center. Choose the neighboring side where its other color belongs.",
    moves: "To the right: U R U' R' U' F' U F. To the left: U' L' U L U F U' F'.",
    stop: "The first two layers match all their centers.",
  },
  {
    title: "Yellow cross",
    goal: "Point the four yellow edge stickers upward.",
    hold: "Keep yellow on top. Hold a line horizontally, or an L at the back-left. For a dot, use the sequence once and reassess.",
    moves: "F R U R' U' F'. Recheck and reposition between repetitions.",
    stop: "A yellow cross appears on top; side colors can still be wrong.",
  },
  {
    title: "Yellow edges",
    goal: "Match all four top edges to their side centers.",
    hold: "Use U to find a matching edge, then hold it at the back. If none matches, run the cycle once and recheck.",
    moves: "R2 U R U R' U' R' U' R' U R'. The other three edges move front → left → right → front.",
    stop: "Each yellow-cross edge also matches its side center.",
  },
  {
    title: "Yellow corners",
    goal: "Put each top corner in its correct slot, even if twisted.",
    hold: "Hold a correctly placed corner at front top-right. If none is placed, run the cycle once and recheck.",
    moves: "U R U' L' U R' U' L.",
    stop: "Every corner has the right three colors for its slot.",
  },
  {
    title: "Twist corners",
    goal: "Orient the last corners and solve the cube.",
    hold: "Keep the same front face. Put a twisted corner at front top-right; use only U to bring the next corner there.",
    moves: "Repeat R' D' R D until yellow faces up on that corner. Finish each four-move sequence before checking.",
    stop: "After the last corner, align U so every side matches. The cube is solved.",
  },
];
