// Faktaplanschens artlager: bilden, faktarutorna, månadsraden, etikettkortet,
// barnrummets ikonrundlar och valvet. Samma kod ritar editorns förhandsvisning
// och tryckfilen. Allt ritas inom lagrets ruta: texter krymps tills de ryms.
import type { SpeciesDefaults } from "@/lib/template-schema";
import { mix, rgba, shade } from "@/lib/kids/colors";
import { A4_SHORT_PT } from "@/lib/text-typography";
import { V, type P } from "./draw/flowers";
import { drawFigure, drawFlowerCloseUp, figureBox, lengthSpan, placeFigure, realAxisIsHeight, type FigureStyle, type Rect } from "./figure";
import {
  FACT_LABELS,
  LOCALES,
  MONTHS_LABELS,
  NIGHT_LABEL,
  SCALE_LABEL,
  WINTER_LABELS,
  capitalize,
  factRows,
  formatMonths,
  formatRange,
  monthLetters,
  sizeFact,
  type FactRow,
} from "./format";
import { resolveSpecies, type Species, type SpeciesLang } from "./species";

type Ctx = CanvasRenderingContext2D;

export interface SpeciesRenderOpts {
  lang: SpeciesLang;
  /** Framsidans kortsida i px: typsnitt i pt och linjebredder följer den. */
  shortPx: number;
  /** Px per mm på tavlan. Krävs för verklig storlek och linjalen. */
  pxPerMm?: number;
}

const ptPx = (pt: number, shortPx: number) => (pt / A4_SHORT_PT) * shortPx;

function font(weight: number, italic: boolean, px: number, family: string): string {
  return `${italic ? "italic " : ""}${weight} ${Math.max(1, px).toFixed(2)}px "${family}"`;
}

/** Bredd med teckenspärr: summan av tecknens bredd plus spärren mellan dem. */
function trackedWidth(ctx: Ctx, text: string, spacing: number): number {
  if (!spacing) return ctx.measureText(text).width;
  const chars = [...text];
  return chars.reduce((w, ch) => w + ctx.measureText(ch).width, 0) + spacing * Math.max(0, chars.length - 1);
}

function drawTracked(ctx: Ctx, text: string, x: number, y: number, spacing: number, align: "left" | "center" | "right"): void {
  if (!spacing) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return;
  }
  const w = trackedWidth(ctx, text, spacing);
  let cx = align === "left" ? x : align === "center" ? x - w / 2 : x - w;
  ctx.textAlign = "left";
  for (const ch of text) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
}

/** Radbryter ord så att varje rad ryms i maxW (ett för långt ord blir en egen rad). */
function wrapWords(ctx: Ctx, text: string, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && ctx.measureText(next).width > maxW) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

// Radhöjd och var baslinjen ligger i raden (andel av teckenstorleken).
const LINE = 1.16;
const ASCENT = 0.9;

interface TextStyle {
  family: string;
  weight: number;
  italic?: boolean;
  /** Teckenspärr i em (bara enradiga etiketter). */
  tracking?: number;
  upper?: boolean;
}

interface Block {
  lines: string[];
  px: number;
  width: number;
  height: number;
}

/** Texten i given storlek, radbruten i maxW med högst maxLines rader – eller null om den inte ryms. */
function layoutBlock(ctx: Ctx, text: string, st: TextStyle, px: number, maxW: number, maxLines: number, lang: SpeciesLang): Block | null {
  const t = st.upper ? text.toLocaleUpperCase(LOCALES[lang]) : text;
  ctx.font = font(st.weight, !!st.italic, px, st.family);
  const spacing = (st.tracking ?? 0) * px;
  const lines = maxLines === 1 || spacing ? [t] : wrapWords(ctx, t, maxW);
  if (lines.length > maxLines) return null;
  const width = Math.max(...lines.map((l) => trackedWidth(ctx, l, spacing)));
  if (width > maxW + 0.01) return null;
  return { lines, px, width, height: lines.length * px * LINE };
}

/** Ritar ett block med överkanten i y. */
function drawBlock(ctx: Ctx, b: Block, st: TextStyle, x: number, y: number, align: "left" | "center", color: string): void {
  ctx.font = font(st.weight, !!st.italic, b.px, st.family);
  ctx.fillStyle = color;
  ctx.textBaseline = "alphabetic";
  const spacing = (st.tracking ?? 0) * b.px;
  b.lines.forEach((l, i) => drawTracked(ctx, l, x, y + i * b.px * LINE + b.px * ASCENT, spacing, align));
}

/** Största skala (≤ 1) där `fits` gäller; prövar i steg om 5 %. */
function fitScale(fits: (k: number) => boolean, min = 0.2): number {
  let k = 1;
  while (k > min && !fits(k)) k *= 0.95;
  return Math.max(k, min);
}

// ------------------------------------------------------------ bilden

