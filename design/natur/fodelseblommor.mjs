// Födelseblommor – åtta designförslag (stående 3:4) och kontaktark.
// Körs: BARN_SYSFONTS=1 node design/natur/fodelseblommor.mjs
import { writeFileSync } from "node:fs";
import { createCanvas, paper, rng, rgba, mix, grainCanvas } from "../barn/lib.mjs";
import { text } from "../barn/text.mjs";
import { V, drawFlower, greenery, makeStyle, petal, ink, wash } from "./flowers.mjs";

const W = 900, H = 1200;
const OUT = "/tmp/natur";

// Hur stor och hög varje art är i en bukett (relativt).
const SIZE = {
  snodroppe: { h: 0.78, r: 0.8 },
  viol: { h: 0.72, r: 0.72 },
  pasklilja: { h: 0.9, r: 0.85 },
  tusenskona: { h: 0.88, r: 0.82 },
  liljekonvalj: { h: 0.85, r: 0.9 },
  ros: { h: 0.95, r: 0.95 },
  riddarsporre: { h: 1.08, r: 0.85 },
  vallmo: { h: 0.98, r: 0.95 },
  aster: { h: 0.9, r: 0.8 },
  ringblomma: { h: 0.86, r: 0.8 },
  krysantemum: { h: 0.92, r: 0.85 },
  jarnek: { h: 0.8, r: 0.75 },
};

const add = (a, b) => V(a.x + b.x, a.y + b.y);
const rot = (a, t) => V(a.x * Math.cos(t) - a.y * Math.sin(t), a.x * Math.sin(t) + a.y * Math.cos(t));

function place(pts, o, a) {
  return pts.map((p) => add(o, rot(p, a)));
}

/** Rosett av band vid buketten knut. */
function bow(ctx, c, s, color, st, seed) {
  const loop = (a) => place(petal(s * 1.35, s * 0.95, { tip: "round", belly: 0.75, baseW: 0.25 }), c, a);
  const tail = (a) => place(petal(s * 1.6, s * 0.42, { tip: "notch", belly: 0.4, baseW: 0.3 }), c, a);
  for (const pts of [tail(Math.PI / 2 + 0.45), tail(Math.PI / 2 - 0.35)]) {
    wash(ctx, pts, color, st, seed + 1, { edge: 3 });
    ink(ctx, pts, st, seed + 2, { closed: true, w: 0.85 });
  }
  for (const pts of [loop(Math.PI + 0.42), loop(-0.42)]) {
    wash(ctx, pts, color, st, seed + 3, { edge: 4, base: c, baseR: s * 1.3, baseAlpha: 0.35 });
    ink(ctx, pts, st, seed + 4, { closed: true, w: 0.85 });
  }
  const knot = [];
  for (let i = 0; i < 24; i++) {
    const t = (i / 24) * Math.PI * 2;
    knot.push(V(c.x + Math.cos(t) * s * 0.34, c.y + Math.sin(t) * s * 0.3));
  }
  wash(ctx, knot, color, st, seed + 5, { edge: 3, base: c, baseR: s * 0.4, baseAlpha: 0.4 });
  ink(ctx, knot, st, seed + 6, { closed: true, w: 0.85 });
}

