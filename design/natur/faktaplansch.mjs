// Faktaplansch med valfri art – åtta designförslag (stående 3:4) och kontaktark.
// Kunden väljer en art (blomma, fågel, fisk, däggdjur, insekt …) och får en
// affisch med bild, fakta och en egen rad. Fakta i förslagen är kontrollerade
// mot NRM, Naturvårdsverket, SLU och Store norske leksikon (17 dec 2026).
// Körs: BARN_SYSFONTS=1 node design/natur/faktaplansch.mjs
import { writeFileSync } from "node:fs";
import { createCanvas, paper, rgba } from "../barn/lib.mjs";
import { text } from "../barn/text.mjs";
import { moon, star, grassTuft, mushroom } from "../barn/scene.mjs";
import { V, drawFlower, ink, makeStyle } from "./flowers.mjs";
import { drawBird } from "./birds.mjs";
import { drawFish } from "./fish.mjs";
import { drawHedgehog, drawPeacock } from "./creatures.mjs";

const W = 900, H = 1200, OUT = "/tmp/natur";
const INK = "#33302C", SOFT = "#7A716A";
const SERIF = "Cormorant Garamond", SANS = "Montserrat", BASK = "Libre Baskerville", HAND = "Caveat";

const line = (ctx, x0, y0, x1, y1, color = "rgba(51,48,44,0.28)", w = 1) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
};
const groundShadow = (ctx, x, y, rx, ry, a = 0.12) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, `rgba(60,48,40,${a})`);
  g.addColorStop(1, "rgba(60,48,40,0)");
  ctx.save();
  ctx.scale(1, ry / rx);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, (y * rx) / ry, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};
/** Rutnät med fakta: etikett i versaler, värde i serif. */
function factGrid(ctx, x0, y0, w, cols, rowH, items, o = {}) {
  const cw = w / cols;
  items.forEach(([label, value], i) => {
    const c = i % cols, r = Math.floor(i / cols);
    const cx = x0 + c * cw + cw / 2, cy = y0 + r * rowH;
    text(ctx, label, cx, cy, { font: SANS, size: o.labelSize ?? 11, color: o.soft ?? SOFT, spacing: 0.35, upper: true });
    text(ctx, value, cx, cy + 36, { font: o.valueFont ?? SERIF, size: o.valueSize ?? 27, color: o.ink ?? INK, maxW: cw - 24, italic: o.italic ?? false });
    if (c > 0) line(ctx, x0 + c * cw, cy - 14, x0 + c * cw, cy + 56, o.rule ?? "rgba(51,48,44,0.2)");
  });
}
/** Månadsrad J F M … med markerade månader (1–12). */
function monthBar(ctx, x0, y, w, on, color, o = {}) {
  const L = o.letters ?? ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
  const cw = w / 12, h = o.h ?? 34;
  L.forEach((l, i) => {
    const x = x0 + i * cw;
    const active = on.includes(i + 1);
    ctx.fillStyle = active ? color : "rgba(51,48,44,0.06)";
    ctx.beginPath();
    ctx.roundRect(x + 3, y, cw - 6, h, 6);
    ctx.fill();
    text(ctx, l, x + cw / 2, y + h / 2 + 1, { font: SANS, weight: active ? 600 : 400, size: 13, color: active ? (o.onText ?? "#FFFFFF") : SOFT });
  });
}

// 1. Faktaplansch — modern med fakta i rutnät (igelkott)
function d1(ctx) {
  paper(ctx, W, H, "#F5F1E8");
  const st = makeStyle("color", { paper: "#F5F1E8" });
  text(ctx, "DÄGGDJUR  ·  IGELKOTTAR", W / 2, 112, { font: SANS, size: 13, color: SOFT, spacing: 0.4 });
  text(ctx, "Igelkott", W / 2, 192, { font: SERIF, italic: true, size: 108, color: INK });
  text(ctx, "Erinaceus europaeus", W / 2, 268, { font: SERIF, italic: true, size: 30, color: SOFT });
  groundShadow(ctx, 470, 642, 300, 26);
  drawHedgehog(ctx, { x: 480, y: 640, size: 520, st, seed: 5 });
  line(ctx, 110, 720, 790, 720);
  factGrid(ctx, 110, 768, 680, 3, 112, [
    ["Längd", "20–30 cm"], ["Vikt", "0,5–1,2 kg"], ["Föda", "Maskar och sniglar"],
    ["Finns", "Upp till Dalarna"], ["Vaken", "På natten"], ["Rödlistan", "Nära hotad"],
  ]);
  line(ctx, 110, 958, 790, 958);
  text(ctx, "I vinterdvalan slår hjärtat bara 20 slag i minuten", W / 2, 1006, { font: SERIF, italic: true, size: 26, color: INK });
  text(ctx, "– mot 190 på sommaren.", W / 2, 1040, { font: SERIF, italic: true, size: 26, color: INK });
  text(ctx, "STUGANS IGELKOTT  ·  SOMMAREN 2026", W / 2, 1112, { font: SANS, size: 13, color: SOFT, spacing: 0.4 });
}