function figureStyle(d: SpeciesDefaults, o: SpeciesRenderOpts): FigureStyle {
  return { mode: d.mode, paper: d.paper, lineColor: d.ink, scale: o.shortPx / 900 };
}

function drawFigureLayout(ctx: Ctx, r: Rect, d: SpeciesDefaults, s: Species, o: SpeciesRenderOpts): void {
  const fs = figureStyle(d, o);
  if (d.variant === "alt" && s.group === "flower") {
    drawFlowerCloseUp(ctx, s, r, fs, d.ink);
    return;
  }
  // Marginal för tusch och akvarell som går lite utanför formen.
  const pad = fs.scale * 3;
  const labelPx = ptPx(d.labelPt, o.shortPx);
  const withRuler = d.ruler && d.scaleMode === "true" && !!o.pxPerMm;
  const size = sizeFact(s);
  const withBar = d.sizeBar && !!size;
  const vertical = realAxisIsHeight(s);
  const band = withRuler ? labelPx * 4.6 : withBar && !vertical ? labelPx * 2.8 : 0;
  const side = withBar && vertical ? labelPx * 3.6 : 0;
  const box = { x: r.x + pad, y: r.y + pad, w: r.w - 2 * pad - side, h: r.h - 2 * pad - band };
  if (box.w <= 0 || box.h <= 0) return;
  // Fiskar och fjärilar står inte på marken: de hamnar mitt i rutan.
  const floating = s.group === "fish" || s.group === "insect";
  const valign = withRuler ? "bottom" : withBar && !vertical ? "middle" : d.valign === "bottom" && floating ? "middle" : d.valign;
  const place = placeFigure(s, box, d.mode, d.variant, { scaleMode: d.scaleMode, pxPerMm: o.pxPerMm, valign });
  drawFigure(ctx, s, place, fs, d.variant);
  if (withBar && size) {
    const { body } = figureBox(s, d.mode, d.variant);
    const [x0, x1] = vertical ? [body[0], body[2]] : lengthSpan(s, body);
    const bodyRect = {
      x: place.origin.x + x0 * place.unit,
      y: place.origin.y + body[1] * place.unit,
      w: (x1 - x0) * place.unit,
      h: (body[3] - body[1]) * place.unit,
    };
    const text = `${FACT_LABELS[size][o.lang]} ${formatRange(s[size]!, o.lang)}`;
    drawSizeBar(ctx, r, bodyRect, vertical, text, d, o, labelPx);
  }
  if (withRuler && place.scaleN && o.pxPerMm) {
    drawRuler(ctx, { x: r.x, y: r.y + r.h - band, w: r.w, h: band }, place.rect, s, place.scaleN, o.pxPerMm, d, o.lang, labelPx);
  }
}

/** Linjal i cm under bilden, i samma skala som bilden, och "Skala 1:n". */
function drawRuler(ctx: Ctx, band: Rect, fig: Rect, s: Species, n: number, pxPerMm: number, d: SpeciesDefaults, lang: SpeciesLang, labelPx: number): void {
  const pxPerCm = (pxPerMm * 10) / n;
  const major = s.figureCm <= 4 ? 1 : s.figureCm <= 25 ? 5 : s.figureCm <= 60 ? 10 : s.figureCm <= 150 ? 20 : 50;
  const minor = major === 1 ? 0.1 : major === 5 ? 1 : major === 50 ? 10 : major / 2;
  const st: TextStyle = { family: d.labelFont, weight: d.labelWeight };
  ctx.font = font(st.weight, false, labelPx, st.family);
  let N = Math.ceil(s.figureCm / major) * major;
  const lastLabel = (k: number) => `${k} cm`;
  const fits = (k: number) => {
    const w0 = ctx.measureText("0").width;
    const wN = ctx.measureText(lastLabel(k)).width;
    return k * pxPerCm + w0 / 2 + wN / 2 <= band.w;
  };
  while (N > major && !fits(N)) N -= major;
  if (!fits(N)) return;
  const L = N * pxPerCm;
  const w0 = ctx.measureText("0").width;
  const wN = ctx.measureText(lastLabel(N)).width;
  const lo = band.x + w0 / 2;
  const hi = band.x + band.w - wN / 2 - L;
  const x0 = Math.min(hi, Math.max(lo, fig.x + fig.w / 2 - L / 2));
  const y0 = band.y + labelPx * 0.6;
  const lw = Math.max(1, labelPx * 0.09);
  ctx.save();
  ctx.strokeStyle = rgba(d.ink, 0.65);
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x0 + L, y0);
  for (let c = 0; c <= N + 1e-6; c += minor) {
    const x = x0 + c * pxPerCm;
    const isMajor = Math.abs(c / major - Math.round(c / major)) < 1e-6;
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y0 + (isMajor ? labelPx * 1.1 : labelPx * 0.55));
  }
  ctx.stroke();
  ctx.fillStyle = d.soft;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";
  const ty = y0 + labelPx * 1.4 + labelPx * ASCENT;
  for (let c = 0; c <= N + 1e-6; c += major) {
    ctx.fillText(c === N ? lastLabel(c) : String(c), x0 + c * pxPerCm, ty);
  }
  // "SKALA 1:5" på raden under, centrerad under linjalen.
  const cap: TextStyle = { family: d.labelFont, weight: d.labelWeight, tracking: 0.3, upper: true };
  const capText = `${SCALE_LABEL[lang]} ${n >= 1 ? `1:${n}` : `${Math.round(1 / n)}:1`}`;
  const capTop = y0 + labelPx * 1.4 + labelPx * LINE + labelPx * 0.15;
  const avail = band.y + band.h - capTop;
  const k = fitScale((q) => !!layoutBlock(ctx, capText, cap, labelPx * 0.85 * q, band.w, 1, lang) && labelPx * 0.85 * q * LINE <= avail);
  const b = layoutBlock(ctx, capText, cap, labelPx * 0.85 * k, band.w, 1, lang);
  if (b) {
    const cx = Math.min(band.x + band.w - b.width / 2, Math.max(band.x + b.width / 2, x0 + L / 2));
    drawBlock(ctx, b, cap, cx, capTop, "center", d.soft);
  }
  ctx.restore();
}

