// Platslagret: samma kod ritar editorns förhandsvisning och tryckfilen.
//   scene  landmärket i sin omgivning (linjer, akvarell, natt, retro)
//   cover  tidskriftsomslag: motivet och rubriker om platsen
//   plan   ritning: fasaden med mått, plan eller perspektiv
//   facts  faktaplansch: motivet med noter, nyckeltal och tidslinje med
//          kundens egen händelse
//   card   vykort: framsidan med hälsning, baksidan med frimärke och stämpel
// Allt räknas i tavelpixlar (900 på framsidans kortsida) och klipps till lagret.
import type { PlaceDefaults } from "@/lib/template-schema";
import type { L6, SpeciesLang } from "@/lib/nature/species";
import { LOOKS, type Look, type P } from "./draw/kit";
import { trace, type Stage } from "./draw/nature";
import { mix } from "./draw/persp";
import { slottCamera } from "./draw/slott";
import { SVAMPEN, SVAMPEN_ELEVATION } from "./draw/svampen";
import { ABOUT, PLACES, SHEET_TEXT, type PlaceEvent, type PlaceId } from "./places";
import { drawMotif, drawScene, MOTIF_BOX, stageFor, type Compose } from "./scene";
import { block, fit, row, widthOf, type Align, type Fitted, type Type } from "./text";

type Ctx = CanvasRenderingContext2D;
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface PlaceRenderOpts {
  lang: SpeciesLang;
  /** Framsidans kortsida i px. */
  shortPx: number;
}

/** Motivet som tavlan visar. */
export function shownPlace(d: Pick<PlaceDefaults, "place" | "places">): PlaceId {
  return d.places.length && !d.places.includes(d.place) ? d.places[0]! : d.place;
}

export function drawPlaceLayer(ctx: Ctx, rect: Rect, d: PlaceDefaults, o: PlaceRenderOpts, outer?: Rect): void {
  if (rect.w <= 1 || rect.h <= 1) return;
  const out = outer ?? rect;
  const px = o.shortPx / 900;
  ctx.save();
  ctx.beginPath();
  ctx.rect(out.x, out.y, out.w, out.h);
  ctx.clip();
  ctx.translate(rect.x, rect.y);
  ctx.scale(px, px);
  const st = stageFor(ctx, rect, out, px);
  const id = shownPlace(d);
  if (d.kind === "cover") drawCover(st, id, d, o.lang);
  else if (d.kind === "plan") drawPlan(st, id, d, o.lang);
  else if (d.kind === "facts") drawFacts(st, id, d, o.lang);
  else if (d.kind === "card") drawCard(st, id, d, o.lang);
  else {
    const h = d.band ? st.h * d.band : st.h;
    const scene: Stage = d.band ? { ...st, h, oh: Math.min(st.oh, h - st.oy) } : st;
    if (d.band) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(st.ox, st.oy, st.ow, h - st.oy);
      ctx.clip();
    }
    drawScene(scene, id, compose(id, scene.w, h, d.top, d.bottom, d.fade), { look: d.look, sky: d.sky, ground: d.ground, fade: d.fade, paper: d.paper, veil: d.fade || d.band ? undefined : h * (d.bottom - 0.04) });
    if (d.band) {
      ctx.restore();
      ctx.fillStyle = d.ink;
      ctx.fillRect(st.ox, h, st.ow, st.oy + st.oh - h);
    }
  }
  ctx.restore();
}

/** Motivets läge och storlek mellan top och bottom (andelar av höjden). */
export function compose(id: PlaceId, w: number, h: number, top: number, bottom: number, fade: boolean, at = 0.5, wide = 0.9): Compose {
  const y0 = top * h;
  const zh = (bottom - top) * h;
  const b = MOTIF_BOX[id];
  if (id === "svampen") {
    const ground = fade ? 8.6 : 3.4;
    const s = Math.min((w * Math.min(wide, 0.84)) / (b.x1 - b.x0), zh / (b.y1 + ground));
    return { cx: w * at, base: y0 + zh - ground * s, s };
  }
  const water = fade ? 23 : 15;
  const s = Math.min((w * wide) / (b.x1 - b.x0), zh / (b.y1 + water));
  // Överblivet utrymme fördelas så att slottet sitter strax under mitten.
  return { cx: w * at - ((b.x0 + b.x1) / 2) * s, base: y0 + b.y1 * s + (zh - (b.y1 + water) * s) * 0.55, s };
}

const head = (d: PlaceDefaults, size: number, color = d.ink, x: Partial<Type> = {}): Type => ({ font: d.headFont, weight: d.headWeight, italic: d.headItalic, size, color, lead: 1.05, ...x });
const body = (d: PlaceDefaults, size: number, color = d.soft, x: Partial<Type> = {}): Type => ({ font: d.bodyFont, weight: 500, size, color, lead: 1.32, ...x });

// ------------------------------------------------------------ tidskrift

