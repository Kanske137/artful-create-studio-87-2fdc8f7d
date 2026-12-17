// Fångsttavla – fem designförslag (stående 3:4) och kontaktark.
// Körs: BARN_SYSFONTS=1 node design/natur/fangst.mjs
import { writeFileSync } from "node:fs";
import { createCanvas, paper } from "../barn/lib.mjs";
import { text } from "../barn/text.mjs";
import { drawFish, FISH, makeStyle } from "./fish.mjs";

const W = 900, H = 1200;
const OUT = "/tmp/natur";
const INK = "#2E3236", SOFT = "#6B7176";

function stat(ctx, x, y, value, label, o = {}) {
  text(ctx, value, x, y, { font: o.font ?? "Cormorant Garamond", size: o.size ?? 44, color: o.color ?? INK, italic: o.italic ?? false, weight: o.weight ?? 500 });
  text(ctx, label, x, y + (o.gap ?? 40), { font: "Montserrat", size: 13, color: o.soft ?? SOFT, spacing: 0.35 });
}

// 1. Fångsten — klassisk med mått under fisken
function d1(ctx) {
  paper(ctx, W, H, "#F7F4EE");
  const st = makeStyle("color", { paper: "#F7F4EE" });
  text(ctx, "Eriks gädda", W / 2, 190, { font: "Cormorant Garamond", italic: true, size: 84, color: INK });
  text(ctx, "VÄNERN  ·  LIDKÖPING", W / 2, 262, { font: "Montserrat", size: 15, color: SOFT, spacing: 0.4 });
  drawFish(ctx, { id: "gadda", x: 75, y: 560, L: 760, st, seed: 3 });
  text(ctx, "Gädda  ·  Esox lucius", W / 2, 760, { font: "Cormorant Garamond", italic: true, size: 34, color: SOFT });
  ctx.fillStyle = "rgba(46,50,54,0.3)";
  ctx.fillRect(150, 815, 600, 1);
  stat(ctx, 240, 880, "11,4 kg", "VIKT");
  stat(ctx, 450, 880, "108 cm", "LÄNGD");
  stat(ctx, 660, 880, "14 maj", "2027");
  ctx.fillRect(150, 965, 600, 1);
  text(ctx, "Fångad med spinnfluga en blåsig morgon", W / 2, 1025, { font: "Cormorant Garamond", italic: true, size: 30, color: SOFT });
}

// 2. Måttbandet — fisken på en linjal
function d2(ctx) {
  paper(ctx, W, H, "#EEF1EF");
  const st = makeStyle("color", { paper: "#EEF1EF" });
  text(ctx, "Personligt rekord", W / 2, 175, { font: "Cormorant Garamond", italic: true, size: 72, color: INK });
  text(ctx, "ABBORRE  ·  PERCA FLUVIATILIS", W / 2, 240, { font: "Montserrat", size: 15, color: SOFT, spacing: 0.35 });
  // Linjal
  const x0 = 110, x1 = 790, y = 700;
  ctx.fillStyle = "#E6D9B8";
  ctx.fillRect(x0 - 10, y, x1 - x0 + 20, 62);
  ctx.strokeStyle = "rgba(46,50,54,0.7)";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x0 - 10, y, x1 - x0 + 20, 62);
  const cm = 50;
  for (let i = 0; i <= cm; i++) {
    const x = x0 + ((x1 - x0) * i) / cm;
    const h = i % 10 === 0 ? 26 : i % 5 === 0 ? 18 : 10;
    ctx.fillStyle = "rgba(46,50,54,0.85)";
    ctx.fillRect(x, y, 1.1, h);
    if (i % 10 === 0) text(ctx, String(i), x, y + 44, { font: "Montserrat", size: 14, color: INK });
  }
  // Fisken (46 cm) ligger på linjalen
  const L = ((x1 - x0) * 46) / cm;
  drawFish(ctx, { id: "abborre", x: x0, y: 520, L, st, seed: 9 });
  ctx.strokeStyle = "#B4532A";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(x0 + L, 430);
  ctx.lineTo(x0 + L, y);
  ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, "46 cm", W / 2, 870, { font: "Playfair Display", weight: 700, size: 96, color: INK });
  text(ctx, "1,6 KG  ·  HJÄLMAREN  ·  3 AUGUSTI 2027", W / 2, 950, { font: "Montserrat", size: 15, color: SOFT, spacing: 0.3 });
  text(ctx, "Noah, 9 år", W / 2, 1015, { font: "Cormorant Garamond", italic: true, size: 40, color: INK });
}