// 2. Skolplansch — gammal plansch med figurer (påfågelöga)
function d2(ctx) {
  paper(ctx, W, H, "#EBDFC6");
  const st = makeStyle("vintage", { paper: "#EBDFC6" });
  ctx.strokeStyle = "rgba(46,36,27,0.75)";
  ctx.lineWidth = 2;
  ctx.strokeRect(64, 64, W - 128, H - 128);
  ctx.lineWidth = 0.8;
  ctx.strokeRect(75, 75, W - 150, H - 150);
  const IK = "#3A2E22", SO = "#6E5E4C";
  text(ctx, "FJÄRILAR", W / 2, 148, { font: BASK, size: 30, color: IK, spacing: 0.5 });
  text(ctx, "Tab. IV — Påfågelöga", W / 2, 198, { font: SERIF, italic: true, size: 30, color: SO });
  drawPeacock(ctx, { x: W / 2, y: 470, size: 600, st, seed: 9 });
  text(ctx, "Fig. 1.  Ovansida.", W / 2, 690, { font: SERIF, italic: true, size: 22, color: SO });
  drawPeacock(ctx, { x: 285, y: 845, size: 300, st, seed: 9, view: "closed" });
  text(ctx, "Fig. 2.  Undersida.", 285, 985, { font: SERIF, italic: true, size: 20, color: SO });
  const tx = 500;
  const rows = [
    ["Aglais io (L., 1758)", true], ["Fam. Praktfjärilar", false], ["Vingbredd 52–63 mm", false],
    ["Flyger juli–september", false], ["Övervintrar som fjäril", false], ["Larven lever på brännässla", false],
  ];
  rows.forEach(([t, it], i) => text(ctx, t, tx, 770 + i * 36, { font: BASK, italic: it, size: 17, color: IK, align: "left" }));
  line(ctx, 150, 1040, 750, 1040, "rgba(46,36,27,0.45)", 0.8);
  text(ctx, "Elsas fjärilar · Gotland 2026", W / 2, 1082, { font: SERIF, italic: true, size: 30, color: IK });
}

// 3. Fältguide — fakta med ikoner och blomningskalender (gullviva)
function iconDot(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
}
function d3(ctx) {
  paper(ctx, W, H, "#FAF7F0");
  const st = makeStyle("color", { paper: "#FAF7F0" });
  const Y = "#D9B23A";
  text(ctx, "Gullviva", 90, 150, { font: "Playfair Display", size: 70, color: INK, align: "left" });
  text(ctx, "Primula veris", 92, 212, { font: SERIF, italic: true, size: 30, color: SOFT, align: "left" });
  ctx.strokeStyle = rgba(Y, 0.9);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(640, 128, 170, 40, 20);
  ctx.stroke();
  text(ctx, "VIVEVÄXTER", 725, 149, { font: SANS, size: 12, weight: 600, color: "#8A6D12", spacing: 0.3 });
  drawFlower(ctx, "gullviva", { base: V(300, 880), head: V(310, 330), size: 128, seed: 7, leafScale: 0.95 }, st);
  // Höjdskala bredvid blomman.
  line(ctx, 500, 330, 500, 880, "rgba(51,48,44,0.35)");
  for (const y of [330, 880]) line(ctx, 490, y, 510, y, "rgba(51,48,44,0.35)");
  ctx.save();
  ctx.translate(526, 605);
  ctx.rotate(-Math.PI / 2);
  text(ctx, "HÖJD UPP TILL 25 CM", 0, 0, { font: SANS, size: 11, color: SOFT, spacing: 0.3 });
  ctx.restore();
  const items = [
    ["VÄXER", "Ängar och gräsmarker,", "gärna på kalkrik jord"],
    ["FINNS", "Syd- och Mellansverige", ""],
    ["SKYDD", "Fridlyst i hela landet", ""],
    ["LANDSKAP", "Närkes landskapsblomma", ""],
  ];
  items.forEach(([l, a, b], i) => {
    const y = 330 + i * 118;
    iconDot(ctx, 600, y + 2, Y);
    text(ctx, l, 618, y + 2, { font: SANS, size: 11, color: SOFT, spacing: 0.35, align: "left" });
    text(ctx, a, 600, y + 38, { font: SERIF, size: 25, color: INK, align: "left", maxW: 230 });
    if (b) text(ctx, b, 600, y + 68, { font: SERIF, size: 25, color: INK, align: "left", maxW: 230 });
  });
  text(ctx, "BLOMNING", 90, 950, { font: SANS, size: 11, color: SOFT, spacing: 0.35, align: "left" });
  monthBar(ctx, 86, 972, 728, [5, 6], Y);
  text(ctx, "”Från svalans ankomst till granens blomning” – så beskrev Linné när den blommar.", W / 2, 1062, { font: SERIF, italic: true, size: 23, color: SOFT, maxW: 740 });
  text(ctx, "Mormors äng i Närke", W / 2, 1120, { font: SERIF, italic: true, size: 34, color: INK });
}

