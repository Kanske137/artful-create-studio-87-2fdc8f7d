// Tavla med landskapsblomma – sex designförslag (stående 3:4) och kontaktark.
// Körs: BARN_SYSFONTS=1 node design/natur/landskap.mjs
import { writeFileSync } from "node:fs";
import { createCanvas, paper } from "../barn/lib.mjs";
import { text } from "../barn/text.mjs";
import { V, drawFlower, greenery, makeStyle } from "./flowers.mjs";

const W = 900, H = 1200;
const OUT = "/tmp/natur";
const INK = "#3B3430", SOFT = "#7A6F66";

// 1. Landskapsblomman — stor akvarell med landskapets namn
function d1(ctx) {
  paper(ctx, W, H, "#FBF8F2");
  const st = makeStyle("color", { paper: "#FBF8F2" });
  drawFlower(ctx, "gullviva", { base: V(430, 800), head: V(440, 250), size: 120, seed: 7, leafScale: 0.9 }, st);
  text(ctx, "Närke", W / 2, 915, { font: "Cormorant Garamond", italic: true, size: 116, color: INK });
  text(ctx, "GULLVIVA  ·  PRIMULA VERIS", W / 2, 995, { font: "Montserrat", size: 15, color: SOFT, spacing: 0.35 });
  text(ctx, "Familjen Lind, Örebro", W / 2, 1045, { font: "Cormorant Garamond", italic: true, size: 32, color: SOFT });
}

// 2. Skolplansch — landskapets blomma som en gammal plansch
function d2(ctx) {
  paper(ctx, W, H, "#EDE1C8");
  const st = makeStyle("vintage", { paper: "#EDE1C8" });
  ctx.strokeStyle = "rgba(46,36,27,0.75)";
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 72, W - 144, H - 144);
  ctx.lineWidth = 0.8;
  ctx.strokeRect(82, 82, W - 164, H - 164);
  text(ctx, "UPPLANDS LANDSKAPSBLOMMA", W / 2, 150, { font: "Libre Baskerville", size: 23, color: "#2E241B", spacing: 0.3 });
  text(ctx, "Tab. I — Kungsängslilja", W / 2, 196, { font: "Cormorant Garamond", italic: true, size: 32, color: "#5E4B37" });
  drawFlower(ctx, "kungsangslilja", { base: V(430, 860), head: V(440, 300), size: 150, seed: 11, flip: false }, st);
  text(ctx, "Fritillaria meleagris", W / 2, 925, { font: "Libre Baskerville", italic: true, size: 20, color: "#2E241B" });
  ctx.fillStyle = "rgba(46,36,27,0.35)";
  ctx.fillRect(250, 960, 400, 1);
  text(ctx, "LANDSKAPSDJUR: HAVSÖRN  ·  BLOMMAR I MAJ", W / 2, 990, { font: "Libre Baskerville", size: 12, color: "#5E4B37", spacing: 0.22 });
  text(ctx, "Ur familjen Linds herbarium", W / 2, 1048, { font: "Cormorant Garamond", italic: true, size: 32, color: "#2E241B" });
}

// 3. Två landskap — när två landskap möts
function d3(ctx) {
  paper(ctx, W, H, "#F8F3EC");
  const st = makeStyle("color", { paper: "#F8F3EC" });
  greenery(ctx, "blad", { base: V(450, 830), head: V(300, 360), size: 60, bend: 0.2, seed: 31 }, st);
  greenery(ctx, "blad", { base: V(450, 830), head: V(610, 380), size: 60, bend: -0.2, seed: 32 }, st);
  drawFlower(ctx, "prastkrage", { base: V(470, 840), head: V(320, 280), size: 92, bend: -0.12, seed: 21, leafScale: 0.8 }, st);
  drawFlower(ctx, "blaklocka", { base: V(430, 840), head: V(580, 300), size: 92, bend: 0.12, seed: 22, leafScale: 0.8 }, st);
  text(ctx, "Anna & Erik", W / 2, 930, { font: "Cormorant Garamond", italic: true, size: 86, color: INK });
  text(ctx, "SKÅNE  ·  DALARNA", W / 2, 1000, { font: "Montserrat", size: 16, color: SOFT, spacing: 0.4 });
  text(ctx, "Där våra rötter möts", W / 2, 1048, { font: "Cormorant Garamond", italic: true, size: 32, color: SOFT });
}

