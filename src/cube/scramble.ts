import { FACE_TURNS } from "./moves";

function fallbackScramble(): string {
  const moves: string[] = [];
  let lastFace = "";
  const amounts = ["", "'", "2"];
  for (let i = 0; i < 11; i += 1) {
    let face = FACE_TURNS[Math.floor(Math.random() * FACE_TURNS.length)];
    while (face === lastFace) {
      face = FACE_TURNS[Math.floor(Math.random() * FACE_TURNS.length)];
    }
    lastFace = face;
    const amount = amounts[Math.floor(Math.random() * amounts.length)];
    moves.push(`${face}${amount}`);
  }
  return moves.join(" ");
}

/** Any sequence of face turns is a legal 2×2 scramble. */
export async function legal2x2Scramble(): Promise<string> {
  return fallbackScramble();
}
