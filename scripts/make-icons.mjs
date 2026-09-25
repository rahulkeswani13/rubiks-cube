import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const svg = readFileSync("public/favicon.svg", "utf8");
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage();

const sizes = [
  ["public/favicon-32.png", 32],
  ["public/apple-touch-icon.png", 180],
  ["public/icon-192.png", 192],
  ["public/icon-512.png", 512],
];

for (const [file, size] of sizes) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>html,body{margin:0;background:#12824E}</style>${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}`,
  );
  await page.screenshot({ path: file, clip: { x: 0, y: 0, width: size, height: size } });
}

const png = readFileSync("public/favicon-32.png");
writeFileSync("public/favicon.ico", pngToIco(png, 32));
unlinkSync("public/favicon-32.png");
await browser.close();

function pngToIco(png, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  const entry = Buffer.alloc(16);
  entry[0] = size === 256 ? 0 : size;
  entry[1] = size === 256 ? 0 : size;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(22, 12);
  return Buffer.concat([header, entry, png]);
}
