import { createCanvas, paper, PALETTES, rgba, mix, shade, tint, fillEllipse, circle, grainOver, rng } from "./lib.mjs";
import { drawLetter, fitGlyph } from "./letters.mjs";
import { drawAnimal, drawPaws } from "./animals.mjs";
import { text, arcText } from "./text.mjs";

const NAME_FONT = "Fredoka";
const DETAIL_FONT = "Quicksand";

/** Första synliga y i maskens kolumn (bokstavens överkant vid x). */
export function topAt(L, x) {
  const g = L.mask.getContext("2d");
  const col = Math.round(x - L.x);
  if (col < 0 || col >= L.w) return null;
  const d = g.getImageData(col, 0, 1, L.h).data;
  for (let y = 0; y < L.h; y++) if (d[y * 4 + 3] > 128) return L.y + y;
  return null;
}

/** Punkt i bokstavens nederkant närmast mitten (där ett ballongsnöre fästs). */
export function bottomAttach(mask, w, h) {
  const d = mask.getContext("2d").getImageData(0, 0, w, h).data;
  for (let y = h - 1; y >= 0; y--) {
    const xs = [];
    for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128) xs.push(x);
    if (xs.length) {
      // dela upp i sammanhängande bitar och ta den närmast mitten
      const runs = [];
      let a = xs[0], b = xs[0];
      for (const x of xs.slice(1)) { if (x === b + 1) b = x; else { runs.push([a, b]); a = b = x; } }
      runs.push([a, b]);
      const mid = w / 2;
      runs.sort((r1, r2) => Math.abs((r1[0] + r1[1]) / 2 - mid) - Math.abs((r2[0] + r2[1]) / 2 - mid));
      return { x: (runs[0][0] + runs[0][1]) / 2, y };
    }
  }
  return { x: w / 2, y: h };
}

export function detailLine(ctx, W, y, s, p, size = 0.017) {
  text(ctx, s, W / 2, y, { font: DETAIL_FONT, weight: 600, size: W * size * 1.33, color: rgba(p.ink, 0.8), spacing: 0.22, upper: true, maxW: W * 0.8 });
}

export function statsRow(ctx, W, y, p, items) {
  const colW = (W * 0.76) / items.length;
  const x0 = W * 0.12;
  items.forEach(([label, value], i) => {
    const cx = x0 + colW * (i + 0.5);
    text(ctx, label, cx, y, { font: DETAIL_FONT, weight: 600, size: W * 0.0155, color: rgba(p.ink, 0.6), spacing: 0.25, upper: true });
    text(ctx, value, cx, y + W * 0.034, { font: NAME_FONT, weight: 500, size: W * 0.03, color: p.ink });
    if (i > 0) {
      ctx.strokeStyle = rgba(p.ink, 0.25);
      ctx.lineWidth = Math.max(1, W * 0.0012);
      ctx.beginPath(); ctx.moveTo(x0 + colW * i, y - W * 0.012); ctx.lineTo(x0 + colW * i, y + W * 0.05); ctx.stroke();
    }
  });
}

// ------------------------------------------------------------ 1. Bokstaven och vännen
export function d1(ctx, W, H) {
  const p = PALETTES.salvia;
  paper(ctx, W, H, p.bg);
  const L = drawLetter(ctx, "E", { x: W * 0.13, y: H * 0.13, w: W * 0.62, h: H * 0.5 }, { fill: "flowers", palette: p, seed: 4 });
  drawAnimal(ctx, "nalle", L.x + L.w * 0.92, L.y + L.h - L.pad * 0.6, H * 0.28, p);
  text(ctx, "Elsa", W / 2, H * 0.755, { font: NAME_FONT, weight: 600, size: H * 0.09, color: p.ink });
  detailLine(ctx, W, H * 0.825, "Född 3 maj 2027", p);
}

// ------------------------------------------------------------ 2. Med födelseuppgifter
export function d2(ctx, W, H) {
  const p = PALETTES.dimbla;
  paper(ctx, W, H, p.bg);
  const L = drawLetter(ctx, "L", { x: W * 0.2, y: H * 0.12, w: W * 0.6, h: H * 0.52 }, { fill: "stripes", palette: p, seed: 2 });
  const footTop = topAt(L, L.x + L.w * 0.78) ?? L.y + L.h * 0.8;
  drawAnimal(ctx, "rav", L.x + L.w * 0.66, footTop + 2, H * 0.25, p);
  text(ctx, "Liam", W / 2, H * 0.735, { font: NAME_FONT, weight: 600, size: H * 0.085, color: p.ink });
  statsRow(ctx, W, H * 0.815, p, [["Född", "3 maj 2027"], ["Tid", "06.42"], ["Vikt", "3 540 g"], ["Längd", "51 cm"]]);
}