function drawCover(st: Stage, id: PlaceId, d: PlaceDefaults, lang: SpeciesLang) {
  const { ctx, w, h } = st;
  const wide = w > h;
  const m = w * 0.06;
  const lines = PLACES[id].cover;
  const c = compose(id, w, h, d.top, d.bottom, false, 0.5, wide ? 0.56 : 0.92);
  // Slottet står lågt så att rubrikerna får plats i himlen.
  if (id === "slottet") c.base = h * (d.bottom - 0.035);
  drawScene(st, id, c, { look: d.look, sky: d.sky, ground: d.ground, fade: false, paper: d.paper, path: false });
  // Lugnare botten bakom kundens rubrik.
  const y0 = c.base + 3 * c.s;
  const rgb = id === "slottet" ? "38,98,104" : "35,84,66";
  const g = ctx.createLinearGradient(0, y0, 0, h);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(0.4, `rgba(${rgb},0.6)`);
  g.addColorStop(1, `rgba(${rgb},0.82)`);
  ctx.fillStyle = g;
  ctx.fillRect(st.ox, y0, st.ow, st.oy + st.oh - y0);
  /** En rubrik med rad under, inom höjden mh. */
  const put = (i: number, x: number, y: number, mw: number, align: Align, big: boolean, mh: number) => {
    const q = lines[i]!;
    const H = head(d, big ? (wide ? 56 : 66) : wide ? 31 : 36, d.accent, { lead: 1.04 });
    const T = body(d, big ? (wide ? 20 : 22) : wide ? 17 : 18.5, d.ink, { weight: 600 });
    const b = fit(ctx, q.text[lang], T, mw, mh * 0.46, 2, lang);
    const a = fit(ctx, q.head[lang], H, mw, Math.max(mh * 0.45, mh - b.h - 8), 2, lang);
    block(ctx, a, x, y, H, align);
    block(ctx, b, x, y + a.h + (big ? 7 : 5), T, align);
  };
  if (id === "svampen") {
    // Bredvid skaftet: under hatten och ovanför träden.
    const row0 = c.base - 36.4 * c.s;
    const mw = c.cx - 7.5 * c.s - m;
    const step = 11.5 * c.s;
    put(0, m, row0, mw, "left", true, step * 0.92);
    put(1, m, row0 + step, mw, "left", false, step * 0.92);
    put(2, w - m, row0, mw, "right", false, step * 0.92);
    put(3, w - m, row0 + step, mw, "right", false, step * 0.92);
    return;
  }
  const top = h * (wide ? 0.275 : 0.262);
  if (wide) {
    // Bredvid slottet, ovanför träden på andra sidan ån.
    const mw = c.cx - 36 * c.s - m;
    const step = Math.min(h * 0.2, (c.base - 16.5 * c.s - top) / 2);
    put(0, m, top, mw, "left", true, step * 0.9);
    put(1, m, top + step, mw, "left", false, step * 0.9);
    put(2, w - m, top, mw, "right", false, step * 0.9);
    put(3, w - m, top + step, mw, "right", false, step * 0.9);
    return;
  }
  // Till vänster ovanför nordvästra tornets spira, till höger ovanför taket.
  const spire = c.base - 49.6 * c.s;
  const roof = c.base - 42.8 * c.s;
  put(0, m, top, w * 0.36, "left", true, Math.max(70, spire - top - 6));
  const step = (roof - top) / 2;
  put(2, w - m, top, w * 0.46, "right", false, step * 0.9);
  put(1, w - m, top + step, w * 0.46, "right", false, step * 0.9);
}

// ------------------------------------------------------------ ritning

/** Måttlinje med snedstreck i ändarna och texten på linjen. */
function dim(st: Stage, a: P, b: P, label: string, d: PlaceDefaults, o: { from?: [P, P]; size?: number; at?: number } = {}) {
  const c = st.ctx;
  const t: Type = { font: d.monoFont, weight: 500, size: o.size ?? 14, color: d.ink };
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  c.save();
  c.strokeStyle = d.ink;
  c.lineCap = "butt";
  c.lineWidth = 0.8;
  c.globalAlpha = 0.55;
  // Hjälplinjer från motivet ut till måttlinjen.
  if (o.from) {
    o.from.forEach((p, i) => {
      const e = i ? b : a;
      const l = Math.hypot(e.x - p.x, e.y - p.y) || 1;
      c.beginPath();
      c.moveTo(p.x + ((e.x - p.x) / l) * 4, p.y + ((e.y - p.y) / l) * 4);
      c.lineTo(e.x + ((e.x - p.x) / l) * 6, e.y + ((e.y - p.y) / l) * 6);
      c.stroke();
    });
  }
  c.globalAlpha = 0.95;
  c.lineWidth = 1.1;
  const w = c.measureText ? (() => { c.font = `${t.weight} ${t.size}px "${t.font}"`; return c.measureText(label).width; })() : 40;
  const gap = label ? Math.min(len * 0.45, w / 2 + 8) : 0;
  const t0 = o.at ?? 0.5;
  const mid = { x: a.x + (b.x - a.x) * t0, y: a.y + (b.y - a.y) * t0 };
  c.beginPath();
  c.moveTo(a.x, a.y);
  c.lineTo(mid.x - ux * gap, mid.y - uy * gap);
  c.moveTo(mid.x + ux * gap, mid.y + uy * gap);
  c.lineTo(b.x, b.y);
  for (const p of [a, b]) {
    c.moveTo(p.x - (ux - uy) * 5, p.y - (uy + ux) * 5);
    c.lineTo(p.x + (ux - uy) * 5, p.y + (uy + ux) * 5);
  }
  c.stroke();
  c.globalAlpha = 1;
  c.translate(mid.x, mid.y);
  if (Math.abs(uy) > Math.abs(ux)) c.rotate(-Math.PI / 2);
  c.fillStyle = d.ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `${t.weight} ${t.size}px "${t.font}"`;
  c.fillText(label, 0, 0.5);
  c.restore();
}

