import { APP_NAME, SITE_URL } from "../brand";

export function solveShareText(sizeLabel: string, time: string, moves: number, appName = APP_NAME): string {
  return `I solved a ${sizeLabel} in ${time} (${moves} moves) on ${appName}`;
}

export function graduationShareText(sizeLabel: string, appName = APP_NAME): string {
  return `I just learned to solve a ${sizeLabel} on ${appName}. It checks every step on the cube itself.`;
}

export function siteUrl(): string {
  return SITE_URL || window.location.origin;
}

export function xPostUrl(text: string, url: string): string {
  return `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
}

export async function shareFiles(file: File, text: string, url: string): Promise<boolean> {
  if (!navigator.canShare?.({ files: [file] })) {
    return false;
  }
  await navigator.share({ files: [file], text, url });
  return true;
}

export function canCopyImage(): boolean {
  return typeof ClipboardItem !== "undefined" && typeof navigator.clipboard?.write === "function";
}

export async function copyImage(blob: Blob): Promise<void> {
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

export function downloadPng(blob: Blob, name = "cube.png"): void {
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
