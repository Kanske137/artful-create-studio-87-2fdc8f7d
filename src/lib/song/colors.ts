// Låttavlornas färgval: bakgrund och motivfärg (ljudvågen, vinylskivans
// etikett eller låttexten). Kundens val skrivs in i den aktiva stilens lager,
// så förhandsvisning, tryckfil och mockuper får samma färger. Texter som
// skulle bli svårlästa mot bakgrunden byts automatiskt mot ljus/mörk färg.
import type { TemplateLayer } from "@/lib/template-schema";

/** Bakgrunder i låtpanelen (ljusa först, mörka sist). */
export const SONG_BACKGROUNDS = [
  "#F4F1EA",
  "#FFFFFF",
  "#F3E3E0",
  "#E4EADF",
  "#E9E1D3",
  "#16213E",
  "#2B2B2B",
  "#0E0E0E",
] as const;

/** Motivfärger, om mallen inte anger egna (songOptions.colors). */
export const SONG_ACCENTS = [
  "#1E1E1E",
  "#FFFFFF",
  "#B4535E",
  "#7A2E3A",
  "#D9825B",
  "#C9A227",
  "#E3C58F",
  "#6B8F71",
  "#2F4858",
  "#9A7AA0",
] as const;

const LIGHT_INK = "#F5F1E8";
const DARK_INK = "#1E1E1E";

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Relativ luminans (WCAG) för #RRGGBB; okänd färg räknas som ljus. */
export function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return 1;
  const n = parseInt(m[1]!, 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

export function isDark(hex: string): boolean {
  return luminance(hex) < 0.18;
}

/** Behåll färgen om den syns mot bakgrunden, annars ljus eller mörk text. */
export function ensureContrast(color: string, bg: string, min = 3): string {
  if (contrastRatio(color, bg) >= min) return color;
  return isDark(bg) ? LIGHT_INK : DARK_INK;
}

export type LayerPatch = { id: string; patch: Record<string, unknown> };

/**
 * Färgändringar för den aktiva stilens lager, räknat från stilens
 * ursprungliga lager (originals) så att valen kan ångras.
 */
export function songColorPatches(
  originals: TemplateLayer[],
  current: TemplateLayer[],
  bg: string,
  accent: string | null,
): LayerPatch[] {
  const byId = new Map(originals.map((l) => [l.id, l]));
  const out: LayerPatch[] = [];
  const push = (cur: TemplateLayer, patch: Record<string, unknown>) => {
    const d = cur.defaults as Record<string, unknown>;
    const diff = Object.fromEntries(Object.entries(patch).filter(([k, v]) => d[k] !== v));
    if (Object.keys(diff).length) out.push({ id: cur.id, patch: diff });
  };
  for (const cur of current) {
    const orig = byId.get(cur.id) ?? cur;
    if (cur.type === "text" && orig.type === "text") {
      push(cur, { color: ensureContrast(orig.defaults.color, bg) });
    } else if (cur.type === "waveform" && orig.type === "waveform") {
      push(cur, { color: accent ?? ensureContrast(orig.defaults.color, bg, 2) });
    } else if (cur.type === "lyrics" && orig.type === "lyrics") {
      const d = orig.defaults;
      if (d.style === "spiral") {
        push(cur, {
          color: ensureContrast(d.color, bg),
          discColor: accent ?? d.discColor,
          holeColor: bg,
        });
      } else {
        push(cur, { color: accent ?? ensureContrast(d.color, bg) });
      }
    }
  }
  return out;
}