/** Skalstock med rutor. */
function scaleBar(st: Stage, x: number, y: number, s: number, meters: number, d: PlaceDefaults, lang: SpeciesLang) {
  const c = st.ctx;
  const n = 4;
  const u = (meters / n) * s;
  c.save();
  c.strokeStyle = d.ink;
  c.fillStyle = d.ink;
  c.lineWidth = 0.9;
  for (let i = 0; i < n; i++) {
    c.beginPath();
    c.rect(x + i * u, y, u, 5);
    if (i % 2 === 0) c.fill();
    c.stroke();
  }
  c.restore();
  const t: Type = { font: d.monoFont, weight: 500, size: 11.5, color: d.ink };
  row(c, "0", x, y + 19, t, 40, lang, "center");
  row(c, String(meters / 2), x + (n / 2) * u, y + 19, t, 40, lang, "center");
  row(c, `${meters} ${SHEET_TEXT.scale[lang]}`, x + n * u - 6, y + 19, t, 120, lang, "left");
}

const decimal = (v: number, lang: SpeciesLang) => (lang === "en" ? String(v) : String(v).replace(".", ","));

function drawPlan(st: Stage, id: PlaceId, d: PlaceDefaults, lang: SpeciesLang) {
  const { ctx, w, h } = st;
  const look: Look = { ...LOOKS.line, ink: d.ink, paper: d.paper, lw: 1.5 };
  const wide = w > h * 1.05;
  const cap = (s: L6, x: number, y: number, align: Align = "left") => row(ctx, s[lang], x, y, { font: d.monoFont, weight: 500, size: 13, color: d.soft, upper: true, spacing: 0.14 }, w * 0.4, lang, align);
  const about = ABOUT[lang];
  if (id === "svampen") {
    // Fasaden rakt från sidan, och planen till höger under hatten.
    const left = 92;
    const bottomPad = 66;
    const s = Math.min((h - bottomPad - 14) / 77.2, (w * (wide ? 0.62 : 0.8) - left) / 47);
    const base = h - bottomPad;
    const cx = left + 23.6 * s;
    const c: Compose = { cx, base, s };
    ground(st, left - 14, w - 6, base, d);
    drawMotif(st, id, look, c, { tower: SVAMPEN_ELEVATION });
    const y = (z: number) => base - z * s;
    dim(st, { x: left - 54, y: y(0) }, { x: left - 54, y: y(SVAMPEN.TOP) }, "58 m", d, { from: [{ x: cx - 5.3 * s, y: y(0) }, { x: cx - 0.6 * s, y: y(SVAMPEN.TOP) }] });
    dim(st, { x: left - 18, y: y(0) }, { x: left - 18, y: y(SVAMPEN.Z2) }, `${about} 47 m`, d, { from: [{ x: cx - 5.3 * s, y: y(0) }, { x: cx - 23 * s, y: y(SVAMPEN.Z2) }] });
    dim(st, { x: cx - 23 * s, y: y(67) }, { x: cx + 23 * s, y: y(67) }, "Ø 46 m", d, { at: 0.24, from: [{ x: cx - 23 * s, y: y(47.1) }, { x: cx + 23 * s, y: y(47.1) }] });
    dim(st, { x: cx - 5.3 * s, y: base + 30 }, { x: cx + 5.3 * s, y: base + 30 }, "", d, { from: [{ x: cx - 5.3 * s, y: base }, { x: cx + 5.3 * s, y: base }] });
    row(ctx, `${about} ${decimal(10.6, lang)} m`, cx + 5.3 * s + 14, base + 35, { font: d.monoFont, weight: 500, size: 14.5, color: d.ink }, 160, lang);
    cap(SHEET_TEXT.elevation, left - 56, h - 6);
    // Planen: hatten uppifrån med 32 ytor, taket, paviljongen och masten.
    if (wide) {
      // Liggande: fasad, plan och perspektiv i samma skala.
      const gap = (w - (cx + 23 * s) - 4 * 23 * s) / 3;
      const pc = { x: cx + 23 * s + gap + 23 * s, y: y(38) };
      towerPlan(st, pc, 23 * s, d);
      cap(SHEET_TEXT.plan, pc.x, h - 6, "center");
      scaleBar(st, pc.x - 10 * s, y(8), s, 20, d, lang);
      const v: Compose = { cx: pc.x + 46 * s + gap, base, s };
      drawMotif(st, id, look, v);
      cap(SHEET_TEXT.view, v.cx, h - 6, "center");
      return;
    }
    const x0 = cx + 8 * s;
    const r = Math.min((w - x0 - 24) / 2, 13.2 * s);
    const pc = { x: x0 + (w - x0) / 2, y: y(20.4) };
    towerPlan(st, pc, r, d);
    cap(SHEET_TEXT.plan, pc.x, pc.y + r + 27, "center");
    scaleBar(st, pc.x - (10 * r) / 23, pc.y + r + 38, r / 23, 20, d, lang);
    return;
  }
  // Slottet: fasaden mot väster och, på stående tavla, perspektivet från andra
  // sidan ån under.
  const view = { x: 27.4, y: 20000, eye: 18, yaw: 0, ref: 20000 };
  const K = slottCamera({ ...view }, 0);
  const at = (c: Compose, x: number, y: number, z: number) => {
    const q = K.pt([x, y, z]);
    return { x: c.cx + q.x * c.s, y: c.base - q.y * c.s };
  };
  const pad = 58;
  const under = 88;
  const s = Math.min((w - pad * 2) / 79, ((wide ? 0.99 : 0.51) * h - under) / 47.5);
  const c: Compose = { cx: w / 2, base: 47.5 * s + 4, s };
  drawMotif(st, id, look, c, { view, base: true, bare: true });
  ground(st, c.cx - 40 * s, c.cx + 41 * s, c.base, d);
  const L = at(c, -9.6, 3.85, 0).x;
  const R = at(c, 54.9 + 9.3, 3.8, 0).x;
  const Y = (z: number) => at(c, 0, 0, z).y;
  const size = wide ? 13 : 14.5;
  dim(st, { x: L, y: c.base + 32 }, { x: R, y: c.base + 32 }, `${about} 74 m`, d, { size, from: [{ x: L, y: c.base }, { x: R, y: c.base }] });
  const lx = c.cx - 40 * s - 22;
  dim(st, { x: lx, y: Y(0) }, { x: lx, y: Y(40) }, `${about} 40 m`, d, { size, from: [{ x: L, y: Y(0) }, { x: at(c, -0.3, 4, 40).x, y: Y(40) }] });
  const rx = c.cx + 41 * s + 20;
  dim(st, { x: rx, y: Y(0) }, { x: rx, y: Y(46) }, `${about} 46 m`, d, { size, from: [{ x: R, y: Y(0) }, { x: at(c, 54.9, 4, 46).x, y: Y(46) }] });
  cap(SHEET_TEXT.west, L, c.base + 60);
  row(ctx, SHEET_TEXT.river[lang], L, c.base + 78, { font: d.monoFont, weight: 500, size: 11.5, color: d.soft }, (R - L) * 0.6, lang);
  scaleBar(st, R - 20 * s - 52, c.base + 50, s, 20, d, lang);
  if (wide) return;
  const y0 = c.base + under + 14;
  const s2 = Math.min((w * 0.8) / 76, (h - 26 - y0) / 49);
  const p: Compose = { cx: w / 2 - 1.2 * s2, base: h - 26, s: s2 };
  drawMotif(st, id, look, p);
  ground(st, p.cx - 38 * s2, p.cx + 40 * s2, p.base, d);
  cap(SHEET_TEXT.view, L, h - 4);
}

