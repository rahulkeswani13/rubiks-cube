import { describe, expect, test } from "vitest";
import { elapsedMs, formatTime, initialTimer, reduceTimer, resultMs, timerFace } from "./timer";

describe("solve timer", () => {
  test("the first move starts the clock and a later move does not restart it", () => {
    const loaded = reduceTimer(initialTimer(), { type: "SCRAMBLED", scramble: "R U" });
    const started = reduceTimer(loaded, { type: "MOVE", now: 1000 });
    const again = reduceTimer(started, { type: "MOVE", now: 1800 });
    expect(started).toMatchObject({ status: "running", startedAt: 1000, moves: 1, penalty: 0 });
    expect(again.startedAt).toBe(1000);
    expect(again.moves).toBe(2);
  });

  test("a solved settle stops at the last move", () => {
    const running = reduceTimer(
      reduceTimer(initialTimer(), { type: "SCRAMBLED", scramble: "R" }),
      { type: "MOVE", now: 500 },
    );
    const still = reduceTimer(running, { type: "SETTLED", solved: false, lastMoveAt: 500 });
    const done = reduceTimer(running, { type: "SETTLED", solved: true, lastMoveAt: 2400 });
    expect(still.status).toBe("running");
    expect(done).toMatchObject({ status: "solved", stoppedAt: 2400 });
    expect(elapsedMs(done, 9999)).toBe(1900);
  });

  test("inspection counts down from 15 and adds two seconds between 15 and 17", () => {
    const inspecting = reduceTimer(
      reduceTimer(initialTimer(), { type: "SCRAMBLED", scramble: "R" }),
      { type: "START_INSPECTION", now: 0 },
    );
    expect(timerFace(inspecting, 0)).toBe("15");
    expect(timerFace(inspecting, 1000)).toBe("14");
    expect(timerFace(inspecting, 15_000)).toBe("+2");
    const late = reduceTimer(inspecting, { type: "MOVE", now: 16_200 });
    expect(late).toMatchObject({ status: "running", startedAt: 16_200, penalty: 2000 });
    const solved = reduceTimer(late, { type: "SETTLED", solved: true, lastMoveAt: 18_200 });
    expect(resultMs(solved, 18_200)).toBe(4000);
    expect(timerFace(solved, 18_200)).toBe("2.00+");
  });

  test("no move by 17 seconds is DNF, and a move after 17 does not start", () => {
    const inspecting = reduceTimer(
      reduceTimer(initialTimer(), { type: "SCRAMBLED", scramble: "R" }),
      { type: "START_INSPECTION", now: 0 },
    );
    const expired = reduceTimer(inspecting, { type: "TICK", now: 17_000 });
    expect(expired).toMatchObject({ status: "dnf", penalty: "DNF" });
    expect(reduceTimer(expired, { type: "MOVE", now: 18_000 }).status).toBe("dnf");
    expect(timerFace(expired, 18_000)).toBe("DNF");
  });

  test("give up is DNF only while the timer is running", () => {
    const running = reduceTimer(
      reduceTimer(initialTimer(), { type: "SCRAMBLED", scramble: "R" }),
      { type: "MOVE", now: 10 },
    );
    expect(reduceTimer(running, { type: "GIVE_UP", now: 80 })).toMatchObject({
      status: "dnf",
      penalty: "DNF",
      stoppedAt: 80,
    });
    const idle = reduceTimer(initialTimer(), { type: "SCRAMBLED", scramble: "R" });
    expect(reduceTimer(idle, { type: "GIVE_UP", now: 80 }).status).toBe("idle");
  });

  test("covers idle, inspection, and formatting edges", () => {
    expect(reduceTimer(initialTimer(), { type: "MOVE", now: 5 }).status).toBe("idle");
    expect(reduceTimer(initialTimer(), { type: "START_INSPECTION", now: 5 }).status).toBe("idle");
    const loaded = reduceTimer(initialTimer(), { type: "SCRAMBLED", scramble: "R U" });
    expect(reduceTimer(loaded, { type: "TICK", now: 20 })).toBe(loaded);
    const inspecting = reduceTimer(loaded, { type: "START_INSPECTION", now: 0 });
    expect(reduceTimer(inspecting, { type: "MOVE", now: 17_500 }).status).toBe("dnf");
    const early = reduceTimer(inspecting, { type: "MOVE", now: 1000 });
    expect(early.penalty).toBe(0);
    const running = reduceTimer(early, { type: "MOVE", now: 4000 });
    expect(elapsedMs(running, 4500)).toBe(3500);
    expect(timerFace(running, 4500)).toBe("3.50");
    expect(elapsedMs(initialTimer(), 10)).toBe(0);
    expect(formatTime(75_000)).toBe("1:15.00");
    expect(reduceTimer(loaded, { type: "NEW" }).scramble).toBe("R U");
    const solved = reduceTimer(running, { type: "SETTLED", solved: true, lastMoveAt: null });
    expect(solved.stoppedAt).toBe(1000);
  });
});
