// Text i platslagret: rader som krymps till bredden och stycken som bryts och
// krymps tills de ryms. Måtten är tavelpixlar (900 på framsidans kortsida).
import { LOCALES } from "@/lib/nature/format";
import type { SpeciesLang } from "@/lib/nature/species";

type Ctx = CanvasRenderingContext2D;

export interface Type {
  font: string;
  weight: number;
  italic?: boolean;
  size: number;
  color: string;
  /** Spärrning i em. */
  spacing?: number;
  upper?: boolean;
  /** Radavstånd som del av storleken. */
  lead?: number;
  /** Ljus kant runt bokstäverna, för text ovanpå bilden. */
  halo?: string;
}
export type Align = "left" | "center" | "right";

const setFont = (c: Ctx, t: Type, px: number) => {
  c.font = `${t.italic ? "italic " : ""}${t.weight} ${px}px "${t.font}"`;
};
const prep = (t: Type, s: string, lang: SpeciesLang) => (t.upper ? s.toLocaleUpperCase(LOCALES[lang]) : s);

export function widthOf(c: Ctx, s: string, t: Type, px = t.size): number {
  setFont(c, t, px);
  return c.measureText(s).width + Math.max(0, [...s].length - 1) * (t.spacing ?? 0) * px;
}

function paint(c: Ctx, s: string, x: number, y: number, t: Type, px: number, align: Align) {
  const w = widthOf(c, s, t, px);
  let cx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  c.fillStyle = t.color;
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
  if (t.halo) {
    c.save();
    c.strokeStyle = t.halo;
    c.lineJoin = "round";
    c.globalAlpha = 0.72;
    c.lineWidth = px * 0.34;
    c.strokeText(s, cx, y);
    c.restore();
  }
  if (!t.spacing) {
    c.fillText(s, cx, y);
    return;
  }
  for (const ch of s) {
    c.fillText(ch, cx, y);
    cx += c.measureText(ch).width + t.spacing * px;
  }
}

/** En rad med grundlinjen på y. Krymps till maxW. Ger storleken som användes. */
export function row(c: Ctx, raw: string, x: number, y: number, t: Type, maxW: number, lang: SpeciesLang, align: Align = "left"): number {
  const s = prep(t, raw, lang).trim();
  if (!s || maxW <= 0) return 0;
  let px = t.size;
  for (let i = 0; i < 8; i++) {
    const w = widthOf(c, s, t, px);
    if (w <= maxW) break;
    px *= (maxW / w) * 0.995;
  }
  paint(c, s, x, y, t, px, align);
  return px;
}

/** Bryter texten i rader som ryms inom maxW. */
export function wrap(c: Ctx, s: string, t: Type, px: number, maxW: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const w of s.split(/\s+/)) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && widthOf(c, next, t, px) > maxW) {
      out.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

export interface Fitted {
  lines: string[];
  px: number;
  h: number;
}

/** Hur ett stycke ryms: högst `most` rader och inom maxW och maxH. */
export function fit(c: Ctx, raw: string, t: Type, maxW: number, maxH: number, most: number, lang: SpeciesLang): Fitted {
  const s = prep(t, raw, lang).trim();
  const lead = t.lead ?? 1.25;
  let px = t.size;
  let lines = wrap(c, s, t, px, maxW);
  for (let i = 0; i < 24; i++) {
    const wide = Math.max(0, ...lines.map((l) => widthOf(c, l, t, px)));
    if (lines.length <= most && wide <= maxW && lines.length * lead * px <= maxH) break;
    px *= 0.94;
    lines = wrap(c, s, t, px, maxW);
  }
  return { lines, px, h: lines.length ? lines.length * lead * px : 0 };
}

/** Ritar ett stycke med överkanten på y. Ger höjden. */
export function block(c: Ctx, f: Fitted, x: number, y: number, t: Type, align: Align = "left"): number {
  const lead = t.lead ?? 1.25;
  f.lines.forEach((l, i) => paint(c, l, x, y + (i * lead + 0.5 * lead + 0.33) * f.px, t, f.px, align));
  return f.h;
}