/** Marklinjen under fasaden, med streckad mark under. */
function ground(st: Stage, x0: number, x1: number, y: number, d: PlaceDefaults) {
  const c = st.ctx;
  c.save();
  c.strokeStyle = d.ink;
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(x0, y);
  c.lineTo(x1, y);
  c.stroke();
  c.lineWidth = 0.6;
  c.globalAlpha = 0.55;
  c.beginPath();
  for (let x = x0 + 6; x < x1; x += 9) {
    c.moveTo(x, y);
    c.lineTo(x - 6, y + 7);
  }
  c.stroke();
  c.restore();
}

function towerPlan(st: Stage, p: P, r: number, d: PlaceDefaults) {
  const c = st.ctx;
  const k = r / SVAMPEN.R;
  const n = SVAMPEN.N;
  const at = (i: number, q: number) => {
    const a = ((SVAMPEN.PHASE + (i * 360) / n) * Math.PI) / 180;
    return { x: p.x + Math.cos(a) * q * k, y: p.y + Math.sin(a) * q * k };
  };
  c.save();
  c.strokeStyle = d.ink;
  c.fillStyle = d.paper;
  c.lineWidth = 1.2;
  trace(c, Array.from({ length: n }, (_, i) => at(i, 23)));
  c.fill();
  c.stroke();
  c.lineWidth = 0.55;
  c.globalAlpha = 0.6;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = at(i, 23);
    const b = at(i, 11);
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
  }
  c.stroke();
  c.globalAlpha = 1;
  c.lineWidth = 0.9;
  for (const q of [17.8, 11, 2.63, 1.6]) {
    c.beginPath();
    c.arc(p.x, p.y, q * k, 0, Math.PI * 2);
    c.stroke();
  }
  // Skaftet under hatten, streckat.
  c.setLineDash([5, 4]);
  c.lineWidth = 1;
  c.beginPath();
  c.arc(p.x, p.y, SVAMPEN.RS * k, 0, Math.PI * 2);
  c.stroke();
  // Mittlinjer.
  c.setLineDash([12, 4, 2, 4]);
  c.lineWidth = 0.7;
  c.globalAlpha = 0.7;
  c.beginPath();
  c.moveTo(p.x - r - 12, p.y);
  c.lineTo(p.x + r + 12, p.y);
  c.moveTo(p.x, p.y - r - 12);
  c.lineTo(p.x, p.y + r + 12);
  c.stroke();
  c.restore();
}

// ------------------------------------------------------------ faktaplansch

export const OWN_EVENT: { year: string; text: L6 } = {
  year: "2019",
  text: { sv: "Här börjar vår historia", en: "Our story begins here", da: "Her begynder vores historie", fi: "Tästä alkaa meidän tarinamme", de: "Hier beginnt unsere Geschichte", fr: "Notre histoire commence ici" },
};

/** Årtalet som sorterar kundens händelse på tidslinjen (sist om det inte går att läsa). */
const yearOf = (s: string) => {
  const m = /\d{3,4}/.exec(s);
  return m ? Number(m[0]) : 9999;
};

