// Fångsttavlans fångstlager: fisken stort, fisken på en linjal i rätt skala,
// flera fångster under varandra, mått i kolumner och ett fångstbevis i
// tabellform (designförslagen i design/natur/fangst.mjs, godkända av Akram
// 17 dec 2026). Samma kod ritar editorns förhandsvisning och tryckfilen. Allt
// ritas inom lagrets ruta: texterna krymps tills de ryms, och fiskarna skalas
// efter rutan.
import type { CatchDefaults, CatchEntry } from "@/lib/template-schema";
import { A4_SHORT_PT } from "@/lib/text-typography";
import { FIGURE_BOX } from "./bbox";
import { drawFish } from "./draw/fish";
import { makeStyle, type Style } from "./draw/flowers";
import { CATCH_LABELS, catchFish, catchLine, formatDate, formatDayMonth, formatLength, formatWeight, formatYear } from "./catch";
import { LOCALES } from "./format";
import type { SpeciesLang } from "./species";

type Ctx = CanvasRenderingContext2D;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CatchRenderOpts {
  lang: SpeciesLang;
  /** Framsidans kortsida i px: typsnitt i pt och linjebredder följer den. */
  shortPx: number;
}

const ptPx = (pt: number, shortPx: number) => (pt / A4_SHORT_PT) * shortPx;

/** Fångsterna som stilen visar (högst maxCatches, minst en). */
export function shownCatches(d: Pick<CatchDefaults, "catches" | "maxCatches">): CatchEntry[] {
  const list = d.catches.length ? d.catches : [{ species: "gadda" }];
  return list.slice(0, Math.max(1, d.maxCatches)).map((c) => ({ ...c, species: catchFish(c.species).id }));
}

function styleFor(d: CatchDefaults, o: CatchRenderOpts): Style {
  return makeStyle(d.mode, { paper: d.paper, lineColor: d.mode === "line" ? d.lineColor ?? d.ink : undefined, scale: o.shortPx / 900 });
}

/** Fiskens yta i fiskens egen längdenhet (nos x=0, stjärtspets x=1, mittlinjen y=0). */
export function fishBox(id: string): [number, number, number, number] {
  const b = FIGURE_BOX[id]?.body;
  return b ? [b[0], b[1], b[2], b[3]] : [-0.012, -0.25, 1.013, 0.18];
}

// ------------------------------------------------------------ text

interface TextSpec {
  family: string;
  weight: number;
  italic?: boolean;
  px: number;
  color: string;
  spacing?: number;
  upper?: boolean;
}

function setFont(ctx: Ctx, t: TextSpec, px: number): void {
  ctx.font = `${t.italic ? "italic " : ""}${t.weight} ${px}px "${t.family}"`;
}

function trackedWidth(ctx: Ctx, s: string, spacingPx: number): number {
  return ctx.measureText(s).width + Math.max(0, [...s].length - 1) * spacingPx;
}

/** Ritar en rad med baslinjen y; krymper tills den ryms i maxW (utan nedre
 *  gräns, så att texten aldrig hamnar utanför lagret). align "center": x är
 *  mitten, "left": x är vänsterkanten. */
function drawLine(ctx: Ctx, raw: string, x: number, y: number, t: TextSpec, maxW: number, lang: SpeciesLang, align: "center" | "left" = "center"): void {
  const s = t.upper ? raw.toLocaleUpperCase(LOCALES[lang]) : raw;
  if (!s.trim() || maxW <= 0) return;
  let px = t.px;
  setFont(ctx, t, px);
  let w = trackedWidth(ctx, s, (t.spacing ?? 0) * px);
  for (let i = 0; i < 8 && w > maxW; i++) {
    px *= (maxW / w) * 0.995;
    setFont(ctx, t, px);
    w = trackedWidth(ctx, s, (t.spacing ?? 0) * px);
  }
  ctx.fillStyle = t.color;
  ctx.textBaseline = "alphabetic";
  const sp = (t.spacing ?? 0) * px;
  let cx = align === "center" ? x - w / 2 : x;
  if (!sp) {
    ctx.textAlign = "left";
    ctx.fillText(s, cx, y);
    return;
  }
  ctx.textAlign = "left";
  for (const ch of s) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + sp;
  }
}