// ------------------------------------------------------------ fakta

interface CellPlan {
  label: Block;
  value: Block;
}

function planCell(ctx: Ctx, row: FactRow, d: SpeciesDefaults, o: SpeciesRenderOpts, k: number, maxW: number, maxH: number): CellPlan | null {
  const lab: TextStyle = { family: d.labelFont, weight: d.labelWeight, tracking: 0.3, upper: true };
  const val: TextStyle = { family: d.valueFont, weight: d.valueWeight, italic: d.valueItalic };
  const label = layoutBlock(ctx, row.label, lab, ptPx(d.labelPt, o.shortPx) * k, maxW, 1, o.lang);
  const value = layoutBlock(ctx, row.value, val, ptPx(d.valuePt, o.shortPx) * k, maxW, 2, o.lang);
  if (!label || !value) return null;
  const gap = value.px * 0.3;
  return label.height + gap + value.height <= maxH ? { label, value } : null;
}

function drawFacts(ctx: Ctx, r: Rect, d: SpeciesDefaults, s: Species, o: SpeciesRenderOpts): void {
  const skip = new Set(d.skip ?? []);
  const rows = factRows({ ...s, facts: s.facts.filter((k) => !skip.has(k)) }, o.lang, d.maxFacts);
  if (!rows.length) return;
  const lab: TextStyle = { family: d.labelFont, weight: d.labelWeight, tracking: 0.3, upper: true };
  const val: TextStyle = { family: d.valueFont, weight: d.valueWeight, italic: d.valueItalic };
  if (d.factsStyle === "inline") {
    drawInlineFacts(ctx, r, d, rows, o, lab, val);
    return;
  }
  if (d.factsStyle === "list") {
    const rowH = r.h / rows.length;
    const k = fitScale((q) => rows.every((row) => !!planCell(ctx, row, d, o, q, r.w, rowH * 0.9)));
    rows.forEach((row, i) => {
      const p = planCell(ctx, row, d, o, k, r.w, rowH * 0.9) ?? planCell(ctx, row, d, o, 0.2, r.w, rowH);
      if (!p) return;
      const gap = p.value.px * 0.3;
      const top = r.y + i * rowH + (rowH - (p.label.height + gap + p.value.height)) / 2;
      drawBlock(ctx, p.label, lab, r.x, top, "left", d.soft);
      drawBlock(ctx, p.value, val, r.x, top + p.label.height + gap, "left", d.ink);
    });
    return;
  }
  const cols = Math.max(1, Math.min(d.cols, rows.length));
  const nr = Math.ceil(rows.length / cols);
  const cw = r.w / cols;
  const ch = r.h / nr;
  const padX = cw * 0.06;
  const maxW = cw - 2 * padX;
  const maxH = ch * 0.92;
  const k = fitScale((q) => rows.every((row) => !!planCell(ctx, row, d, o, q, maxW, maxH)));
  const lw = Math.max(1, o.shortPx * 0.0011);
  rows.forEach((row, i) => {
    const p = planCell(ctx, row, d, o, k, maxW, maxH);
    if (!p) return;
    const ri = Math.floor(i / cols);
    const inRow = Math.min(cols, rows.length - ri * cols);
    const ci = i % cols;
    const x0 = r.x + ((cols - inRow) * cw) / 2 + ci * cw;
    const gap = p.value.px * 0.3;
    const h = p.label.height + gap + p.value.height;
    const top = r.y + ri * ch + (ch - h) / 2;
    drawBlock(ctx, p.label, lab, x0 + cw / 2, top, "center", d.soft);
    drawBlock(ctx, p.value, val, x0 + cw / 2, top + p.label.height + gap, "center", d.ink);
    if (d.rules && ci > 0) {
      ctx.save();
      ctx.strokeStyle = rgba(d.soft, 0.4);
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x0, r.y + ri * ch + ch * 0.12);
      ctx.lineTo(x0, r.y + ri * ch + ch * 0.88);
      ctx.stroke();
      ctx.restore();
    }
  });
}

