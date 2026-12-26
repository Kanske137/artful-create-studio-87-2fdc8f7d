// Födelseblommornas blomlager: bukett, vas, rad med namn, krans, en blomma,
// herbarium och pressade blommor (designförslagen i design/natur/
// fodelseblommor.mjs, godkända av Akram 17 dec 2026). Samma kod ritar editorns
// förhandsvisning och tryckfilen. Allt ritas inom lagrets ruta: namnen krymps
// tills de ryms, och blommorna skalas efter rutan och antalet personer.
import type { FlowerPerson, FlowersDefaults } from "@/lib/template-schema";
import { rng } from "@/lib/kids/colors";
import { A4_SHORT_PT } from "@/lib/text-typography";
import { LANDSKAP_FLOWER_SIZE, V, drawFlower, greenery, ink, makeStyle, petal, wash, type P, type Style } from "./draw/flowers";
import { BOUQUET_SIZE, birthFlower } from "./birth-flowers";
import { landskapById } from "./landskap";
import { LOCALES, capitalize, monthName } from "./format";
import { drawWithin } from "./reach";
import type { SpeciesLang } from "./species";

type Ctx = CanvasRenderingContext2D;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FlowersRenderOpts {
  lang: SpeciesLang;
  /** Framsidans kortsida i px: typsnitt i pt och linjebredder följer den. */
  shortPx: number;
}

const add = (a: P, b: P) => V(a.x + b.x, a.y + b.y);
const rot = (a: P, t: number) => V(a.x * Math.cos(t) - a.y * Math.sin(t), a.x * Math.sin(t) + a.y * Math.cos(t));
const place = (pts: P[], o: P, a: number) => pts.map((p) => add(o, rot(p, a)));
const ptPx = (pt: number, shortPx: number) => (pt / A4_SHORT_PT) * shortPx;
const sizeOf = (id: string) => BOUQUET_SIZE[id] ?? LANDSKAP_FLOWER_SIZE[id] ?? { h: 0.9, r: 0.85 };

/** Personens blomma: födelseblomman för månaden eller landskapsblomman för
 *  landskapet. `sub` är raden under namnet (månad eller landskap). */
export interface ShownFlower {
  id: string;
  name: string;
  latin: string;
  sub: string;
}
export function flowerFor(p: FlowerPerson, source: FlowersDefaults["source"] | undefined, lang: SpeciesLang): ShownFlower {
  if (source === "region") {
    const l = landskapById(p.region);
    return { id: l.flower, name: l.flowerNames[lang], latin: l.latin, sub: l.name };
  }
  const f = birthFlower(p.month);
  return { id: f.id, name: f.names[lang], latin: f.latin, sub: monthName(p.month, lang) };
}

/** Personerna som stilen visar (högst maxPeople, minst en). */
export function shownPeople(d: Pick<FlowersDefaults, "people" | "maxPeople">): FlowerPerson[] {
  const list = d.people.length ? d.people : [{ name: "", month: 1 }];
  return list.slice(0, Math.max(1, d.maxPeople));
}

function styleFor(d: FlowersDefaults, o: FlowersRenderOpts): Style {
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

function trackedWidth(ctx: Ctx, s: string, spacingPx: number): number {
  return ctx.measureText(s).width + Math.max(0, [...s].length - 1) * spacingPx;
}

/** Ritar en rad centrerad kring x med baslinjen y; krymper tills den ryms i
 *  maxW (utan nedre gräns, så att texten aldrig hamnar utanför lagret). */
function drawLine(ctx: Ctx, raw: string, x: number, y: number, t: TextSpec, maxW: number, lang: SpeciesLang): void {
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
  if (!sp) {
    ctx.textAlign = "center";
    ctx.fillText(s, x, y);
    return;
  }
  ctx.textAlign = "left";
  let cx = x - trackedWidth(ctx, s, sp) / 2;
  for (const ch of s) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + sp;
  }
}

function nameSpec(d: FlowersDefaults, o: FlowersRenderOpts): TextSpec {
  return { family: d.nameFont, weight: d.nameWeight, italic: d.nameItalic, px: ptPx(d.namePt, o.shortPx), color: d.ink };
}

function labelSpec(d: FlowersDefaults, o: FlowersRenderOpts, extra: Partial<TextSpec> = {}): TextSpec {
  return { family: d.labelFont, weight: d.labelWeight, px: ptPx(d.labelPt, o.shortPx), color: d.soft, spacing: 0.3, upper: true, ...extra };
}