const valueSpec = (d: CatchDefaults, o: CatchRenderOpts, extra: Partial<TextSpec> = {}): TextSpec => ({
  family: d.valueFont,
  weight: d.valueWeight,
  italic: d.valueItalic,
  px: ptPx(d.valuePt, o.shortPx),
  color: d.ink,
  ...extra,
});
const labelSpec = (d: CatchDefaults, o: CatchRenderOpts, extra: Partial<TextSpec> = {}): TextSpec => ({
  family: d.labelFont,
  weight: d.labelWeight,
  px: ptPx(d.labelPt, o.shortPx),
  color: d.soft,
  spacing: 0.35,
  upper: true,
  ...extra,
});

// ------------------------------------------------------------ fiskarna

/** Ritar fisken så stor som möjligt inom rutan, centrerad. */
function fishIn(ctx: Ctx, id: string, r: Rect, st: Style, seed = 3): void {
  const [x0, y0, x1, y1] = fishBox(id);
  const L = Math.min(r.w / (x1 - x0), r.h / (y1 - y0));
  if (!(L > 0)) return;
  const x = r.x + (r.w - L * (x1 - x0)) / 2 - L * x0;
  const y = r.y + (r.h - L * (y1 - y0)) / 2 - L * y0;
  drawFish(ctx, { id, x, y, L, st, seed });
}

function drawSingle(ctx: Ctx, r: Rect, d: CatchDefaults, o: CatchRenderOpts): void {
  const c = shownCatches(d)[0]!;
  fishIn(ctx, c.species, r, styleFor(d, o));
}

/** Säsongens fångster: fiskarna under varandra med en rad under varje. Längre
 *  fiskar ritas större (men aldrig mindre än 60 % av den längsta). */
function drawList(ctx: Ctx, r: Rect, d: CatchDefaults, o: CatchRenderOpts): void {
  const list = shownCatches(d);
  const n = list.length;
  const st = styleFor(d, o);
  const line = valueSpec(d, o, { color: d.soft });
  const rowH = r.h / n;
  const textH = Math.min(line.px * 1.5, rowH * 0.28);
  const lens = list.map((c) => c.length ?? 0);
  const maxLen = Math.max(...lens);
  list.forEach((c, i) => {
    const top = r.y + rowH * i;
    const ratio = maxLen > 0 && lens[i]! > 0 ? Math.min(1, Math.max(0.6, Math.sqrt(lens[i]! / maxLen))) : 1;
    const fishH = rowH - textH - rowH * 0.06;
    const w = r.w * 0.86 * ratio;
    fishIn(ctx, c.species, { x: r.x + (r.w - w) / 2, y: top + rowH * 0.02, w, h: fishH }, st, 20 + i);
    const px = Math.min(line.px, textH / 1.2);
    drawLine(ctx, catchLine(c, o.lang), r.x + r.w / 2, top + rowH - textH * 0.3, { ...line, px }, r.w, o.lang);
  });
}

/** Måttbandet: fisken ligger på en linjal i rätt skala, med ett streck vid
 *  stjärtspetsen. Linjalen räcker till närmaste tiotal ovanför längden. */
export function rulerCm(lengthCm: number): number {
  return Math.max(10, Math.ceil((lengthCm * 1.08) / 10) * 10);
}