// 4. Minimal — stort namn och arten tvärs över (gädda)
function d4(ctx) {
  paper(ctx, W, H, "#F2EFE7");
  const st = makeStyle("color", { paper: "#F2EFE7" });
  text(ctx, "Gädda", W / 2, 250, { font: SERIF, size: 170, color: INK });
  text(ctx, "ESOX LUCIUS", W / 2, 360, { font: SANS, size: 14, color: SOFT, spacing: 0.6 });
  drawFish(ctx, { id: "gadda", x: 80, y: 600, L: 740, st, seed: 3 });
  text(ctx, "GÄDDFISKAR  ·  LEKER MARS–JUNI  ·  FINNS I HELA SVERIGE", W / 2, 840, { font: SANS, size: 12, color: SOFT, spacing: 0.35 });
  line(ctx, 390, 900, 510, 900);
  text(ctx, "Eriks första gädda", W / 2, 975, { font: SERIF, italic: true, size: 46, color: INK });
  text(ctx, "HJÄLMAREN  ·  3 JUNI 2026", W / 2, 1035, { font: SANS, size: 13, color: SOFT, spacing: 0.4 });
}

// 5. Naturlig storlek — arten 1:1 med linjal (talgoxe, 30 px per cm på 30x40)
function d5(ctx) {
  paper(ctx, W, H, "#F7F4EC");
  const st = makeStyle("color", { paper: "#F7F4EC" });
  text(ctx, "I NATURLIG STORLEK", W / 2, 116, { font: SANS, size: 13, color: SOFT, spacing: 0.5 });
  text(ctx, "Talgoxe", W / 2, 192, { font: SERIF, italic: true, size: 96, color: INK });
  text(ctx, "Parus major  ·  mesar", W / 2, 262, { font: SERIF, italic: true, size: 28, color: SOFT });
  // Kvist
  const tw = [];
  for (let i = 0; i <= 20; i++) tw.push(V(170 + i * 28, 640 + Math.sin(i / 3) * 4));
  ink(ctx, tw, st, 4, { w: 3.4, color: "#6B5A4C" });
  drawBird(ctx, { id: "talgoxe", x: 450, y: 640, size: 270, st, seed: 11 });
  // Linjal: 1 cm = 30 px
  const x0 = 225, y0 = 760, cm = 30;
  line(ctx, x0, y0, x0 + 15 * cm, y0, "rgba(51,48,44,0.6)", 1.2);
  for (let i = 0; i <= 15; i++) {
    const h = i % 5 === 0 ? 16 : 8;
    line(ctx, x0 + i * cm, y0, x0 + i * cm, y0 + h, "rgba(51,48,44,0.6)", 1);
    if (i % 5 === 0) text(ctx, `${i} cm`, x0 + i * cm, y0 + 32, { font: SANS, size: 11, color: SOFT });
  }
  factGrid(ctx, 120, 870, 660, 3, 100, [["Längd", "12,5–14 cm"], ["Vikt", "16–21 g"], ["Finns", "I hela Sverige"]]);
  text(ctx, "En av de fåglar som har ringmärkts flest gånger i Sverige.", W / 2, 1000, { font: SERIF, italic: true, size: 25, color: INK });
  text(ctx, "Fågelbordet hos farmor", W / 2, 1080, { font: SERIF, italic: true, size: 36, color: INK });
  text(ctx, "SKALA 1:1 I 30X40 CM", W / 2, 1130, { font: SANS, size: 10, color: SOFT, spacing: 0.4 });
}

