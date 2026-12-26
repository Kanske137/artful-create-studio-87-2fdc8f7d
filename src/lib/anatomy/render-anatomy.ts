// Anatomilagret: alla sex anatomiprodukterna ritas av samma lager
// (designförslagen 1–20, godkända av Akram 18–22 dec 2026):
//   plate       Anatomisk plansch och Egna ord: ett motiv med etiketter
//               (latin, kundens språk eller egna ord), eller i en medaljong.
//   collection  Samling: sex motiv i rutnät med latinska bildtexter.
//   xray        Röntgentavla: en hand, familjens händer eller förälder och bebis.
//   iris        Iristavla: ett öga, två som flyter ihop eller familjens ögon.
//   ecg         Hjärtslag: EKG-linjen med ett hjärta eller EKG-remsan.
//   wreath, hat, thesis  Examen och disputation.
// Samma kod ritar editorns förhandsvisning och tryckfilen. Allt ritas inom
// lagrets ruta: motiven skalas efter rutan och texterna krymps tills de ryms.
import { backdropDefaultsSchema, type AnatomyDefaults, type AnatomyPerson } from "@/lib/template-schema";
import { A4_SHORT_PT } from "@/lib/text-typography";
import { drawBackdrop } from "@/lib/elements/render-backdrop";
import { LOCALES } from "@/lib/nature/format";
import type { SpeciesLang } from "@/lib/nature/species";
import type { P } from "@/lib/nature/draw/flowers";
import { handModel, type Bone, type HandModel } from "./draw/hand";
import { drawXray } from "./draw/xray";
import { drawEngraved } from "./draw/engrave";
import { drawHeart, HEART_ANCHORS, HEART_BOX } from "./draw/heart";
import { drawLungs, lungModel, LUNG_BOX, type LungModel } from "./draw/lungs";
import { drawBrain, BRAIN_ANCHORS, BRAIN_BOX } from "./draw/brain";
import { drawIris } from "./draw/iris";
import { eyeLabel, irisPalette } from "./eye-color";
import { drawEcgPaper, drawEcgTrace } from "./draw/ecg";
import { dentalArches, drawTeeth, teethBox, type Tooth } from "./draw/teeth";
import { drawDoctorHat, drawLaurel } from "./draw/laurel";
import {
  ageLabel,
  BPM_UNIT,
  COLLECTION_CAPTIONS,
  labelName,
  MOTIF_LABELS,
  MOTIF_TEXT,
  OWN_ANCHORS,
  ownLabelsFor,
  XRAY_TEXT,
  type AnatomyMotif,
  type EyeColorId,
} from "./labels";

type Ctx = CanvasRenderingContext2D;
type Box = [number, number, number, number];

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AnatomyRenderOpts {
  lang: SpeciesLang;
  /** Framsidans kortsida i px: typsnitt i pt följer den. */
  shortPx: number;
}

const ptPx = (pt: number, shortPx: number) => (pt / A4_SHORT_PT) * shortPx;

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

const prep = (t: TextSpec, s: string, lang: SpeciesLang) => (t.upper ? s.toLocaleUpperCase(LOCALES[lang]) : s);

function widthOf(ctx: Ctx, s: string, t: TextSpec, px: number): number {
  setFont(ctx, t, px);
  return ctx.measureText(s).width + Math.max(0, [...s].length - 1) * (t.spacing ?? 0) * px;
}

/** Ritar s med vänsterkanten x och mitten på höjden y. */
function paint(ctx: Ctx, s: string, x: number, y: number, t: TextSpec, px: number): void {
  setFont(ctx, t, px);
  ctx.fillStyle = t.color;
  ctx.textBaseline = "middle";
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

/** En rad som krymps tills den ryms i maxW (utan nedre gräns). */
function line(ctx: Ctx, raw: string, x: number, y: number, t: TextSpec, maxW: number, lang: SpeciesLang, align: "center" | "left" | "right" = "center"): number {
  const s = prep(t, raw, lang);
  if (!s.trim() || maxW <= 0) return 0;
  let px = t.px;
  let w = widthOf(ctx, s, t, px);
  for (let i = 0; i < 8 && w > maxW; i++) {
    px *= (maxW / w) * 0.995;
    w = widthOf(ctx, s, t, px);
  }
  paint(ctx, s, align === "center" ? x - w / 2 : align === "right" ? x - w : x, y, t, px);
  return w;
}

/** Bryter en etikett i högst två rader inom maxW. */
function wrap2(ctx: Ctx, s: string, t: TextSpec, px: number, maxW: number): string[] {
  if (widthOf(ctx, s, t, px) <= maxW) return [s];
  const words = s.split(/\s+/);
  if (words.length < 2) return [s];
  let best: string[] = [s];
  let bestW = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const w = Math.max(widthOf(ctx, a, t, px), widthOf(ctx, b, t, px));
    if (w < bestW) {
      bestW = w;
      best = [a, b];
    }
  }
  return best;
}

const labelSpec = (d: AnatomyDefaults, o: AnatomyRenderOpts): TextSpec => ({
  family: d.labelFont,
  weight: d.labelWeight,
  italic: d.labelItalic,
  px: ptPx(d.labelPt, o.shortPx),
  color: d.ink,
});
const nameSpec = (d: AnatomyDefaults, o: AnatomyRenderOpts, color = d.ink): TextSpec => ({
  family: d.nameFont,
  weight: d.nameWeight,
  italic: d.nameItalic,
  px: ptPx(d.namePt, o.shortPx),
  color,
});
const monoSpec = (d: AnatomyDefaults, o: AnatomyRenderOpts, color = d.soft): TextSpec => ({
  family: d.monoFont,
  weight: 500,
  px: ptPx(d.monoPt, o.shortPx),
  color,
  spacing: 0.06,
  upper: true,
});

// ------------------------------------------------------------ motiven

interface Geo {
  box: Box;
  anchors: Record<string, P>;
  draw: (ctx: Ctx, S: number, ox: number, oy: number) => void;
}

