import type { FormTheme } from "@/lib/types";

export const DEFAULT_THEME: FormTheme = {
  primaryColor: "#146c43",
  backgroundColor: "#f4efe6",
  textColor: "#1b2430",
  font: "fraunces",
  logoUrl: "",
};

export const FONTS = [
  { id: "fraunces", label: "Fraunces", stack: "var(--font-fraunces), Georgia, serif" },
  { id: "newsreader", label: "Newsreader", stack: "var(--font-newsreader), Georgia, serif" },
  { id: "literata", label: "Literata", stack: "var(--font-literata), Georgia, serif" },
  { id: "outfit", label: "Outfit", stack: "var(--font-outfit), sans-serif" },
  { id: "source-sans", label: "Source Sans 3", stack: "var(--font-source-sans), sans-serif" },
  { id: "ibm-plex", label: "IBM Plex Sans", stack: "var(--font-ibm-plex), sans-serif" },
] as const;

export type FontId = (typeof FONTS)[number]["id"];

export function isFontId(value: string): value is FontId {
  return FONTS.some((font) => font.id === value);
}

export function fontStack(font: string): string {
  return FONTS.find((item) => item.id === font)?.stack ?? FONTS[0].stack;
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function readableOn(hex: string): "#ffffff" | "#1b2430" {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return "#ffffff";
  const raw = match[1];
  const r = channel(parseInt(raw.slice(0, 2), 16));
  const g = channel(parseInt(raw.slice(2, 4), 16));
  const b = channel(parseInt(raw.slice(4, 6), 16));
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const white = 1.05 / (luminance + 0.05);
  const inkL = 0.012;
  const ink = (Math.max(luminance, inkL) + 0.05) / (Math.min(luminance, inkL) + 0.05);
  return white >= ink ? "#ffffff" : "#1b2430";
}