// ------------------------------------------------------------ 3. Välkommen (titta fram)
export function d3(ctx, W, H) {
  const p = PALETTES.rosa;
  paper(ctx, W, H, p.bg);
  arcText(ctx, "Välkommen till världen", W / 2, H * 0.745, H * 0.665, { font: DETAIL_FONT, weight: 700, size: H * 0.024, color: p.accent, spacing: 0.22, upper: true });
  const box = { x: W * 0.17, y: H * 0.3, w: W * 0.66, h: H * 0.42 };
  const probe = fitGlyph("S", "Fredoka", 600, box.w, box.h);
  const lx = box.x + (box.w - probe.w) / 2, ly = box.y + (box.h - probe.h) / 2;
  const headX = lx + probe.w * 0.6;
  drawAnimal(ctx, "kanin", headX, ly + probe.h * 0.37, H * 0.28, p, { pose: "peek" });
  const L = drawLetter(ctx, "S", box, { fill: "dots", palette: p, seed: 1 });
  const edge = topAt(L, headX) ?? L.y;
  drawPaws(ctx, "kanin", headX, edge + H * 0.006, H * 0.19, p, 0.24);
  text(ctx, "Saga", W / 2, H * 0.8, { font: NAME_FONT, weight: 600, size: H * 0.085, color: p.ink });
  detailLine(ctx, W, H * 0.865, "Född 14 juni 2027 i Örebro", p);
}

// ------------------------------------------------------------ 4. Syskon
export function d4(ctx, W, H) {
  const p = PALETTES.sand;
  paper(ctx, W, H, p.bg);
  const kids = [
    ["A", "Alva", "2019", "flowers", PALETTES.rosa, "kanin"],
    ["N", "Nils", "2022", "stripes", PALETTES.dimbla, "nalle"],
    ["O", "Otto", "2026", "dots", PALETTES.salvia, "uggla"],
  ];
  text(ctx, "Familjen Lind", W / 2, H * 0.16, { font: NAME_FONT, weight: 500, size: H * 0.052, color: p.ink });
  const cw = W * 0.285, gap = W * 0.02, x0 = (W - 3 * cw - 2 * gap) / 2;
  kids.forEach(([ch, name, year, fill, pal, animal], i) => {
    const pp = { ...pal, bg: p.bg };
    const L = drawLetter(ctx, ch, { x: x0 + i * (cw + gap), y: H * 0.27, w: cw, h: H * 0.34 }, { fill, palette: pp, seed: i + 3 });
    drawAnimal(ctx, animal, L.x + L.w * 0.8, L.y + L.h - L.pad * 0.5, H * 0.15, pp);
    text(ctx, name, L.x + L.w / 2, H * 0.68, { font: NAME_FONT, weight: 600, size: H * 0.05, color: p.ink });
    text(ctx, year, L.x + L.w / 2, H * 0.725, { font: DETAIL_FONT, weight: 600, size: H * 0.02, color: rgba(p.ink, 0.75), spacing: 0.25 });
  });
}

function cloud(ctx, x, y, s, color) {
  for (const [dx, dy, r] of [[-0.9, 0.15, 0.55], [-0.3, -0.25, 0.75], [0.45, -0.05, 0.62], [1.0, 0.2, 0.45]]) circle(ctx, x + dx * s, y + dy * s, r * s, color);
  ctx.fillStyle = color;
  ctx.fillRect(x - 0.9 * s, y + 0.1 * s, 1.9 * s, 0.55 * s);
}

