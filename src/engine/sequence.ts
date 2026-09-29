export type SequenceProgress = {
  matched: number;
  reps: number;
};

function normalize(move: string): string {
  const trimmed = move.trim();
  if (trimmed.endsWith("2'") || trimmed.endsWith("'2")) {
    return `${trimmed[0]}2`;
  }
  return trimmed;
}

function sameMoves(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((move, index) => move === right[index]);
}

export function matchProgress(history: string[], moves: string[]): SequenceProgress {
  const past = history.filter((move) => !/^[xyz](?:2|')?$/.test(move)).map(normalize);
  const target = moves.map(normalize);
  let matched = 0;
  const limit = Math.min(past.length, target.length);
  for (let length = limit; length > 0; length -= 1) {
    if (sameMoves(past.slice(past.length - length), target.slice(0, length))) {
      matched = length;
      break;
    }
  }
  return { matched, reps: fullReps(past, target) };
}

function fullReps(past: string[], target: string[]): number {
  if (target.length === 0) {
    return 0;
  }
  let end = past.length;
  for (let length = target.length - 1; length > 0; length -= 1) {
    if (end >= length && sameMoves(past.slice(end - length), target.slice(0, length))) {
      end -= length;
      break;
    }
  }
  let reps = 0;
  while (end >= target.length && sameMoves(past.slice(end - target.length, end), target)) {
    reps += 1;
    end -= target.length;
  }
  return reps;
}
