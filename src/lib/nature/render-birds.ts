// Fågelplanschens fågellager: fåglarna på var sin kvist med nummer och en
// förklaring (Fåglarna vid vårt hus), fåglarna på samma gren med namn under
// (Familjen på grenen) och en skolplansch med nummer, namn och latin under
// varje fågel (designförslagen i design/natur/fagel.mjs, godkända av Akram
// 17 dec 2026). Samma kod ritar editorns förhandsvisning och tryckfilen. Allt
// ritas inom lagrets ruta: texterna krymps tills de ryms, och fåglarna skalas
// efter rutan.
import type { BirdEntry, BirdsDefaults } from "@/lib/template-schema";
import { A4_SHORT_PT } from "@/lib/text-typography";
import { FIGURE_BOX, type Box } from "./bbox";
import { drawBird } from "./draw/birds";
import { V, ink, makeStyle, type P, type Style } from "./draw/flowers";
import { ctx2d, makeCanvas, type AnyCanvas } from "@/lib/kids/canvas";
import { LOCALES } from "./format";
import { birdName, birdSeed, gardenBird } from "./garden-birds";
import type { SpeciesLang } from "./species";

type Ctx = CanvasRenderingContext2D;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BirdsRenderOpts {
  lang: SpeciesLang;
  /** Framsidans kortsida i px: typsnitt i pt och linjebredder följer den. */
  shortPx: number;
}

const ptPx = (pt: number, shortPx: number) => (pt / A4_SHORT_PT) * shortPx;

/** Fåglarna som stilen visar (högst maxBirds, minst en). */
export function shownBirds(d: Pick<BirdsDefaults, "birds" | "maxBirds">): BirdEntry[] {
  const list = d.birds.length ? d.birds : [{ species: "talgoxe" }];
  return list.slice(0, Math.max(1, d.maxBirds)).map((b) => ({ ...b, species: gardenBird(b.species).id }));
}

/** Fågelns yta i kroppslängder med fötterna i origo (uppmätt i bbox.ts). */
export function birdBox(id: string): Box {
  const b = FIGURE_BOX[id]?.body;
  return b ? [b[0], b[1], b[2], b[3]] : STD;
}

/** En vanlig fågel (talgoxen). Alla fåglar som ryms i den här ytan ritas lika
 *  stora; fåglar med lång stjärt eller tofs krymps bara så mycket de måste. */
const STD: Box = [-0.62, -0.97, 0.86, 0.06];

/** Kroppslängden (px) som gör att ytan ryms i w × h. */
function fitSize(box: Box, w: number, h: number): number {
  const s = Math.min(w / (box[2] - box[0]), h / (box[3] - box[1]));
  return s > 0 ? s : 0;
}

function styleFor(d: BirdsDefaults, o: BirdsRenderOpts): Style {
  return makeStyle(d.mode, { paper: d.paper, lineColor: d.mode === "line" ? d.lineColor ?? d.ink : undefined, scale: o.shortPx / 900 });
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

function prepared(t: TextSpec, raw: string, lang: SpeciesLang): string {
  return t.upper ? raw.toLocaleUpperCase(LOCALES[lang]) : raw;
}

function trackedWidth(ctx: Ctx, s: string, t: TextSpec, px: number): number {
  setFont(ctx, t, px);
  return ctx.measureText(s).width + Math.max(0, [...s].length - 1) * (t.spacing ?? 0) * px;
}

/** Ritar s (redan förberedd) med vänsterkanten x och baslinjen y. */
function paint(ctx: Ctx, s: string, x: number, y: number, t: TextSpec, px: number): void {
  setFont(ctx, t, px);
  ctx.fillStyle = t.color;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const sp = (t.spacing ?? 0) * px;
  if (!sp) {
    ctx.fillText(s, x, y);
    return;
  }
  let cx = x;
  for (const ch of s) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + sp;
  }
}

/** Ritar en rad med baslinjen y; krymper tills den ryms i maxW (utan nedre
 *  gräns, så att texten aldrig hamnar utanför lagret). */