/** Tidslinjens händelser med kundens egen inlagd på rätt plats. */
export function shownEvents(d: Pick<PlaceDefaults, "place" | "places" | "ownYear" | "ownText">, lang: SpeciesLang): (PlaceEvent & { own?: boolean })[] {
  const year = (d.ownYear ?? OWN_EVENT.year).trim();
  const text = (d.ownText ?? OWN_EVENT.text[lang]).trim();
  const list: (PlaceEvent & { own?: boolean })[] = [...PLACES[shownPlace(d)].timeline];
  if (year || text) {
    const all = (s: string) => Object.fromEntries((["sv", "en", "da", "fi", "de", "fr"] as const).map((k) => [k, s])) as L6;
    list.push({ at: yearOf(year), year: all(year), text: all(text), own: true });
  }
  return list.sort((a, b) => a.at - b.at);
}

function drawFacts(st: Stage, id: PlaceId, d: PlaceDefaults, lang: SpeciesLang) {
  const { ctx, w, h } = st;
  const wide = w > h;
  const def = PLACES[id];
  // Motivet får övre delen (stående) eller vänstra delen (liggande).
  const box = wide ? { w: w * 0.62, h } : { w, h: h * 0.64 };
  const sub: Stage = { ...st, ox: 0, oy: 0, w: box.w, h: box.h, ow: box.w, oh: box.h };
  // Tornet är smalt: noterna står på båda sidor. Slottet är brett: noterna står i himlen ovanför.
  const above = id === "slottet";
  const c = compose(id, box.w, box.h, above ? (wide ? 0.2 : 0.17) : 0.01, wide ? 0.97 : 0.99, true, 0.5, above ? 0.9 : 0.58);
  drawScene(sub, id, c, { look: d.look, sky: d.sky, ground: d.ground, fade: true, paper: d.paper });
  const T = body(d, wide ? 16 : 17, d.ink, { weight: 600, lead: 1.24, halo: d.paper });
  const leader = (pts: P[]) => {
    const e = pts[pts.length - 1]!;
    ctx.save();
    ctx.strokeStyle = d.accent;
    ctx.fillStyle = d.accent;
    ctx.lineWidth = 1.2;
    ctx.lineJoin = "round";
    trace(ctx, pts, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(e.x, e.y, 3.8, 0, 7);
    ctx.fill();
    ctx.restore();
  };
  const at = (n: (typeof def.notes)[number]): P => ({ x: c.cx + n.at[0] * c.s, y: c.base - n.at[1] * c.s });
  const widest = (f: Fitted) => Math.max(...f.lines.map((l) => widthOf(ctx, l, T, f.px)));
  if (above) {
    const list = [...def.notes].sort((a, b) => a.at[0] - b.at[0]);
    const cw = box.w / list.length;
    const top = c.base - MOTIF_BOX[id].y1 * c.s;
    const px = Math.min(...list.map((n) => fit(ctx, n.text[lang], T, cw * 0.86, top + 34, 5, lang).px));
    const TT = { ...T, size: px };
    list.forEach((n, i) => {
      const f = fit(ctx, n.text[lang], TT, cw * 0.86, top + 40, 6, lang);
      const x = cw * (i + 0.5);
      block(ctx, f, x, 0, TT, "center");
      const e = at(n);
      const y0 = f.h + 7;
      // Rakt ner till strax ovanför motivet och sedan snett in till punkten.
      const knee = Math.min(e.y - 8, Math.max(y0 + 8, e.y - Math.abs(e.x - x) * 0.9 - 8));
      leader([{ x, y: y0 }, { x, y: knee }, e]);
    });
  } else {
    for (const side of ["l", "r"] as const) {
      const colW = box.w * 0.19;
      const x = side === "l" ? 0 : box.w;
      const items = def.notes
        .filter((n) => n.side === side)
        .map((n) => ({ p: at(n), f: fit(ctx, n.text[lang], T, colW, box.h * 0.24, 6, lang), y: 0 }))
        .sort((a, b) => a.p.y - b.p.y);
      // Varje not i höjd med sin punkt, men aldrig ovanpå en annan.
      let last = 4;
      for (const it of items) {
        it.y = Math.max(last, it.p.y - it.f.h * 0.5);
        last = it.y + it.f.h + 16;
      }
      let most = box.h - 4;
      for (const it of [...items].reverse()) {
        it.y = Math.min(it.y, most - it.f.h);
        most = it.y - 14;
      }
      for (const it of items) {
        block(ctx, it.f, x, it.y, T, side === "l" ? "left" : "right");
        const ex = side === "l" ? widest(it.f) + 9 : box.w - widest(it.f) - 9;
        const ey = it.y + it.f.h * 0.5;
        leader([{ x: ex, y: ey }, { x: side === "l" ? Math.min(ex + 16, it.p.x) : Math.max(ex - 16, it.p.x), y: ey }, it.p]);
      }
    }
  }

  const area = wide ? { x: w * 0.665, y: h * 0.02, w: w * 0.335, h: h * 0.96 } : { x: 0, y: h * 0.668, w, h: h * 0.332 };
  // Nyckeltalen på en rad.
  const n = def.figures.length;
  const fh = wide ? area.h * 0.19 : area.h * 0.37;
  const cw = area.w / n;
  const V = head(d, wide ? 42 : 62, d.ink);
  const vPx = Math.min(...def.figures.map((q) => fit(ctx, q.value[lang], V, cw * 0.9, fh * 0.6, 1, lang).px));
  const B0 = body(d, wide ? 15 : 17, d.soft, { lead: 1.2 });
  def.figures.forEach((q, i) => {
    const x = area.x + cw * (i + 0.5);
    block(ctx, fit(ctx, q.value[lang], { ...V, size: vPx }, cw * 0.92, fh * 0.6, 1, lang), x, area.y, { ...V, size: vPx }, "center");
    block(ctx, fit(ctx, q.label[lang], B0, cw * 0.88, fh * 0.4, 2, lang), x, area.y + vPx * 1.14, B0, "center");
    if (i) {
      ctx.save();
      ctx.strokeStyle = d.soft;
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(area.x + cw * i, area.y + fh * 0.06);
      ctx.lineTo(area.x + cw * i, area.y + fh * 0.78);
      ctx.stroke();
      ctx.restore();
    }
  });

  // Tidslinjen: vågrät på stående tavla, lodrät på liggande. Samma storlek på alla årtal och texter.
  const ev = shownEvents(d, lang);
  const Y = head(d, wide ? 25 : 28, d.ink);
  const B = body(d, wide ? 15.5 : 16.5, d.soft, { lead: 1.22 });
  ctx.save();
  ctx.strokeStyle = d.ink;
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  if (wide) {
    const y0 = area.y + fh + area.h * 0.05;
    const step = (area.y + area.h - y0) / ev.length;
    const lx = area.x + 10;
    ctx.beginPath();
    ctx.moveTo(lx, y0 + step * 0.2);
    ctx.lineTo(lx, y0 + step * (ev.length - 0.8));
    ctx.stroke();
    const yPx = Math.min(...ev.map((e) => fit(ctx, e.year[lang], Y, area.w - 40, step * 0.42, 1, lang).px));
    const tPx = Math.min(...ev.map((e) => fit(ctx, e.text[lang], B, area.w - 40, step * 0.5, 2, lang).px));
    ev.forEach((e, i) => {
      const y = y0 + step * (i + 0.2);
      dot(ctx, lx, y, e.own ? d.accent : d.ink, d.paper, !!e.own);
      const YY = { ...Y, size: yPx, color: e.own ? d.accent : Y.color };
      const f = fit(ctx, e.year[lang], YY, area.w - 38, step * 0.44, 1, lang);
      block(ctx, f, lx + 24, y - f.h * 0.52, YY);
      const BB = { ...B, size: tPx, color: e.own ? d.ink : B.color };
      block(ctx, fit(ctx, e.text[lang], BB, area.w - 38, step * 0.54, 2, lang), lx + 24, y + f.h * 0.46, BB);
    });
  } else {
    const y = area.y + fh + 18;
    const cw = area.w / ev.length;
    ctx.beginPath();
    ctx.moveTo(area.x + cw * 0.5, y);
    ctx.lineTo(area.x + area.w - cw * 0.5, y);
    ctx.stroke();
    const room = area.y + area.h - y - 16;
    const yPx = Math.min(...ev.map((e) => fit(ctx, e.year[lang], Y, cw * 0.95, room * 0.4, 1, lang).px));
    const tPx = Math.min(...ev.map((e) => fit(ctx, e.text[lang], B, cw * 0.97, room - yPx * 1.2 - 6, 6, lang).px));
    ev.forEach((e, i) => {
      const x = area.x + cw * (i + 0.5);
      dot(ctx, x, y, e.own ? d.accent : d.ink, d.paper, !!e.own);
      const YY = { ...Y, size: yPx, color: e.own ? d.accent : Y.color };
      const f = fit(ctx, e.year[lang], YY, cw * 0.97, room * 0.42, 1, lang);
      block(ctx, f, x, y + 14, YY, "center");
      const BB = { ...B, size: tPx, color: e.own ? d.ink : B.color };
      block(ctx, fit(ctx, e.text[lang], BB, cw * 0.98, room - f.h, 6, lang), x, y + 18 + f.h, BB, "center");
    });
  }
  ctx.restore();
}

function dot(c: Ctx, x: number, y: number, color: string, paper: string, own: boolean) {
  c.save();
  c.fillStyle = paper;
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x, y, own ? 8.5 : 6, 0, 7);
  c.fill();
  c.stroke();
  if (own) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, 4.2, 0, 7);
    c.fill();
  }
  c.restore();
}

