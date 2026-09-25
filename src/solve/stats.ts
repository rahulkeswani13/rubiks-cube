import type { PuzzleSize } from "../cube/size";

export type Penalty = 0 | 2000 | "DNF";

export type SolveRecord = {
  ms: number;
  moves: number;
  penalty: Penalty;
  at: number;
  scramble: string;
};

const CAP = 500;

export function solvesKey(size: PuzzleSize): string {
  return `cube-solves-v1-${size}`;
}

export function loadSolves(size: PuzzleSize): SolveRecord[] {
  try {
    const raw = localStorage.getItem(solvesKey(size));
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isRecord).slice(0, CAP);
  } catch {
    return [];
  }
}

export function saveSolves(size: PuzzleSize, solves: SolveRecord[]): void {
  localStorage.setItem(solvesKey(size), JSON.stringify(solves.slice(0, CAP)));
}

export function addSolve(size: PuzzleSize, record: SolveRecord): SolveRecord[] {
  const next = [record, ...loadSolves(size)].slice(0, CAP);
  saveSolves(size, next);
  return next;
}

export function deleteSolve(size: PuzzleSize, index: number): SolveRecord[] {
  const next = loadSolves(size).filter((_, item) => item !== index);
  saveSolves(size, next);
  return next;
}

export function clearSolves(size: PuzzleSize): void {
  localStorage.removeItem(solvesKey(size));
}

export function setPenalty(size: PuzzleSize, index: number, penalty: Penalty): SolveRecord[] {
  const solves = loadSolves(size);
  const current = solves[index];
  if (!current) {
    return solves;
  }
  solves[index] = { ...current, penalty: current.penalty === penalty ? 0 : penalty };
  saveSolves(size, solves);
  return solves;
}

export function effectiveMs(record: SolveRecord): number | "DNF" {
  if (record.penalty === "DNF") {
    return "DNF";
  }
  return record.ms + record.penalty;
}

export function best(solves: SolveRecord[]): number | null {
  const times = solves.map(effectiveMs).filter((time): time is number => time !== "DNF");
  if (times.length === 0) {
    return null;
  }
  return Math.min(...times);
}

export function ao5(solves: SolveRecord[]): number | "DNF" | null {
  const recent = solves.slice(0, 5);
  if (recent.length < 5) {
    return null;
  }
  const dnfs = recent.filter((record) => record.penalty === "DNF").length;
  if (dnfs >= 2) {
    return "DNF";
  }
  const ranked = [...recent].sort((left, right) => compareSolve(left, right));
  const middle = ranked.slice(1, 4);
  const total = middle.reduce((sum, record) => {
    const time = effectiveMs(record);
    return sum + (time === "DNF" ? 0 : time);
  }, 0);
  return Math.round(total / 3);
}

export function formatStat(value: number | "DNF" | null): string {
  if (value == null) {
    return "–";
  }
  if (value === "DNF") {
    return "DNF";
  }
  return formatSolveTime(value);
}

export function formatSolveTime(ms: number): string {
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

function compareSolve(left: SolveRecord, right: SolveRecord): number {
  const leftTime = effectiveMs(left);
  const rightTime = effectiveMs(right);
  if (leftTime === "DNF") {
    return 1;
  }
  if (rightTime === "DNF") {
    return -1;
  }
  return leftTime - rightTime;
}

function isRecord(value: unknown): value is SolveRecord {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Partial<SolveRecord>;
  return (
    typeof record.ms === "number" &&
    typeof record.moves === "number" &&
    (record.penalty === 0 || record.penalty === 2000 || record.penalty === "DNF") &&
    typeof record.at === "number" &&
    typeof record.scramble === "string"
  );
}
