import { FELT, STICKERS } from "../cube/palette";

export type ShareCard =
  | {
      kind: "solve";
      sizeLabel: string;
      time: string;
      moves: number;
      best?: string;
      ao5?: string;
      date: string;
      url: string;
    }
  | {
      kind: "graduation";
      sizeLabel: string;
      moves: number;
      url: string;
    };

const WIDTH = 1200;
const HEIGHT = 630;

export async function renderShareCard(card: ShareCard): Promise<Blob> {
  await document.fonts.load('700 72px "Barlow Condensed"');
  await document.fonts.load('600 28px "IBM Plex Mono"');
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas is unavailable");
  }
  drawShareCard(context, card);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) {
    throw new Error("Could not draw the share card");
  }
  return blob;
}

export function drawShareCard(context: CanvasRenderingContext2D, card: ShareCard): void {
  context.clearRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = FELT;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.strokeStyle = "#083222";
  context.lineWidth = 28;
  context.strokeRect(14, 14, WIDTH - 28, HEIGHT - 28);
  context.strokeStyle = "#d5e3cc";
  context.lineWidth = 2;
  context.strokeRect(36, 36, WIDTH - 72, HEIGHT - 72);

  drawCube(context, 250, 390);

  context.fillStyle = "#F7F8F4";
  context.fillRect(690, 70, 450, 490);
  context.fillStyle = "#1A1814";
  context.textAlign = "left";
  context.textBaseline = "top";

  if (card.kind === "solve") {
    drawSolve(context, card);
    return;
  }
  drawGraduation(context, card);
}

function drawSolve(context: CanvasRenderingContext2D, card: Extract<ShareCard, { kind: "solve" }>): void {
  context.font = '700 72px "Barlow Condensed"';
  wrapText(context, `${card.sizeLabel} in ${card.time}`, 730, 110, 380, 68);
  context.font = '600 32px "IBM Plex Mono"';
  context.fillText(`${card.moves} moves`, 730, 280);
  const stats = statLine(card);
  if (stats) {
    context.font = '600 24px "IBM Plex Mono"';
    wrapText(context, stats, 730, 340, 380, 32);
  }
  context.font = '600 22px "IBM Plex Mono"';
  context.fillText(card.date, 730, 450);
  context.fillText(card.url, 730, 490);
}

function drawGraduation(context: CanvasRenderingContext2D, card: Extract<ShareCard, { kind: "graduation" }>): void {
  context.font = '700 64px "Barlow Condensed"';
  wrapText(context, `I learned to solve a ${card.sizeLabel}`, 730, 140, 380, 62);
  context.font = '600 26px "IBM Plex Mono"';
  wrapText(context, `First solve on my own · ${card.moves} moves`, 730, 320, 380, 34);
  context.font = '600 22px "IBM Plex Mono"';
  context.fillText(card.url, 730, 490);
}

function statLine(card: Extract<ShareCard, { kind: "solve" }>): string {
  const parts = [];
  if (card.best) {
    parts.push(`Best ${card.best}`);
  }
  if (card.ao5) {
    parts.push(`ao5 ${card.ao5}`);
  }
  return parts.join(" · ");
}

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): void {
  const words = text.split(" ");
  let line = "";
  let top = y;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width > maxWidth && line) {
      context.fillText(line, x, top);
      line = word;
      top += lineHeight;
    } else {
      line = next;
    }
  }
  context.fillText(line, x, top);
}

function drawCube(context: CanvasRenderingContext2D, originX: number, originY: number): void {
  const cell = 42;
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      face(
        context,
        [
          point(originX, originY, col, 3, row, cell),
          point(originX, originY, col + 1, 3, row, cell),
          point(originX, originY, col + 1, 3, row + 1, cell),
          point(originX, originY, col, 3, row + 1, cell),
        ],
        STICKERS.white,
      );
    }
  }
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      face(
        context,
        [
          point(originX, originY, col, 3 - row, 3, cell),
          point(originX, originY, col + 1, 3 - row, 3, cell),
          point(originX, originY, col + 1, 2 - row, 3, cell),
          point(originX, originY, col, 2 - row, 3, cell),
        ],
        STICKERS.green,
      );
      face(
        context,
        [
          point(originX, originY, 3, 3 - row, col, cell),
          point(originX, originY, 3, 3 - row, col + 1, cell),
          point(originX, originY, 3, 2 - row, col + 1, cell),
          point(originX, originY, 3, 2 - row, col, cell),
        ],
        STICKERS.red,
      );
    }
  }
}

function point(
  originX: number,
  originY: number,
  x: number,
  y: number,
  z: number,
  cell: number,
): [number, number] {
  return [originX + (x - z) * cell * 0.86, originY + (x + z) * cell * 0.5 - y * cell];
}

function face(context: CanvasRenderingContext2D, corners: Array<[number, number]>, fill: string): void {
  const shrunk = inset(corners, 0.08);
  context.beginPath();
  shrunk.forEach(([x, y], index) => {
    if (index === 0) {
      context.moveTo(x, y);
      return;
    }
    context.lineTo(x, y);
  });
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  context.strokeStyle = "#1A1814";
  context.lineWidth = 2;
  context.stroke();
}

function inset(corners: Array<[number, number]>, amount: number): Array<[number, number]> {
  const center = corners.reduce(
    (sum, corner) => [sum[0] + corner[0] / corners.length, sum[1] + corner[1] / corners.length],
    [0, 0],
  );
  return corners.map(([x, y]) => [x + (center[0] - x) * amount, y + (center[1] - y) * amount]);
}