/** Etikett och värde på samma rad ("FAM. Praktfjärilar"), en rad per faktum. */
function drawInlineFacts(ctx: Ctx, r: Rect, d: SpeciesDefaults, rows: FactRow[], o: SpeciesRenderOpts, lab: TextStyle, val: TextStyle): void {
  const rowH = r.h / rows.length;
  const plan = (k: number) => {
    const out: Array<{ label: Block; value: Block; gap: number }> = [];
    for (const row of rows) {
      const label = layoutBlock(ctx, row.label, lab, ptPx(d.labelPt, o.shortPx) * k, r.w, 1, o.lang);
      if (!label) return null;
      const gap = label.px * 0.9;
      const value = layoutBlock(ctx, row.value, val, ptPx(d.valuePt, o.shortPx) * k, r.w - label.width - gap, 1, o.lang);
      if (!value || Math.max(label.height, value.height) > rowH) return null;
      out.push({ label, value, gap });
    }
    return out;
  };
  const k = fitScale((q) => !!plan(q));
  const p = plan(k);
  if (!p) return;
  p.forEach(({ label, value, gap }, i) => {
    // Gemensam baslinje: radens mitt.
    const mid = r.y + i * rowH + rowH / 2;
    const base = mid + value.px * 0.32;
    drawBlock(ctx, label, lab, r.x, base - label.px * ASCENT, "left", d.soft);
    drawBlock(ctx, value, val, r.x + label.width + gap, base - value.px * ASCENT, "left", d.ink);
  });
}

// ------------------------------------------------------------ måttstreck

/** Måttstreck längs artens kropp: lodrätt till höger om en växt, annars vågrätt under djuret. */
function drawSizeBar(ctx: Ctx, r: Rect, body: Rect, vertical: boolean, text: string, d: SpeciesDefaults, o: SpeciesRenderOpts, labelPx: number): void {
  const st: TextStyle = { family: d.labelFont, weight: d.labelWeight, tracking: 0.3, upper: true };
  const lw = Math.max(1, labelPx * 0.09);
  const tick = labelPx * 0.55;
  ctx.save();
  ctx.strokeStyle = rgba(d.ink, 0.4);
  ctx.lineWidth = lw;
  if (vertical) {
    const x = Math.min(r.x + r.w - labelPx * 2.4, body.x + body.w + labelPx * 1.2);
    ctx.beginPath();
    ctx.moveTo(x, body.y);
    ctx.lineTo(x, body.y + body.h);
    ctx.moveTo(x - tick, body.y);
    ctx.lineTo(x + tick, body.y);
    ctx.moveTo(x - tick, body.y + body.h);
    ctx.lineTo(x + tick, body.y + body.h);
    ctx.stroke();
    const k = fitScale((q) => !!layoutBlock(ctx, text, st, labelPx * 0.9 * q, body.h * 0.95, 1, o.lang));
    const b = layoutBlock(ctx, text, st, labelPx * 0.9 * k, body.h * 0.95, 1, o.lang);
    if (b) {
      ctx.translate(x + labelPx * 0.5 + b.height / 2, body.y + body.h / 2);
      ctx.rotate(-Math.PI / 2);
      drawBlock(ctx, b, st, 0, -b.height / 2, "center", d.soft);
    }
  } else {
    const y = Math.min(r.y + r.h - labelPx * 2.2, body.y + body.h + labelPx * 0.8);
    ctx.beginPath();
    ctx.moveTo(body.x, y);
    ctx.lineTo(body.x + body.w, y);
    ctx.moveTo(body.x, y - tick);
    ctx.lineTo(body.x, y + tick);
    ctx.moveTo(body.x + body.w, y - tick);
    ctx.lineTo(body.x + body.w, y + tick);
    ctx.stroke();
    const k = fitScale((q) => !!layoutBlock(ctx, text, st, labelPx * 0.9 * q, r.w, 1, o.lang));
    const b = layoutBlock(ctx, text, st, labelPx * 0.9 * k, r.w, 1, o.lang);
    if (b) {
      const cx = Math.min(r.x + r.w - b.width / 2, Math.max(r.x + b.width / 2, body.x + body.w / 2));
      drawBlock(ctx, b, st, cx, y + labelPx * 0.5, "center", d.soft);
    }
  }
  ctx.restore();
}

// ------------------------------------------------------------ månadsrad

function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, rr: number): void {
  const q = Math.max(0, Math.min(rr, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q);
  ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q);
  ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}

