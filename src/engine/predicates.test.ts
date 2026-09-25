import { describe, expect, test } from "vitest";
import { LESSONS_3X3 } from "../lessons-3x3";
import { getKPuzzle, patternFromAlg } from "./puzzle";
import { evaluatePhases, disturbanceMessage, sameCaseIgnoringOrientation, type PhaseFlags } from "./predicates";

const emptyCtx = {
  history: [] as string[],
  cameraMoved: false,
  quarterDone: false,
  inverseDone: false,
  undoCount: 0,
  attemptOpen: false,
};

function pocket(
  flags: Pick<
    PhaseFlags,
    "solved" | "whiteFace" | "whiteLayer" | "yellowPlaced" | "yellowTwistedOnly"
  >,
): PhaseFlags {
  return {
    whiteEdgesUp: false,
    whiteCross: false,
    middleLayer: false,
    yellowCross: false,
    yellowEdges: false,
    ...flags,
  };
}

const T_PERM = "R U R' F' R U R' U' R' F R2 U' R'";
const TWISTED_YELLOW =
  "x2 R U R' U R U2 R' L' U' L U' L' U2 L x2";
const YELLOW_MISPLACED = "x2 U R U' L' U R' U' L x2";

describe("orientation-independent phase checks", () => {
  test("solved cube is solved, including after a whole-cube rotation", async () => {
    const kpuzzle = await getKPuzzle();
    expect(evaluatePhases(patternFromAlg(kpuzzle, ""))).toMatchObject({
      solved: true,
      whiteLayer: true,
      yellowPlaced: true,
      yellowTwistedOnly: false,
    });
    expect(evaluatePhases(patternFromAlg(kpuzzle, "y"))).toMatchObject({
      solved: true,
    });
    expect(evaluatePhases(patternFromAlg(kpuzzle, "x"))).toMatchObject({
      solved: true,
    });
    expect(evaluatePhases(patternFromAlg(kpuzzle, "z2 y'"))).toMatchObject({
      solved: true,
    });
  });

  test("a U turn keeps a white layer but does not place yellow corners or solve the cube", async () => {
    const kpuzzle = await getKPuzzle();
    expect(evaluatePhases(patternFromAlg(kpuzzle, "U"))).toEqual(
      pocket({
        solved: false,
        whiteFace: true,
        whiteLayer: true,
        yellowPlaced: false,
        yellowTwistedOnly: false,
      }),
    );
  });

  test("a white face with mismatched sides does not pass the white layer", async () => {
    const kpuzzle = await getKPuzzle();
    expect(evaluatePhases(patternFromAlg(kpuzzle, T_PERM))).toEqual(
      pocket({
        solved: false,
        whiteFace: true,
        whiteLayer: false,
        yellowPlaced: false,
        yellowTwistedOnly: false,
      }),
    );
  });

  test("yellow corners can sit in the right slots while still twisted", async () => {
    const kpuzzle = await getKPuzzle();
    expect(evaluatePhases(patternFromAlg(kpuzzle, TWISTED_YELLOW))).toEqual(
      pocket({
        solved: false,
        whiteFace: true,
        whiteLayer: true,
        yellowPlaced: true,
        yellowTwistedOnly: true,
      }),
    );
  });

  test("white layer can stay solved while yellow corners are in the wrong slots", async () => {
    const kpuzzle = await getKPuzzle();
    expect(evaluatePhases(patternFromAlg(kpuzzle, YELLOW_MISPLACED))).toEqual(
      pocket({
        solved: false,
        whiteFace: true,
        whiteLayer: true,
        yellowPlaced: false,
        yellowTwistedOnly: false,
      }),
    );
  });

  test("a generic scramble fails every phase", async () => {
    const kpuzzle = await getKPuzzle();
    expect(evaluatePhases(patternFromAlg(kpuzzle, "R U F R2 U' F'"))).toEqual(
      pocket({
        solved: false,
        whiteFace: false,
        whiteLayer: false,
        yellowPlaced: false,
        yellowTwistedOnly: false,
      }),
    );
  });
});