function drawLine(ctx: Ctx, raw: string, x: number, y: number, t: TextSpec, maxW: number, lang: SpeciesLang, align: "center" | "left" = "center"): void {
  const s = prepared(t, raw, lang);
  if (!s.trim() || maxW <= 0) return;
  let px = t.px;
  let w = trackedWidth(ctx, s, t, px);
  for (let i = 0; i < 8 && w > maxW; i++) {
    px *= (maxW / w) * 0.995;
    w = trackedWidth(ctx, s, t, px);
  }
  paint(ctx, s, align === "center" ? x - w / 2 : x, y, t, px);
}

/** Två texter efter varandra på samma baslinje (namn och latin i
 *  förklaringen). Båda krymps lika mycket om raden inte ryms. */
function drawPair(ctx: Ctx, a: string, b: string, x: number, y: number, ta: TextSpec, tb: TextSpec, maxW: number, lang: SpeciesLang, align: "center" | "left"): void {
  const sa = prepared(ta, a, lang);
  const sb = prepared(tb, b, lang);
  if (maxW <= 0) return;
  const gapOf = (k: number) => ta.px * k * 0.55;
  const width = (k: number) => trackedWidth(ctx, sa, ta, ta.px * k) + (sb ? gapOf(k) + trackedWidth(ctx, sb, tb, tb.px * k) : 0);
  let k = 1;
  let w = width(k);
  for (let i = 0; i < 8 && w > maxW; i++) {
    k *= (maxW / w) * 0.995;
    w = width(k);
  }
  const x0 = align === "center" ? x - w / 2 : x;
  paint(ctx, sa, x0, y, ta, ta.px * k);
  if (sb) paint(ctx, sb, x0 + trackedWidth(ctx, sa, ta, ta.px * k) + gapOf(k), y, tb, tb.px * k);
}

const nameSpec = (d: BirdsDefaults, o: BirdsRenderOpts, extra: Partial<TextSpec> = {}): TextSpec => ({
  family: d.nameFont,
  weight: d.nameWeight,
  italic: d.nameItalic,
  px: ptPx(d.namePt, o.shortPx),
  color: d.ink,
  ...extra,
});
const labelSpec = (d: BirdsDefaults, o: BirdsRenderOpts, extra: Partial<TextSpec> = {}): TextSpec => ({
  family: d.labelFont,
  weight: d.labelWeight,
  italic: d.labelItalic,
  px: ptPx(d.labelPt, o.shortPx),
  color: d.soft,
  ...extra,
});

// ------------------------------------------------------------ kvistar och fåglar

/** Kvistens kurva: lätt böjd, från (x0, y0) till (x1, y1). */
const twigAt = (t: number, x0: number, y0: number, x1: number, y1: number, amp: number): P =>
  V(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * 3.1) * amp);

/** Ritar en kvist med två små sidokvistar (som på förslagen). size: fågelns
 *  kroppslängd, som kvistens tjocklek följer. */
function drawTwig(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, amp: number, size: number, st: Style, d: BirdsDefaults, seed: number): void {
  const pts: P[] = [];
  for (let i = 0; i <= 24; i++) pts.push(twigAt(i / 24, x0, y0, x1, y1, amp));
  const color = st.mode === "line" ? undefined : d.twig;
  const w = 3.2 * Math.max(0.55, Math.min(1.25, size / (190 * st.scale)));
  ink(ctx, pts, st, seed, { w, color });
  for (const t of [0.2, 0.75]) {
    const p = twigAt(t, x0, y0, x1, y1, amp);
    ink(ctx, [p, V(p.x + size * 0.17, p.y - size * 0.11)], st, seed + Math.round(t * 10), { w: w * 0.5, color });
  }
}

// Fåglarna har många fjädrar. I förhandsvisningen sparas de som färdiga bilder,
// så att en långsam telefon inte ritar om dem för varje bokstav kunden skriver.
const READY_MAX_PX = 520;
const READY_MAX = 24;
const ready = new Map<string, AnyCanvas>();