// 3. Skolplansch — fångstbevis i gammal stil
function d3(ctx) {
  paper(ctx, W, H, "#EDE1C8");
  const st = makeStyle("vintage", { paper: "#EDE1C8" });
  ctx.strokeStyle = "rgba(46,36,27,0.75)";
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 72, W - 144, H - 144);
  ctx.lineWidth = 0.8;
  ctx.strokeRect(82, 82, W - 164, H - 164);
  text(ctx, "SVERIGES FISKAR", W / 2, 150, { font: "Libre Baskerville", size: 24, color: "#2E241B", spacing: 0.35 });
  text(ctx, "Tab. IV — Öring", W / 2, 196, { font: "Cormorant Garamond", italic: true, size: 32, color: "#5E4B37" });
  drawFish(ctx, { id: "oring", x: 110, y: 470, L: 680, st, seed: 4 });
  text(ctx, "Salmo trutta", W / 2, 650, { font: "Libre Baskerville", italic: true, size: 19, color: "#2E241B" });
  const rows = [["Fångad av", "Anna Lind"], ["Vikt", "3,2 kg"], ["Längd", "64 cm"], ["Plats", "Mörrumsån"], ["Datum", "21 april 2027"]];
  rows.forEach(([k, v], i) => {
    const y = 735 + i * 52;
    text(ctx, k, 290, y, { font: "Libre Baskerville", size: 17, color: "#5E4B37", align: "left" });
    text(ctx, v, 470, y, { font: "Cormorant Garamond", italic: true, size: 30, color: "#2E241B", align: "left" });
    ctx.fillStyle = "rgba(46,36,27,0.25)";
    ctx.fillRect(290, y + 22, 330, 1);
  });
  text(ctx, "FIG. 1", W / 2, 1060, { font: "Libre Baskerville", size: 13, color: "#5E4B37", spacing: 0.4 });
}

// 4. Säsongens fångster — flera fiskar med varsin rad
function d4(ctx) {
  paper(ctx, W, H, "#F7F4EE");
  const st = makeStyle("color", { paper: "#F7F4EE" });
  text(ctx, "Fiskeåret 2027", W / 2, 165, { font: "Cormorant Garamond", italic: true, size: 80, color: INK });
  text(ctx, "ERIK LIND", W / 2, 232, { font: "Montserrat", size: 15, color: SOFT, spacing: 0.45 });
  const list = [
    ["gadda", "Gädda  ·  9,2 kg  ·  98 cm  ·  Vänern, maj"],
    ["gos", "Gös  ·  4,1 kg  ·  71 cm  ·  Hjälmaren, juni"],
    ["abborre", "Abborre  ·  1,3 kg  ·  42 cm  ·  Ånnaboda, juli"],
  ];
  list.forEach(([id, line], i) => {
    const y = 370 + i * 265;
    const L = id === "abborre" ? 380 : 540;
    drawFish(ctx, { id, x: W / 2 - L / 2, y, L, st, seed: 20 + i });
    text(ctx, line, W / 2, y + (id === "abborre" ? 110 : 100), { font: "Cormorant Garamond", italic: true, size: 28, color: SOFT });
  });
}

// 5. Linjeteckning — tusch på vitt, fångad och släppt
function d5(ctx) {
  paper(ctx, W, H, "#FCFBF8");
  const st = makeStyle("line", { paper: "#FCFBF8", lineColor: "#1E1C1A", inkW: 1.5 });
  text(ctx, "FÅNGAD OCH SLÄPPT", W / 2, 200, { font: "Montserrat", weight: 500, size: 30, color: "#1E1C1A", spacing: 0.45 });
  drawFish(ctx, { id: "oring", x: 100, y: 520, L: 700, st, seed: 30 });
  text(ctx, "Öring, 72 cm", W / 2, 760, { font: "Cormorant Garamond", italic: true, size: 56, color: "#1E1C1A" });
  text(ctx, "ABISKO  ·  68,35° N  ·  18,82° Ö", W / 2, 830, { font: "Montserrat", size: 15, color: "#55504A", spacing: 0.32 });
  text(ctx, "Pappa & jag, sommaren 2027", W / 2, 900, { font: "Cormorant Garamond", italic: true, size: 34, color: "#55504A" });
}

const designs = [
  ["1. Fångsten", d1],
  ["2. Måttbandet", d2],
  ["3. Skolplansch", d3],
  ["4. Säsongens fångster", d4],
  ["5. Linjeteckning", d5],
];

const only = process.argv[2] ? process.argv[2].split(",").map(Number) : null;
const S = 560, pad = 30, cols = 5;
const sheet = createCanvas(cols * (S * 0.75 + pad) + pad, S + 50 + pad * 2);
const sctx = sheet.getContext("2d");
sctx.fillStyle = "#E2DED8";
sctx.fillRect(0, 0, sheet.width, sheet.height);
for (let i = 0; i < designs.length; i++) {
  if (only && !only.includes(i + 1)) continue;
  const [name, fn] = designs[i];
  const cv = createCanvas(W, H);
  const ctx = cv.getContext("2d");
  fn(ctx);
  writeFileSync(`${OUT}/fa-${i + 1}.jpg`, cv.toBuffer("image/jpeg", 90));
  const w = S * 0.75;
  const x = pad + i * (w + pad);
  const y = pad;
  sctx.fillStyle = "rgba(0,0,0,0.14)";
  sctx.fillRect(x + 4, y + 6, w, S);
  sctx.drawImage(cv, x, y, w, S);
  sctx.fillStyle = "#2A2A2A";
  sctx.font = '500 22px "Montserrat"';
  sctx.textAlign = "center";
  sctx.fillText(name, x + w / 2, y + S + 34);
}
if (!only) writeFileSync(`${OUT}/fangst-forslag.jpg`, sheet.toBuffer("image/jpeg", 88));
console.log("klart", Object.keys(FISH).length);