function drawMonths(ctx: Ctx, r: Rect, d: SpeciesDefaults, s: Species, o: SpeciesRenderOpts): void {
  const letters = monthLetters(o.lang);
  const cw = r.w / 12;
  const h = Math.min(r.h, cw * 1.3);
  const y = r.y + (r.h - h) / 2;
  const on = new Set(s.months);
  ctx.save();
  for (let i = 0; i < 12; i++) {
    const x = r.x + i * cw;
    const active = on.has(i + 1);
    roundRectPath(ctx, x + cw * 0.08, y, cw * 0.84, h, Math.min(cw, h) * 0.2);
    ctx.fillStyle = active ? d.accent : rgba(d.soft, 0.12);
    ctx.fill();
    const px = Math.min(h * 0.5, cw * 0.55);
    ctx.font = font(active ? 600 : 400, false, px, d.labelFont);
    ctx.fillStyle = active ? d.paper : d.soft;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(letters[i]!, x + cw / 2, y + h / 2 + px * 0.04);
  }
  ctx.restore();
}

// ------------------------------------------------------------ etikettkort

function drawCard(ctx: Ctx, r: Rect, d: SpeciesDefaults, o: SpeciesRenderOpts): void {
  const lw = Math.max(1, o.shortPx * 0.0013);
  ctx.save();
  ctx.fillStyle = d.fill;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = rgba(d.border, 0.6);
  ctx.lineWidth = lw;
  ctx.strokeRect(r.x + lw / 2, r.y + lw / 2, r.w - lw, r.h - lw);
  ctx.restore();
}

// ------------------------------------------------------------ ikoner (barnrum)

type Icon = "moon" | "snow" | "worm" | "seed" | "fish" | "leaf" | "flower" | "egg" | "sun" | "ruler" | "drop" | "home" | "mouse";

/** Födans ikon när gruppens standard inte passar (ekorren äter frön, räven möss …). */
const FOOD_ICON: Record<string, Icon> = {
  ekorre: "seed",
  rav: "mouse",
  radjur: "leaf",
  alg: "leaf",
  falthare: "leaf",
  kattuggla: "mouse",
  koltrast: "worm",
  humla: "flower",
};

interface IconItem {
  icon: Icon;
  text: string;
}

/** Tre fakta med ikon: natt, vinter, föda, månader, storlek, färg – i den ordningen. */
export function iconItems(s: Species, lang: SpeciesLang): IconItem[] {
  const items: IconItem[] = [];
  if (s.night) items.push({ icon: "moon", text: NIGHT_LABEL[lang] });
  if (s.winter) items.push({ icon: "snow", text: WINTER_LABELS[s.winter][lang] });
  if (s.food) {
    const icon: Icon = FOOD_ICON[s.id] ?? (s.group === "bird" ? "seed" : s.group === "fish" ? "fish" : s.group === "insect" ? "leaf" : "worm");
    items.push({ icon, text: s.food[lang] });
  }
  if (s.months.length) {
    const icon: Icon = s.monthsKind === "flowering" ? "flower" : s.monthsKind === "breeding" || s.monthsKind === "spawning" ? "egg" : "sun";
    items.push({ icon, text: capitalize(`${MONTHS_LABELS[s.monthsKind][lang]} ${formatMonths(s.months, lang)}`, lang) });
  }
  const size = sizeFact(s);
  if (size) items.push({ icon: "ruler", text: capitalize(`${FACT_LABELS[size][lang]} ${formatRange(s[size]!, lang)}`, lang) });
  if (s.color) items.push({ icon: "drop", text: s.color[lang] });
  if (s.habitat) items.push({ icon: "home", text: s.habitat[lang] });
  return items.slice(0, 3);
}

