import { describe, expect, test } from "vitest";
import { getKPuzzle, patternFromAlg } from "./puzzle";
import { evaluatePhases } from "./predicates";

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
    expect(evaluatePhases(patternFromAlg(kpuzzle, "U"))).toEqual({
      solved: false,
      whiteFace: true,
      whiteLayer: true,
      yellowPlaced: false,
      yellowTwistedOnly: false,
    });
  });

  test("a white face with mismatched sides does not pass the white layer", async () => {
    const kpuzzle = await getKPuzzle();
    expect(evaluatePhases(patternFromAlg(kpuzzle, T_PERM))).toEqual({
      solved: false,
      whiteFace: true,
      whiteLayer: false,
      yellowPlaced: false,
      yellowTwistedOnly: false,
    });
  });

  test("yellow corners can sit in the right slots while still twisted", async () => {
    const kpuzzle = await getKPuzzle();
    expect(evaluatePhases(patternFromAlg(kpuzzle, TWISTED_YELLOW))).toEqual({
      solved: false,
      whiteFace: true,
      whiteLayer: true,
      yellowPlaced: true,
      yellowTwistedOnly: true,
    });
  });

  test("white layer can stay solved while yellow corners are in the wrong slots", async () => {
    const kpuzzle = await getKPuzzle();
    expect(evaluatePhases(patternFromAlg(kpuzzle, YELLOW_MISPLACED))).toEqual({
      solved: false,
      whiteFace: true,
      whiteLayer: true,
      yellowPlaced: false,
      yellowTwistedOnly: false,
    });
  });

  test("a generic scramble fails every phase", async () => {
    const kpuzzle = await getKPuzzle();
    expect(evaluatePhases(patternFromAlg(kpuzzle, "R U F R2 U' F'"))).toEqual({
      solved: false,
      whiteFace: false,
      whiteLayer: false,
      yellowPlaced: false,
      yellowTwistedOnly: false,
    });
  });
});