/** Stjälkarna under knuten: ett knippe som spretar lite och är snett avskuret. */
function stemBundle(ctx, knot, angles, below, st, seed) {
  const r = rng(seed);
  angles.forEach((a, i) => {
    const end = add(knot, rot(V(0, below * (0.88 + r() * 0.18)), -a * 0.55));
    const pts = [knot, V((knot.x + end.x) / 2 + (r() - 0.5) * 4, (knot.y + end.y) / 2), end];
    // Grön stjälk som två tunna linjer med akvarell emellan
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
    const cut = [];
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

/** Bukett: huvudena i en kupol (två rader från fem blommor), grönt bakom,
 *  stjälkarna möts i en knut med rosett och slutar i ett avskuret knippe. */
function bouquet(ctx, items, o) {
  const { cx, knotY, height, st, seed = 1 } = o;
  const n = items.length;
  const r = rng(seed);
  const knot = V(cx, knotY);
  const backN = n >= 5 ? Math.ceil(n * 0.55) : n;
  const frontN = n - backN;
  const slots = [];
  const mk = (count, spread, h, row) => {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      slots.push({ t, a: t * spread + (r() - 0.5) * 0.04, h: h * (1 - 0.1 * t * t) * (0.97 + r() * 0.06), row });
    }
  };
  mk(backN, Math.min(0.56, 0.14 + backN * 0.085), height, 0);
  if (frontN) mk(frontN, Math.min(0.42, 0.12 + frontN * 0.1), height * 0.74, 1);
  // Fördela arterna: höga bak, låga fram, resten där det finns plats.
  const score = (id) => (TALL.includes(id) ? 0 : LOW.includes(id) ? 2 : 1);
  const sorted = items.map((it, i) => ({ it, i })).sort((a, b) => score(a.it.id) - score(b.it.id));
  const slotOrder = [...slots.keys()].sort((a, b) => slots[a].row - slots[b].row || Math.abs(slots[a].t) - Math.abs(slots[b].t));
  const assign = new Map();
  sorted.forEach((x, k) => assign.set(slotOrder[k], x.it));
  // Grönt bakom
  const spread = Math.max(...slots.map((s) => Math.abs(s.a))) + 0.12;
  const greens = o.greens ?? [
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
    const it = assign.get(k);
    const sz = SIZE[it.id];
    const head = add(knot, rot(V(0, -sl.h * sz.h), sl.a));
    drawFlower(ctx, it.id, { base: knot, head, size: height * 0.135 * sz.r, bend: -sl.t * 0.08, seed: seed + k * 31, flip: sl.t > 0.01, leafScale: 0.62 }, st);
  }
  if (o.ribbon !== false) bow(ctx, knot, height * 0.075, o.ribbon ?? "#D8A7A2", st, seed + 9);
}

function names(items) {
  return items.map((x) => x.name);
}

const FAMILY = [
  { id: "ros", name: "Anna", month: "juni" },
  { id: "vallmo", name: "Erik", month: "augusti" },
  { id: "liljekonvalj", name: "Elsa", month: "maj" },
  { id: "viol", name: "Noah", month: "februari" },
  { id: "tusenskona", name: "Alva", month: "april" },
];

// 1. Buketten — akvarell på krämvitt
function d1(ctx) {
  paper(ctx, W, H, "#FBF8F2");
  const st = makeStyle("color", { paper: "#FBF8F2" });
  const items = [FAMILY[3], FAMILY[0], FAMILY[2], FAMILY[1], FAMILY[4]];
  bouquet(ctx, items, { cx: 450, knotY: 640, height: 470, st, seed: 3, below: 0.32 });
  text(ctx, "Familjen Lind", W / 2, 905, { font: "Cormorant Garamond", italic: true, size: 76, color: "#3B3430" });
  text(ctx, names(FAMILY).join("  ·  "), W / 2, 975, { font: "Montserrat", size: 17, color: "#6E655D", spacing: 0.32, upper: true });
  text(ctx, "Vi blommar tillsammans", W / 2, 1030, { font: "Cormorant Garamond", italic: true, size: 30, color: "#7A6F66" });
}

// 2. Rad med namn — varje blomma med sitt namn
function d2(ctx) {
  paper(ctx, W, H, "#F7F3EA");
  const st = makeStyle("color", { paper: "#F7F3EA" });
  text(ctx, "Mormors trädgård", W / 2, 165, { font: "Cormorant Garamond", italic: true, size: 70, color: "#3B3430" });
  text(ctx, "VÅRA FÖDELSEBLOMMOR", W / 2, 230, { font: "Montserrat", size: 15, color: "#7A6F66", spacing: 0.4 });
  const row = [
    { id: "snodroppe", name: "Anna", month: "januari", h: 360 },
    { id: "pasklilja", name: "Erik", month: "mars", h: 420 },
    { id: "ros", name: "Elsa", month: "juni", h: 450 },
    { id: "vallmo", name: "Noah", month: "augusti", h: 430 },
    { id: "aster", name: "Alva", month: "september", h: 390 },
  ];
  const baseY = 840;
  row.forEach((f, i) => {
    const x = 150 + i * 150;
    drawFlower(ctx, f.id, { base: V(x, baseY), head: V(x + (i % 2 ? 6 : -6), baseY - f.h * 1.08), size: 62 * SIZE[f.id].r / 0.85, bend: i % 2 ? 0.08 : -0.08, seed: 40 + i * 11, flip: i % 2 === 0, leafScale: 0.85 }, st);
    text(ctx, f.name, x, baseY + 52, { font: "Cormorant Garamond", italic: true, size: 36, color: "#3B3430" });
    text(ctx, f.month, x, baseY + 92, { font: "Montserrat", size: 13, color: "#7A6F66", spacing: 0.3, upper: true });
  });
  ctx.fillStyle = "rgba(59,52,48,0.35)";
  ctx.fillRect(110, baseY + 3, 680, 1.2);
}

// 3. Kransen — blommor i en krans, namnet i mitten
function d3(ctx) {
  paper(ctx, W, H, "#FBF8F2");
  const st = makeStyle("color", { paper: "#FBF8F2" });
  const c = V(450, 520), R = 270;
  // Ranka
  const ring = [];
  for (let i = 0; i <= 120; i++) {
    const t = (i / 120) * Math.PI * 2;
    ring.push(V(c.x + Math.cos(t) * R, c.y + Math.sin(t) * R));
  }
  ink(ctx, ring, st, 5, { w: 1.1 });
  // Gröna kvistar längs kransen
  for (let k = 0; k < 14; k++) {
    const t0 = (k / 14) * Math.PI * 2 + 0.1;
    const p0 = V(c.x + Math.cos(t0) * R, c.y + Math.sin(t0) * R);
    const p1 = V(c.x + Math.cos(t0 + 0.42) * (R + (k % 2 ? 14 : -14)), c.y + Math.sin(t0 + 0.42) * (R + (k % 2 ? 14 : -14)));
    greenery(ctx, k % 2 ? "eukalyptus" : "blad", { base: p0, head: p1, size: 36, bend: 0.2, seed: 300 + k * 7 }, st);
  }
  const items = [
    { id: "ros", a: -1.6 },
    { id: "vallmo", a: -0.55 },
    { id: "tusenskona", a: 0.5 },
    { id: "viol", a: 1.45 },
    { id: "liljekonvalj", a: 2.45 },
    { id: "aster", a: -2.65 },
  ];
  items.forEach((f, i) => {
    const head = V(c.x + Math.cos(f.a) * R, c.y + Math.sin(f.a) * R);
    const base = V(c.x + Math.cos(f.a - 0.36) * (R - 8), c.y + Math.sin(f.a - 0.36) * (R - 8));
    drawFlower(ctx, f.id, { base, head, size: 60 * SIZE[f.id].r / 0.85, bend: 0.25, seed: 60 + i * 13, leafScale: 0.6 }, st);
  });
  text(ctx, "FAMILJEN", W / 2, 470, { font: "Montserrat", size: 16, color: "#7A6F66", spacing: 0.45 });
  text(ctx, "Lind", W / 2, 538, { font: "Cormorant Garamond", italic: true, size: 104, color: "#3B3430" });
  text(ctx, "sedan 2015", W / 2, 610, { font: "Cormorant Garamond", italic: true, size: 30, color: "#7A6F66" });
  text(ctx, names(FAMILY).join("  ·  "), W / 2, 930, { font: "Montserrat", size: 17, color: "#6E655D", spacing: 0.32, upper: true });
  text(ctx, "Juni, augusti, maj, februari, april", W / 2, 985, { font: "Cormorant Garamond", italic: true, size: 28, color: "#7A6F66" });
}

// 4. En blomma — barnets egen blomma
function d4(ctx) {
  paper(ctx, W, H, "#F6F1EA");
  const st = makeStyle("color", { paper: "#F6F1EA" });
  // Lite grönt bakom, sedan blomman centrerad (bågen går åt höger)
  greenery(ctx, "blad", { base: V(400, 820), head: V(300, 420), size: 70, bend: 0.2, seed: 501 }, st);
  greenery(ctx, "blad", { base: V(400, 820), head: V(560, 470), size: 62, bend: -0.2, seed: 502 }, st);
  drawFlower(ctx, "liljekonvalj", { base: V(380, 830), head: V(395, 205), size: 112, seed: 77, leafScale: 0.7 }, st);
  text(ctx, "Elsa", W / 2, 925, { font: "Cormorant Garamond", italic: true, size: 128, color: "#3B3430" });
  text(ctx, "FÖDD I MAJ  ·  LILJEKONVALJ", W / 2, 1008, { font: "Montserrat", size: 15, color: "#7A6F66", spacing: 0.35 });
  text(ctx, "3 maj 2027", W / 2, 1050, { font: "Cormorant Garamond", italic: true, size: 30, color: "#7A6F66" });
}

// 5. Vasen — buketten i en målad kruka
function d5(ctx) {
  paper(ctx, W, H, "#F4EFE6");
  const st = makeStyle("color", { paper: "#F4EFE6" });
  const items = [
    { id: "viol" }, { id: "krysantemum" }, { id: "riddarsporre" }, { id: "ros" }, { id: "ringblomma" }, { id: "aster" },
  ];
  bouquet(ctx, items, { cx: 450, knotY: 712, height: 500, st, seed: 8, ribbon: false, below: 0.08 });
  // Vas: mjuk form med blå målade ränder
  const vase = [];
  const top = 690, bot = 905, cx = 450;
  const prof = (t) => 58 + 70 * Math.sin(Math.PI * Math.pow(t, 0.8)) - 6 * t; // halva bredden
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    vase.push(V(cx + prof(t), top + t * (bot - top)));
  }
  for (let i = 30; i >= 0; i--) {
    const t = i / 30;
    vase.push(V(cx - prof(t), top + t * (bot - top)));
  }
  wash(ctx, vase, "#EDE7DA", st, 91, { edge: 4, base: V(cx + 70, bot - 40), baseR: 160, baseAlpha: 0.25 });
  ctx.save();
  ctx.beginPath();
  vase.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
  for (let k = 0; k < 4; k++) {
    const y = top + 50 + k * 42;
    const band = [];
    for (let i = 0; i <= 40; i++) band.push(V(cx - 160 + i * 8, y + Math.sin(i * 0.7 + k) * 5));
    ink(ctx, band, st, 92 + k, { w: 2.4, color: "#5E7FB8", alpha: 0.75 });
  }
  ctx.restore();
  ink(ctx, vase, st, 93, { closed: true, w: 1 });
  ctx.fillStyle = "rgba(59,52,48,0.35)";
  ctx.fillRect(160, bot + 2, 580, 1.2);
  text(ctx, "Mammas bukett", W / 2, 990, { font: "Cormorant Garamond", italic: true, size: 64, color: "#3B3430" });
  text(ctx, "ANNA  ·  ERIK  ·  ELSA  ·  NOAH  ·  ALVA  ·  OLLE", W / 2, 1050, { font: "Montserrat", size: 15, color: "#6E655D", spacing: 0.3 });
}

// 6. Herbarium — skolplansch med numrerade blommor och latinska namn
function d6(ctx) {
  paper(ctx, W, H, "#EDE1C8");
  const st = makeStyle("vintage", { paper: "#EDE1C8" });
  ctx.strokeStyle = "rgba(46,36,27,0.75)";
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 72, W - 144, H - 144);
  ctx.lineWidth = 0.8;
  ctx.strokeRect(82, 82, W - 164, H - 164);
  text(ctx, "FAMILJENS HERBARIUM", W / 2, 150, { font: "Libre Baskerville", size: 25, color: "#2E241B", spacing: 0.32 });
  text(ctx, "Tab. I — Familjen Lind", W / 2, 195, { font: "Cormorant Garamond", italic: true, size: 30, color: "#5E4B37" });
  const cells = [
    { id: "ros", sv: "Ros", la: "Rosa", who: "Anna, juni" },
    { id: "vallmo", sv: "Vallmo", la: "Papaver rhoeas", who: "Erik, augusti" },
    { id: "liljekonvalj", sv: "Liljekonvalj", la: "Convallaria majalis", who: "Elsa, maj" },
    { id: "viol", sv: "Viol", la: "Viola odorata", who: "Noah, februari" },
    { id: "tusenskona", sv: "Tusensköna", la: "Bellis perennis", who: "Alva, april" },
    { id: "jarnek", sv: "Järnek", la: "Ilex aquifolium", who: "Olle, december" },
  ];
  cells.forEach((f, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const cx = 210 + col * 240, top = 260 + row * 405;
    drawFlower(ctx, f.id, { base: V(cx, top + 270), head: V(cx, top + 40), size: 42 * SIZE[f.id].r / 0.85, bend: 0.06, seed: 120 + i * 9, flip: col === 2 }, st);
    text(ctx, `${i + 1}. ${f.sv}`, cx, top + 312, { font: "Cormorant Garamond", italic: true, size: 28, color: "#2E241B" });
    text(ctx, f.la, cx, top + 342, { font: "Libre Baskerville", italic: true, size: 12, color: "#5E4B37" });
    text(ctx, f.who.toLocaleUpperCase("sv"), cx, top + 366, { font: "Libre Baskerville", size: 11, color: "#5E4B37", spacing: 0.25 });
  });
  text(ctx, "FIG. 1–6", W / 2, 1085, { font: "Libre Baskerville", size: 12, color: "#5E4B37", spacing: 0.4 });
}