let HAND: { model: HandModel; bones: Bone[]; box: Box } | null = null;
function handGeo() {
  if (HAND) return HAND;
  const model = handModel();
  // Underarmen avskuren 28 mm under handleden (som i anatomiboken).
  const cut = (pts: P[]): P[] => {
    const out: P[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!;
      const b = pts[(i + 1) % pts.length]!;
      if (a.y <= 28) out.push(a);
      if (a.y <= 28 !== b.y <= 28) {
        const t = (28 - a.y) / (b.y - a.y);
        out.push({ x: a.x + (b.x - a.x) * t, y: 28 });
      }
    }
    return out;
  };
  const bones = model.bones.filter((b) => !b.id.startsWith("hamulus")).map((b) => (b.kind === "radius" || b.kind === "ulna" ? { ...b, pts: cut(b.pts), canal: undefined } : b));
  const xs = bones.flatMap((b) => b.pts.map((p) => p.x));
  const ys = bones.flatMap((b) => b.pts.map((p) => p.y));
  HAND = { model, bones, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  return HAND;
}

let LUNGS: LungModel | null = null;
let TEETH: { teeth: Tooth[]; box: Box } | null = null;
function teethGeo(numbers: boolean) {
  if (!TEETH) {
    const teeth = dentalArches();
    TEETH = { teeth, box: teethBox(teeth) as Box };
  }
  const [x0, y0, x1, y1] = TEETH.box;
  // Plats för FDI-numren runt bågarna.
  const m = numbers ? 7.5 : 0.5;
  return { teeth: TEETH.teeth, box: [x0 - m, y0 - m, x1 + m, y1 + m] as Box };
}

function geo(motif: AnatomyMotif, d: AnatomyDefaults, look = d.look, labels = d.labels): Geo {
  const lineLook = look === "line" || look === "engraving" || look === "blueprint";
  switch (motif) {
    case "heart":
      return {
        box: HEART_BOX,
        anchors: HEART_ANCHORS,
        draw: (ctx, S, ox, oy) => drawHeart(ctx, { S, ox, oy, mode: look === "color" ? "color" : look === "vintage" ? "vintage" : "line", ink: d.ink, paper: d.paper }),
      };
    case "brain":
      return {
        box: BRAIN_BOX,
        anchors: BRAIN_ANCHORS,
        draw: (ctx, S, ox, oy) => drawBrain(ctx, { S, ox, oy, mode: look === "color" ? "color" : look === "vintage" ? "vintage" : "line", lobes: d.lobes, ink: lineLook || look === "vintage" ? d.ink : undefined, paper: d.paper, seed: 4 }),
      };
    case "lungs":
      return {
        box: LUNG_BOX,
        anchors: {},
        draw: (ctx, S, ox, oy) => {
          LUNGS ??= lungModel(5);
          drawLungs(ctx, LUNGS, { S, ox, oy, mode: look === "color" ? "color" : look === "blueprint" ? "blueprint" : "line", ink: look === "blueprint" ? undefined : d.ink, paper: d.paper });
        },
      };
    case "teeth": {
      const t = teethGeo(labels !== "none");
      return {
        box: t.box,
        anchors: {},
        draw: (ctx, S, ox, oy) => drawTeeth(ctx, t.teeth, { S, ox, oy, mode: look === "color" ? "color" : "line", ink: d.ink }),
      };
    }
    case "iris":
      return {
        box: [-50, -50, 50, 50],
        anchors: {},
        draw: (ctx, S, ox, oy) => drawIris(ctx, { cx: ox, cy: oy, r: 50 * S, ...eyeColorOf(d.people[0]), mode: look === "color" ? "photo" : "line", ink: d.ink, seed: 5 }),
      };
    case "hand":
    default: {
      const h = handGeo();
      const anchors: Record<string, P> = {};
      for (const b of h.model.bones) anchors[b.id] = b.anchor;
      return {
        box: h.box,
        anchors,
        draw: (ctx, S, ox, oy) => drawEngraved(ctx, h.bones, { S, ox, oy, ink: d.ink, fill: d.paper, spacing: look === "line" ? 1.6 : 1.1 }),
      };
    }
  }
}

// ------------------------------------------------------------ etiketter

interface Item {
  p: P; // mm
  text: string;
  side: "L" | "R";
}

function labelItems(d: AnatomyDefaults, motif: AnatomyMotif, g: Geo, lang: SpeciesLang): Item[] {
  if (d.labels === "none") return [];
  if (d.labels === "own") {
    const anchors = OWN_ANCHORS[motif] ?? [];
    const texts = ownLabelsFor(motif, d.ownLabels, lang);
    return anchors.flatMap((a, i) => {
      const t = texts[i]?.trim();
      return t ? [{ p: a.p, text: t, side: a.side }] : [];
    });
  }
  const defs = MOTIF_LABELS[motif] ?? [];
  return defs.flatMap((def) => {
    const p = g.anchors[def.at];
    return p ? [{ p, text: labelName(def, d.labels === "latin" ? "latin" : "local", lang), side: def.side }] : [];
  });
}

interface Placed {
  S: number;
  ox: number;
  oy: number;
  px: number;
  rows: Array<{ item: Item; lines: string[]; y: number }>;
  xl: number;
  xr: number;
}

/** Skalar motivet och etikettkolumnerna så att allt ryms i rutan. */
function placePlate(ctx: Ctx, r: Rect, g: Geo, items: Item[], t: TextSpec): Placed {
  const [bx0, by0, bx1, by1] = g.box;
  const bw = bx1 - bx0;
  const bh = by1 - by0;
  let best: Placed | null = null;
  for (let k = 1, tries = 0; tries < 14; tries++, k *= 0.9) {
    const px = t.px * k;
    // Smala kolumner (långa etiketter på två rader) ger plats åt ett stort motiv.
    const maxW = r.w * 0.21;
    const wrapped = items.map((item) => ({ item, lines: wrap2(ctx, item.text, t, px, maxW) }));
    const colW = (side: "L" | "R") => Math.max(0, ...wrapped.filter((w) => w.item.side === side).flatMap((w) => w.lines.map((s) => Math.min(maxW, widthOf(ctx, s, t, px)))));
    const wl = colW("L");
    const wr = colW("R");
    const lead = px * 2.2;
    const colL = wl > 0 ? wl + lead : 0;
    const colR = wr > 0 ? wr + lead : 0;
    const pad = items.length ? px * 0.6 : 0;
    const availW = r.w - colL - colR;
    const availH = r.h - 2 * pad;
    if (availW <= 0 || availH <= 0) continue;
    const S = Math.min(availW / bw, availH / bh);
    // Etiketterna och motivet som en grupp i mitten: kolumnerna ligger tätt
    // intill motivet, även när motivet begränsas av höjden.
    const groupW = colL + bw * S + colR;
    const gx = r.x + (r.w - groupW) / 2;
    const cx = gx + colL + (bw * S) / 2;
    const cy = r.y + r.h / 2;
    const ox = cx - ((bx0 + bx1) / 2) * S;
    const oy = cy - ((by0 + by1) / 2) * S;
    const xl = gx + wl;
    const xr = gx + groupW - wr;
    // Lodrätt: i ankarnas ordning, med minsta avstånd, inom rutan.
    const rows: Placed["rows"] = [];
    let ok = true;
    for (const side of ["L", "R"] as const) {
      const list = wrapped.filter((w) => w.item.side === side).sort((a, b) => a.item.p.y - b.item.p.y);
      const hOf = (n: number) => px * (n * 1.12 + 0.5);
      const top = r.y;
      const bottom = r.y + r.h;
      const ys: number[] = [];
      let cur = top;
      for (const w of list) {
        const h = hOf(w.lines.length);
        const want = oy + w.item.p.y * S;
        const y = Math.max(want, cur + h / 2);
        ys.push(y);
        cur = y + h / 2;
      }
      // Skjut upp om nedersta hamnar under rutan.
      let limit = bottom;
      for (let i = list.length - 1; i >= 0; i--) {
        const h = hOf(list[i]!.lines.length);
        if (ys[i]! + h / 2 > limit) ys[i] = limit - h / 2;
        limit = ys[i]! - h / 2;
      }
      if (list.length && limit < top - 0.5) ok = false;
      list.forEach((w, i) => rows.push({ item: w.item, lines: w.lines, y: ys[i]! }));
    }
    best = { S, ox, oy, px, rows, xl, xr };
    // Motivet ska ta ungefär hälften av bredden eller mer än halva höjden.
    if (ok && (availW >= r.w * 0.48 || S * bh >= r.h * 0.6)) return best;
  }
  return best ?? { S: Math.min(r.w / bw, r.h / bh), ox: r.x + r.w / 2 - ((bx0 + bx1) / 2) * Math.min(r.w / bw, r.h / bh), oy: r.y + r.h / 2 - ((by0 + by1) / 2) * Math.min(r.w / bw, r.h / bh), px: t.px, rows: [], xl: r.x, xr: r.x + r.w };
}

function drawLeaders(ctx: Ctx, pl: Placed, t: TextSpec, lineColor: string, r: Rect): void {
  for (const row of pl.rows) {
    const ax = pl.ox + row.item.p.x * pl.S;
    const ay = pl.oy + row.item.p.y * pl.S;
    const L = row.item.side === "L";
    const xe = L ? pl.xl + pl.px * 0.5 : pl.xr - pl.px * 0.5;
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = Math.max(0.6, pl.px * 0.045);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    const knee = L ? Math.max(xe + pl.px * 0.8, Math.min(ax - pl.px * 0.6, xe + pl.px * 3)) : Math.min(xe - pl.px * 0.8, Math.max(ax + pl.px * 0.6, xe - pl.px * 3));
    ctx.lineTo(knee, row.y);
    ctx.lineTo(xe, row.y);
    ctx.stroke();
    ctx.fillStyle = lineColor;
    ctx.beginPath();
    ctx.arc(ax, ay, Math.max(1, pl.px * 0.09), 0, Math.PI * 2);
    ctx.fill();
    const n = row.lines.length;
    const avail = L ? pl.xl - r.x : r.x + r.w - pl.xr;
    row.lines.forEach((s, i) => {
      const y = row.y + (i - (n - 1) / 2) * pl.px * 1.12;
      // Ett ord som inte går att bryta krymps tills det ryms i kolumnen.
      let px = pl.px;
      let w = widthOf(ctx, s, t, px);
      for (let k = 0; k < 8 && w > avail; k++) {
        px *= (avail / w) * 0.995;
        w = widthOf(ctx, s, t, px);
      }
      paint(ctx, s, L ? pl.xl - w : pl.xr, y, t, px);
    });
  }
}

function drawTeethNumbers(ctx: Ctx, S: number, ox: number, oy: number, t: TextSpec): void {
  const { teeth } = teethGeo(true);
  const px = Math.min(t.px, S * 3.2);
  for (const q of teeth) {
    const x = ox + (q.c.x + q.out.x * (q.d / 2 + 3.8)) * S;
    const y = oy + (q.c.y + q.out.y * (q.d / 2 + 3.8)) * S;
    const s = String(q.fdi);
    const w = widthOf(ctx, s, t, px);
    paint(ctx, s, x - w / 2, y, t, px);
  }
}

function lineTone(hex: string, a: number): string {
  const v = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`;
}

// ------------------------------------------------------------ plansch och medaljong

function motifOf(d: AnatomyDefaults): AnatomyMotif {
  return d.motifs.length && !d.motifs.includes(d.motif) ? d.motifs[0]! : d.motif;
}

function drawPlate(ctx: Ctx, r: Rect, d: AnatomyDefaults, o: AnatomyRenderOpts): void {
  if (d.medallion) return drawMedallion(ctx, r, d, o);
  const motif = motifOf(d);
  const g = geo(motif, d);
  const t: TextSpec = d.labels === "own" ? { ...labelSpec(d, o), color: d.soft } : labelSpec(d, o);
  const items = labelItems(d, motif, g, o.lang);
  const pl = placePlate(ctx, r, g, items, t);
  g.draw(ctx, pl.S, pl.ox, pl.oy);
  if (motif === "teeth" && d.labels !== "none") drawTeethNumbers(ctx, pl.S, pl.ox, pl.oy, { ...t, color: lineTone(d.ink, 0.75), italic: false });
  drawLeaders(ctx, pl, t, lineTone(d.labels === "own" ? d.soft : d.ink, 0.7), r);
}

/** Text längs en cirkelbåge: överst läses medsols, nederst motsols. */
function arcText(ctx: Ctx, raw: string, cx: number, cy: number, R: number, top: boolean, t: TextSpec, maxAngle: number, lang: SpeciesLang): void {
  const s = prep(t, raw, lang);
  if (!s.trim()) return;
  let px = t.px;
  const total = (p: number) => widthOf(ctx, s, t, p) / R;
  for (let i = 0; i < 8 && total(px) > maxAngle; i++) px *= (maxAngle / total(px)) * 0.99;
  setFont(ctx, t, px);
  ctx.fillStyle = t.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const sp = (t.spacing ?? 0) * px;
  const chars = [...s];
  const ws = chars.map((c) => ctx.measureText(c).width + sp);
  const span = (ws.reduce((a, b) => a + b, 0) - sp) / R;
  let a = top ? -Math.PI / 2 - span / 2 : Math.PI / 2 + span / 2;
  chars.forEach((c, i) => {
    const w = ws[i]! / R;
    const mid = top ? a + (w - sp / R) / 2 : a - (w - sp / R) / 2;
    ctx.save();
    ctx.translate(cx + Math.cos(mid) * R, cy + Math.sin(mid) * R);
    ctx.rotate(top ? mid + Math.PI / 2 : mid - Math.PI / 2);
    ctx.fillText(c, 0, 0);
    ctx.restore();
    a = top ? a + w : a - w;
  });
}

function drawMedallion(ctx: Ctx, r: Rect, d: AnatomyDefaults, o: AnatomyRenderOpts): void {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const R = Math.min(r.w, r.h) / 2 - 1;
  const t: TextSpec = { family: "Montserrat", weight: 600, px: Math.min(ptPx(d.labelPt, o.shortPx), R * 0.07), color: d.ink, spacing: 0.3, upper: true };
  const band = t.px * 2.6;
  ctx.strokeStyle = lineTone(d.ink, 0.75);
  ctx.lineWidth = Math.max(0.8, R * 0.005);
  ctx.beginPath();
  ctx.arc(cx, cy, R - 0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = Math.max(0.5, R * 0.0025);
  ctx.beginPath();
  ctx.arc(cx, cy, R - band, 0, Math.PI * 2);
  ctx.stroke();
  const motif = motifOf(d);
  const fill = (s: string) => s.replace(/\[\[latin\]\]/g, MOTIF_TEXT[motif].latin);
  arcText(ctx, fill(d.ringTop), cx, cy, R - band / 2, true, t, Math.PI * 1.25, o.lang);
  arcText(ctx, fill(d.ringBottom), cx, cy, R - band / 2, false, t, Math.PI * 0.6, o.lang);
  const g = geo(motif, d, d.look, "none");
  const [x0, y0, x1, y1] = g.box;
  const inner = R - band - t.px * 0.8;
  // Motivets ruta inskriven i cirkeln.
  const diag = Math.hypot(x1 - x0, y1 - y0);
  const S = (inner * 2) / diag;
  g.draw(ctx, S, cx - ((x0 + x1) / 2) * S, cy - ((y0 + y1) / 2) * S);
}

// ------------------------------------------------------------ samling

const COLLECTION: AnatomyMotif[] = ["hand", "heart", "lungs", "brain", "iris", "teeth"];

function drawCollection(ctx: Ctx, r: Rect, d: AnatomyDefaults, o: AnatomyRenderOpts): void {
  const cols = r.w > r.h * 1.15 ? 3 : 2;
  const rows = Math.ceil(COLLECTION.length / cols);
  const cw = r.w / cols;
  const ch = r.h / rows;
  const t = labelSpec(d, o);
  const capH = t.px * 1.9;
  COLLECTION.forEach((motif, i) => {
    const c = { x: r.x + (i % cols) * cw, y: r.y + Math.floor(i / cols) * ch, w: cw, h: ch };
    const g = geo(motif, d, motif === "hand" ? "engraving" : "line", "none");
    const [x0, y0, x1, y1] = g.box;
    const area = { x: c.x + cw * 0.12, y: c.y + ch * 0.06, w: cw * 0.76, h: ch * 0.94 - capH };
    const S = Math.min(area.w / (x1 - x0), area.h / (y1 - y0));
    g.draw(ctx, S, area.x + area.w / 2 - ((x0 + x1) / 2) * S, area.y + area.h / 2 - ((y0 + y1) / 2) * S);
    line(ctx, COLLECTION_CAPTIONS[motif], c.x + cw / 2, c.y + ch - capH * 0.55, t, cw * 0.92, o.lang);
  });
}

// ------------------------------------------------------------ röntgen

export function shownPeople(d: Pick<AnatomyDefaults, "people" | "maxPeople" | "arrangement">): AnatomyPerson[] {
  const n = d.arrangement === "reach" || d.arrangement === "duo" ? 2 : d.arrangement === "one" ? 1 : Math.max(1, d.maxPeople);
  const list = d.people.length ? d.people : [{}];
  const out = list.slice(0, n);
  while ((d.arrangement === "reach" || d.arrangement === "duo") && out.length < 2) out.push(d.arrangement === "reach" ? { age: 0.05 } : { eye: "green" });
  return out;
}

function film(ctx: Ctx, r: Rect, d: AnatomyDefaults, o: AnatomyRenderOpts): void {
  if (!d.filmFill) return;
  ctx.fillStyle = d.paper;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  drawBackdrop(ctx, r, backdropDefaultsSchema.parse({ kind: "paper", color: "#9FB6C2", opacity: 0.3 }), o.shortPx);
}

function vignette(ctx: Ctx, r: Rect, a: number): void {
  const g = ctx.createRadialGradient(r.x + r.w / 2, r.y + r.h * 0.45, Math.min(r.w, r.h) * 0.3, r.x + r.w / 2, r.y + r.h * 0.45, Math.max(r.w, r.h) * 0.75);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(r.x, r.y, r.w, r.h);
}

/** En remsa där handen tonas ut mot filmen: nedåt (underarmen) eller åt sidan. */
interface Band extends Rect {
  dir: "down" | "left" | "right";
}

/** Ritar händerna med underarmarna uttonade till genomskinligt, så att filmen
 *  och kornet under syns (ingen mörkare ruta). Remsorna ritas i en egen liten
 *  duk; utan duk (tester) ritas de utan uttoning. */
function paintFaded(ctx: Ctx, r: Rect, bands0: Band[], paint: (c: Ctx) => void): void {
  // Remsornas kanter på hela pixlar, så att skarven inte syns som en linje.
  const m0 = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const k0 = m0 ? Math.hypot(m0.a, m0.b) || 1 : 1;
  const sx = (v: number) => (m0 ? (Math.round(m0.e + v * k0) - m0.e) / k0 : Math.round(v));
  const sy = (v: number) => (m0 ? (Math.round(m0.f + v * k0) - m0.f) / k0 : Math.round(v));
  const bands = bands0.map((b) => {
    const x = sx(b.x);
    const y = sy(b.y);
    return { ...b, x, y, w: sx(b.x + b.w) - x, h: sy(b.y + b.h) - y };
  });
  // Allt utom remsorna direkt på duken.
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  for (const b of bands) ctx.rect(b.x, b.y, b.w, b.h);
  ctx.clip("evenodd");
  paint(ctx);
  ctx.restore();
  for (const b of bands) {
    if (b.w < 1 || b.h < 1) continue;
    const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
    const k = m ? Math.hypot(m.a, m.b) || 1 : 1;
    const cv = typeof document !== "undefined" ? (document.createElement("canvas") as HTMLCanvasElement) : null;
    let c: Ctx | null = null;
    if (cv) {
      cv.width = Math.max(1, Math.ceil(b.w * k));
      cv.height = Math.max(1, Math.ceil(b.h * k));
      c = cv.getContext("2d") as Ctx | null;
    }
    if (!cv || !c) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.x, b.y, b.w, b.h);
      ctx.clip();
      paint(ctx);
      ctx.restore();
      continue;
    }
    c.setTransform(k, 0, 0, k, -b.x * k, -b.y * k);
    paint(c);
    c.setTransform(k, 0, 0, k, -b.x * k, -b.y * k);
    c.globalCompositeOperation = "destination-out";
    const g =
      b.dir === "down"
        ? c.createLinearGradient(0, b.y, 0, b.y + b.h)
        : b.dir === "left"
          ? c.createLinearGradient(b.x + b.w, 0, b.x, 0)
          : c.createLinearGradient(b.x, 0, b.x + b.w, 0);
    // Mjuk början och slut (smoothstep), så att övergången inte syns som en kant.
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      g.addColorStop(t, `rgba(0,0,0,${(t * t * (3 - 2 * t)).toFixed(4)})`);
    }
    c.fillStyle = g;
    c.fillRect(b.x, b.y, b.w, b.h);
    // Handen ritas "lighter" på filmen: remsan läggs på samma sätt.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(cv as unknown as CanvasImageSource, b.x, b.y, b.w, b.h);
    ctx.restore();
  }
}

function transformModel(m: HandModel, f: (p: P) => P): HandModel {
  const box = (() => {
    const pts = [...m.bones.flatMap((b) => b.pts), ...m.soft.flat()].map(f);
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as Box;
  })();
  return {
    bones: m.bones.map((b) => ({ ...b, pts: b.pts.map(f), canal: b.canal?.map(f), axis: b.axis ? ([f(b.axis[0]), f(b.axis[1])] as [P, P]) : undefined, anchor: f(b.anchor) })),
    soft: m.soft.map((s) => s.map(f)),
    core: m.core.map((s) => s.map(f)),
    box,
  };
}

function personModel(p: AnatomyPerson, mirror: boolean): HandModel {
  const m = handModel({ age: p.age ?? 34, female: !!p.female });
  return transformModel(m, (q) => ({ x: mirror ? -q.x : q.x, y: q.y }));
}

function modelBox(m: HandModel): Box {
  const pts = [...m.bones.flatMap((b) => b.pts), ...m.soft.flat()];
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function drawXrayKind(ctx: Ctx, r: Rect, d: AnatomyDefaults, o: AnatomyRenderOpts): void {
  film(ctx, r, d, o);
  const people = shownPeople(d);
  const mono = monoSpec(d, o, "rgba(176,198,208,0.88)");
  const X = XRAY_TEXT[o.lang];
  if (d.arrangement === "row") {
    const n = people.length;
    const models = people.map((p) => personModel(p, d.leftHand));
    const nameT = nameSpec(d, o, "#EEF3F5");
    const textH = nameT.px * 1.3 + mono.px * 2.2;
    const boxes = models.map(modelBox);
    // Handlederna på samma linje; underarmen kapas där namnen börjar.
    const top = Math.min(...boxes.map((b) => b[1]));
    const wristBelow = 26;
    const widths = boxes.map((b) => b[2] - b[0]);
    const gap = 0.12;
    // Stående tavla med tre eller fler: två rader, så att händerna blir stora.
    const cols = n >= 3 && r.h > r.w * 0.95 ? Math.ceil(n / 2) : n;
    const rows: number[][] = [];
    for (let i = 0; i < n; i += cols) rows.push(Array.from({ length: Math.min(cols, n - i) }, (_, k) => i + k));
    const rowW = rows.map((idx) => idx.reduce((a, i) => a + widths[i]!, 0) * (1 + gap));
    const rowGap = textH * 0.6;
    const handH = wristBelow - top;
    const S = Math.min(...rowW.map((w) => (r.w * 0.94) / w), (r.h * 0.97 - rows.length * textH - (rows.length - 1) * rowGap) / (rows.length * handH));
    const usedH = rows.length * (handH * S + textH) + (rows.length - 1) * rowGap;
    let y = r.y + (r.h - usedH) / 2;
    const cells: Array<{ i: number; x: number; cw: number; baseY: number; cut: number }> = [];
    rows.forEach((idx, ri) => {
      const baseY = y - top * S;
      const cut = baseY + wristBelow * S;
      let x = r.x + (r.w - rowW[ri]! * S) / 2;
      for (const i of idx) {
        const cw = widths[i]! * (1 + gap) * S;
        cells.push({ i, x, cw, baseY, cut });
        x += cw;
      }
      y = cut + textH + rowGap;
    });
    const paint = (c: Ctx) => {
      for (const cell of cells) {
        const b = boxes[cell.i]!;
        const ox = cell.x + cell.cw / 2 - ((b[0] + b[2]) / 2) * S;
        c.save();
        c.beginPath();
        c.rect(cell.x, r.y, cell.cw, cell.cut - r.y);
        c.clip();
        drawXray(c, models[cell.i]!, { S, ox, oy: cell.baseY, thick: 2, seed: 3 + cell.i });
        c.restore();
      }
    };
    const fadeH = Math.min(handH * S * 0.28, r.h * 0.12);
    const bands: Band[] = [...new Set(cells.map((c) => c.cut))].map((cut) => ({ x: r.x, y: cut - fadeH, w: r.w, h: fadeH, dir: "down" }));
    paintFaded(ctx, r, bands, paint);
    for (const cell of cells) {
      const p = people[cell.i]!;
      const cxp = cell.x + cell.cw / 2;
      line(ctx, p.name ?? "", cxp, cell.cut + nameT.px * 0.75, nameT, cell.cw * 0.96, o.lang);
      line(ctx, ageLabel(p.age ?? 34, o.lang, p.ageUnit), cxp, cell.cut + nameT.px * 1.45 + mono.px * 0.8, mono, cell.cw * 0.96, o.lang);
    }
    return;
  }
  if (d.arrangement === "reach") {
    const [a, b] = people as [AnatomyPerson, AnatomyPerson];
    const rot = (m: HandModel, ang: number) => transformModel(m, (q) => ({ x: q.x * Math.cos(ang) - q.y * Math.sin(ang), y: q.x * Math.sin(ang) + q.y * Math.cos(ang) }));
    const A = rot(personModel(a, false), Math.PI / 2 - 0.06);
    const B = rot(personModel(b, true), -Math.PI / 2 + 0.1);
    const tip = (m: HandModel, right: boolean) => {
      let best = m.bones[0]!.pts[0]!;
      for (const bone of m.bones) for (const p of bone.pts) if (right ? p.x > best.x : p.x < best.x) best = p;
      return best;
    };
    const ta = tip(A, true);
    const tb = tip(B, false);
    const ba = modelBox(A);
    const bb = modelBox(B);
    // Fingertopparna möts nästan: bredden är A:s vänsterkant till B:s högerkant.
    const gapMm = 5;
    const spanW = (ta.x - ba[0]) + gapMm + (bb[2] - tb.x);
    const dyB = ta.y - tb.y;
    const spanTop = Math.min(ba[1], bb[1] + dyB);
    const spanBot = Math.max(ba[3], bb[3] + dyB);
    const S = Math.min((r.w * 0.98) / spanW, (r.h * 0.96) / (spanBot - spanTop));
    const x0 = r.x + (r.w - spanW * S) / 2 - ba[0] * S;
    const y0 = r.y + (r.h - (spanBot - spanTop) * S) / 2 - spanTop * S;
    const oxB = x0 + (ta.x + gapMm - tb.x) * S;
    const paint = (c: Ctx) => {
      drawXray(c, A, { S, ox: x0, oy: y0, thick: 2, seed: 5 });
      drawXray(c, B, { S, ox: oxB, oy: y0 + dyB * S, thick: 2, seed: 9 });
    };
    // Underarmarna tonas ut mot kanterna.
    const aEnd = Math.max(r.x, x0 + ba[0] * S);
    const aFrom = Math.max(aEnd, x0 + (ba[0] + 40) * S);
    const bEnd = Math.min(r.x + r.w, oxB + bb[2] * S);
    const bFrom = Math.min(bEnd, oxB + bb[2] * S - Math.min(28 * S, (bb[2] - tb.x) * S * 0.45));
    paintFaded(ctx, r, [
      { x: aEnd, y: r.y, w: aFrom - aEnd, h: r.h, dir: "left" },
      { x: bFrom, y: r.y, w: bEnd - bFrom, h: r.h, dir: "right" },
    ], paint);
    return;
  }
  // En hand.
  const p = people[0] ?? {};
  const m = personModel(p, d.leftHand);
  const b = modelBox(m);
  const textTop = d.xrayText ? mono.px * 3.4 : 0;
  // Filmen går ut till tavlans kant (Liggande med text): handen hålls innanför
  // tryckets säkerhetsmarginal upptill och på sidorna. Underarmen tonas ut nertill.
  const inset = d.filmFill ? o.shortPx * 0.07 : 0;
  const S = Math.min(((r.w - 2 * inset) * 0.86) / (b[2] - b[0]), (r.h - inset - textTop - r.h * 0.02) / (b[3] - b[1]));
  const ox = r.x + r.w / 2 - ((b[0] + b[2]) / 2) * S;
  const oy = r.y + r.h - r.h * 0.01 - b[3] * S;
  paintFaded(ctx, r, [{ x: r.x, y: r.y + r.h * 0.84, w: r.w, h: r.h * 0.16, dir: "down" }], (c) => drawXray(c, m, { S, ox, oy, thick: 2, seed: 3 }));
  if (d.filmFill) vignette(ctx, r, 0.4);
  const mark = d.leftHand ? X.markL : X.markR;
  const markT: TextSpec = { family: "Montserrat", weight: 800, px: mono.px * 2.6, color: "rgba(240,246,248,0.92)" };
  if (d.xrayText) {
    const pad = mono.px * 1.4;
    const colW = r.w / 2 - pad * 1.5;
    line(ctx, p.name ?? "", r.x + pad, r.y + pad, mono, colW, o.lang, "left");
    line(ctx, ageLabel(p.age ?? 34, o.lang, p.ageUnit), r.x + pad, r.y + pad + mono.px * 1.4, mono, colW, o.lang, "left");
    line(ctx, X.hand, r.x + r.w - pad, r.y + pad, mono, colW, o.lang, "right");
    line(ctx, d.leftHand ? X.left : X.right, r.x + r.w - pad, r.y + pad + mono.px * 1.4, mono, colW, o.lang, "right");
    line(ctx, mark, r.x + pad, r.y + pad + mono.px * 2.8 + markT.px * 0.7, markT, r.w * 0.2, o.lang, "left");
  } else {
    // Lagret går ut till tavlans kant: markören hålls en bit in.
    const pad = Math.max(mono.px * 1.6, o.shortPx * 0.07);
    line(ctx, mark, r.x + pad, r.y + pad + markT.px * 0.5, markT, r.w * 0.3, o.lang, "left");
  }
}

// ------------------------------------------------------------ iris

/** En färdig ögonfärg eller kundens egen. */
const eyeColorOf = (p: AnatomyPerson | undefined) => (p?.eyeHex ? { palette: irisPalette(p.eyeHex) } : { color: (p?.eye ?? "blue") as EyeColorId });

/** Ritar ett öga i en egen duk och tonar in det över det första (Två blickar). */
function crossfadeEye(ctx: Ctx, draw: (c: Ctx) => void, x0: number, x1: number, box: Rect): boolean {
  if (typeof document === "undefined") return false;
  const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const k = m ? Math.hypot(m.a, m.b) || 1 : 1;
  const cv = document.createElement("canvas") as HTMLCanvasElement;
  cv.width = Math.max(1, Math.ceil(box.w * k));
  cv.height = Math.max(1, Math.ceil(box.h * k));
  const c = cv.getContext("2d") as Ctx | null;
  if (!c) return false;
  c.setTransform(k, 0, 0, k, -box.x * k, -box.y * k);
  draw(c);
  c.globalCompositeOperation = "destination-in";
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,1)");
  c.fillStyle = g;
  c.fillRect(box.x, box.y, box.w, box.h);
  ctx.drawImage(cv as unknown as CanvasImageSource, box.x, box.y, box.w, box.h);
  return true;
}

function drawIrisKind(ctx: Ctx, r: Rect, d: AnatomyDefaults, o: AnatomyRenderOpts): void {
  const people = shownPeople(d);
  const mode = d.look === "color" ? "photo" : "line";
  const eye = (c: Ctx, p: AnatomyPerson, cx: number, cy: number, rr: number, i: number) =>
    drawIris(c, { cx, cy, r: rr, ...eyeColorOf(p), mode, ink: d.ink, seed: 11 + i * 7, pupil: 0.27 + (i % 3) * 0.02 });
  if (d.arrangement === "one") {
    const rr = Math.min(r.w, r.h) * 0.46;
    eye(ctx, people[0] ?? {}, r.x + r.w / 2, r.y + r.h / 2, rr, 0);
    return;
  }
  if (d.arrangement === "duo") {
    const [a, b] = people as [AnatomyPerson, AnatomyPerson];
    const rr = Math.min(r.w * 0.235, r.h * 0.46);
    const c1 = r.x + r.w / 2 - rr * 0.79;
    const c2 = r.x + r.w / 2 + rr * 0.79;
    const cy = r.y + r.h / 2;
    eye(ctx, a, c1, cy, rr, 0);
    const box = { x: c2 - rr, y: cy - rr, w: 2 * rr, h: 2 * rr };
    const ok = crossfadeEye(ctx, (c) => eye(c, b, c2, cy, rr, 1), c2 - rr, c1 + rr, box);
    if (!ok) {
      ctx.save();
      ctx.beginPath();
      ctx.rect((c1 + c2) / 2, r.y, r.w, r.h);
      ctx.clip();
      eye(ctx, b, c2, cy, rr, 1);
      ctx.restore();
    }
    return;
  }
  // Familjens ögon i rutnät med namn och ögonfärg.
  const n = people.length;
  const cols = n <= 3 ? n : n === 4 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const cw = r.w / cols;
  const ch = r.h / rows;
  const nameT = nameSpec(d, o, d.ink);
  const colorT = monoSpec(d, o, d.soft);
  const textH = nameT.px * 1.35 + colorT.px * 1.8;
  people.forEach((p, i) => {
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? n - row * cols : cols;
    const col = i % cols;
    const cx = r.x + (r.w - inRow * cw) / 2 + col * cw + cw / 2;
    const top = r.y + row * ch;
    const rr = Math.max(1, Math.min(cw * 0.4, (ch - textH) * 0.44));
    const cy = top + (ch - textH) / 2;
    eye(ctx, p, cx, cy, rr, i);
    const ty = cy + rr + nameT.px * 0.9;
    line(ctx, p.name ?? "", cx, ty, nameT, cw * 0.92, o.lang);
    line(ctx, eyeLabel(p, o.lang), cx, ty + nameT.px * 0.6 + colorT.px * 1.1, colorT, cw * 0.92, o.lang);
  });
}

// ------------------------------------------------------------ hjärtslag

function drawEcgKind(ctx: Ctx, r: Rect, d: AnatomyDefaults, o: AnatomyRenderOpts): void {
  if (d.ecg === "strip") {
    const mono = monoSpec(d, o, d.accent);
    const head = mono.px * 2.2;
    const mm = Math.min((r.h - head) / 40, r.w / 60);
    const h = 40 * mm;
    const y = r.y + head;
    ctx.save();
    ctx.shadowColor = "rgba(60,40,30,0.18)";
    ctx.shadowBlur = mm * 2;
    ctx.shadowOffsetY = mm * 0.6;
    ctx.fillStyle = "#FFF6F2";
    ctx.fillRect(r.x, y, r.w, h);
    ctx.restore();
    drawEcgPaper(ctx, { x: r.x, y, w: r.w, h, mm });
    drawEcgTrace(ctx, { x0: r.x + mm * 4, y0: y + h * 0.62, w: r.w - mm * 8, mm, bpm: d.bpm, color: d.ink, width: Math.max(1, mm * 0.36) });
    const colW = r.w * 0.6;
    line(ctx, "II   25 mm/s   10 mm/mV", r.x, r.y + head * 0.4, mono, colW, o.lang, "left");
    line(ctx, `${d.bpm} ${BPM_UNIT[o.lang]}`, r.x + r.w, r.y + head * 0.4, mono, r.w * 0.36, o.lang, "right");
    return;
  }
  // Linjen med hjärtat: 34 mm högt hjärta över baslinjen.
  const mm = Math.min(r.h / 44, r.w / 70);
  const y0 = r.y + r.h / 2 + 13 * mm;
  drawEcgTrace(ctx, { x0: r.x, y0, w: r.w, mm, bpm: d.bpm, color: d.accent, width: Math.max(1, mm * 0.65), heartAt: d.heartAt, heartMm: 34 });
}

// ------------------------------------------------------------ examen och disputation

function gold(d: AnatomyDefaults) {
  return { color: d.accent, dark: "#8A6A24", light: "#F0DA98" };
}

function drawWreath(ctx: Ctx, r: Rect, d: AnatomyDefaults): void {
  const R = Math.min(r.w, r.h) / 2 / 1.22;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 - R * 0.04;
  drawLaurel(ctx, { cx, cy, r: R, leaves: 15, ribbon: true, seed: 4, ...gold(d) });
  if (d.noMotif && d.allowNoMotif) return;
  const motif = motifOf(d);
  const g = geo(motif, d, motif === "hand" ? "engraving" : "line", "none");
  const [x0, y0, x1, y1] = g.box;
  const inner = R * 0.62;
  const S = (inner * 2) / Math.hypot(x1 - x0, y1 - y0);
  g.draw(ctx, S, cx - ((x0 + x1) / 2) * S, cy - ((y0 + y1) / 2) * S);
}

function drawHat(ctx: Ctx, r: Rect, d: AnatomyDefaults): void {
  const R = Math.min(r.w / 2.5, r.h / 2.3);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 - R * 0.06;
  drawLaurel(ctx, { cx, cy, r: R, leaves: 16, ribbon: true, seed: 12, ...gold(d) });
  drawDoctorHat(ctx, { cx, y: cy + R * 0.28, w: R, color: "#0E0E11", gold: d.accent });
}

function drawThesis(ctx: Ctx, r: Rect, d: AnatomyDefaults): void {
  const m = Math.min(r.w, r.h) * 0.03;
  const sheet = { x: r.x + m, y: r.y + m * 0.6, w: r.w - 2 * m, h: r.h - 2 * m };
  ctx.save();
  ctx.shadowColor = "rgba(40,30,20,0.28)";
  ctx.shadowBlur = m * 1.4;
  ctx.shadowOffsetY = m * 0.6;
  ctx.fillStyle = "#FCFAF5";
  ctx.fillRect(sheet.x, sheet.y, sheet.w, sheet.h);
  ctx.restore();
  // Spiken mitt upptill.
  const nx = sheet.x + sheet.w / 2;
  const ny = sheet.y + sheet.h * 0.045;
  const nr = sheet.w * 0.018;
  ctx.save();
  ctx.shadowColor = "rgba(30,20,10,0.45)";
  ctx.shadowBlur = nr * 0.6;
  ctx.shadowOffsetX = nr * 0.3;
  ctx.shadowOffsetY = nr * 0.5;
  const g = ctx.createRadialGradient(nx - nr * 0.3, ny - nr * 0.3, nr * 0.1, nx, ny, nr * 1.1);
  g.addColorStop(0, "#C9C6C0");
  g.addColorStop(0.5, "#7C7872");
  g.addColorStop(1, "#3F3B36");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(nx, ny, nr, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // En liten krans nertill på bladet.
  const lr = sheet.w * 0.055;
  drawLaurel(ctx, { cx: nx, cy: sheet.y + sheet.h - lr * 1.6, r: lr, leaves: 8, sweep: 2.2, seed: 6, ...gold(d) });
}

// ------------------------------------------------------------ lagret

export function drawAnatomyLayer(ctx: Ctx, r: Rect, d: AnatomyDefaults, o: AnatomyRenderOpts): void {
  if (r.w <= 1 || r.h <= 1) return;
  ctx.save();
  switch (d.kind) {
    case "plate":
      drawPlate(ctx, r, d, o);
      break;
    case "collection":
      drawCollection(ctx, r, d, o);
      break;
    case "xray":
      drawXrayKind(ctx, r, d, o);
      break;
    case "iris":
      drawIrisKind(ctx, r, d, o);
      break;
    case "ecg":
      drawEcgKind(ctx, r, d, o);
      break;
    case "wreath":
      drawWreath(ctx, r, d);
      break;
    case "hat":
      drawHat(ctx, r, d);
      break;
    case "thesis":
      drawThesis(ctx, r, d);
      break;
  }
  ctx.restore();
}

/** Läser in lagrets typsnitt innan det ritas. */
export async function ensureAnatomyFonts(d: Pick<AnatomyDefaults, "labelFont" | "labelWeight" | "labelItalic" | "nameFont" | "nameWeight" | "nameItalic" | "monoFont">): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load(`${d.labelItalic ? "italic " : ""}${d.labelWeight} 40px "${d.labelFont}"`, "AÅÄÖaåäö0123"),
      document.fonts.load(`${d.nameItalic ? "italic " : ""}${d.nameWeight} 40px "${d.nameFont}"`, "AÅÄÖaåäö0123"),
      document.fonts.load(`500 40px "${d.monoFont}"`, "AÅÄÖ0123"),
      document.fonts.load(`600 40px "Montserrat"`, "AÅÄÖ"),
      document.fonts.load(`800 40px "Montserrat"`, "HVRL"),
    ]);
  } catch {
    /* reservtypsnitt hellre än krasch */
  }
}

/** Motivet som tavlan visar (kundens val bland stilens motiv). */
export function shownMotif(d: AnatomyDefaults): AnatomyMotif {
  return motifOf(d);
}