function drawIcon(ctx: Ctx, icon: Icon, x: number, y: number, R: number, color: string): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = R * 0.14;
  switch (icon) {
    case "moon":
      // Månskära: cirkeln minus en förskjuten cirkel, inom den första.
      ctx.beginPath();
      ctx.arc(x, y, R, 0, Math.PI * 2);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(x, y, R, 0, Math.PI * 2);
      ctx.arc(x + R * 0.45, y - R * 0.3, R * 0.85, 0, Math.PI * 2, true);
      ctx.fill("evenodd");
      break;
    case "snow":
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(a) * R, y - Math.sin(a) * R);
        ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R);
        ctx.stroke();
      }
      break;
    case "worm":
      ctx.lineWidth = R * 0.22;
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const px = x - R + t * 2 * R;
        const py = y + Math.sin(t * Math.PI * 2) * R * 0.25;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
      break;
    case "seed":
      for (const [dx, dy, a] of [[-0.45, 0.2, -0.5], [0.3, 0.3, 0.6], [0, -0.35, 0.1]] as const) {
        ctx.beginPath();
        ctx.ellipse(x + dx * R, y + dy * R, R * 0.34, R * 0.2, a, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case "mouse":
      // Mus i profil: kropp, huvud med öra och en lång svans.
      ctx.beginPath();
      ctx.ellipse(x + R * 0.1, y + R * 0.12, R * 0.58, R * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x - R * 0.48, y + R * 0.02, R * 0.3, R * 0.24, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - R * 0.38, y - R * 0.26, R * 0.17, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = R * 0.1;
      ctx.beginPath();
      ctx.moveTo(x + R * 0.66, y + R * 0.22);
      ctx.quadraticCurveTo(x + R * 1.05, y + R * 0.1, x + R * 0.95, y - R * 0.35);
      ctx.stroke();
      break;
    case "fish":
      ctx.beginPath();
      ctx.ellipse(x - R * 0.15, y, R * 0.65, R * 0.36, 0, 0, Math.PI * 2);
      ctx.moveTo(x + R * 0.4, y);
      ctx.lineTo(x + R, y - R * 0.4);
      ctx.lineTo(x + R, y + R * 0.4);
      ctx.closePath();
      ctx.fill();
      break;
    case "leaf":
      ctx.beginPath();
      ctx.moveTo(x - R * 0.9, y + R * 0.6);
      ctx.quadraticCurveTo(x - R * 0.8, y - R * 0.9, x + R * 0.9, y - R * 0.7);
      ctx.quadraticCurveTo(x + R * 0.6, y + R * 0.8, x - R * 0.9, y + R * 0.6);
      ctx.fill();
      break;
    case "flower":
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * R * 0.55, y + Math.sin(a) * R * 0.55, R * 0.42, R * 0.3, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.fillStyle = mix(color, "#FFFFFF", 0.6);
      ctx.arc(x, y, R * 0.28, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "egg":
      ctx.beginPath();
      ctx.ellipse(x, y + R * 0.08, R * 0.62, R * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "sun":
      ctx.beginPath();
      ctx.arc(x, y, R * 0.45, 0, Math.PI * 2);
      ctx.fill();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * R * 0.68, y + Math.sin(a) * R * 0.68);
        ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R);
        ctx.stroke();
      }
      break;
    case "ruler":
      ctx.lineWidth = R * 0.12;
      ctx.strokeRect(x - R, y - R * 0.32, R * 2, R * 0.64);
      for (let k = 1; k < 6; k++) {
        const tx = x - R + (k * 2 * R) / 6;
        ctx.beginPath();
        ctx.moveTo(tx, y - R * 0.32);
        ctx.lineTo(tx, y - R * (k % 2 ? 0.05 : -0.1));
        ctx.stroke();
      }
      break;
    case "drop":
      ctx.beginPath();
      ctx.moveTo(x, y - R);
      ctx.bezierCurveTo(x + R * 0.9, y - R * 0.05, x + R * 0.65, y + R * 0.85, x, y + R * 0.85);
      ctx.bezierCurveTo(x - R * 0.65, y + R * 0.85, x - R * 0.9, y - R * 0.05, x, y - R);
      ctx.fill();
      break;
    case "home":
      ctx.beginPath();
      ctx.moveTo(x - R * 0.85, y - R * 0.05);
      ctx.lineTo(x, y - R * 0.85);
      ctx.lineTo(x + R * 0.85, y - R * 0.05);
      ctx.lineTo(x + R * 0.62, y - R * 0.05);
      ctx.lineTo(x + R * 0.62, y + R * 0.75);
      ctx.lineTo(x - R * 0.62, y + R * 0.75);
      ctx.lineTo(x - R * 0.62, y - R * 0.05);
      ctx.closePath();
      ctx.fill();
      break;
  }
  ctx.restore();
}

const CIRCLES = ["#E9D3A6", "#CFDDE8", "#E5C7B8"];

function drawIcons(ctx: Ctx, r: Rect, d: SpeciesDefaults, s: Species, o: SpeciesRenderOpts): void {
  const items = iconItems(s, o.lang);
  if (!items.length) return;
  const colW = r.w / 3;
  const R = Math.min(colW * 0.28, r.h * 0.24);
  const cy = r.y + R;
  const textTop = cy + R * 1.35;
  const maxW = colW * 0.92;
  const maxH = r.y + r.h - textTop;
  const st: TextStyle = { family: d.valueFont, weight: d.valueWeight, italic: d.valueItalic };
  const px0 = ptPx(d.valuePt, o.shortPx);
  const fits = (q: number) => items.every((it) => {
    const b = layoutBlock(ctx, it.text, st, px0 * q, maxW, 3, o.lang);
    return !!b && b.height <= maxH;
  });
  const k = fitScale(fits);
  const circles = d.circles?.length ? d.circles : CIRCLES;
  items.forEach((it, i) => {
    const cx = r.x + colW * (i + 0.5) + ((3 - items.length) * colW) / 2;
    const c = circles[i % circles.length]!;
    ctx.save();
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawIcon(ctx, it.icon, cx, cy, R * 0.5, shade(c, 0.42));
    const b = layoutBlock(ctx, it.text, st, px0 * k, maxW, 3, o.lang);
    if (b) drawBlock(ctx, b, st, cx, textTop, "center", d.ink);
  });
}