function drawRuler(ctx: Ctx, r: Rect, d: CatchDefaults, o: CatchRenderOpts): void {
  const c = shownCatches(d)[0]!;
  const st = styleFor(d, o);
  const len = c.length && c.length > 0 ? c.length : 0;
  const R = rulerCm(len || 45);
  const num = labelSpec(d, o, { spacing: 0, upper: false, color: d.ink });
  const [, by0, , by1] = fishBox(c.species);
  // Linjalen: band med siffror under strecken.
  let bandH = Math.min(r.h * 0.2, num.px * 4.2);
  const pad = num.px * 1.6;
  let x0 = r.x + pad;
  let x1 = r.x + r.w - pad;
  // Fisken i linjalens skala; ryms den inte på höjden krymps både fisk och linjal.
  const gap = r.h * 0.05;
  const markerTop = r.h * 0.04;
  let L = ((len || R * 0.9) / R) * (x1 - x0);
  const availH = r.h - bandH - gap - markerTop;
  const needH = L * (by1 - by0);
  if (needH > availH) {
    const k = availH / needH;
    const mid = (x0 + x1) / 2;
    x0 = mid - ((mid - x0) * k);
    x1 = mid + ((x1 - mid) * k);
    L *= k;
    bandH = Math.min(bandH, r.h * 0.2);
  }
  const bandY = r.y + r.h - bandH;
  // Band
  ctx.save();
  if (st.mode !== "line") {
    ctx.fillStyle = d.mode === "vintage" ? "#DCCCA5" : d.rule;
    ctx.fillRect(x0 - pad * 0.6, bandY, x1 - x0 + pad * 1.2, bandH);
  }
  ctx.strokeStyle = d.mode === "line" ? d.lineColor ?? d.ink : d.ink;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = Math.max(1, o.shortPx / 900) * 1.2;
  ctx.strokeRect(x0 - pad * 0.6, bandY, x1 - x0 + pad * 1.2, bandH);
  ctx.globalAlpha = 1;
  // Streck: varje cm upp till 60 cm, annars varannan eller var femte.
  const step = R <= 60 ? 1 : R <= 150 ? 2 : 5;
  ctx.fillStyle = d.mode === "line" ? d.lineColor ?? d.ink : d.ink;
  const tick = Math.max(1, o.shortPx / 900) * 1.1;
  for (let i = 0; i <= R; i += step) {
    const x = x0 + ((x1 - x0) * i) / R;
    const h = i % 10 === 0 ? bandH * 0.42 : i % 5 === 0 ? bandH * 0.29 : bandH * 0.16;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x - tick / 2, bandY, tick, h);
    ctx.globalAlpha = 1;
    if (i % 10 === 0) drawLine(ctx, String(i), x, bandY + bandH * 0.82, { ...num, px: Math.min(num.px, bandH * 0.3) }, Math.max(pad * 2, ((x1 - x0) * 10) / R) * 0.9, o.lang);
  }
  ctx.restore();
  // Fisken med nosen vid noll
  const fishY = bandY - gap - L * by1;
  drawFish(ctx, { id: c.species, x: x0, y: fishY, L, st, seed: 9 });
  // Streck vid stjärtspetsen
  if (len) {
    const tx = x0 + L;
    ctx.save();
    ctx.strokeStyle = d.mode === "line" ? d.lineColor ?? d.ink : d.accent;
    ctx.lineWidth = Math.max(1, o.shortPx / 900) * 2;
    const dash = Math.max(2, o.shortPx / 900) * 6;
    ctx.setLineDash([dash, dash * 0.8]);
    ctx.beginPath();
    ctx.moveTo(tx, Math.max(r.y, fishY + L * by0 - markerTop * 0.5));
    ctx.lineTo(tx, bandY);
    ctx.stroke();
    ctx.restore();
  }
}

/** Måtten i kolumner: vikt, längd och dag (med året under). Tomma mått hoppas
 *  över och de övriga fördelas jämnt. */