// ------------------------------------------------------------ bukett

/** Rosett av band vid buketten knut. */
function bow(ctx: Ctx, c: P, s: number, color: string, st: Style, seed: number): void {
  const loop = (a: number) => place(petal(s * 1.35, s * 0.95, { tip: "round", belly: 0.75, baseW: 0.25 }), c, a);
  const tail = (a: number) => place(petal(s * 1.6, s * 0.42, { tip: "notch", belly: 0.4, baseW: 0.3 }), c, a);
  for (const pts of [tail(Math.PI / 2 + 0.45), tail(Math.PI / 2 - 0.35)]) {
    wash(ctx, pts, color, st, seed + 1, { edge: 3 });
    ink(ctx, pts, st, seed + 2, { closed: true, w: 0.85 });
  }
  for (const pts of [loop(Math.PI + 0.42), loop(-0.42)]) {
    wash(ctx, pts, color, st, seed + 3, { edge: 4, base: c, baseR: s * 1.3, baseAlpha: 0.35 });
    ink(ctx, pts, st, seed + 4, { closed: true, w: 0.85 });
  }
  const knot: P[] = [];
  for (let i = 0; i < 24; i++) {
    const t = (i / 24) * Math.PI * 2;
    knot.push(V(c.x + Math.cos(t) * s * 0.34, c.y + Math.sin(t) * s * 0.3));
  }
  wash(ctx, knot, color, st, seed + 5, { edge: 3, base: c, baseR: s * 0.4, baseAlpha: 0.4 });
  ink(ctx, knot, st, seed + 6, { closed: true, w: 0.85 });
}

/** Stjälkarna under knuten: ett knippe som spretar lite och är snett avskuret. */
function stemBundle(ctx: Ctx, knot: P, angles: number[], below: number, st: Style, seed: number): void {
  const r = rng(seed);
  angles.forEach((a, i) => {
    const end = add(knot, rot(V(0, below * (0.88 + r() * 0.18)), -a * 0.55));
    const pts = [knot, V((knot.x + end.x) / 2 + (r() - 0.5) * 4 * st.scale, (knot.y + end.y) / 2), end];
    const nrm = V(end.y - knot.y, -(end.x - knot.x));
    const l = Math.hypot(nrm.x, nrm.y) || 1;
    const w = 2.2 * st.scale;
    const off = V((nrm.x / l) * w, (nrm.y / l) * w);
    const left = pts.map((p) => V(p.x + off.x, p.y + off.y));
    const right = pts.map((p) => V(p.x - off.x, p.y - off.y)).reverse();
    wash(ctx, [...left, ...right], "#88A574", st, seed + i * 5, { edge: 2, jitter: 0.3 });
    ink(ctx, left, st, seed + i * 5 + 1, { w: 0.8 });
    ink(ctx, right, st, seed + i * 5 + 2, { w: 0.8 });
    // Snittyta
    const cut: P[] = [];
    for (let k = 0; k < 16; k++) {
      const t = (k / 16) * Math.PI * 2;
      cut.push(V(end.x + Math.cos(t) * w * 1.1, end.y + Math.sin(t) * w * 0.55));
    }
    wash(ctx, cut, "#C9D7B4", st, seed + i * 5 + 3, { edge: 1, grain: false });
    ink(ctx, cut, st, seed + i * 5 + 4, { closed: true, w: 0.6 });
  });
}

// Höga arter bak i mitten, låga fram.
const TALL = ["riddarsporre", "vallmo", "ros", "pasklilja", "krysantemum"];
const LOW = ["viol", "snodroppe", "liljekonvalj", "jarnek"];

interface BouquetOpts {
  cx: number;
  knotY: number;
  height: number;
  st: Style;
  seed?: number;
  /** Stjälkarnas längd under knuten (andel av höjden). */
  below?: number;
  /** Rosettens färg; utelämnad ⇒ ingen rosett. */
  ribbon?: string;
  /** Bara fjäderblad (linjeteckningen). */
  leavesOnly?: boolean;
  /** Blommorna är upprepade för att fylla ut: varva dem från vänster till höger. */
  cycle?: boolean;
}

/** Få personer ger en gles bukett eller krans: upprepa varje blomma lika många
 *  gånger (en blomma blir tre, två–fyra blir dubbelt så många). Höga först. */
