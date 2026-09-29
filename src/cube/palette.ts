export const FELT = "#12824E";
export const DIM_TARGET = "#2B2F2B";
export const CUBING_PIN = "0.63.6";

export const STICKERS = {
  white: "#F5F3EC",
  yellow: "#F6C343",
  red: "#D0343F",
  orange: "#F07C24",
  green: "#34B05F",
  blue: "#2563C9",
} as const;

export type StickerName = keyof typeof STICKERS;

export const THEMES = {
  dark: {
    table: "#232722",
    onTable: "#E7EEE6",
    paper: "#E7EEE6",
    paperRaised: "#F7F8F4",
    ink: "#1A1814",
    muted: "#243028",
    mat: "#12824E",
  },
  light: {
    table: "#D5DFD4",
    onTable: "#1A1814",
    paper: "#F7F8F4",
    paperRaised: "#FFFFFF",
    ink: "#1A1814",
    muted: "#243028",
    mat: "#0F7A48",
  },
} as const;

export type ThemeName = keyof typeof THEMES;
export type SurfaceName = keyof (typeof THEMES)["dark"];

const TEXT_PAIRS: Array<[SurfaceName, SurfaceName]> = [
  ["onTable", "table"],
  ["ink", "paper"],
  ["ink", "paperRaised"],
  ["muted", "paper"],
  ["muted", "paperRaised"],
  ["paperRaised", "mat"],
];

export function textPairs(theme: ThemeName): Array<{ foreground: string; background: string }> {
  return TEXT_PAIRS.map(([foreground, background]) => ({
    foreground: THEMES[theme][foreground],
    background: THEMES[theme][background],
  }));
}

export function mixToward(hex: string, toward: string, amount: number): string {
  const from = rgb(hex);
  const target = rgb(toward);
  const mixed = from.map((channel, index) =>
    Math.round(channel * (1 - amount) + target[index] * amount),
  );
  return hexFrom(mixed);
}

export function dimColor(hex: string): string {
  return mixToward(hex, DIM_TARGET, 0.65);
}

export function contrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

export function applyFaceColors(root: HTMLElement = document.documentElement): void {
  for (const [name, hex] of Object.entries(STICKERS)) {
    root.style.setProperty(`--face-${name}`, hex);
    root.style.setProperty(`--face-${name}-dim`, dimColor(hex));
  }
}

function rgb(hex: string): [number, number, number] {
  const value = hex.replace("#", "");
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
}

function hexFrom(channels: number[]): string {
  return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

function luminance(hex: string): number {
  const channels = rgb(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}