// ------------------------------------------------------------ valv (barnrum)

function archPath(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  const rr = Math.min(w / 2, h);
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + rr);
  ctx.arc(x + w / 2, y + rr, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

function star(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r * 0.42 : r;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (k) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function grassTuft(ctx: Ctx, x: number, y: number, s: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = s * 0.12;
  ctx.lineCap = "round";
  for (const [dx, h, bend] of [[-0.35, 0.8, -0.3], [-0.1, 1.1, -0.1], [0.15, 1, 0.15], [0.4, 0.75, 0.35]] as const) {
    ctx.beginPath();
    ctx.moveTo(x + dx * s, y);
    ctx.quadraticCurveTo(x + dx * s, y - h * s * 0.6, x + (dx + bend) * s, y - h * s);
    ctx.stroke();
  }
}

function mushroom(ctx: Ctx, x: number, y: number, s: number, color: string): void {
  ctx.fillStyle = "#EFE4D2";
  ctx.fillRect(x - s * 0.16, y - s * 0.7, s * 0.32, s * 0.7);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y - s * 0.7, s * 0.55, s * 0.38, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#F7EFE3";
  for (const [dx, dy, rr] of [[-0.22, -0.86, 0.08], [0.15, -0.92, 0.07], [0.32, -0.78, 0.05]] as const) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s, rr * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function cloud(ctx: Ctx, x: number, y: number, s: number): void {
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  for (const [dx, dy, rr] of [[-0.5, 0.1, 0.36], [0, -0.1, 0.5], [0.5, 0.1, 0.38], [0.15, 0.2, 0.4]] as const) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s, rr * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

type Scene = "night" | "day" | "water";

function sceneFor(s: Species): Scene {
  if (s.night) return "night";
  if (s.group === "fish") return "water";
  return "day";
}

function drawScene(ctx: Ctx, x: number, y: number, w: number, h: number, scene: Scene, fsScale: number): void {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (scene === "night") {
    g.addColorStop(0, "#56688F");
    g.addColorStop(0.75, "#B9A6B8");
    g.addColorStop(1, "#E8C9B2");
  } else if (scene === "water") {
    g.addColorStop(0, "#9CC6DA");
    g.addColorStop(1, "#3F7393");
  } else {
    g.addColorStop(0, "#BFD9E8");
    g.addColorStop(1, "#F3E6D0");
  }
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  const at = (fx: number, fy: number): P => V(x + fx * w, y + fy * h);
  if (scene === "night") {
    const m = at(0.75, 0.25);
    drawIcon(ctx, "moon", m.x, m.y, w * 0.073, "#F4E3A6");
    for (const [sx, sy, sr] of [[0.133, 0.15, 0.015], [0.283, 0.067, 0.01], [0.417, 0.2, 0.012], [0.683, 0.1, 0.008], [0.85, 0.35, 0.012], [0.167, 0.367, 0.008]] as const) {
      const p = at(sx, sy);
      star(ctx, p.x, p.y, sr * w, "#F7EBC0");
    }
  } else if (scene === "day") {
    const sun = at(0.78, 0.2);
    ctx.fillStyle = "#F4CF6A";
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, w * 0.07, 0, Math.PI * 2);
    ctx.fill();
    const c1 = at(0.25, 0.2);
    const c2 = at(0.55, 0.33);
    cloud(ctx, c1.x, c1.y, w * 0.09);
    cloud(ctx, c2.x, c2.y, w * 0.06);
  } else {
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = Math.max(1, fsScale * 2);
    for (const [bx, by, br] of [[0.2, 0.3, 0.02], [0.24, 0.22, 0.013], [0.75, 0.4, 0.018], [0.7, 0.3, 0.011], [0.5, 0.15, 0.012]] as const) {
      const p = at(bx, by);
      ctx.beginPath();
      ctx.arc(p.x, p.y, br * w, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Vattenväxter och stenar på botten.
    ctx.strokeStyle = "#5E8F6A";
    ctx.lineWidth = w * 0.014;
    ctx.lineCap = "round";
    for (const fx of [0.12, 0.17, 0.86, 0.9]) {
      const b = at(fx, 1);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      for (let k = 1; k <= 6; k++) ctx.lineTo(b.x + Math.sin(k * 1.3 + fx * 9) * w * 0.02, b.y - k * h * 0.06);
      ctx.stroke();
    }
    ctx.fillStyle = "#8C7B68";
    for (const [px, rx] of [[0.3, 0.07], [0.42, 0.05], [0.62, 0.08], [0.75, 0.05]] as const) {
      const p = at(px, 0.99);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, rx * w, rx * w * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Mark och gräs (natt och dag).
  ctx.fillStyle = scene === "night" ? "#8DAA72" : "#A3C283";
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h + w * 0.067, w * 0.75, w * 0.283, 0, 0, Math.PI * 2);
  ctx.fill();
  const tuft = scene === "night" ? "#6E8F58" : "#7FA563";
  for (const [gx, gy] of [[0.083, 0.86], [0.233, 0.84], [0.817, 0.86], [0.917, 0.875]] as const) {
    const p = at(gx, gy);
    grassTuft(ctx, p.x, p.y, w * 0.043, tuft);
  }
  if (scene === "night") {
    const p = at(0.842, 0.84);
    mushroom(ctx, p.x, p.y, w * 0.057, "#D97862");
  }
}

function drawArch(ctx: Ctx, r: Rect, d: SpeciesDefaults, s: Species, o: SpeciesRenderOpts): void {
  const fs = figureStyle(d, o);
  const lw = Math.max(1.5, fs.scale * 4);
  const x = r.x + lw / 2;
  const y = r.y + lw / 2;
  const w = r.w - lw;
  const h = r.h - lw;
  if (w <= 0 || h <= 0) return;
  ctx.save();
  archPath(ctx, x, y, w, h);
  ctx.clip();
  drawScene(ctx, x, y, w, h, sceneFor(s), fs.scale);
  // Arten inne i valvet: på marken, på kvisten eller mitt i vattnet.
  const box: Rect =
    s.group === "flower"
      ? { x: x + w * 0.28, y: y + h * 0.22, w: w * 0.44, h: h * 0.71 }
      : s.group === "fish"
        ? { x: x + w * 0.1, y: y + h * 0.38, w: w * 0.8, h: h * 0.42 }
        : s.group === "insect"
          ? { x: x + w * 0.14, y: y + h * 0.3, w: w * 0.72, h: h * 0.5 }
          : s.group === "bird"
            ? // Kvisten går tvärs över valvet som en gren. Ugglan sitter upprätt och behöver mer höjd.
              s.upright
              ? { x, y: y + h * 0.2, w, h: h * 0.6 }
              : { x, y: y + h * 0.3, w, h: h * 0.42 }
            : { x: x + w * 0.1, y: y + h * 0.36, w: w * 0.8, h: h * 0.56 };
  const valign = s.group === "fish" || s.group === "insect" || s.group === "bird" ? "middle" : "bottom";
  const place = placeFigure(s, box, d.mode, "main", { valign });
  if (s.group === "bird") {
    // Grenen fågeln sitter på går från kant till kant i valvet.
    ctx.save();
    ctx.strokeStyle = "#6B5A4C";
    ctx.lineWidth = Math.max(1, fs.scale * 3.4 * Math.max(0.6, Math.min(1.6, place.unit / (270 * fs.scale))));
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const px = x + (i / 24) * w;
      const py = place.origin.y + Math.sin(i / 3) * place.unit * 0.012;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }
  drawFigure(ctx, s, place, fs, "main");
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = d.border;
  ctx.lineWidth = lw;
  archPath(ctx, x, y, w, h);
  ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------ lagret

/** Ritar artlagret i rutan `r` (allt hamnar inom rutan). */
export function drawSpeciesLayer(ctx: Ctx, r: Rect, d: SpeciesDefaults, o: SpeciesRenderOpts): void {
  if (r.w <= 1 || r.h <= 1) return;
  const s = resolveSpecies(d.species);
  ctx.save();
  switch (d.layout) {
    case "figure":
      drawFigureLayout(ctx, r, d, s, o);
      break;
    case "facts":
      drawFacts(ctx, r, d, s, o);
      break;
    case "months":
      drawMonths(ctx, r, d, s, o);
      break;
    case "card":
      drawCard(ctx, r, d, o);
      break;
    case "icons":
      drawIcons(ctx, r, d, s, o);
      break;
    case "arch":
      drawArch(ctx, r, d, s, o);
      break;
  }
  ctx.restore();
}

/** Läser in lagrets typsnitt innan det ritas (annars blir första ritningen med reservtypsnitt). */
export async function ensureSpeciesFonts(d: Pick<SpeciesDefaults, "labelFont" | "labelWeight" | "valueFont" | "valueWeight" | "valueItalic">): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load(`${d.labelWeight} 40px "${d.labelFont}"`, "AÅÄÖaåäö"),
      document.fonts.load(`600 40px "${d.labelFont}"`, "JFMAMJ"),
      document.fonts.load(`${d.valueItalic ? "italic " : ""}${d.valueWeight} 40px "${d.valueFont}"`, "AÅÄÖaåäö"),
    ]);
  } catch {
    /* reservtypsnitt hellre än krasch */
  }
}

/** Ett mm på tavlan i px, om tavlans storlek är känd. */
export function pxPerMmFor(shortPx: number, physShortMm?: number): number | undefined {
  return physShortMm && physShortMm > 0 ? shortPx / physShortMm : undefined;
}