/** Ritar fågeln med fötterna i (x, y) och kroppslängden size. */
function bird(ctx: Ctx, id: string, x: number, y: number, size: number, st: Style): void {
  if (size <= 0) return;
  const draw = (c: Ctx, bx: number, by: number) => drawBird(c, { id, x: bx, y: by, size, st, seed: birdSeed(id) });
  // Tryckfilen (stora fåglar) ritas direkt, i full skärpa.
  if (size > READY_MAX_PX) {
    draw(ctx, x, y);
    return;
  }
  const [x0, y0, x1, y1] = birdBox(id);
  const pad = 3;
  const left = Math.floor(x + x0 * size) - pad;
  const top = Math.floor(y + y0 * size) - pad;
  const key = [id, size.toFixed(2), st.mode, st.paper, st.lineColor ?? st.ink, st.scale.toFixed(3), (x - left).toFixed(2), (y - top).toFixed(2)].join("|");
  let img = ready.get(key);
  if (!img) {
    let c: AnyCanvas | null = null;
    let g: Ctx | null = null;
    try {
      c = makeCanvas((x1 - x0) * size + pad * 2 + 1, (y1 - y0) * size + pad * 2 + 1);
      g = ctx2d(c);
    } catch {
      /* ingen duk utanför skärmen (testmiljön): rita direkt */
    }
    if (!c || !g) {
      draw(ctx, x, y);
      return;
    }
    draw(g, x - left, y - top);
    img = c;
    if (ready.size >= READY_MAX) ready.delete(ready.keys().next().value as string);
  } else {
    ready.delete(key);
  }
  ready.set(key, img);
  ctx.drawImage(img as unknown as CanvasImageSource, left, top);
}

/** Fåglarnas mittpunkter i ett rutnät med cols kolumner; den sista raden
 *  centreras om den inte är full. */
function gridCells(n: number, cols: number, r: Rect): Rect[] {
  const rows = Math.ceil(n / cols);
  const cw = r.w / cols;
  const ch = r.h / rows;
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? n - row * cols : cols;
    const col = i % cols;
    return { x: r.x + (r.w - inRow * cw) / 2 + col * cw, y: r.y + row * ch, w: cw, h: ch };
  });
}

/** Kolumnerna som ger störst fåglar. birdArea: fågelns yta i en ruta. */
function bestCols(n: number, r: Rect, birdArea: (cell: Rect) => { w: number; h: number }): number {
  let best = 1;
  let bestS = -1;
  for (let cols = 1; cols <= Math.min(n, 3); cols++) {
    const cell = { x: 0, y: 0, w: r.w / cols, h: r.h / Math.ceil(n / cols) };
    const a = birdArea(cell);
    const s = fitSize(STD, a.w, a.h);
    if (s > bestS * 1.02) {
      best = cols;
      bestS = s;
    }
  }
  return best;
}

/** Ritar en fågel på en kvist, centrerad i ytan a. Ger fötternas läge och
 *  kroppslängden (för numret och namnen). */
function birdOnTwig(ctx: Ctx, id: string, a: Rect, maxS: number, st: Style, d: BirdsDefaults, seed: number, twigL = 0.78, twigR = 0.84): { fx: number; fy: number; S: number } {
  const box = birdBox(id);
  const S = Math.min(maxS, fitSize(STD, a.w, a.h), fitSize(box, a.w, a.h));
  const fx = a.x + (a.w - S * (box[2] - box[0])) / 2 - S * box[0];
  const fy = a.y + (a.h + S * (box[3] - box[1])) / 2 - S * box[3];
  // Kvisten går genom klorna; den räcker inte utanför ytan.
  const x0 = Math.max(a.x, fx - S * twigL);
  const x1 = Math.min(a.x + a.w, fx + S * twigR);
  const amp = S * 0.03;
  const t = (fx - x0) / Math.max(1, x1 - x0);
  const off = fy + S * 0.028 - (twigAt(t, x0, 0, x1, 0, amp).y + S * 0.03 * (1 - 2 * t));
  drawTwig(ctx, x0, off + S * 0.03, x1, off - S * 0.03, amp, S, st, d, seed);
  bird(ctx, id, fx, fy, S, st);
  return { fx, fy, S };
}

// ------------------------------------------------------------ Fåglarna vid vårt hus

