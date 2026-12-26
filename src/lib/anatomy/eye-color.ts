// Egen ögonfärg på iristavlan: kunden ställer in färgen i en palett eller
// hämtar den från ett foto på ögat med pipetten. Ur den enda färgen räknas
// irisens ljusa och mörka fibrer och ringen kring pupillen ut, så att en egen
// färg ser lika levande ut som de fem färdiga. Allt sker i webbläsaren.
import type { AnatomyPerson } from "@/lib/template-schema";
import type { SpeciesLang } from "@/lib/nature/species";
import { EYE_PALETTES, type EyeColor, type IrisPalette } from "./draw/iris";
import { EYE_COLOR_NAMES, type EyeColorId } from "./labels";

type Rgb = [number, number, number];
type Lab = [number, number, number];

const HEX = /^#[0-9a-f]{6}$/i;
export const isHex = (v: string | null | undefined): v is string => !!v && HEX.test(v);

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export function hexToRgb(h: string): Rgb {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex([r, g, b]: Rgb): string {
  return "#" + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("").toUpperCase();
}

// ---------- OKLab: avstånd och blandningar som ögat uppfattar dem ----------

const toLinear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055);

export function hexToLab(h: string): Lab {
  const [r, g, b] = hexToRgb(h).map(toLinear) as Rgb;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function labToHex([L, a, b]: Lab): string {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return rgbToHex([
    fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ]);
}
const dist = (p: Lab, q: Lab) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

const PRESETS = (Object.keys(EYE_PALETTES) as EyeColor[]).map((id) => {
  const p = EYE_PALETTES[id];
  return { id, base: hexToLab(p.base), light: hexToLab(p.light), dark: hexToLab(p.dark), inner: hexToLab(p.inner), fleck: p.fleck ? hexToLab(p.fleck) : null };
});

/** Kulören utan hänsyn till hur blek färgen är: ljusblå ögon heter också blå. */
const tint = ([L, a, b]: Lab): Lab => {
  const c = Math.hypot(a, b) || 1;
  return [L * 0.35, (a / c) * 0.08, (b / c) * 0.08];
};

/** Den färdiga ögonfärg som ligger närmast (namnet på tavlan och i kundvagnen). */
export function nearestEyeColor(hex: string): EyeColorId {
  const c = hexToLab(hex);
  if (Math.hypot(c[1], c[2]) < 0.03) return c[0] < 0.32 ? "brown" : "gray";
  const t = tint(c);
  return PRESETS.filter((p) => p.id !== "gray").reduce((best, p) => (dist(t, tint(p.base)) < dist(t, tint(best.base)) ? p : best)).id;
}

/** Irisens färger ur en enda färg: de färdiga ögonfärgerna vägs efter hur nära
 *  de ligger, så att blå ögon får ljusa trådar och bruna får varma. */
export function irisPalette(hex: string): IrisPalette {
  const c = hexToLab(hex);
  const w = PRESETS.map((p) => 1 / (dist(c, p.base) ** 2 + 0.0004) ** 1.5);
  const sum = w.reduce((a, b) => a + b, 0);
  const mean = (pick: (p: (typeof PRESETS)[number]) => Lab): Lab => {
    const out: Lab = [0, 0, 0];
    PRESETS.forEach((p, i) => {
      const v = pick(p);
      for (let k = 0; k < 3; k++) out[k]! += (v[k]! * w[i]!) / sum;
    });
    return out;
  };
  const shift = (key: "light" | "dark"): string => {
    const d = mean((p) => [p[key][0] - p.base[0], p[key][1] - p.base[1], p[key][2] - p.base[2]]);
    return labToHex([clamp(c[0] + d[0], 0.08, 0.97), c[1] + d[1], c[2] + d[2]]);
  };
  // Fräknar bara när de närmaste ögonfärgerna har det.
  const freckled = PRESETS.reduce((a, p, i) => a + (p.fleck ? w[i]! : 0), 0) / sum;
  return {
    base: hex.toUpperCase(),
    light: shift("light"),
    dark: shift("dark"),
    inner: labToHex(mean((p) => p.inner)),
    ...(freckled > 0.5 ? { fleck: labToHex(mean((p) => p.fleck ?? p.dark)) } : {}),
  };
}

/** Namnet under ögat: kundens eget, annars den närmaste färgens. */
export function eyeLabel(p: AnatomyPerson, lang: SpeciesLang): string {
  if (p.eyeHex) return p.eyeName?.trim() || EYE_COLOR_NAMES[nearestEyeColor(p.eyeHex)][lang];
  return EYE_COLOR_NAMES[(p.eye ?? "blue") as EyeColorId][lang];
}

/** Vanliga ögonfärger, från ljusblå till nästan svart. */
export const EYE_TONES = [
  "#A9C7DB", "#7FA9C6", "#5B8DB4", "#3F6E9A", "#2F5478", "#8FA7AE", "#7A8892", "#5D6B73",
  "#8FB0A0", "#7D9C7A", "#6A8A4C", "#55703F", "#7F8B55", "#948A4E", "#7C6E38", "#9A7B3C",
  "#B98A45", "#A5692E", "#8A5527", "#6A3C1C", "#553018", "#432413", "#33190D", "#23120A",
] as const;

// ---------- paletten (nyans, mättnad, ljushet) ----------

export type Hsv = [number, number, number];

export function hexToHsv(h: string): Hsv {
  const [r, g, b] = hexToRgb(h).map((v) => v / 255) as Rgb;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  const hue = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue * 60, max ? d / max : 0, max];
}
export function hsvToHex([h, s, v]: Hsv): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return 255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)));
  };
  return rgbToHex([f(5), f(3), f(1)]);
}

// ---------- pipetten ----------

/** Färgen kring en punkt i fotot. Reflexer (de ljusaste pixlarna) och ögonfransar
 *  (de mörkaste) räknas bort. data: RGBA, w: bildens bredd. */
export function sampleColor(data: Uint8ClampedArray, w: number, h: number, cx: number, cy: number, radius: number): string | null {
  const px: Array<{ l: number; c: Rgb }> = [];
  const r = Math.max(1, Math.round(radius));
  for (let y = Math.max(0, Math.round(cy) - r); y <= Math.min(h - 1, Math.round(cy) + r); y++) {
    for (let x = Math.max(0, Math.round(cx) - r); x <= Math.min(w - 1, Math.round(cx) + r); x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 > r * r + 0.5) continue;
      const i = (y * w + x) * 4;
      if (data[i + 3]! < 128) continue;
      const c: Rgb = [data[i]!, data[i + 1]!, data[i + 2]!];
      px.push({ l: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], c });
    }
  }
  if (!px.length) return null;
  px.sort((a, b) => a.l - b.l);
  const mid = px.length < 8 ? px : px.slice(Math.floor(px.length * 0.2), Math.ceil(px.length * 0.75));
  const sum = mid.reduce<Rgb>((a, { c }) => [a[0] + c[0], a[1] + c[1], a[2] + c[2]], [0, 0, 0]);
  return rgbToHex(sum.map((v) => v / mid.length) as Rgb);
}
