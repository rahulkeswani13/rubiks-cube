/** @vitest-environment jsdom */
import { afterEach, describe, expect, test } from "vitest";
import { addSolve, ao5, best, clearSolves, deleteSolve, formatStat, formatSolveTime, loadSolves, setPenalty, solvesKey, type SolveRecord } from "./stats";

afterEach(() => {
  localStorage.clear();
});

function solve(ms: number, penalty: SolveRecord["penalty"] = 0): SolveRecord {
  return { ms, moves: 20, penalty, at: ms, scramble: "R U" };
}

describe("solve stats", () => {
  test("best ignores DNFs and adds a two-second penalty", () => {
    const solves = [solve(12_000, "DNF"), solve(8000, 2000), solve(9000)];
    expect(best(solves)).toBe(9000);
  });

  test("average of 5 drops one DNF as the worst time", () => {
    const solves = [solve(10_000), solve(20_000), solve(30_000), solve(40_000), solve(1000, "DNF")];
    expect(ao5(solves)).toBe(30_000);
  });

  test("two DNFs make the average DNF", () => {
    const solves = [solve(10_000), solve(20_000), solve(30_000), solve(1, "DNF"), solve(2, "DNF")];
    expect(ao5(solves)).toBe("DNF");
  });

  test("fewer than five solves has no average", () => {
    expect(ao5([solve(1000), solve(2000)])).toBeNull();
    expect(formatStat(null)).toBe("–");
  });

  test("storage keeps the newest 500 solves for that size", () => {
    for (let index = 0; index < 505; index += 1) {
      addSolve("3x3", solve(index));
    }
    const stored = loadSolves("3x3");
    expect(stored).toHaveLength(500);
    expect(stored[0]?.ms).toBe(504);
    addSolve("2x2", solve(7));
    expect(loadSolves("2x2")).toHaveLength(1);
    expect(loadSolves("3x3")).toHaveLength(500);
    clearSolves("3x3");
    expect(loadSolves("3x3")).toEqual([]);
  });

  test("delete and penalty edits round-trip, and bad storage is ignored", () => {
    addSolve("3x3", solve(5000));
    addSolve("3x3", solve(7000, 2000));
    expect(deleteSolve("3x3", 0)[0]?.ms).toBe(5000);
    expect(setPenalty("3x3", 0, 2000)[0]?.penalty).toBe(2000);
    expect(setPenalty("3x3", 0, 2000)[0]?.penalty).toBe(0);
    expect(setPenalty("3x3", 9, "DNF")).toHaveLength(1);
    localStorage.setItem(solvesKey("3x3"), "not-json");
    expect(loadSolves("3x3")).toEqual([]);
    localStorage.setItem(solvesKey("3x3"), JSON.stringify({ nope: true }));
    expect(loadSolves("3x3")).toEqual([]);
    localStorage.setItem(solvesKey("3x3"), JSON.stringify([solve(1), { ms: "x" }]));
    expect(loadSolves("3x3")).toHaveLength(1);
    expect(best([])).toBeNull();
    expect(formatStat("DNF")).toBe("DNF");
    expect(formatSolveTime(83_450)).toBe("1:23.45");
  });
});