function drawHouse(ctx: Ctx, r: Rect, d: BirdsDefaults, o: BirdsRenderOpts): void {
  const list = shownBirds(d);
  const n = list.length;
  const st = styleFor(d, o);
  const name = nameSpec(d, o);
  const latin = labelSpec(d, o, { spacing: 0.1 });
  const num = nameSpec(d, o, { color: d.soft, px: name.px * 1.13 });
  // Förklaringen under en linje: en kolumn för en fågel, annars två. Ryms inte
  // namn och latin på samma rad står latinet under namnet (i alla rader).
  const lcols = n === 1 ? 1 : 2;
  const lrows = Math.ceil(n / lcols);
  const lw = lcols === 1 ? r.w * 0.9 : r.w * 0.8;
  const colW = lw / lcols;
  const labels = list.map((b, i) => `${d.numbers ? `${i + 1}. ` : ""}${birdName(b.species, o.lang)}`);
  const lats = list.map((b) => gardenBird(b.species).latin);
  const oneLine = list.every((_, i) => {
    const w = trackedWidth(ctx, prepared(name, labels[i]!, o.lang), name, name.px) + name.px * 0.55 + trackedWidth(ctx, lats[i]!, latin, latin.px);
    return w <= colW * 0.94 / 0.82;
  });
  const lineH = oneLine ? name.px * 1.65 : name.px * 1.2 + latin.px * 2.4;
  // Från linjen till den första baslinjen, raderna och plats under den sista.
  const legendH = name.px * 1.55 + (lrows - 1) * lineH + (oneLine ? name.px * 0.35 : latin.px * 2.45);
  const gap = name.px * 0.9;
  const grid = { x: r.x, y: r.y, w: r.w, h: Math.max(0, r.h - legendH - gap) };
  const top = d.numbers ? num.px * 1.1 : 0;
  const area = (c: Rect) => ({ w: c.w * 0.86, h: c.h - top - c.h * 0.05 });
  const cols = bestCols(n, grid, area);
  const cells = gridCells(n, cols, grid);
  const maxS = r.w * (n === 1 ? 0.45 : 0.36);
  cells.forEach((c, i) => {
    const a = area(c);
    const b = list[i]!;
    const at = birdOnTwig(ctx, b.species, { x: c.x + (c.w - a.w) / 2, y: c.y + top, w: a.w, h: a.h }, maxS, st, d, 3 + i);
    if (d.numbers) {
      // Numret snett ovanför fågelns huvud (som på förslaget).
      const headTop = at.fy + at.S * birdBox(b.species)[1];
      drawLine(ctx, String(i + 1), Math.max(c.x + num.px * 0.3, at.fx - at.S * 0.76), Math.max(c.y + num.px * 0.95, headTop - num.px * 0.1), num, c.w * 0.2, o.lang, "left");
    }
  });
  // Linjen och förklaringen.
  const ruleY = r.y + r.h - legendH;
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = d.ink;
  ctx.fillRect(r.x + r.w * (2 / 12), ruleY, r.w * (8 / 12), Math.max(1, o.shortPx / 900));
  ctx.restore();
  list.forEach((_, i) => {
    const row = Math.floor(i / lcols);
    const col = i % lcols;
    const y = ruleY + name.px * 1.55 + row * lineH;
    const center = lcols === 1;
    const x = center ? r.x + r.w / 2 : r.x + (r.w - lw) / 2 + col * colW + colW * 0.03;
    const maxW = center ? lw : colW * 0.94;
    if (oneLine) {
      drawPair(ctx, labels[i]!, lats[i]!, x, y, name, latin, maxW, o.lang, center ? "center" : "left");
    } else {
      drawLine(ctx, labels[i]!, x, y, name, maxW, o.lang, center ? "center" : "left");
      drawLine(ctx, lats[i]!, x + (center ? 0 : name.px * (d.numbers ? 0.9 : 0)), y + latin.px * 2.1, latin, maxW, o.lang, center ? "center" : "left");
    }
  });
}

// ------------------------------------------------------------ Familjen på grenen