function filled(ids: string[]): { ids: string[]; cycle: boolean } {
  const n = ids.length;
  if (n === 0 || n > 4) return { ids, cycle: false };
  const score = (id: string) => (TALL.includes(id) ? 0 : LOW.includes(id) ? 2 : 1);
  const sorted = [...ids].sort((a, b) => score(a) - score(b));
  const times = n === 1 ? 3 : 2;
  return { ids: Array.from({ length: n * times }, (_, i) => sorted[i % n]), cycle: true };
}

/** Bukett: huvudena i en kupol (två rader från fem blommor), grönt bakom,
 *  stjälkarna möts i en knut med rosett och slutar i ett avskuret knippe. */
function bouquet(ctx: Ctx, ids: string[], o: BouquetOpts): void {
  const { cx, knotY, height, st, seed = 1 } = o;
  const n = ids.length;
  const r = rng(seed);
  const knot = V(cx, knotY);
  const backN = n >= 5 ? Math.ceil(n * 0.55) : n;
  const frontN = n - backN;
  const slots: Array<{ t: number; a: number; h: number; row: number }> = [];
  const mk = (count: number, spread: number, h: number, row: number) => {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      slots.push({ t, a: t * spread + (r() - 0.5) * 0.04, h: h * (1 - 0.1 * t * t) * (0.97 + r() * 0.06), row });
    }
  };
  mk(backN, Math.min(0.56, 0.14 + backN * 0.085), height, 0);
  if (frontN) mk(frontN, Math.min(0.42, 0.12 + frontN * 0.1), height * 0.74, 1);
  // Fördela arterna: höga bak, låga fram, resten där det finns plats.
  const score = (id: string) => (TALL.includes(id) ? 0 : LOW.includes(id) ? 2 : 1);
  const sorted = ids.map((id, i) => ({ id, i })).sort((a, b) => score(a.id) - score(b.id) || a.i - b.i);
  const slotOrder = [...slots.keys()].sort((a, b) => slots[a].row - slots[b].row || Math.abs(slots[a].t) - Math.abs(slots[b].t));
  const assign = new Map<number, string>();
  if (o.cycle) {
    const byAngle = [...slots.keys()].sort((a, b) => slots[a].row - slots[b].row || slots[a].a - slots[b].a);
    byAngle.forEach((k, j) => assign.set(k, ids[j]));
  } else {
    sorted.forEach((x, k) => assign.set(slotOrder[k], x.id));
  }
  // Grönt bakom
  const spread = Math.max(...slots.map((s) => Math.abs(s.a))) + 0.12;
  const greens: Array<[string, number, number]> = o.leavesOnly
    ? [["blad", -spread * 1.05, 0.95], ["blad", spread * 1.0, 0.9], ["blad", spread * 0.4, 1.1], ["blad", -spread * 0.4, 1.06]]
    : [
        ["eukalyptus", -spread * 1.05, 0.95],
        ["blad", spread * 1.0, 0.9],
        ["eukalyptus", spread * 0.45, 1.1],
        ["blad", -spread * 0.45, 1.08],
        ["eukalyptus", spread * 1.25, 0.7],
        ["blad", -spread * 1.25, 0.7],
      ];
  for (const [kind, a, hk] of greens) {
    const head = add(knot, rot(V(0, -height * hk), a));
    greenery(ctx, kind, { base: knot, head, size: height * 0.14, bend: a > 0 ? -0.18 : 0.18, seed: seed + kind.length * 7 + Math.round(a * 100) }, st);
  }
  stemBundle(ctx, knot, [...slots.map((s) => s.a), -0.1, 0.12], height * (o.below ?? 0.3), st, seed + 77);
  // Bakre raden först (utifrån och in), sedan främre.
  const drawOrder = [...slots.keys()].sort((a, b) => slots[a].row - slots[b].row || Math.abs(slots[b].t) - Math.abs(slots[a].t));
  for (const k of drawOrder) {
    const sl = slots[k];
    const id = assign.get(k)!;
    const sz = sizeOf(id);
    const head = add(knot, rot(V(0, -sl.h * sz.h), sl.a));
    drawFlower(ctx, id, { base: knot, head, size: height * 0.135 * sz.r, bend: -sl.t * 0.08, seed: seed + k * 31, flip: sl.t > 0.01, leafScale: 0.62 }, st);
  }
  if (o.ribbon) bow(ctx, knot, height * 0.075, o.ribbon, st, seed + 9);
}