// ------------------------------------------------------------ vykort

const GREETING: Record<SpeciesLang, [string, string]> = {
  sv: ["Hälsningar från", "[[city]]"],
  en: ["Greetings from", "[[city]]"],
  da: ["Hilsen fra", "[[city]]"],
  fi: ["Terveisiä kaupungista", "[[city]]"],
  de: ["Grüße aus", "[[city]]"],
  fr: ["Bons baisers d’", "[[city]]"],
};

function paperCard(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  c.save();
  // Mjuk skugga som vektor, lika i förhandsvisning och tryck.
  for (let i = 7; i > 0; i--) {
    c.globalAlpha = 0.03;
    c.fillStyle = "#3A2A1C";
    c.fillRect(x - i * 0.6 + 1, y - i * 0.4 + 4, w + i * 1.2, h + i * 1.3);
  }
  c.globalAlpha = 1;
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
  c.restore();
}

/** Vykortets framsida: scenen i ram med hälsningen. */
function cardFront(st: Stage, id: PlaceId, d: PlaceDefaults, lang: SpeciesLang, x: number, y: number, w: number, h: number, border: number) {
  const c = st.ctx;
  if (border) paperCard(c, x, y, w, h, "#FFFBF2");
  const iw = w - 2 * border;
  const ih = h - 2 * border;
  c.save();
  c.translate(x + border, y + border);
  c.beginPath();
  c.rect(0, 0, iw, ih);
  c.clip();
  const sub: Stage = { ...st, w: iw, h: ih, ox: 0, oy: 0, ow: iw, oh: ih };
  const tower = id === "svampen";
  const comp = tower ? compose(id, iw, ih, 0.05, 0.92, false, 0.74, 0.6) : compose(id, iw, ih, 0.045, border ? 0.81 : 0.74, false, 0.5, 0.9);
  if (!tower) comp.base = ih * 0.045 + MOTIF_BOX[id].y1 * comp.s;
  drawScene(sub, id, comp, { look: d.look, sky: true, ground: true, fade: false, paper: d.paper });
  // Hälsningen: till vänster om tornet, eller i vattnet framför slottet.
  const [g1, g2] = GREETING[lang];
  const city = g2.replace("[[city]]", PLACES[id].city).toLocaleUpperCase();
  const k = ih / 520;
  const align: Align = tower ? "left" : "center";
  const x0 = tower ? iw * (border ? 0.055 : 0.07) : iw * 0.5;
  const mw = iw * (tower ? (border ? 0.47 : 0.45) : 0.8);
  const S: Type = { font: d.scriptFont, weight: 400, size: (tower ? 52 : border ? 40 : 33) * k, color: "#FFFBF2" };
  const B: Type = { font: d.blockFont, weight: 400, size: (tower ? 150 : border ? 96 : 76) * k, color: "#FFFBF2", spacing: tower ? 0.02 : 0.05 };
  const pxS = fit(c, g1, S, mw * 0.92, 90 * k, 1, lang).px;
  const pxB = fit(c, city, B, mw, 190 * k, 1, lang).px;
  // Ortens grundlinje: under skrivstilen, med plats för prickarna över Ö.
  // Utan ram (liggande tavla) står kundens rad längst ner.
  const y2 = tower ? ih * 0.17 + pxS * 0.77 + pxB * 1.13 : ih * (border ? 0.955 : 0.845);
  const y1 = y2 - pxB * 1.13 - pxS * 0.42;
  if (!tower) {
    const g = c.createLinearGradient(0, comp.base, 0, ih);
    g.addColorStop(0, "rgba(38,98,104,0)");
    g.addColorStop(0.5, "rgba(38,98,104,0.55)");
    g.addColorStop(1, "rgba(38,98,104,0.7)");
    c.fillStyle = g;
    c.fillRect(0, comp.base, iw, ih - comp.base);
  }
  const shade = "#23403F";
  // Skuggan först, i flera steg så att bokstäverna får djup.
  for (const [col, off] of [
    [shade, 5 * k],
    [shade, 2.5 * k],
    ["#FFFBF2", 0],
  ] as const) {
    row(c, city, x0 + off, y2 + off, { ...B, size: pxB, color: col }, mw + 20, lang, align);
    row(c, g1, x0 + off * 0.6, y1 + off * 0.6, { ...S, size: pxS, color: col }, mw + 20, lang, align);
  }
  c.restore();
}

