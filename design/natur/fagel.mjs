// Fågelplansch – tre designförslag (stående 3:4) och kontaktark.
import { writeFileSync } from "node:fs";
import { createCanvas, paper } from "../barn/lib.mjs";
import { text } from "../barn/text.mjs";
import { drawBird, BIRDS, makeStyle } from "./birds.mjs";
import { ink, V } from "./flowers.mjs";

const W = 900, H = 1200, OUT = "/tmp/natur";
const INK = "#33302C", SOFT = "#77706A";
const twig = (ctx, x0, y0, x1, y1, st, seed) => {
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    pts.push(V(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * 3.1) * 6));
  }
  ink(ctx, pts, st, seed, { w: 3.2, color: st.mode === "line" ? undefined : "#6B5A4C" });
  // Små sidokvistar
  for (const t of [0.2, 0.75]) {
    const p = pts[Math.round(t * 20)];
    ink(ctx, [p, V(p.x + 34, p.y - 22)], st, seed + t * 10, { w: 1.6, color: st.mode === "line" ? undefined : "#6B5A4C" });
  }
};

// 1. Fåglarna vid vårt hus — numrerade med förklaring
function d1(ctx) {
  paper(ctx, W, H, "#FBF8F2");
  const st = makeStyle("color", { paper: "#FBF8F2" });
  text(ctx, "Fåglarna vid Lindgården", W / 2, 165, { font: "Cormorant Garamond", italic: true, size: 70, color: INK });
  text(ctx, "VÅRA VINTERGÄSTER  ·  ÖREBRO", W / 2, 230, { font: "Montserrat", size: 14, color: SOFT, spacing: 0.4 });
  const ids = ["talgoxe", "blames", "domherre", "rodhake"];
  ids.forEach((id, i) => {
    const cx = 255 + (i % 2) * 390, cy = 470 + Math.floor(i / 2) * 330;
    twig(ctx, cx - 150, cy + 6, cx + 150, cy - 4, st, 3 + i);
    drawBird(ctx, { id, x: cx - 10, y: cy, size: 190, st, seed: 11 + i });
    text(ctx, String(i + 1), cx - 150, cy - 210, { font: "Cormorant Garamond", italic: true, size: 34, color: SOFT });
  });
  ctx.fillStyle = "rgba(51,48,44,0.3)";
  ctx.fillRect(150, 905, 600, 1);
  ids.forEach((id, i) => {
    const x = 160 + (i % 2) * 300, y = 950 + Math.floor(i / 2) * 50;
    text(ctx, `${i + 1}. ${BIRDS[id].name}`, x, y, { font: "Cormorant Garamond", italic: true, size: 30, color: INK, align: "left" });
    text(ctx, BIRDS[id].latin, x + 150, y + 2, { font: "Montserrat", size: 11, color: SOFT, align: "left", spacing: 0.1 });
  });
}

// 2. Familjen på grenen — en fågel per person
function d2(ctx) {
  paper(ctx, W, H, "#F4F1EA");
  const st = makeStyle("color", { paper: "#F4F1EA" });
  text(ctx, "Familjen Lind", W / 2, 200, { font: "Cormorant Garamond", italic: true, size: 86, color: INK });
  text(ctx, "VI SITTER PÅ SAMMA GREN", W / 2, 272, { font: "Montserrat", size: 14, color: SOFT, spacing: 0.4 });
  twig(ctx, 70, 640, 830, 610, st, 9);
  const fam = [["domherre", "Erik", 168], ["talgoxe", "Anna", 162], ["blames", "Elsa", 132], ["rodhake", "Noah", 128]];
  fam.forEach(([id, name, size], i) => {
    const x = 165 + i * 190;
    const y = 640 - (x - 70) * (30 / 760);
    drawBird(ctx, { id, x, y, size, st, seed: 30 + i });
    text(ctx, name, x, y + 90, { font: "Cormorant Garamond", italic: true, size: 38, color: INK });
    text(ctx, BIRDS[id].name.toLocaleUpperCase("sv"), x, y + 130, { font: "Montserrat", size: 11, color: SOFT, spacing: 0.35 });
  });
  text(ctx, "Hemma i Örebro sedan 2015", W / 2, 1000, { font: "Cormorant Garamond", italic: true, size: 32, color: SOFT });
}

// 3. Skolplansch — gammal fågelplansch med latinska namn
function d3(ctx) {
  paper(ctx, W, H, "#EDE1C8");
  const st = makeStyle("vintage", { paper: "#EDE1C8" });
  ctx.strokeStyle = "rgba(46,36,27,0.75)";
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 72, W - 144, H - 144);
  ctx.lineWidth = 0.8;
  ctx.strokeRect(82, 82, W - 164, H - 164);
  text(ctx, "SVENSKA FÅGLAR", W / 2, 150, { font: "Libre Baskerville", size: 24, color: "#2E241B", spacing: 0.35 });
  text(ctx, "Tab. II — Vid fågelbordet", W / 2, 196, { font: "Cormorant Garamond", italic: true, size: 32, color: "#5E4B37" });
  const ids = ["talgoxe", "blames", "domherre", "rodhake"];
  ids.forEach((id, i) => {
    const cx = 270 + (i % 2) * 360, cy = 460 + Math.floor(i / 2) * 360;
    twig(ctx, cx - 120, cy + 6, cx + 120, cy - 4, st, 13 + i);
    drawBird(ctx, { id, x: cx - 8, y: cy, size: 175, st, seed: 41 + i });
    text(ctx, `${i + 1}. ${BIRDS[id].name}`, cx, cy + 60, { font: "Cormorant Garamond", italic: true, size: 28, color: "#2E241B" });
    text(ctx, BIRDS[id].latin, cx, cy + 92, { font: "Libre Baskerville", italic: true, size: 13, color: "#5E4B37" });
  });
  text(ctx, "Ur familjen Linds samling  ·  Fig. 1–4", W / 2, 1060, { font: "Libre Baskerville", size: 13, color: "#5E4B37", spacing: 0.2 });
}

const designs = [["1. Fåglarna vid vårt hus", d1], ["2. Familjen på grenen", d2], ["3. Skolplansch", d3]];
const S = 560, pad = 30, cols = 3;
const sheet = createCanvas(cols * (S * 0.75 + pad) + pad, S + 50 + pad * 2);
const sctx = sheet.getContext("2d");
sctx.fillStyle = "#E2DED8";
sctx.fillRect(0, 0, sheet.width, sheet.height);
designs.forEach(([name, fn], i) => {
  const cv = createCanvas(W, H);
  fn(cv.getContext("2d"));
  writeFileSync(`${OUT}/fg-${i + 1}.jpg`, cv.toBuffer("image/jpeg", 90));
  const w = S * 0.75, x = pad + i * (w + pad), y = pad;
  sctx.fillStyle = "rgba(0,0,0,0.14)";
  sctx.fillRect(x + 4, y + 6, w, S);
  sctx.drawImage(cv, x, y, w, S);
  sctx.fillStyle = "#2A2A2A";
  sctx.font = '500 22px "Montserrat"';
  sctx.textAlign = "center";
  sctx.fillText(name, x + w / 2, y + S + 34);
});
writeFileSync(`${OUT}/fagel-forslag.jpg`, sheet.toBuffer("image/jpeg", 88));
console.log("klart");