/** Buketten (och vasen) i rutan: höjden väljs så att allt ryms, centrerat. */
function drawBouquetLayout(ctx: Ctx, r: Rect, d: FlowersDefaults, o: FlowersRenderOpts, vase: boolean): void {
  const st = styleFor(d, o);
  const { ids, cycle } = filled(shownPeople(d).map((p) => flowerFor(p, d.source, o.lang).id));
  // Kupolen når ~1,24 höjder över knuten och ±0,72 höjder i sidled.
  const above = 1.24;
  const below = vase ? 0.4 : 0.36;
  const height = Math.min(r.w / 1.46, r.h / (above + below));
  const total = (above + below) * height;
  const knotY = r.y + (r.h - total) / 2 + above * height;
  const cx = r.x + r.w / 2;
  bouquet(ctx, ids, {
    cx,
    knotY,
    height,
    st,
    seed: vase ? 8 : 3,
    below: vase ? 0.08 : 0.32,
    ribbon: vase ? undefined : d.ribbon,
    leavesOnly: d.mode === "line",
    cycle,
  });
  if (vase) drawVase(ctx, cx, knotY, height, d, st);
}

/** Vas: mjuk form med målade ränder, och en linje under. */
function drawVase(ctx: Ctx, cx: number, knotY: number, height: number, d: FlowersDefaults, st: Style): void {
  const k = height / 500;
  const top = knotY - 22 * k;
  const bot = knotY + 193 * k;
  const prof = (t: number) => (58 + 70 * Math.sin(Math.PI * Math.pow(t, 0.8)) - 6 * t) * k;
  const vase: P[] = [];
  for (let i = 0; i <= 30; i++) vase.push(V(cx + prof(i / 30), top + (i / 30) * (bot - top)));
  for (let i = 30; i >= 0; i--) vase.push(V(cx - prof(i / 30), top + (i / 30) * (bot - top)));
  wash(ctx, vase, d.mode === "line" ? d.paper : "#EDE7DA", st, 91, { edge: 4, base: V(cx + 70 * k, bot - 40 * k), baseR: 160 * k, baseAlpha: 0.25 });
  ctx.save();
  ctx.beginPath();
  vase.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
  for (let b = 0; b < 4; b++) {
    const y = top + (50 + b * 42) * k;
    const band: P[] = [];
    for (let i = 0; i <= 40; i++) band.push(V(cx - 160 * k + i * 8 * k, y + Math.sin(i * 0.7 + b) * 5 * k));
    ink(ctx, band, st, 92 + b, { w: 2.4, color: d.mode === "line" ? undefined : d.vase, alpha: 0.75 });
  }
  ctx.restore();
  ink(ctx, vase, st, 93, { closed: true, w: 1 });
  ctx.fillStyle = d.soft;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(cx - 290 * k, bot + 2 * k, 580 * k, Math.max(1, 1.2 * st.scale));
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------ rad med namn

/** Blommans plats i en rad: den egna kolumnen och lite av grannarnas (bladen får
 *  gå in i varandra), men aldrig utanför lagret. */
function column(r: Rect, pitch: number, i: number, top: number, bottom: number): Rect {
  const x0 = Math.max(r.x, r.x + pitch * (i - 0.14));
  const x1 = Math.min(r.x + r.w, r.x + pitch * (i + 1.14));
  return { x: x0, y: top, w: x1 - x0, h: bottom - top };
}

function drawRow(ctx: Ctx, r: Rect, d: FlowersDefaults, o: FlowersRenderOpts): void {
  const st = styleFor(d, o);
  const people = shownPeople(d);
  const n = people.length;
  const pitch = r.w / n;
  const nm = nameSpec(d, o);
  const lb = labelSpec(d, o);
  const band = d.labels ? nm.px * 1.45 + lb.px * 2.6 : nm.px * 0.4;
  // Blommorna: högsta stjälken (1,08 × höjden) plus blomhuvudet ska rymmas.
  const ids = people.map((p) => flowerFor(p, d.source, o.lang).id);
  const maxH = Math.max(...ids.map((id) => sizeOf(id).h));
  const u = Math.min(pitch / 150, (r.h - band) / (460 * maxH * 1.08 + 80));
  const baseY = r.y + r.h - band;
  ids.forEach((id, i) => {
    const x = r.x + pitch * (i + 0.5);
    const h = 460 * sizeOf(id).h * u;
    const dx = (i % 2 ? 6 : -6) * u;
    drawWithin(ctx, column(r, pitch, i, r.y, baseY + 4 * u), (c) =>
      drawFlower(c, id, { base: V(x, baseY), head: V(x + dx, baseY - h * 1.08), size: ((62 * sizeOf(id).r) / 0.85) * u, bend: i % 2 ? 0.08 : -0.08, seed: 40 + i * 11, flip: i % 2 === 0, leafScale: 0.85 }, st),
    );
  });
  // Linjen som blommorna står på.
  ctx.fillStyle = d.ink;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(r.x + pitch * 0.5 - 40 * u, baseY + 2 * u, pitch * (n - 1) + 80 * u, Math.max(1, 1.2 * st.scale));
  ctx.globalAlpha = 1;
  if (!d.labels) return;
  people.forEach((p, i) => {
    const x = r.x + pitch * (i + 0.5);
    const y1 = baseY + nm.px * 1.25;
    drawLine(ctx, p.name, x, y1, nm, pitch * 0.94, o.lang);
    drawLine(ctx, flowerFor(p, d.source, o.lang).sub, x, y1 + lb.px * 2.2, lb, pitch * 0.94, o.lang);
  });
}

// ------------------------------------------------------------ kransen

function drawWreath(ctx: Ctx, r: Rect, d: FlowersDefaults, o: FlowersRenderOpts): void {
  const st = styleFor(d, o);
  const { ids } = filled(shownPeople(d).map((p) => flowerFor(p, d.source, o.lang).id));
  const n = ids.length;
  const c = V(r.x + r.w / 2, r.y + r.h / 2);
  const R = (Math.min(r.w, r.h) / 2) * 0.78;
  const u = R / 270;
  const ring: P[] = [];
  for (let i = 0; i <= 120; i++) {
    const t = (i / 120) * Math.PI * 2;
    ring.push(V(c.x + Math.cos(t) * R, c.y + Math.sin(t) * R));
  }
  ink(ctx, ring, st, 5, { w: 1.1 });
  for (let k = 0; k < 14; k++) {
    const t0 = (k / 14) * Math.PI * 2 + 0.1;
    const p0 = V(c.x + Math.cos(t0) * R, c.y + Math.sin(t0) * R);
    const rr = R + (k % 2 ? 14 : -14) * u;
    const p1 = V(c.x + Math.cos(t0 + 0.42) * rr, c.y + Math.sin(t0 + 0.42) * rr);
    greenery(ctx, d.mode === "line" || k % 2 === 0 ? "blad" : "eukalyptus", { base: p0, head: p1, size: 36 * u, bend: 0.2, seed: 300 + k * 7 }, st);
  }
  const shrink = n > 6 ? 6 / n : 1;
  ids.forEach((id, i) => {
    const a = -1.6 + (i * Math.PI * 2) / n;
    const head = V(c.x + Math.cos(a) * R, c.y + Math.sin(a) * R);
    const span = 0.36 * Math.min(1, 6 / n) + 0.1;
    const base = V(c.x + Math.cos(a - span) * (R - 8 * u), c.y + Math.sin(a - span) * (R - 8 * u));
    drawFlower(ctx, id, { base, head, size: ((60 * sizeOf(id).r) / 0.85) * u * (0.75 + 0.25 * shrink), bend: 0.25, seed: 60 + i * 13, leafScale: 0.6 }, st);
  });
}

// ------------------------------------------------------------ en blomma

function drawSingle(ctx: Ctx, r: Rect, d: FlowersDefaults, o: FlowersRenderOpts): void {
  const st = styleFor(d, o);
  const id = flowerFor(shownPeople(d)[0], d.source, o.lang).id;
  // Designens ruta: x 228–628, y 80–840 (900 × 1200-tavlan), centrerad i lagret.
  const u = Math.min(r.w / 420, r.h / 770);
  const T = (x: number, y: number) => V(r.x + r.w / 2 + (x - 428) * u, r.y + r.h / 2 + (y - 460) * u);
  const sz = sizeOf(id);
  drawWithin(ctx, r, (c) => {
    greenery(c, "blad", { base: T(400, 820), head: T(300, 420), size: 70 * u, bend: 0.2, seed: 501 }, st);
    greenery(c, "blad", { base: T(400, 820), head: T(560, 470), size: 62 * u, bend: -0.2, seed: 502 }, st);
    drawFlower(c, id, { base: T(380, 830), head: T(395, 830 - 625 * Math.min(1, sz.h / 0.85)), size: 112 * u * (sz.r / 0.9), seed: 77, leafScale: 0.7 }, st);
  });
}

// ------------------------------------------------------------ herbarium

function gridFor(n: number): { cols: number; rows: number } {
  const cols = n <= 3 ? n : n === 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : n === 9 ? 3 : 4;
  return { cols, rows: Math.ceil(n / cols) };
}

function drawHerbarium(ctx: Ctx, r: Rect, d: FlowersDefaults, o: FlowersRenderOpts): void {
  const st = styleFor(d, o);
  const people = shownPeople(d);
  const { cols, rows } = gridFor(people.length);
  const cw = r.w / cols;
  const ch = r.h / rows;
  const nm = { ...nameSpec(d, o), color: d.ink };
  const latin = labelSpec(d, o, { italic: true, upper: false, spacing: 0, px: ptPx(d.labelPt, o.shortPx) * 1.08 });
  const who = labelSpec(d, o, { spacing: 0.25 });
  // Etiketterna har fast storlek (pt); blomman får det som blir kvar av cellen.
  const stack = d.labels ? nm.px * 1.45 + latin.px * 2.1 + who.px * 2.1 + who.px * 0.35 : 0;
  const u = Math.max(0.01, Math.min(cw / 240, ch / 405, (ch - stack) / 272));
  const cellH = Math.min(ch, Math.max(405 * u * 1.02, 272 * u + stack));
  const gridH = rows * cellH;
  const top0 = r.y + (r.h - gridH) / 2;
  people.forEach((p, i) => {
    const f = flowerFor(p, d.source, o.lang);
    const col = i % cols;
    const row = Math.floor(i / cols);
    // Sista raden centreras om den inte är full.
    const inRow = row === rows - 1 ? people.length - row * cols : cols;
    const cx = r.x + r.w / 2 + (col - (inRow - 1) / 2) * cw;
    const top = top0 + row * cellH;
    const sz = sizeOf(f.id);
    drawWithin(ctx, { x: cx - cw / 2, y: Math.max(r.y, top), w: cw, h: top + 274 * u - Math.max(r.y, top) }, (c) =>
      drawFlower(c, f.id, { base: V(cx, top + 270 * u), head: V(cx, top + (40 + (1 - Math.min(1, sz.h)) * 60) * u), size: ((42 * sz.r) / 0.85) * u, bend: 0.06, seed: 120 + i * 9, flip: col === cols - 1 && cols > 1 }, st),
    );
    if (!d.labels) return;
    const y1 = top + 270 * u + nm.px * 1.45;
    drawLine(ctx, `${i + 1}. ${f.name}`, cx, y1, nm, cw * 0.92, o.lang);
    drawLine(ctx, f.latin, cx, y1 + latin.px * 2.1, latin, cw * 0.92, o.lang);
    const label = p.name.trim() ? `${p.name.trim()}, ${f.sub}` : capitalize(f.sub, o.lang);
    drawLine(ctx, label, cx, y1 + latin.px * 2.1 + who.px * 2.1, who, cw * 0.92, o.lang);
  });
}

// ------------------------------------------------------------ pressade blommor

const TAPES = ["#E6C79C", "#C9D9C3", "#E8C2C0", "#C8D3E3", "#E3D5A8", "#D6C6E0"];
const TILTS = [-0.1, 0.06, -0.05, 0.1, -0.07, 0.04];

function drawPressed(ctx: Ctx, r: Rect, d: FlowersDefaults, o: FlowersRenderOpts): void {
  const st = styleFor(d, o);
  const people = shownPeople(d);
  const n = people.length;
  const pitch = r.w / n;
  // Designen: steg 190, blomman 350–830 och etiketten under (y 905 ± 42).
  const u = Math.min(pitch / 190, r.h / 690);
  const y0 = r.y + (r.h - 690 * u) / 2 - 280 * u;
  const nm = nameSpec(d, o);
  const lb = { ...labelSpec(d, o), family: d.nameFont, weight: 400, italic: false, upper: false, spacing: 0, px: nameSpec(d, o).px * 0.68 };
  people.forEach((p, i) => {
    const f = flowerFor(p, d.source, o.lang);
    const tilt = TILTS[i % TILTS.length];
    const cx = r.x + pitch * (i + 0.5);
    const base = V(cx + Math.sin(tilt) * 420 * u, y0 + 830 * u);
    const head = V(cx - Math.sin(tilt) * 20 * u, y0 + 350 * u);
    // Blomman och tejpbiten över stjälken hör ihop och flyttas tillsammans.
    const tp = V(base.x - (base.x - head.x) * 0.18, base.y - (base.y - head.y) * 0.18);
    drawWithin(ctx, column(r, pitch, i, r.y, base.y + 4 * u), (c) => {
      drawFlower(c, f.id, { base, head, size: ((62 * sizeOf(f.id).r) / 0.85) * u, bend: tilt, seed: 200 + i * 17, leafScale: 0.85 }, st);
      c.save();
      c.translate(tp.x, tp.y);
      c.rotate(-0.5 + tilt);
      c.globalAlpha = 0.72;
      c.fillStyle = TAPES[i % TAPES.length];
      c.beginPath();
      const tw = 80 * u, th = 24 * u;
      c.moveTo(-tw / 2, -th / 2);
      for (let k = 0; k <= 6; k++) c.lineTo(-tw / 2 + (k % 2 ? 3 * u : 0), -th / 2 + (k * th) / 6);
      for (let k = 0; k <= 6; k++) c.lineTo(tw / 2 - (k % 2 ? 3 * u : 0), th / 2 - (k * th) / 6);
      c.closePath();
      c.fill();
      c.restore();
    });
    if (!d.labels) return;
    // Etikett: papperslapp med namn och månad.
    const ly = y0 + 905 * u;
    const cardW = Math.min(144 * u, pitch * 0.9);
    const cardH = 84 * u;
    ctx.save();
    ctx.translate(cx, ly);
    ctx.rotate(tilt * 0.6);
    ctx.fillStyle = "#FBF8F1";
    ctx.shadowColor = "rgba(0,0,0,0.12)";
    ctx.shadowBlur = 6 * st.scale;
    ctx.shadowOffsetY = 2 * st.scale;
    ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
    ctx.shadowColor = "transparent";
    drawLine(ctx, p.name, 0, -cardH * 0.04, { ...nm, px: Math.min(nm.px, cardH * 0.5) }, cardW * 0.9, o.lang);
    drawLine(ctx, f.sub, 0, cardH * 0.34, { ...lb, px: Math.min(lb.px, cardH * 0.34) }, cardW * 0.9, o.lang);
    ctx.restore();
  });
}

// ------------------------------------------------------------ lagret

/** Ritar blomlagret i rutan `r` (allt hamnar inom rutan). */
// ------------------------------------------------------------ två landskap

/** Två blommor som korsar varandra med gröna blad bakom (designen "Två
 *  landskap"). En person ⇒ en blomma i mitten. */
function drawPair(ctx: Ctx, r: Rect, d: FlowersDefaults, o: FlowersRenderOpts): void {
  const st = styleFor(d, o);
  const people = shownPeople(d).slice(0, 2);
  if (people.length < 2) {
    drawSingle(ctx, r, d, o);
    return;
  }
  // Designens ruta: x 225–695, y 250–860 (900 × 1200-tavlan), centrerad i lagret.
  const u = Math.min(r.w / 470, r.h / 610);
  const T = (x: number, y: number) => V(r.x + r.w / 2 + (x - 460) * u, r.y + r.h / 2 + (y - 555) * u);
  const [a, b] = people.map((p) => flowerFor(p, d.source, o.lang).id);
  const ha = Math.min(1, sizeOf(a).h / 0.85);
  const hb = Math.min(1, sizeOf(b).h / 0.85);
  drawWithin(ctx, r, (c) => {
    greenery(c, "blad", { base: T(450, 830), head: T(300, 380), size: 56 * u, bend: 0.2, seed: 31 }, st);
    greenery(c, "blad", { base: T(450, 830), head: T(615, 400), size: 56 * u, bend: -0.2, seed: 32 }, st);
    drawFlower(c, a, { base: T(475, 845), head: T(480 - 160 * ha, 845 - 545 * ha), size: 86 * u * (sizeOf(a).r / 0.85), bend: -0.12, seed: 21, leafScale: 0.75 }, st);
    drawFlower(c, b, { base: T(440, 845), head: T(435 + 160 * hb, 845 - 525 * hb), size: 86 * u * (sizeOf(b).r / 0.85), bend: 0.12, seed: 22, flip: true, leafScale: 0.75 }, st);
  });
}

export function drawFlowersLayer(ctx: Ctx, r: Rect, d: FlowersDefaults, o: FlowersRenderOpts): void {
  if (r.w <= 1 || r.h <= 1) return;
  ctx.save();
  switch (d.layout) {
    case "bouquet":
      drawBouquetLayout(ctx, r, d, o, false);
      break;
    case "vase":
      drawBouquetLayout(ctx, r, d, o, true);
      break;
    case "row":
      drawRow(ctx, r, d, o);
      break;
    case "wreath":
      drawWreath(ctx, r, d, o);
      break;
    case "single":
      drawSingle(ctx, r, d, o);
      break;
    case "herbarium":
      drawHerbarium(ctx, r, d, o);
      break;
    case "pressed":
      drawPressed(ctx, r, d, o);
      break;
    case "pair":
      drawPair(ctx, r, d, o);
      break;
  }
  ctx.restore();
}

/** Läser in lagrets typsnitt innan det ritas (annars blir första ritningen med reservtypsnitt). */
export async function ensureFlowersFonts(d: Pick<FlowersDefaults, "nameFont" | "nameWeight" | "nameItalic" | "labelFont" | "labelWeight">): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load(`${d.nameItalic ? "italic " : ""}${d.nameWeight} 40px "${d.nameFont}"`, "AÅÄÖaåäö"),
      document.fonts.load(`400 40px "${d.nameFont}"`, "AÅÄÖaåäö"),
      document.fonts.load(`${d.labelWeight} 40px "${d.labelFont}"`, "AÅÄÖaåäö"),
      document.fonts.load(`italic ${d.labelWeight} 40px "${d.labelFont}"`, "Rosa"),
    ]);
  } catch {
    /* reservtypsnitt hellre än krasch */
  }
}