/** Frimärke med tandning och motivet i miniatyr. */
function stamp(st: Stage, id: PlaceId, d: PlaceDefaults, x: number, y: number, w: number, h: number) {
  const c = st.ctx;
  const nx = 10;
  const ny = Math.round((nx * h) / w);
  const edge = (dx: number, dy: number) => {
    // Tandad kontur: halvcirklar inåt längs varje kant.
    c.beginPath();
    c.moveTo(x + dx, y + dy);
    const ux = w / nx;
    const uy = h / ny;
    const r = Math.min(ux, uy) * 0.3;
    for (let i = 0; i < nx; i++) c.arc(x + dx + (i + 0.5) * ux, y + dy, r, Math.PI, 0, true);
    c.lineTo(x + dx + w, y + dy);
    for (let i = 0; i < ny; i++) c.arc(x + dx + w, y + dy + (i + 0.5) * uy, r, -Math.PI / 2, Math.PI / 2, true);
    c.lineTo(x + dx + w, y + dy + h);
    for (let i = nx - 1; i >= 0; i--) c.arc(x + dx + (i + 0.5) * ux, y + dy + h, r, 0, Math.PI, true);
    c.lineTo(x + dx, y + dy + h);
    for (let i = ny - 1; i >= 0; i--) c.arc(x + dx, y + dy + (i + 0.5) * uy, r, Math.PI / 2, -Math.PI / 2, true);
    c.closePath();
  };
  c.save();
  c.fillStyle = "rgba(70,50,30,0.16)";
  edge(1.6, 2.4);
  c.fill();
  c.fillStyle = "#FFFFFF";
  edge(0, 0);
  c.fill();
  c.strokeStyle = "rgba(70,50,30,0.22)";
  c.lineWidth = 0.7;
  c.stroke();
  const m = w * 0.095;
  c.beginPath();
  c.rect(x + m, y + m, w - 2 * m, h - 2 * m);
  c.clip();
  c.fillStyle = d.accent;
  c.fillRect(x, y, w, h);
  const iw = w - 2 * m;
  const ih = h - 2 * m;
  c.translate(x + m, y + m);
  const sub: Stage = { ...st, w: iw, h: ih, ox: 0, oy: 0, ow: iw, oh: ih, detail: false };
  const comp = id === "svampen" ? compose(id, iw, ih, 0.12, 0.84, false, 0.5, 0.84) : compose(id, iw, ih, 0.2, 0.86, false, 0.5, 0.94);
  drawScene(sub, id, comp, { look: "retro", sky: false, ground: true, fade: false, paper: d.paper });
  row(c, PLACES[id].city, iw / 2, ih * 0.955, { font: d.bodyFont, weight: 700, size: w * 0.095, color: "#FFFBF2", upper: true, spacing: 0.14 }, iw * 0.86, "sv", "center");
  c.restore();
}