// 6. Favoritdjuret — för barnrummet, med tre roliga fakta (igelkott)
function snowflake(ctx, x, y, r, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3;
    line(ctx, x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r, color, 3);
  }
}
function worm(ctx, x, y, s, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = s * 0.22;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const px = x - s + t * 2 * s, py = y + Math.sin(t * Math.PI * 2) * s * 0.25;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
}
function d6(ctx) {
  paper(ctx, W, H, "#F6E8DA");
  const st = makeStyle("color", { paper: "#F4EBDD" });
  text(ctx, "Elsas favoritdjur", W / 2, 128, { font: "Fredoka", weight: 600, size: 66, color: "#5A4636" });
  // Valv med kvällshimmel och gräs.
  const ax = 150, aw = 600, ay = 210, ah = 600;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ax, ay + ah);
  ctx.lineTo(ax, ay + aw / 2);
  ctx.arc(ax + aw / 2, ay + aw / 2, aw / 2, Math.PI, 0);
  ctx.lineTo(ax + aw, ay + ah);
  ctx.closePath();
  ctx.clip();
  const g = ctx.createLinearGradient(0, ay, 0, ay + ah);
  g.addColorStop(0, "#56688F");
  g.addColorStop(0.75, "#B9A6B8");
  g.addColorStop(1, "#E8C9B2");
  ctx.fillStyle = g;
  ctx.fillRect(ax, ay, aw, ah);
  moon(ctx, ax + 450, ay + 150, 44, "#F4E3A6");
  for (const [sx, sy, sr] of [[230, 300, 9], [320, 250, 6], [400, 330, 7], [560, 270, 5], [660, 420, 7], [250, 430, 5]]) star(ctx, sx, sy, sr, "#F7EBC0");
  ctx.fillStyle = "#8DAA72";
  ctx.beginPath();
  ctx.ellipse(ax + aw / 2, ay + ah + 40, aw * 0.75, 170, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [gx, gy] of [[200, 700], [290, 690], [640, 700], [700, 712]]) grassTuft(ctx, gx, gy, 26, "#6E8F58");
  mushroom(ctx, 655, 690, 34, "#D97862");
  ctx.restore();
  ctx.strokeStyle = "#5A4636";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ax, ay + ah);
  ctx.lineTo(ax, ay + aw / 2);
  ctx.arc(ax + aw / 2, ay + aw / 2, aw / 2, Math.PI, 0);
  ctx.lineTo(ax + aw, ay + ah);
  ctx.stroke();
  drawHedgehog(ctx, { x: 470, y: 740, size: 400, st, seed: 6 });
  text(ctx, "IGELKOTT", W / 2, 880, { font: "Fredoka", weight: 600, size: 40, color: "#5A4636", spacing: 0.2 });
  const facts = [["Vaken på natten", "moon"], ["Sover hela vintern", "snow"], ["Äter maskar och sniglar", "worm"]];
  facts.forEach(([t, ic], i) => {
    const cx = 175 + i * 275, cy = 990;
    ctx.fillStyle = ["#E9D3A6", "#CFDDE8", "#E5C7B8"][i];
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.fill();
    if (ic === "moon") moon(ctx, cx, cy, 22, "#C99A3A");
    if (ic === "snow") snowflake(ctx, cx, cy, 22, "#5D7F9E");
    if (ic === "worm") worm(ctx, cx, cy, 22, "#B5735E");
    text(ctx, t, cx, cy + 78, { font: "Fredoka", weight: 500, size: 23, color: "#5A4636", maxW: 250 });
  });
}

// 7. Linjeteckning — bara tusch och lite text (påfågelöga)
function d7(ctx) {
  paper(ctx, W, H, "#FBFAF6");
  const st = makeStyle("line", { paper: "#FBFAF6", lineColor: "#2E2B28" });
  drawPeacock(ctx, { x: W / 2, y: 500, size: 640, st, seed: 9 });
  text(ctx, "PÅFÅGELÖGA", W / 2, 860, { font: SANS, size: 24, color: INK, spacing: 0.55 });
  text(ctx, "Aglais io", W / 2, 912, { font: SERIF, italic: true, size: 32, color: SOFT });
  line(ctx, 420, 965, 480, 965);
  text(ctx, "JULI 2026  ·  TRÄDGÅRDEN I VISBY", W / 2, 1010, { font: SANS, size: 12, color: SOFT, spacing: 0.4 });
}