// ------------------------------------------------------------ texterna

export const FLOWERS_TOKENS = ["names", "namesand", "months", "name", "month", "flower", "latin", "region", "regions", "animal", "bird"] as const;
const TOKEN_RE = new RegExp(`\\[\\[(${FLOWERS_TOKENS.join("|")})\\]\\]`, "g");
const AND: Record<SpeciesLang, string> = { sv: "och", en: "and", da: "og", fi: "ja", de: "und", fr: "et" };

/** Långa listor (många personer) delas på två jämnlånga rader i stället för
 *  att krympa till en enda rad. `end` avslutar första raden; `last` fogar
 *  ihop sista raden (t.ex. "… och Olle") och får då minst två namn. */
function balancedLines(items: string[], sep: string, end: string, minItems: number, minChars: number, last?: (rest: string[]) => string): string {
  const join = (xs: string[]) => (last ? last(xs) : xs.join(sep));
  const one = join(items);
  if (items.length < minItems || one.length <= minChars) return one;
  const maxK = last ? items.length - 2 : items.length - 1;
  let best = 1;
  let bestW = Infinity;
  for (let k = 1; k <= maxK; k++) {
    const w = Math.max(items.slice(0, k).join(sep).length, join(items.slice(k)).length);
    if (w < bestW) {
      bestW = w;
      best = k;
    }
  }
  return `${items.slice(0, best).join(sep)}${end}\n${join(items.slice(best))}`;
}