// 7. Linjeteckning — svart tusch på vitt, minimalistisk
function d7(ctx) {
  paper(ctx, W, H, "#FCFBF8");
  const st = makeStyle("line", { paper: "#FCFBF8", lineColor: "#1E1C1A" });
  const items = [FAMILY[3], FAMILY[0], FAMILY[2], FAMILY[1], FAMILY[4]];
  const sp = 0.62;
  bouquet(ctx, items, {
    cx: 450, knotY: 650, height: 470, st, seed: 12, ribbon: "#FFFFFF", below: 0.32,
    greens: [["blad", -sp * 1.05, 0.95], ["blad", sp * 1.0, 0.9], ["blad", sp * 0.4, 1.1], ["blad", -sp * 0.4, 1.06]],
  });
  text(ctx, "FAMILJEN LIND", W / 2, 925, { font: "Montserrat", size: 24, color: "#1E1C1A", spacing: 0.55 });
  text(ctx, "Anna, Erik, Elsa, Noah och Alva", W / 2, 985, { font: "Cormorant Garamond", italic: true, size: 34, color: "#1E1C1A" });
}

// 8. Pressade blommor — tejpade blommor med handskrivna etiketter
function d8(ctx) {
  paper(ctx, W, H, "#EFE7D8");
  const st = makeStyle("color", { paper: "#EFE7D8" });
  text(ctx, "Mormors pressade blommor", W / 2, 170, { font: "Caveat", weight: 600, size: 70, color: "#4A3B30" });
  const row = [
    { id: "vallmo", name: "Anna", month: "augusti", tilt: -0.1 },
    { id: "viol", name: "Erik", month: "februari", tilt: 0.06 },
    { id: "ros", name: "Elsa", month: "juni", tilt: -0.05 },
    { id: "tusenskona", name: "Noah", month: "april", tilt: 0.1 },
  ];
  const tapeColors = ["#E6C79C", "#C9D9C3", "#E8C2C0", "#C8D3E3"];
  row.forEach((f, i) => {
    const cx = 165 + i * 190;
    const base = V(cx + Math.sin(f.tilt) * 420, 830), head = V(cx - Math.sin(f.tilt) * 20, 350);
    drawFlower(ctx, f.id, { base, head, size: 62 * SIZE[f.id].r / 0.85, bend: f.tilt, seed: 200 + i * 17, leafScale: 0.85 }, st);
    // Tejpbit över stjälken
    const tp = V(base.x - (base.x - head.x) * 0.18, base.y - (base.y - head.y) * 0.18);
    ctx.save();
    ctx.translate(tp.x, tp.y);
    ctx.rotate(-0.5 + f.tilt);
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = tapeColors[i];
    ctx.beginPath();
    const tw = 80, th = 24;
    ctx.moveTo(-tw / 2, -th / 2);
    for (let k = 0; k <= 6; k++) ctx.lineTo(-tw / 2 + (k % 2 ? 3 : 0), -th / 2 + (k * th) / 6);
    for (let k = 0; k <= 6; k++) ctx.lineTo(tw / 2 - (k % 2 ? 3 : 0), th / 2 - (k * th) / 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Etikett
    const ly = 905;
    ctx.save();
    ctx.translate(cx, ly);
    ctx.rotate(f.tilt * 0.6);
    ctx.fillStyle = "#FBF8F1";
    ctx.shadowColor = "rgba(0,0,0,0.12)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.fillRect(-72, -42, 144, 84);
    ctx.shadowColor = "transparent";
    text(ctx, f.name, 0, -10, { font: "Caveat", weight: 600, size: 38, color: "#3B3430" });
    text(ctx, f.month, 0, 24, { font: "Caveat", size: 26, color: "#7A6F66" });
    ctx.restore();
  });
  text(ctx, "Sommaren 2027", W / 2, 1050, { font: "Caveat", size: 40, color: "#6E5E50" });
}

const designs = [
  ["1. Buketten", d1],
  ["2. Rad med namn", d2],
  ["3. Kransen", d3],
  ["4. En blomma", d4],
  ["5. Vasen", d5],
  ["6. Herbarium", d6],
  ["7. Linjeteckning", d7],
  ["8. Pressade blommor", d8],
];

const only = process.argv[2] ? process.argv[2].split(",").map(Number) : null;
const S = 560, pad = 30, label = 50, cols = 4;
const rows = Math.ceil(designs.length / cols);
const sheet = createCanvas(cols * (S * 0.75 + pad) + pad, rows * (S + label + pad) + pad);
const sctx = sheet.getContext("2d");
sctx.fillStyle = "#E2DED8";
sctx.fillRect(0, 0, sheet.width, sheet.height);
for (let i = 0; i < designs.length; i++) {
  if (only && !only.includes(i + 1)) continue;
  const [name, fn] = designs[i];
  const cv = createCanvas(W, H);
  const ctx = cv.getContext("2d");
  fn(ctx);
  writeFileSync(`${OUT}/fb-${i + 1}.jpg`, cv.toBuffer("image/jpeg", 90));
  const w = S * 0.75;
  const x = pad + (i % cols) * (w + pad);
  const y = pad + Math.floor(i / cols) * (S + label + pad);
  sctx.fillStyle = "rgba(0,0,0,0.14)";
  sctx.fillRect(x + 4, y + 6, w, S);
  sctx.drawImage(cv, x, y, w, S);
  sctx.fillStyle = "#2A2A2A";
  sctx.font = '500 22px "Montserrat"';
  sctx.textAlign = "center";
  sctx.fillText(name, x + w / 2, y + S + 34);
}
if (!only) writeFileSync(`${OUT}/fodelseblommor-forslag.jpg`, sheet.toBuffer("image/jpeg", 88));
console.log("klart");
