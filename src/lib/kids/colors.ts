// Färger och slump för barntavlorna (bokstavslagret). Allt är deterministiskt
// så att förhandsvisning och tryckfil blir identiska.
import { KIDS_PALETTE_IDS, type KidsPaletteId } from "./ids";
export { KIDS_PALETTE_IDS, type KidsPaletteId };

/** Slump med frö (xorshift32). Samma frö ger samma serie varje gång. */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

export function hexToRgb(h: string): [number, number, number] {
  const raw = h.replace("#", "");
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw.slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgba(h: string, a: number): string {
  const [r, g, b] = hexToRgb(h);
  return `rgba(${r},${g},${b},${a})`;
}

/** Blanda två hexfärger (t = 0 ⇒ a, t = 1 ⇒ b). */
export function mix(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i]! - v) * t));
  return "#" + c.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("");
}
export const shade = (h: string, t: number): string => mix(h, "#000000", t);
export const tint = (h: string, t: number): string => mix(h, "#ffffff", t);

export interface KidsPalette {
  /** Papperet. */
  bg: string;
  /** Bokstavens huvudfärg. */
  main: string;
  /** Andra färgen i mönstren. */
  second: string;
  /** Accent: kinder, hjärtan, markeringar. */
  accent: string;
  /** Text. */
  ink: string;
  /** Ljus grundton (blommiga bokstäver). */
  soft: string;
}


export const KIDS_PALETTES: Record<KidsPaletteId, KidsPalette> = {
  salvia: { bg: "#F2F0E8", main: "#93AA90", second: "#DCCBB0", accent: "#D08B73", ink: "#3D4A3C", soft: "#E3E8DC" },
  sand: { bg: "#F7F1E8", main: "#D6B48F", second: "#EAD9C2", accent: "#B98058", ink: "#5A4636", soft: "#EFE4D4" },
  dimbla: { bg: "#EEF2F4", main: "#8EA8C0", second: "#CCD9E3", accent: "#E3AE98", ink: "#2F3E4C", soft: "#DFE7EE" },
  rosa: { bg: "#FAF1EE", main: "#E2A79E", second: "#F2D6CF", accent: "#A9676A", ink: "#5B3A3A", soft: "#F5E1DC" },
  ockra: { bg: "#F7F1E2", main: "#D9A548", second: "#EDD39C", accent: "#7F9A86", ink: "#4A3A24", soft: "#F1E5C8" },
  neutral: { bg: "#F4F1EC", main: "#BFB3A5", second: "#E3DCD2", accent: "#8C7D6D", ink: "#3A3631", soft: "#EAE5DD" },
};

/** Textfärgerna som följer paletten (textlager med kidsInk). */
export function kidsInkColor(p: KidsPalette, kind: "ink" | "soft" | "accent"): string {
  if (kind === "accent") return p.accent;
  if (kind === "soft") return mix(p.ink, p.bg, 0.22);
  return p.ink;
}

/** Gemensamma detaljfärger i alla scener (gul sol, gröna strån m.m.). */
export const SCENE = {
  sun: "#EEC673",
  yellow: "#E9C46A",
  gold: "#E9B949",
  green: "#7E9B72",
  ink: "#3B2E28",
  sky: "#8EA8C0",
  coral: "#E3A08C",
} as const;