/** Poststämpel: dubbel ring, orten i båge, datumet i mitten och vågor. */
function postmark(st: Stage, id: PlaceId, d: PlaceDefaults, x: number, y: number, r: number) {
  const c = st.ctx;
  c.save();
  c.strokeStyle = d.ink;
  c.fillStyle = d.ink;
  c.globalAlpha = 0.72;
  c.lineWidth = 1.8;
  for (const q of [r, r * 0.64]) {
    c.beginPath();
    c.arc(x, y, q, 0, Math.PI * 2);
    c.stroke();
  }
  c.lineWidth = 1.7;
  for (let i = -2; i <= 2; i++) {
    c.beginPath();
    for (let k = 0; k <= 40; k++) {
      const px = x + r + 6 + (k / 40) * r * 2.3;
      const py = y + i * r * 0.3 + Math.sin((k / 40) * Math.PI * 5) * r * 0.075;
      if (k) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.stroke();
  }
  // Orten längs ringens övre båge.
  const s = [...PLACES[id].city.toLocaleUpperCase("sv-SE")];
  const size = r * 0.27;
  c.font = `700 ${size}px "${d.bodyFont}"`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const step = 0.36;
  s.forEach((ch, i) => {
    const a = -Math.PI / 2 + (i - (s.length - 1) / 2) * step;
    c.save();
    c.translate(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82);
    c.rotate(a + Math.PI / 2);
    c.fillText(ch, 0, 0);
    c.restore();
  });
  c.save();
  c.translate(x, y + r * 0.82);
  c.fillText("★", 0, 0);
  c.restore();
  c.globalAlpha = 0.8;
  row(c, d.date ?? CARD_DATE, x, y + r * 0.12, { font: d.monoFont, weight: 700, size: r * 0.34, color: d.ink }, r * 1.12, "sv", "center");
  c.restore();
}

/** Datumet i stämpeln när kunden inte har skrivit något eget. */
export const CARD_DATE = "14.6.27";

function drawCard(st: Stage, id: PlaceId, d: PlaceDefaults, lang: SpeciesLang) {
  const { ctx: c, w, h } = st;
  if (w > h) {
    // Liggande: hela tavlan är vykortets framsida.
    cardFront(st, id, d, lang, 0, 0, w, h, 0);
    return;
  }
  const { x, y, w: bw, h: bh } = cardBack(w, h);
  cardFront(st, id, d, lang, x, h * 0.004, bw, h * 0.484, w * 0.022);
  paperCard(c, x, y, bw, bh, "#FFFBF2");
  c.save();
  c.strokeStyle = mix(d.soft, "#FFFBF2", 0.45);
  c.lineWidth = 1.1;
  c.beginPath();
  c.moveTo(x + bw * 0.555, y + bh * 0.09);
  c.lineTo(x + bw * 0.555, y + bh * 0.91);
  for (const t of [0.6, 0.72, 0.84]) {
    c.moveTo(x + bw * 0.61, y + bh * t);
    c.lineTo(x + bw * 0.95, y + bh * t);
  }
  c.stroke();
  c.restore();
  const sw = bw * 0.155;
  stamp(st, id, d, x + bw * 0.95 - sw, y + bh * 0.075, sw, sw * 1.22);
  postmark(st, id, d, x + bw * 0.695, y + bh * 0.24, bw * 0.068);
}

/** Vykortets baksida på stående tavla, som andelar av lagret (textlagren ligger ovanpå). */
const cardBack = (w: number, h: number) => ({ x: w * 0.008, y: h * 0.522, w: w * 0.984, h: h * 0.468 });

/** Läser in lagrets typsnitt innan det ritas. */
export async function ensurePlaceFonts(d: Pick<PlaceDefaults, "headFont" | "headWeight" | "headItalic" | "bodyFont" | "monoFont" | "scriptFont" | "blockFont" | "kind">): Promise<void> {
  if (typeof document === "undefined" || !document.fonts || d.kind === "scene") return;
  const probe = "AÅÄÖaåäö0123";
  try {
    await Promise.all([
      document.fonts.load(`${d.headItalic ? "italic " : ""}${d.headWeight} 40px "${d.headFont}"`, probe),
      ...[500, 600, 700].map((q) => document.fonts.load(`${q} 40px "${d.bodyFont}"`, probe)),
      ...[500, 700].map((q) => document.fonts.load(`${q} 40px "${d.monoFont}"`, probe)),
      ...(d.kind === "card" ? [d.scriptFont, d.blockFont].map((f) => document.fonts.load(`400 40px "${f}"`, probe)) : []),
    ]);
  } catch {
    /* reservtypsnitt hellre än krasch */
  }
}