interface RowSpec {
  items: BirdEntry[];
  start: number;
  boxes: Box[];
  /** Platsen varje fågel tar, i kroppslängder (näbben till kroppens bakkant). */
  widths: number[];
  /** Den sista fågelns stjärt utanför dess plats. */
  tailOut: number;
  /** Högsta fågeln ovanför fötterna. */
  above: number;
}

const SPACE = 0.08;
/** Grenens böj nedåt (i kroppslängder). */
const WOBBLE = 0.035;
const sizeOf = (b: BirdEntry) => (b.small ? 0.8 : 1);

function rowSpec(items: BirdEntry[], start: number): RowSpec {
  const boxes = items.map((b) => birdBox(b.species));
  // Fåglarna sitter tätt: stjärten får gå in under nästa fågels näbb (som på
  // förslaget). Långa stjärtar (skata, stjärtmes) får lite mer plats.
  const rear = (bx: Box) => Math.max(0.6, bx[2] - 0.45);
  const last = boxes[boxes.length - 1]!;
  return {
    items,
    start,
    boxes,
    widths: boxes.map((bx, i) => (rear(bx) - bx[0]) * sizeOf(items[i]!)),
    tailOut: (last[2] - rear(last)) * sizeOf(items[items.length - 1]!),
    above: Math.max(...boxes.map((bx, i) => -bx[1] * sizeOf(items[i]!))),
  };
}

const rowWidth = (r: RowSpec) => r.widths.reduce((a, b) => a + b, 0) + SPACE * (r.items.length - 1) + r.tailOut;

function drawBranch(ctx: Ctx, r: Rect, d: BirdsDefaults, o: BirdsRenderOpts): void {
  const list = shownBirds(d);
  const n = list.length;
  const st = styleFor(d, o);
  const name = nameSpec(d, o);
  const label = labelSpec(d, o, { spacing: 0.35, upper: true });
  const hasNames = list.some((b) => b.name?.trim());
  // Texten under fåglarna: personens namn (om något) och fågelns namn.
  const nameBase = name.px * 1.75;
  const labelBase = hasNames ? nameBase + label.px * 3.2 : name.px * 1.1 + label.px;
  const textH = labelBase + label.px * 0.6;
  const rise = r.w * 0.04;
  const cap = Math.min(r.w * 0.26, r.h * 0.6);
  // En gren, eller två grenar när fåglarna blir mycket större så (fem eller sex personer).
  const one = [rowSpec(list, 0)];
  // Över fåglarna: lite luft; under grenen: kvistens böj (WOBBLE) och texten.
  const s1 = Math.min((r.w * 0.94) / rowWidth(one[0]!), (r.h - textH - rise) / (one[0]!.above + 0.04 + WOBBLE), cap);
  const half = Math.ceil(n / 2);
  const two = n >= 3 ? [rowSpec(list.slice(0, half), 0), rowSpec(list.slice(half), half)] : null;
  const rowGap = textH * 0.35;
  const s2 = two
    ? Math.min((r.w * 0.94) / Math.max(rowWidth(two[0]!), rowWidth(two[1]!)), (r.h - 2 * (textH + rise) - rowGap) / (two[0]!.above + two[1]!.above + 2 * (0.04 + WOBBLE)), cap)
    : 0;
  const rows = two && s2 > s1 * 1.18 ? two : one;
  const S = Math.max(0, rows === two ? s2 : s1);
  const rowH = (row: RowSpec) => (row.above + 0.04 + WOBBLE) * S + rise + textH;
  const contentH = rows.reduce((a, row) => a + rowH(row), 0) + (rows.length - 1) * rowGap;
  let y = r.y + (r.h - contentH) / 2;
  rows.forEach((row, ri) => {
    // Grenen över hela lagret, lätt stigande åt höger (den andra åt vänster);
    // fötterna följer den.
    const x0 = r.x + r.w * 0.01;
    const x1 = r.x + r.w * 0.99;
    const low = y + rowH(row) - textH - WOBBLE * S;
    const yL = ri % 2 ? low - rise : low;
    const yR = ri % 2 ? low : low - rise;
    const amp = S * WOBBLE;
    const yAt = (x: number) => twigAt((x - x0) / (x1 - x0), x0, yL, x1, yR, amp).y;
    drawTwig(ctx, x0, yL, x1, yR, amp, S * 1.1, st, d, 9 + ri);
    let cursor = r.x + (r.w - rowWidth(row) * S) / 2;
    row.items.forEach((b, i) => {
      const bx = row.boxes[i]!;
      const s = S * sizeOf(b);
      const fx = cursor - bx[0] * s;
      bird(ctx, b.species, fx, yAt(fx) - s * 0.028, s, st);
      // Texten centreras under fötterna och ryms mellan grannarnas (och lagrets) kanter.
      const left = i === 0 ? r.x : cursor - SPACE * S * 0.5;
      const right = i === row.items.length - 1 ? r.x + r.w : cursor + (row.widths[i]! + SPACE * 0.5) * S;
      const slot = 2 * Math.max(0, Math.min(fx - left, right - fx)) * 0.96;
      const base = yAt(fx);
      const who = b.name?.trim() ?? "";
      if (who) drawLine(ctx, who, fx, base + nameBase, name, slot, o.lang);
      drawLine(ctx, birdName(b.species, o.lang), fx, base + labelBase, label, slot, o.lang);
      cursor += (row.widths[i]! + SPACE) * S;
    });
    y += rowH(row) + rowGap;
  });
}