// 4. Linjeteckning — tusch på vitt, landskapets namn stort
function d4(ctx) {
  paper(ctx, W, H, "#FCFBF8");
  const st = makeStyle("line", { paper: "#FCFBF8", lineColor: "#1E1C1A", inkW: 1.6 });
  text(ctx, "DALARNA", W / 2, 175, { font: "Montserrat", weight: 500, size: 58, color: "#1E1C1A", spacing: 0.5 });
  drawFlower(ctx, "blaklocka", { base: V(450, 900), head: V(455, 300), size: 120, seed: 41 }, st);
  text(ctx, "Blåklocka  ·  Campanula rotundifolia", W / 2, 975, { font: "Cormorant Garamond", italic: true, size: 32, color: "#1E1C1A" });
  text(ctx, "MORMORS STUGA, LEKSAND", W / 2, 1035, { font: "Montserrat", size: 15, color: "#55504A", spacing: 0.35 });
}

// 5. Hembygden — blomman med ort och koordinater
function d5(ctx) {
  paper(ctx, W, H, "#F3F0EA");
  const st = makeStyle("color", { paper: "#F3F0EA" });
  drawFlower(ctx, "blaklint", { base: V(450, 780), head: V(455, 270), size: 110, seed: 51 }, st);
  text(ctx, "Linköping", W / 2, 885, { font: "Playfair Display", weight: 600, size: 84, color: "#2A3442" });
  text(ctx, "58,41° N  ·  15,62° Ö", W / 2, 955, { font: "Montserrat", size: 17, color: "#5E6B7C", spacing: 0.3 });
  text(ctx, "Östergötland  ·  blåklint", W / 2, 1000, { font: "Cormorant Garamond", italic: true, size: 32, color: "#5E6B7C" });
  text(ctx, "Här växte jag upp", W / 2, 1050, { font: "Cormorant Garamond", italic: true, size: 32, color: "#2A3442" });
}

// 6. Våra rötter — tre generationer, tre landskap
function d6(ctx) {
  paper(ctx, W, H, "#F7F3EA");
  const st = makeStyle("color", { paper: "#F7F3EA" });
  text(ctx, "Våra rötter", W / 2, 165, { font: "Cormorant Garamond", italic: true, size: 80, color: INK });
  text(ctx, "TRE GENERATIONER, TRE LANDSKAP", W / 2, 230, { font: "Montserrat", size: 14, color: SOFT, spacing: 0.4 });
  const row = [
    { id: "skogsstjarna", who: "Mormor Karin", land: "Värmland", h: 430 },
    { id: "linnea", who: "Mamma Anna", land: "Småland", h: 380 },
    { id: "gullviva", who: "Elsa", land: "Närke", h: 440 },
  ];
  const baseY = 840;
  row.forEach((f, i) => {
    const x = 210 + i * 240;
    drawFlower(ctx, f.id, { base: V(x, baseY), head: V(x + 4, baseY - f.h), size: 78, bend: 0.06, seed: 60 + i * 9, flip: i === 2, leafScale: 0.8 }, st);
    text(ctx, f.who, x, baseY + 58, { font: "Cormorant Garamond", italic: true, size: 36, color: INK });
    text(ctx, f.land.toLocaleUpperCase("sv"), x, baseY + 98, { font: "Montserrat", size: 13, color: SOFT, spacing: 0.32 });
  });
  ctx.fillStyle = "rgba(59,52,48,0.35)";
  ctx.fillRect(110, baseY + 3, 680, 1.2);
}

const designs = [
  ["1. Landskapsblomman", d1],
  ["2. Skolplansch", d2],
  ["3. Två landskap", d3],
  ["4. Linjeteckning", d4],
  ["5. Hembygden", d5],
  ["6. Våra rötter", d6],
];

const only = process.argv[2] ? process.argv[2].split(",").map(Number) : null;
const S = 560, pad = 30, cols = 3;
const rows = Math.ceil(designs.length / cols);
const sheet = createCanvas(cols * (S * 0.75 + pad) + pad, rows * (S + 50 + pad) + pad);
const sctx = sheet.getContext("2d");
sctx.fillStyle = "#E2DED8";
sctx.fillRect(0, 0, sheet.width, sheet.height);
for (let i = 0; i < designs.length; i++) {
  if (only && !only.includes(i + 1)) continue;
  const [name, fn] = designs[i];
  const cv = createCanvas(W, H);
  const ctx = cv.getContext("2d");
  fn(ctx);
  writeFileSync(`${OUT}/ls-${i + 1}.jpg`, cv.toBuffer("image/jpeg", 90));
  const w = S * 0.75;
  const x = pad + (i % cols) * (w + pad);
  const y = pad + Math.floor(i / cols) * (S + 50 + pad);
  sctx.fillStyle = "rgba(0,0,0,0.14)";
  sctx.fillRect(x + 4, y + 6, w, S);
  sctx.drawImage(cv, x, y, w, S);
  sctx.fillStyle = "#2A2A2A";
  sctx.font = '500 22px "Montserrat"';
  sctx.textAlign = "center";
  sctx.fillText(name, x + w / 2, y + S + 34);
}
if (!only) writeFileSync(`${OUT}/landskap-forslag.jpg`, sheet.toBuffer("image/jpeg", 88));
console.log("klart");
