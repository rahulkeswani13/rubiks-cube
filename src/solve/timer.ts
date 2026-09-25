export type TimerStatus = "idle" | "inspecting" | "running" | "solved" | "dnf";

export type Penalty = 0 | 2000 | "DNF";

export type TimerState = {
  status: TimerStatus;
  scramble: string;
  startedAt: number | null;
  stoppedAt: number | null;
  inspectionStartedAt: number | null;
  moves: number;
  penalty: Penalty;
};

export type TimerEvent =
  | { type: "SCRAMBLED"; scramble: string }
  | { type: "START_INSPECTION"; now: number }
  | { type: "MOVE"; now: number }
  | { type: "SETTLED"; solved: boolean; lastMoveAt: number | null }
  | { type: "GIVE_UP"; now: number }
  | { type: "NEW" }
  | { type: "TICK"; now: number };

const INSPECTION_MS = 15_000;
const INSPECTION_LIMIT_MS = 17_000;

export function initialTimer(): TimerState {
  return {
    status: "idle",
    scramble: "",
    startedAt: null,
    stoppedAt: null,
    inspectionStartedAt: null,
    moves: 0,
    penalty: 0,
  };
}

export function reduceTimer(state: TimerState, event: TimerEvent): TimerState {
  switch (event.type) {
    case "SCRAMBLED":
      return { ...initialTimer(), status: "idle", scramble: event.scramble };
    case "NEW":
      return { ...initialTimer(), scramble: state.scramble };
    case "START_INSPECTION":
      if (state.status !== "idle" || !state.scramble) {
        return state;
      }
      return {
        ...state,
        status: "inspecting",
        inspectionStartedAt: event.now,
        penalty: 0,
        moves: 0,
        startedAt: null,
        stoppedAt: null,
      };
    case "TICK":
      return expireInspection(state, event.now);
    case "MOVE":
      return applyMove(state, event.now);
    case "SETTLED":
      if (state.status !== "running" || !event.solved || state.startedAt == null) {
        return state;
      }
      return {
        ...state,
        status: "solved",
        stoppedAt: event.lastMoveAt ?? state.startedAt,
      };
    case "GIVE_UP":
      if (state.status !== "running") {
        return state;
      }
      return { ...state, status: "dnf", penalty: "DNF", stoppedAt: event.now };
    default: {
      const exhaustive: never = event;
      return exhaustive;
    }
  }
}

function applyMove(state: TimerState, now: number): TimerState {
  if (state.status === "running") {
    return { ...state, moves: state.moves + 1 };
  }
  if (state.status === "inspecting") {
    const expired = expireInspection(state, now);
    if (expired.status === "dnf") {
      return expired;
    }
    const elapsed = now - (state.inspectionStartedAt ?? now);
    return {
      ...state,
      status: "running",
      startedAt: now,
      stoppedAt: null,
      moves: 1,
      penalty: elapsed >= INSPECTION_MS ? 2000 : 0,
    };
  }
  if (state.status === "idle" && state.scramble) {
    return { ...state, status: "running", startedAt: now, moves: 1, penalty: 0, stoppedAt: null };
  }
  return state;
}

function expireInspection(state: TimerState, now: number): TimerState {
  if (state.status !== "inspecting" || state.inspectionStartedAt == null) {
    return state;
  }
  if (now - state.inspectionStartedAt < INSPECTION_LIMIT_MS) {
    return state;
  }
  return {
    ...state,
    status: "dnf",
    penalty: "DNF",
    stoppedAt: state.inspectionStartedAt + INSPECTION_LIMIT_MS,
    startedAt: null,
  };
}

export function elapsedMs(state: TimerState, now: number): number {
  if (state.startedAt == null) {
    return 0;
  }
  const end = state.stoppedAt ?? now;
  return Math.max(0, end - state.startedAt);
}

export function resultMs(state: TimerState, now: number): number {
  return elapsedMs(state, now) + (state.penalty === 2000 ? 2000 : 0);
}

export function timerFace(state: TimerState, now: number): string {
  if (state.status === "inspecting" && state.inspectionStartedAt != null) {
    const elapsed = now - state.inspectionStartedAt;
    if (elapsed >= INSPECTION_MS) {
      return "+2";
    }
    const secondsLeft = Math.ceil((INSPECTION_MS - elapsed) / 1000);
    return String(Math.max(0, secondsLeft));
  }
  if (state.status === "dnf" || state.penalty === "DNF") {
    return "DNF";
  }
  const face = formatTime(elapsedMs(state, now));
  return state.penalty === 2000 && state.status === "solved" ? `${face}+` : face;
}

export function formatTime(ms: number): string {
  const clamped = Math.max(0, Math.round(ms));
  const minutes = Math.floor(clamped / 60_000);
  const seconds = Math.floor((clamped % 60_000) / 1000);
  const centis = Math.floor((clamped % 1000) / 10);
  const fraction = String(centis).padStart(2, "0");
  if (minutes > 0) {
    return `${minutes}:${String(seconds).padStart(2, "0")}.${fraction}`;
  }
  return `${seconds}.${fraction}`;
}