// 8. Herbarieark — pressad art med etikett (blåklint)
function tape(ctx, x, y, w, h, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = "rgba(236,226,205,0.85)";
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = "rgba(160,140,110,0.25)";
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}
function d8(ctx) {
  paper(ctx, W, H, "#F3EEE2");
  const st = makeStyle("vintage", { paper: "#F3EEE2" });
  ctx.strokeStyle = "rgba(90,74,58,0.25)";
  ctx.lineWidth = 1;
  ctx.strokeRect(50, 50, W - 100, H - 100);
  text(ctx, "Elsas herbarium · nr 12", 90, 112, { font: HAND, size: 40, color: "#5A4A3A", align: "left" });
  drawFlower(ctx, "blaklint", { base: V(330, 1010), head: V(470, 330), size: 112, bend: 0.06, seed: 51 }, st);
  drawFlower(ctx, "blaklint", { base: V(390, 1030), head: V(260, 470), size: 92, bend: -0.1, seed: 53, leafScale: 0.85 }, st);
  tape(ctx, 352, 900, 90, 26, -0.5);
  tape(ctx, 318, 760, 80, 24, 0.6);
  tape(ctx, 420, 600, 80, 24, -0.3);
  // Etikett
  const lx = 520, ly = 880, lw = 320, lh = 238;
  ctx.fillStyle = "#FBF8F0";
  ctx.fillRect(lx, ly, lw, lh);
  ctx.strokeStyle = "rgba(70,58,44,0.6)";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(lx, ly, lw, lh);
  text(ctx, "HERBARIUM", lx + lw / 2, ly + 26, { font: BASK, size: 13, color: "#4A3C2E", spacing: 0.4 });
  line(ctx, lx + 14, ly + 44, lx + lw - 14, ly + 44, "rgba(70,58,44,0.4)");
  const rows = [["Art", "Blåklint"], ["Lat.", "Centaurea cyanus"], ["Fam.", "Korgblommiga"], ["Fyndort", "Åkerkanten, Ödeshög"], ["Datum", "14 juli 2026"], ["Leg.", "Elsa Lind"]];
  rows.forEach(([k, v], i) => {
    const y = ly + 70 + i * 28;
    text(ctx, k, lx + 16, y, { font: BASK, size: 11, color: "#6E5E4C", align: "left" });
    text(ctx, v, lx + 92, y - 1, { font: HAND, size: 25, color: "#2F3A5C", align: "left", maxW: lw - 106 });
  });
}

const designs = [
  ["Faktaplansch", d1], ["Skolplansch", d2], ["Fältguide", d3], ["Minimal", d4],
  ["Naturlig storlek", d5], ["Favoritdjuret", d6], ["Linjeteckning", d7], ["Herbarieark", d8],
];
const files = [];
for (const [i, [name, fn]] of designs.entries()) {
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");
  fn(ctx);
  const f = `${OUT}/fp-${i + 1}.jpg`;
  writeFileSync(f, c.toBuffer("image/jpeg", 90));
  files.push([name, c]);
}
// Kontaktark: 4 × 2 med namn.
const tw = 420, th = 560, pad = 36, lab = 54;
const sheet = createCanvas(4 * (tw + pad) + pad, 2 * (th + lab + pad) + pad + 70);
const sc = sheet.getContext("2d");
sc.fillStyle = "#E6E1D9";
sc.fillRect(0, 0, sheet.width, sheet.height);
text(sc, "Faktaplansch med valfri art – åtta förslag", sheet.width / 2, 52, { font: SANS, weight: 600, size: 28, color: "#2A2A2A" });
files.forEach(([name, c], i) => {
  const x = pad + (i % 4) * (tw + pad), y = 90 + Math.floor(i / 4) * (th + lab + pad);
  sc.fillStyle = "rgba(0,0,0,0.12)";
  sc.fillRect(x + 5, y + 7, tw, th);
  sc.drawImage(c, x, y, tw, th);
  text(sc, `${i + 1}. ${name}`, x + tw / 2, y + th + 32, { font: SANS, weight: 500, size: 21, color: "#2A2A2A" });
});
writeFileSync(`${OUT}/faktaplansch-forslag.jpg`, sheet.toBuffer("image/jpeg", 88));
console.log("klart");