describe("3x3 phase checks", () => {
  test("a solved cube stays solved after a whole-cube rotation", async () => {
    const kpuzzle = await getKPuzzle("3x3");
    for (const alg of ["", "y", "x", "z2 y'"]) {
      expect(evaluatePhases(patternFromAlg(kpuzzle, alg)).solved).toBe(true);
      expect(evaluatePhases(patternFromAlg(kpuzzle, alg)).whiteLayer).toBe(true);
      expect(evaluatePhases(patternFromAlg(kpuzzle, alg)).middleLayer).toBe(true);
    }
  });

  test("a U turn keeps white stickers up but breaks the cross", async () => {
    const kpuzzle = await getKPuzzle("3x3");
    expect(evaluatePhases(patternFromAlg(kpuzzle, "U"))).toMatchObject({
      solved: false,
      whiteFace: true,
      whiteEdgesUp: true,
      whiteCross: false,
      whiteLayer: false,
    });
  });

  test("each taught 3x3 case completes only after its demonstration", async () => {
    const kpuzzle = await getKPuzzle("3x3");
    const practiced = LESSONS_3X3.filter(
      (lesson) => lesson.id !== "meet" && lesson.hints.demo.alg && !lesson.independent,
    );
    expect(practiced.length).toBeGreaterThan(0);
    for (const lesson of practiced) {
      const before = evaluatePhases(patternFromAlg(kpuzzle, lesson.setupAlg));
      const after = evaluatePhases(
        patternFromAlg(kpuzzle, `${lesson.setupAlg} ${lesson.hints.demo.alg}`),
      );
      expect(lesson.complete({ ...emptyCtx, flags: before }), lesson.id).toBe(false);
      expect(lesson.complete({ ...emptyCtx, flags: after }), lesson.id).toBe(true);
    }
  });

  test("a generic scramble has not finished the cross", async () => {
    const kpuzzle = await getKPuzzle("3x3");
    const scramble = "R U F R2 U' F' L B2 D'";
    expect(evaluatePhases(patternFromAlg(kpuzzle, scramble)).whiteCross).toBe(false);
    expect(evaluatePhases(patternFromAlg(kpuzzle, scramble)).solved).toBe(false);
  });

  test("disturbance notes cover each broken phase", () => {
    const base = {
      solved: false,
      whiteFace: false,
      whiteEdgesUp: false,
      whiteCross: false,
      whiteLayer: false,
      middleLayer: false,
      yellowCross: false,
      yellowEdges: false,
      yellowPlaced: false,
      yellowTwistedOnly: false,
    };
    expect(disturbanceMessage("whiteCross", base, false)).toBeNull();
    expect(disturbanceMessage("whiteCross", { ...base, whiteEdgesUp: true }, true)).toMatch(/side centers/);
    expect(disturbanceMessage("whiteCross", base, true)).toMatch(/no longer complete/);
    expect(disturbanceMessage("whiteLayer", { ...base, whiteCross: true }, true)).toMatch(/cross is still/);
    expect(disturbanceMessage("whiteLayer", { ...base, whiteFace: true }, true)).toMatch(/side colors/);
    expect(disturbanceMessage("whiteLayer", base, true)).toMatch(/no longer complete/);
    expect(disturbanceMessage("middleLayer", base, true)).toMatch(/white layer was disturbed/);
    expect(disturbanceMessage("middleLayer", { ...base, whiteLayer: true }, true)).toMatch(/middle edge/);
    expect(disturbanceMessage("yellowCross", base, true)).toMatch(/first two layers/);
    expect(disturbanceMessage("yellowCross", { ...base, middleLayer: true }, true)).toMatch(/no longer complete/);
    expect(disturbanceMessage("yellowEdges", { ...base, yellowCross: true }, true)).toMatch(/still form a cross/);
    expect(disturbanceMessage("yellowEdges", base, true)).toMatch(/no longer in place/);
    expect(disturbanceMessage("yellowPlaced", base, true)).toMatch(/white layer was disturbed/);
    expect(disturbanceMessage("yellowPlaced", { ...base, whiteLayer: true }, true)).toMatch(/left its slot/);
  });

  test("orientation matching fails when the cubes differ", async () => {
    const kpuzzle = await getKPuzzle("3x3");
    const solved = patternFromAlg(kpuzzle, "");
    const turned = patternFromAlg(kpuzzle, "R");
    expect(sameCaseIgnoringOrientation(solved, turned)).toBe(false);
    expect(sameCaseIgnoringOrientation(solved, patternFromAlg(kpuzzle, "x2"))).toBe(true);
  });
});