/** Fyll ett textmönster ([[names]], [[months]], [[name]] …) från kundens lista.
 *  Med source "region" är blomman landskapets, och [[region]], [[regions]],
 *  [[animal]] och [[bird]] fylls från landskapen. */
export function flowersTextFor(pattern: string, people: FlowerPerson[], lang: SpeciesLang, source: FlowersDefaults["source"] = "month"): string {
  const named = people.map((p) => p.name.trim()).filter(Boolean);
  const first = people[0];
  const months = people.map((p) => monthName(p.month, lang));
  const and = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${AND[lang]} ${xs[xs.length - 1]}`);
  const region = source === "region";
  const land = region && first ? landskapById(first.region) : null;
  const lands = region ? people.map((p) => landskapById(p.region).name) : [];
  const f = first ? flowerFor(first, source, lang) : null;
  const values: Record<(typeof FLOWERS_TOKENS)[number], string> = {
    names: balancedLines(named, "  ·  ", "", 5, 50),
    namesand: balancedLines(named, ", ", ",", 5, 44, and),
    months: capitalize(balancedLines(months, ", ", ",", 5, 50), lang),
    name: first?.name.trim() ?? "",
    month: first ? monthName(first.month, lang) : "",
    flower: f?.name ?? "",
    latin: f?.latin ?? "",
    region: land?.name ?? "",
    regions: balancedLines(lands, "  ·  ", "", 4, 40),
    animal: land?.animal[lang] ?? "",
    bird: land?.bird[lang] ?? "",
  };
  return pattern.replace(TOKEN_RE, (_, k: (typeof FLOWERS_TOKENS)[number]) => values[k] ?? "");
}