// ------------------------------------------------------------ 5. Ballongen
export function d5(ctx, W, H) {
  const p = { ...PALETTES.dimbla, main: "#E3AE98", second: "#F3D9CD", accent: "#C9806A" };
  paper(ctx, W, H, PALETTES.dimbla.bg);
  for (const [x, y, s] of [[0.18, 0.2, 0.06], [0.84, 0.13, 0.045], [0.86, 0.42, 0.05], [0.12, 0.5, 0.035]]) cloud(ctx, W * x, H * y, W * s, "rgba(255,255,255,0.85)");
  grainOver(ctx, 0, 0, W, H, 0.08, 5);
  const box = { x: W * 0.27, y: H * 0.07, w: W * 0.46, h: H * 0.34 };
  const probe = fitGlyph("N", "Fredoka", 600, box.w, box.h);
  const lx = box.x + (box.w - probe.w) / 2, ly = box.y + (box.h - probe.h) / 2;
  const at = bottomAttach(probe.canvas, probe.w, probe.h);
  const knotX = lx + at.x, knotY = ly + at.y;
  const bearH = H * 0.27, bearX = W * 0.5, bearBottom = H * 0.765;
  const handX = bearX + bearH * 0.25, handY = bearBottom - bearH * 0.34;
  ctx.strokeStyle = rgba(PALETTES.dimbla.ink, 0.55);
  ctx.lineWidth = Math.max(1.5, W * 0.0024);
  ctx.beginPath();
  ctx.moveTo(knotX, knotY + H * 0.014);
  ctx.bezierCurveTo(knotX + W * 0.1, knotY + H * 0.08, handX - W * 0.12, handY - H * 0.1, handX, handY);
  ctx.stroke();
  drawLetter(ctx, "N", box, { fill: "balloon", palette: p, seed: 6 });
  ctx.fillStyle = shade(p.main, 0.12);
  ctx.beginPath(); ctx.moveTo(knotX - W * 0.011, knotY + H * 0.016); ctx.lineTo(knotX + W * 0.011, knotY + H * 0.016); ctx.lineTo(knotX, knotY - H * 0.002); ctx.closePath(); ctx.fill();
  drawAnimal(ctx, "nalle", bearX, bearBottom, bearH, { ...PALETTES.dimbla });
  circle(ctx, handX, handY, W * 0.012, "#B98A60");
  text(ctx, "Nora", W / 2, H * 0.845, { font: NAME_FONT, weight: 600, size: H * 0.075, color: PALETTES.dimbla.ink });
  detailLine(ctx, W, H * 0.905, "Född 2 februari 2027", PALETTES.dimbla);
}

// ------------------------------------------------------------ 6. Namnet med djur
export function d6(ctx, W, H) {
  const p = PALETTES.salvia;
  paper(ctx, W, H, p.bg);
  const name = "ELSA";
  const fills = ["flowers", "stripes", "dots", "watercolor"];
  const pals = [p, { ...p, main: p.accent, second: tint(p.accent, 0.5) }, { ...p, main: mix(p.second, p.main, 0.25) }, { ...p, main: mix(p.main, p.ink, 0.1) }];
  const cw = W * 0.185, x0 = W * 0.045;
  let last;
  name.split("").forEach((ch, i) => {
    last = drawLetter(ctx, ch, { x: x0 + i * cw, y: H * 0.31, w: cw * 0.97, h: H * 0.28 }, { fill: fills[i], palette: pals[i], seed: i + 7 });
  });
  drawAnimal(ctx, "nalle", last.x + last.w + H * 0.035, last.y + last.h - last.pad * 0.6, H * 0.19, p);
  text(ctx, "Elsa Lind", W / 2, H * 0.71, { font: NAME_FONT, weight: 500, size: H * 0.045, color: p.ink });
  detailLine(ctx, W, H * 0.765, "Född 3 maj 2027", p);
}

// ------------------------------------------------------------ 7. Namnet med egenskaper
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function d7(ctx, W, H) {
  const p = PALETTES.dimbla;
  paper(ctx, W, H, p.bg);
  const rows = [["N", "Nyfiken"], ["I", "Idérik"], ["L", "Lekfull"], ["S", "Snäll"]];
  const tile = H * 0.125, gap = H * 0.03, top = H * 0.15;
  const x = W * 0.17;
  const tones = [p.main, p.accent, mix(p.main, p.ink, 0.25), mix(p.accent, p.main, 0.5)];
  rows.forEach(([ch, word], i) => {
    const y = top + i * (tile + gap);
    roundRect(ctx, x, y, tile, tile, tile * 0.26);
    ctx.fillStyle = tones[i];
    ctx.fill();
    grainOver(ctx, x, y, tile, tile, 0.2, i + 1);
    text(ctx, ch, x + tile / 2, y + tile * 0.54, { font: NAME_FONT, weight: 600, size: tile * 0.68, color: "#FFFFFF" });
    text(ctx, word, x + tile * 1.32, y + tile * 0.53, { font: NAME_FONT, weight: 500, size: tile * 0.45, color: p.ink, align: "left" });
  });
  drawAnimal(ctx, "rav", W * 0.78, top + 4 * (tile + gap) - gap * 0.2, H * 0.21, p);
  detailLine(ctx, W, H * 0.86, "Nils · född 12 april 2026", p);
}