// ------------------------------------------------------------ Skolplansch

function drawPlate(ctx: Ctx, r: Rect, d: BirdsDefaults, o: BirdsRenderOpts): void {
  const list = shownBirds(d);
  const n = list.length;
  const st = styleFor(d, o);
  const name = nameSpec(d, o);
  const latin = labelSpec(d, o);
  // Under fågeln: "1. Talgoxe" och det latinska namnet.
  const nameBase = name.px * 2.1;
  const latinBase = nameBase + latin.px * 2.45;
  const textH = latinBase + latin.px * 0.5;
  const area = (c: Rect) => ({ w: c.w * 0.8, h: c.h - textH - c.h * 0.06 });
  const cols = bestCols(n, r, area);
  const cells = gridCells(n, cols, r);
  const maxS = r.w * (n === 1 ? 0.45 : 0.34);
  cells.forEach((c, i) => {
    const a = area(c);
    const b = list[i]!;
    const ay = c.y + c.h * 0.06;
    const feet = birdOnTwig(ctx, b.species, { x: c.x + (c.w - a.w) / 2, y: ay, w: a.w, h: a.h }, maxS, st, d, 13 + i, 0.7, 0.75).fy;
    const cx = c.x + c.w / 2;
    drawLine(ctx, `${d.numbers ? `${i + 1}. ` : ""}${birdName(b.species, o.lang)}`, cx, feet + nameBase, name, c.w * 0.94, o.lang);
    drawLine(ctx, gardenBird(b.species).latin, cx, feet + latinBase, latin, c.w * 0.94, o.lang);
  });
}

export function drawBirdsLayer(ctx: Ctx, r: Rect, d: BirdsDefaults, o: BirdsRenderOpts): void {
  if (r.w <= 1 || r.h <= 1) return;
  ctx.save();
  switch (d.layout) {
    case "house":
      drawHouse(ctx, r, d, o);
      break;
    case "branch":
      drawBranch(ctx, r, d, o);
      break;
    case "plate":
      drawPlate(ctx, r, d, o);
      break;
  }
  ctx.restore();
}

/** Läser in lagrets typsnitt innan det ritas (annars blir första ritningen med reservtypsnitt). */
export async function ensureBirdsFonts(d: Pick<BirdsDefaults, "nameFont" | "nameWeight" | "nameItalic" | "labelFont" | "labelWeight" | "labelItalic">): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load(`${d.nameItalic ? "italic " : ""}${d.nameWeight} 40px "${d.nameFont}"`, "AÅÄÖaåäö0123"),
      document.fonts.load(`${d.labelItalic ? "italic " : ""}${d.labelWeight} 40px "${d.labelFont}"`, "AÅÄÖaåäö0123"),
    ]);
  } catch {
    /* reservtypsnitt hellre än krasch */
  }
}