function drawStats(ctx: Ctx, r: Rect, d: CatchDefaults, o: CatchRenderOpts): void {
  const c = shownCatches(d)[0]!;
  const L = CATCH_LABELS;
  const cols: Array<[string, string]> = [];
  const w = formatWeight(c.weight, o.lang);
  if (w) cols.push([w, L.weight[o.lang]]);
  const l = formatLength(c.length, o.lang);
  if (l) cols.push([l, L.length[o.lang]]);
  const dm = formatDayMonth(c.date, o.lang);
  if (dm) cols.push([dm, formatYear(c.date)]);
  if (!cols.length) return;
  const value = valueSpec(d, o);
  const label = labelSpec(d, o);
  const colW = r.w / cols.length;
  const vPx = Math.min(value.px, r.h * 0.55);
  const lPx = Math.min(label.px, r.h * 0.2);
  const block = vPx * 0.78 + vPx * 0.45 + lPx;
  const top = r.y + (r.h - block) / 2;
  cols.forEach(([v, lab], i) => {
    const cx = r.x + colW * (i + 0.5);
    drawLine(ctx, v, cx, top + vPx * 0.78, { ...value, px: vPx }, colW * 0.9, o.lang);
    drawLine(ctx, lab, cx, top + vPx * 0.78 + vPx * 0.45 + lPx * 0.8, { ...label, px: lPx }, colW * 0.9, o.lang);
  });
}

/** Fångstbeviset: rader med etikett och värde (fiskare, vikt, längd, plats,
 *  datum) och en tunn linje under varje. Tomma rader hoppas över. */
function drawTable(ctx: Ctx, r: Rect, d: CatchDefaults, o: CatchRenderOpts): void {
  const c = shownCatches(d)[0]!;
  const L = CATCH_LABELS;
  const rows: Array<[string, string]> = [];
  const push = (k: keyof typeof CATCH_LABELS, v: string) => v.trim() && rows.push([L[k][o.lang], v.trim()]);
  push("angler", d.angler);
  push("weight", formatWeight(c.weight, o.lang));
  push("length", formatLength(c.length, o.lang));
  push("place", c.place ?? "");
  push("date", formatDate(c.date, o.lang));
  if (!rows.length) return;
  const rowH = r.h / 5;
  const label = labelSpec(d, o, { upper: false, spacing: 0, family: d.labelFont });
  const value = valueSpec(d, o);
  const lPx = Math.min(label.px, rowH * 0.45);
  const vPx = Math.min(value.px, rowH * 0.75);
  const split = r.w * 0.45;
  const top = r.y + (r.h - rowH * rows.length) / 2;
  rows.forEach(([lab, v], i) => {
    const base = top + rowH * i + rowH * 0.62;
    drawLine(ctx, lab, r.x, base, { ...label, px: lPx }, split * 0.95, o.lang, "left");
    drawLine(ctx, v, r.x + split, base, { ...value, px: vPx }, r.w - split, o.lang, "left");
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = d.ink;
    ctx.fillRect(r.x, Math.min(r.y + r.h - 1, base + rowH * 0.24), r.w, Math.max(1, o.shortPx / 900));
    ctx.restore();
  });
}

export function drawCatchLayer(ctx: Ctx, r: Rect, d: CatchDefaults, o: CatchRenderOpts): void {
  if (r.w <= 1 || r.h <= 1) return;
  ctx.save();
  switch (d.layout) {
    case "single":
      drawSingle(ctx, r, d, o);
      break;
    case "ruler":
      drawRuler(ctx, r, d, o);
      break;
    case "list":
      drawList(ctx, r, d, o);
      break;
    case "stats":
      drawStats(ctx, r, d, o);
      break;
    case "table":
      drawTable(ctx, r, d, o);
      break;
  }
  ctx.restore();
}

/** Läser in lagrets typsnitt innan det ritas (annars blir första ritningen med reservtypsnitt). */
export async function ensureCatchFonts(d: Pick<CatchDefaults, "valueFont" | "valueWeight" | "valueItalic" | "labelFont" | "labelWeight">): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load(`${d.valueItalic ? "italic " : ""}${d.valueWeight} 40px "${d.valueFont}"`, "AÅÄÖaåäö0123"),
      document.fonts.load(`${d.labelWeight} 40px "${d.labelFont}"`, "AÅÄÖaåäö0123"),
    ]);
  } catch {
    /* reservtypsnitt hellre än krasch */
  }
}