// ------------------------------------------------------------ 8. Mitt djur
export function d10(ctx, W, H) {
  const p = PALETTES.neutral;
  paper(ctx, W, H, p.bg);
  fillEllipse(ctx, W / 2, H * 0.44, W * 0.37, W * 0.37, p.soft);
  grainOver(ctx, 0, 0, W, H, 0.12, 8);
  drawAnimal(ctx, "dinosaurie", W * 0.47, H * 0.615, H * 0.37, p);
  drawLetter(ctx, "D", { x: W * 0.6, y: H * 0.17, w: W * 0.21, h: H * 0.18 }, { fill: "dots", palette: { ...p, main: mix("#E4B46F", p.main, 0.15) }, seed: 3 });
  text(ctx, "Dante", W / 2, H * 0.78, { font: NAME_FONT, weight: 600, size: H * 0.08, color: p.ink });
  detailLine(ctx, W, H * 0.845, "Rawr betyder jag älskar dig", p);
}

// ------------------------------------------------------------ 9. Alfabetet i en krans
export function d9(ctx, W, H) {
  const p = PALETTES.salvia;
  paper(ctx, W, H, p.bg);
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ".split("");
  const name = "Tyra";
  const hits = new Set(name.toLocaleUpperCase("sv"));
  const cx = W / 2, cy = H * 0.43, R = W * 0.37, size = W * 0.07;
  const tones = [p.main, p.accent, mix(p.second, p.main, 0.35), mix(p.main, p.ink, 0.2)];
  ABC.forEach((ch, i) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / ABC.length;
    const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
    const hit = hits.has(ch);
    const s = hit ? size * 1.3 : size;
    drawLetter(ctx, ch, { x: x - s / 2, y: y - s / 2, w: s, h: s }, { fill: hit ? "flowers" : "solid", palette: hit ? { ...p, soft: tint(p.accent, 0.55) } : { ...p, main: tones[i % 4] }, seed: i, shadow: hit, edge: hit });
  });
  drawAnimal(ctx, "val", cx, cy + H * 0.02, H * 0.2, p);
  text(ctx, name, cx, cy + H * 0.1, { font: NAME_FONT, weight: 600, size: H * 0.075, color: p.ink });
  detailLine(ctx, W, H * 0.79, "Född 20 mars 2027", p);
}

// ------------------------------------------------------------ 10. ABC med namnet markerat (liggande)
export function d8(ctx, W, H) {
  const p = PALETTES.rosa;
  paper(ctx, W, H, p.bg);
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ".split("");
  const name = "Maja";
  const hits = new Set(name.toLocaleUpperCase("sv"));
  const cols = 8, rows = 4;
  const cell = Math.min((W * 0.8) / cols, (H * 0.6) / rows);
  const x0 = (W - cols * cell) / 2, y0 = H * 0.07;
  const fills = ["dots", "stripes", "dots"];
  let k = 0;
  ABC.forEach((ch, i) => {
    const x = x0 + (i % cols) * cell, y = y0 + Math.floor(i / cols) * cell;
    const hit = hits.has(ch);
    const pal = hit ? (k % 2 ? { ...p, main: p.accent, second: tint(p.accent, 0.45) } : { ...p, main: shade(p.main, 0.12), second: tint(p.main, 0.35) }) : { ...p, main: mix(p.second, p.bg, 0.2) };
    drawLetter(ctx, ch, { x: x + cell * 0.1, y: y + cell * 0.1, w: cell * 0.8, h: cell * 0.8 }, { fill: hit ? fills[k % 3] : "solid", palette: pal, seed: i, shadow: hit, edge: hit });
    if (hit) { circle(ctx, x + cell / 2, y + cell * 0.99, cell * 0.035, p.accent); k++; }
  });
  drawAnimal(ctx, "kanin", x0 + 6.3 * cell, y0 + 4 * cell - cell * 0.02, cell * 1.45, p);
  text(ctx, name, W / 2, H * 0.8, { font: NAME_FONT, weight: 600, size: H * 0.1, color: p.ink });
  detailLine(ctx, W, H * 0.885, "Född 9 september 2026", p, 0.0125);
}
