// Barntavlor v2: samma idéer som v1 men med fler barnvänliga detaljer
// (kullar, blommor, sol, regnbåge, vimplar, ballonger, småkryp, hav, urtid).
import { paper, PALETTES, rgba, mix, shade, tint, fillEllipse, circle, grainOver, rng } from "./lib.mjs";
import { drawLetter, fitGlyph } from "./letters.mjs";
import { drawAnimal, drawPaws } from "./animals.mjs";
import { text, arcText } from "./text.mjs";
import { topAt, bottomAttach, detailLine, statsRow, roundRect } from "./designs.mjs";
import {
  hills, hillFn, grassTuft, daisy, tulip, mushroom, cloud, sun, rainbow, star, sparkle, heart, butterfly, bee, ladybug,
  bird, flyingBird, bunting, balloon, confetti, waves, fish, bubble, seaweed, fern, volcano, footprint, egg, moon,
} from "./scene.mjs";

const NAME_FONT = "Fredoka";
const GREEN = "#7E9B72";

/** Blommor och tuvor längs en kulle (f = kullens överkant). */
function meadow(ctx, W, H, f, xs, opts = {}) {
  const { colors = ["#FFFFFF", "#E8A598", "#E9C46A"], s = W * 0.024, seed = 5, sink = 0.6, tufts = GREEN } = opts;
  const r = rng(seed);
  xs.forEach((x, i) => {
    const y = f(x) + s * sink;
    const k = i % 3;
    if (k === 0) daisy(ctx, x, y - s * 1.7, s, "#FFFFFF", "#E9B949", tufts);
    else if (k === 1) tulip(ctx, x, y - s * 1.8, s, colors[(i >> 1) % colors.length], tufts);
    else grassTuft(ctx, x, y + s * 0.2, s * 1.4, shade(tufts, 0.05));
    if (r() < 0.35) grassTuft(ctx, x + s * 1.6, f(x + s * 1.6) + s * 0.8, s * 1.1, tufts);
  });
}

// ------------------------------------------------------------ 1. Ängen (bokstaven och vännen)
export function v1(ctx, W, H) {
  const p = PALETTES.salvia;
  paper(ctx, W, H, p.bg);
  sun(ctx, W * 0.82, H * 0.13, W * 0.06, "#EEC673");
  cloud(ctx, W * 0.2, H * 0.12, W * 0.05, "#FFFFFF");
  cloud(ctx, W * 0.6, H * 0.065, W * 0.032, "#FFFFFF");
  const back = hills(ctx, W, H, [{ y: 0.68, amp: 0.02, freq: 1, phase: 1.2, color: tint(p.main, 0.42) }], 2)[0];
  const box = { x: W * 0.1, y: H * 0.2, w: W * 0.56, h: H * 0.46 };
  const L = drawLetter(ctx, "E", box, { fill: "flowers", palette: p, seed: 4 });
  drawAnimal(ctx, "nalle", L.x + L.w + W * 0.1, back(L.x + L.w + W * 0.1) + H * 0.012, H * 0.25, p);
  grassTuft(ctx, L.x + L.w * 0.1, L.y + L.h + H * 0.004, W * 0.03, GREEN);
  grassTuft(ctx, L.x + L.w * 0.85, L.y + L.h + H * 0.004, W * 0.026, GREEN);
  const front = hills(ctx, W, H, [{ y: 0.79, amp: 0.035, freq: 0.8, phase: 2.6, color: tint(p.main, 0.62) }], 6)[0];
  meadow(ctx, W, H, back, [W * 0.04, W * 0.72, W * 0.93], { seed: 2 });
  meadow(ctx, W, H, front, [W * 0.06, W * 0.17, W * 0.27, W * 0.73, W * 0.84, W * 0.94], { seed: 3, s: W * 0.026 });
  butterfly(ctx, W * 0.75, H * 0.3, W * 0.05, p.accent, 0.3);
  butterfly(ctx, W * 0.07, H * 0.25, W * 0.04, "#E9C46A", -0.35);
  bee(ctx, W * 0.87, H * 0.43, W * 0.042, 0.15);
  ladybug(ctx, W * 0.62, front(W * 0.62) + H * 0.025, W * 0.02);
  text(ctx, "Elsa", W / 2, H * 0.865, { font: NAME_FONT, weight: 600, size: H * 0.085, color: p.ink });
  detailLine(ctx, W, H * 0.93, "Född 3 maj 2027", p);
}

// ------------------------------------------------------------ 2. Morgonsolen (med födelseuppgifter)
export function v2(ctx, W, H) {
  const p = PALETTES.dimbla;
  paper(ctx, W, H, p.bg);
  circle(ctx, W * 0.5, H * 0.4, W * 0.36, rgba("#F3D2BF", 0.75));
  circle(ctx, W * 0.5, H * 0.4, W * 0.27, rgba("#F6DDCE", 0.8));
  cloud(ctx, W * 0.15, H * 0.17, W * 0.05, "#FFFFFF");
  cloud(ctx, W * 0.86, H * 0.27, W * 0.04, "#FFFFFF");
  flyingBird(ctx, W * 0.74, H * 0.1, W * 0.02, rgba(p.ink, 0.7));
  flyingBird(ctx, W * 0.82, H * 0.135, W * 0.015, rgba(p.ink, 0.7));
  const back = hills(ctx, W, H, [{ y: 0.64, amp: 0.025, freq: 1.1, phase: 0.3, color: mix(p.main, "#A9C2A8", 0.5) }], 2)[0];
  const L = drawLetter(ctx, "L", { x: W * 0.22, y: H * 0.13, w: W * 0.56, h: H * 0.49 }, { fill: "stripes", palette: p, seed: 2 });
  const footTop = topAt(L, L.x + L.w * 0.78) ?? L.y + L.h * 0.8;
  drawAnimal(ctx, "rav", L.x + L.w * 0.66, footTop + 2, H * 0.22, p);
  bird(ctx, L.x + L.w * 0.18, (topAt(L, L.x + L.w * 0.18) ?? L.y) - W * 0.022, W * 0.05, "#E3AE98");
  const front = hills(ctx, W, H, [{ y: 0.72, amp: 0.03, freq: 0.7, phase: 2.0, color: tint(mix(p.main, "#A9C2A8", 0.5), 0.62) }], 4)[0];
  meadow(ctx, W, H, back, [W * 0.06, W * 0.86, W * 0.95], { seed: 4, colors: ["#E3AE98", "#F2D49B"] });
  meadow(ctx, W, H, front, [W * 0.05, W * 0.15, W * 0.85, W * 0.95], { seed: 7, colors: ["#E3AE98", "#F2D49B"] });
  text(ctx, "Liam", W / 2, H * 0.79, { font: NAME_FONT, weight: 600, size: H * 0.08, color: p.ink });
  statsRow(ctx, W, H * 0.865, p, [["Född", "3 maj 2027"], ["Tid", "06.42"], ["Vikt", "3 540 g"], ["Längd", "51 cm"]]);
}

// ------------------------------------------------------------ 3. Regnbågen (välkommen, tittar fram)
export function v3(ctx, W, H) {
  const p = PALETTES.rosa;
  paper(ctx, W, H, p.bg);
  arcText(ctx, "Välkommen till världen", W / 2, H * 0.745, H * 0.665, { font: "Quicksand", weight: 700, size: H * 0.024, color: p.accent, spacing: 0.22, upper: true });
  rainbow(ctx, W / 2, H * 0.7, W * 0.43, [tint(p.accent, 0.25), p.main, "#EBC3A1", "#BFCBB0"], W * 0.055);
  cloud(ctx, W * 0.16, H * 0.68, W * 0.07, "#FFFFFF");
  cloud(ctx, W * 0.84, H * 0.68, W * 0.07, "#FFFFFF");
  const box = { x: W * 0.24, y: H * 0.3, w: W * 0.52, h: H * 0.38 };
  const probe = fitGlyph("S", "Fredoka", 600, box.w, box.h);
  const lx = box.x + (box.w - probe.w) / 2, ly = box.y + (box.h - probe.h) / 2;
  const headX = lx + probe.w * 0.6;
  drawAnimal(ctx, "kanin", headX, ly + probe.h * 0.37, H * 0.26, p, { pose: "peek" });
  const L = drawLetter(ctx, "S", box, { fill: "dots", palette: p, seed: 1 });
  const edge = topAt(L, headX) ?? L.y;
  drawPaws(ctx, "kanin", headX, edge + H * 0.006, H * 0.18, p, 0.24);
  for (const [x, y, s, c] of [[0.12, 0.3, 0.04, p.accent], [0.88, 0.34, 0.032, "#E9B949"], [0.19, 0.45, 0.026, p.main], [0.84, 0.5, 0.03, p.accent]]) heart(ctx, W * x, H * y, W * s, c);
  for (const [x, y, s] of [[0.27, 0.19, 0.03], [0.74, 0.2, 0.024], [0.91, 0.6, 0.02], [0.08, 0.57, 0.022]]) sparkle(ctx, W * x, H * y, W * s, "#E9B949");
  text(ctx, "Saga", W / 2, H * 0.8, { font: NAME_FONT, weight: 600, size: H * 0.085, color: p.ink });
  detailLine(ctx, W, H * 0.865, "Född 14 juni 2027 i Örebro", p);
}

// ------------------------------------------------------------ 4. Syskon på kullen med vimplar
export function v4(ctx, W, H) {
  const p = PALETTES.sand;
  paper(ctx, W, H, p.bg);
  bunting(ctx, -W * 0.02, H * 0.03, W * 1.02, H * 0.03, H * 0.06, 9, [PALETTES.rosa.main, PALETTES.dimbla.main, PALETTES.salvia.main, "#E9C46A"]);
  text(ctx, "Familjen Lind", W / 2, H * 0.205, { font: NAME_FONT, weight: 500, size: H * 0.052, color: p.ink });
  const back = hills(ctx, W, H, [{ y: 0.6, amp: 0.018, freq: 1.2, phase: 0.8, color: "#D3DBC4" }], 2)[0];
  const kids = [
    ["A", "Alva", "2019", "flowers", PALETTES.rosa, "kanin"],
    ["N", "Nils", "2022", "stripes", PALETTES.dimbla, "nalle"],
    ["O", "Otto", "2026", "dots", PALETTES.salvia, "uggla"],
  ];
  const cw = W * 0.285, gap = W * 0.02, x0 = (W - 3 * cw - 2 * gap) / 2;
  const Ls = kids.map(([ch, , , fill, pal], i) => {
    const pp = { ...pal, bg: p.bg };
    const bx = x0 + i * (cw + gap);
    const bottom = back(bx + cw / 2) + H * 0.01;
    return drawLetter(ctx, ch, { x: bx, y: bottom - H * 0.3, w: cw, h: H * 0.3 }, { fill, palette: pp, seed: i + 3 });
  });
  const front = hills(ctx, W, H, [{ y: 0.7, amp: 0.025, freq: 0.9, phase: 2.4, color: "#E4E9D9" }], 5)[0];
  kids.forEach(([, name, year, , pal, animal], i) => {
    const L = Ls[i];
    drawAnimal(ctx, animal, L.x + L.w * 0.82, back(L.x + L.w * 0.82) + H * 0.035, H * 0.13, { ...pal, bg: p.bg });
    text(ctx, name, L.x + L.w / 2, H * 0.79, { font: NAME_FONT, weight: 600, size: H * 0.05, color: p.ink });
    text(ctx, year, L.x + L.w / 2, H * 0.835, { font: "Quicksand", weight: 600, size: H * 0.02, color: rgba(p.ink, 0.75), spacing: 0.25 });
  });
  meadow(ctx, W, H, front, [W * 0.04, W * 0.34, W * 0.66, W * 0.96], { seed: 8, colors: [PALETTES.rosa.main, "#E9C46A"] });
  heart(ctx, W * 0.335, H * 0.31, W * 0.032, PALETTES.rosa.accent);
  heart(ctx, W * 0.665, H * 0.33, W * 0.028, PALETTES.dimbla.main);
  butterfly(ctx, W * 0.9, H * 0.28, W * 0.045, PALETTES.dimbla.main, 0.25);
  butterfly(ctx, W * 0.1, H * 0.3, W * 0.038, "#E9C46A", -0.3);
}

// ------------------------------------------------------------ 5. Ballongerna
export function v5(ctx, W, H) {
  const base = PALETTES.dimbla;
  const p = { ...base, main: "#E3AE98", second: "#F3D9CD", accent: "#C9806A" };
  paper(ctx, W, H, base.bg);
  sun(ctx, W * 0.14, H * 0.09, W * 0.045, "#EEC673", false);
  for (const [x, y, s] of [[0.84, 0.15, 0.045], [0.9, 0.42, 0.04], [0.09, 0.38, 0.035]]) cloud(ctx, W * x, H * y, W * s, "rgba(255,255,255,0.9)");
  flyingBird(ctx, W * 0.1, H * 0.2, W * 0.016, rgba(base.ink, 0.6));
  flyingBird(ctx, W * 0.16, H * 0.23, W * 0.012, rgba(base.ink, 0.6));
  const hillL = { y: 0.8, amp: 0.05, freq: 0.5, phase: 0.0, color: "#DDE6D6" };
  const front = hillFn(W, H, hillL);
  const box = { x: W * 0.27, y: H * 0.07, w: W * 0.46, h: H * 0.32 };
  const probe = fitGlyph("N", "Fredoka", 600, box.w, box.h);
  const lx = box.x + (box.w - probe.w) / 2, ly = box.y + (box.h - probe.h) / 2;
  const at = bottomAttach(probe.canvas, probe.w, probe.h);
  const knotX = lx + at.x, knotY = ly + at.y;
  const bearH = H * 0.25, bearX = W * 0.5, bearBottom = front(W * 0.5) + H * 0.015;
  const handX = bearX + bearH * 0.25, handY = bearBottom - bearH * 0.34;
  balloon(ctx, W * 0.2, H * 0.36, W * 0.095, "#B9CBB0", handX, handY);
  balloon(ctx, W * 0.8, H * 0.39, W * 0.09, "#EEC673", handX, handY);
  ctx.strokeStyle = rgba(base.ink, 0.55);
  ctx.lineWidth = Math.max(1.5, W * 0.0024);
  ctx.beginPath();
  ctx.moveTo(knotX, knotY + H * 0.014);
  ctx.bezierCurveTo(knotX + W * 0.1, knotY + H * 0.08, handX - W * 0.12, handY - H * 0.1, handX, handY);
  ctx.stroke();
  const L = drawLetter(ctx, "N", box, { fill: "balloon", palette: p, seed: 6 });
  ctx.fillStyle = shade(p.main, 0.12);
  ctx.beginPath(); ctx.moveTo(knotX - W * 0.011, knotY + H * 0.016); ctx.lineTo(knotX + W * 0.011, knotY + H * 0.016); ctx.lineTo(knotX, knotY - H * 0.002); ctx.closePath(); ctx.fill();
  const perch = L.x + L.w * 0.86;
  bird(ctx, perch, (topAt(L, perch) ?? L.y) - W * 0.02, W * 0.05, "#8EA8C0");
  hills(ctx, W, H, [hillL], 3);
  drawAnimal(ctx, "nalle", bearX, bearBottom, bearH, { ...base });
  circle(ctx, handX, handY, W * 0.012, "#B98A60");
  meadow(ctx, W, H, front, [W * 0.07, W * 0.18, W * 0.82, W * 0.93], { seed: 6, colors: ["#E3AE98", "#EEC673"] });
  text(ctx, "Nora", W / 2, H * 0.865, { font: NAME_FONT, weight: 600, size: H * 0.075, color: base.ink });
  detailLine(ctx, W, H * 0.925, "Född 2 februari 2027", base);
}

// ------------------------------------------------------------ 6. Namnet med djur på kullen
export function v6(ctx, W, H) {
  const p = PALETTES.salvia;
  paper(ctx, W, H, p.bg);
  rainbow(ctx, W / 2, H * 0.6, W * 0.47, [tint(p.accent, 0.35), tint("#E9C46A", 0.3), tint(p.main, 0.3), tint("#8EA8C0", 0.35)], W * 0.045);
  cloud(ctx, W * 0.07, H * 0.585, W * 0.05, "#FFFFFF");
  cloud(ctx, W * 0.93, H * 0.585, W * 0.05, "#FFFFFF");
  sun(ctx, W * 0.5, H * 0.17, W * 0.05, "#EEC673");
  const back = hills(ctx, W, H, [{ y: 0.62, amp: 0.012, freq: 1, phase: 1.5, color: tint(p.main, 0.45) }], 2)[0];
  const name = "ELSA";
  const fills = ["flowers", "stripes", "dots", "watercolor"];
  const pals = [p, { ...p, main: p.accent, second: tint(p.accent, 0.5) }, { ...p, main: mix(p.second, p.main, 0.25) }, { ...p, main: mix(p.main, p.ink, 0.1) }];
  const cw = W * 0.16, x0 = (W - 4 * cw) / 2;
  const Ls = name.split("").map((ch, i) => {
    const bx = x0 + i * cw;
    const bottom = back(bx + cw / 2) + H * 0.008;
    return drawLetter(ctx, ch, { x: bx, y: bottom - H * 0.25, w: cw * 0.97, h: H * 0.25 }, { fill: fills[i], palette: pals[i], seed: i + 7 });
  });
  // ugglan sitter på S, kaninen tittar fram bakom E:s överdel? Nej: räven sitter vid E, björnen vid A.
  const S = Ls[2];
  drawAnimal(ctx, "uggla", S.x + S.w * 0.5, (topAt(S, S.x + S.w * 0.5) ?? S.y) + H * 0.012, H * 0.1, p);
  drawAnimal(ctx, "rav", Ls[0].x - W * 0.07, back(Ls[0].x - W * 0.07) + H * 0.02, H * 0.13, p, { flip: true });
  drawAnimal(ctx, "nalle", Ls[3].x + Ls[3].w + W * 0.07, back(Ls[3].x + Ls[3].w + W * 0.07) + H * 0.02, H * 0.14, p);
  const front = hills(ctx, W, H, [{ y: 0.74, amp: 0.03, freq: 0.8, phase: 2.2, color: tint(p.main, 0.62) }], 5)[0];
  meadow(ctx, W, H, front, [W * 0.05, W * 0.17, W * 0.83, W * 0.95], { seed: 9 });
  butterfly(ctx, W * 0.2, H * 0.3, W * 0.03, p.accent, -0.3);
  butterfly(ctx, W * 0.8, H * 0.27, W * 0.026, "#8EA8C0", 0.35);
  bee(ctx, W * 0.66, H * 0.36, W * 0.026, -0.2);
  text(ctx, "Elsa Lind", W / 2, H * 0.835, { font: NAME_FONT, weight: 500, size: H * 0.055, color: p.ink });
  detailLine(ctx, W, H * 0.895, "Född 3 maj 2027", p);
}

// ------------------------------------------------------------ 7. Namnet med egenskaper och vimplar
export function v7(ctx, W, H) {
  const p = PALETTES.dimbla;
  paper(ctx, W, H, p.bg);
  bunting(ctx, W * 0.06, H * 0.035, W * 0.94, H * 0.035, H * 0.045, 4, [p.main, p.accent, mix(p.main, p.ink, 0.25), mix(p.accent, p.main, 0.5)], { letters: ["N", "I", "L", "S"], flagH: 0.12, patterns: false });
  const rows = [["N", "Nyfiken"], ["I", "Idérik"], ["L", "Lekfull"], ["S", "Snäll"]];
  const tile = H * 0.11, gap = H * 0.028, top = H * 0.24;
  const x = W * 0.15;
  const tones = [p.main, p.accent, mix(p.main, p.ink, 0.25), mix(p.accent, p.main, 0.5)];
  const icons = [
    (cx, cy, s) => star(ctx, cx, cy, s * 1.1, "#E9C46A"),
    (cx, cy, s) => heart(ctx, cx, cy + s * 0.15, s * 1.5, p.accent),
    (cx, cy, s) => { for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; fillEllipse(ctx, cx + Math.cos(a) * s * 0.55, cy + Math.sin(a) * s * 0.55, s * 0.45, s * 0.24, "#FFFFFF", a); } circle(ctx, cx, cy, s * 0.3, "#E9B949"); },
    (cx, cy, s) => sun(ctx, cx, cy, s * 0.55, "#EEC673", false),
  ];
  rows.forEach(([ch, word], i) => {
    const y = top + i * (tile + gap);
    ctx.save();
    ctx.translate(x + tile / 2, y + tile / 2);
    ctx.rotate((i % 2 ? 1 : -1) * 0.06);
    roundRect(ctx, -tile / 2, -tile / 2, tile, tile, tile * 0.26);
    ctx.fillStyle = tones[i];
    ctx.fill();
    grainOver(ctx, -tile / 2, -tile / 2, tile, tile, 0.2, i + 1);
    text(ctx, ch, 0, tile * 0.04, { font: NAME_FONT, weight: 600, size: tile * 0.68, color: "#FFFFFF" });
    ctx.restore();
    const t = text(ctx, word, x + tile * 1.3, y + tile * 0.53, { font: NAME_FONT, weight: 500, size: tile * 0.45, color: p.ink, align: "left" });
    icons[i](x + tile * 1.3 + t.w + tile * 0.45, y + tile * 0.5, tile * 0.26);
  });
  const foxX = W * 0.8, foxB = top + 4 * (tile + gap) + H * 0.02;
  balloon(ctx, W * 0.87, H * 0.42, W * 0.1, p.accent, foxX + W * 0.062, foxB - H * 0.07);
  drawAnimal(ctx, "rav", foxX, foxB, H * 0.2, p);
  fillEllipse(ctx, foxX + W * 0.058, foxB - H * 0.066, W * 0.016, W * 0.013, "#D9783E");
  confetti(ctx, W, H, { x: W * 0.05, y: H * 0.2, w: W * 0.9, h: H * 0.62 }, [rgba(p.main, 0.6), rgba(p.accent, 0.6), rgba("#E9C46A", 0.7)], 16, 4, [
    { x: x - W * 0.03, y: top - H * 0.02, w: W * 0.62, h: 4 * (tile + gap) + H * 0.02 },
    { x: W * 0.66, y: H * 0.3, w: W * 0.32, h: H * 0.52 },
  ]);
  detailLine(ctx, W, H * 0.9, "Nils · född 12 april 2026", p);
}

// ------------------------------------------------------------ 8. Mitt djur i urtiden
export function v8(ctx, W, H) {
  const p = { ...PALETTES.neutral, bg: "#F5EFE3" };
  paper(ctx, W, H, p.bg);
  sun(ctx, W * 0.17, H * 0.12, W * 0.05, "#EEC673");
  volcano(ctx, W * 0.76, H * 0.6, W * 0.38, H * 0.2, "#CDBBA4", "#FFFFFF");
  const back = hills(ctx, W, H, [{ y: 0.6, amp: 0.02, freq: 0.9, phase: 2.3, color: "#C7D0B0" }], 2)[0];
  fern(ctx, W * 0.1, back(W * 0.1) + H * 0.01, H * 0.2, "#93A57F", -0.15);
  fern(ctx, W * 0.2, back(W * 0.2) + H * 0.01, H * 0.14, "#A7B78F", 0.2);
  const front = hills(ctx, W, H, [{ y: 0.72, amp: 0.025, freq: 0.7, phase: 0.6, color: "#DDE3CB" }], 4)[0];
  for (const [x, rot] of [[0.1, 0.5], [0.18, 0.4], [0.26, 0.35]]) footprint(ctx, W * x, front(W * x) + H * (0.07 - x * 0.12), W * 0.03, rgba("#93A57F", 0.55), rot);
  drawAnimal(ctx, "dinosaurie", W * 0.5, front(W * 0.5) + H * 0.035, H * 0.33, p);
  egg(ctx, W * 0.77, front(W * 0.77) + H * 0.005, W * 0.085, "#F3E7D2", "#D9A548");
  egg(ctx, W * 0.85, front(W * 0.85) + H * 0.015, W * 0.07, "#EDE0EA", "#8EA8C0");
  fern(ctx, W * 0.94, front(W * 0.94) + H * 0.02, H * 0.15, "#93A57F", -0.25);
  drawLetter(ctx, "D", { x: W * 0.36, y: H * 0.1, w: W * 0.26, h: H * 0.2 }, { fill: "dots", palette: { ...p, main: mix("#E4B46F", p.main, 0.15) }, seed: 3 });
  flyingBird(ctx, W * 0.75, H * 0.16, W * 0.018, rgba(p.ink, 0.55));
  flyingBird(ctx, W * 0.82, H * 0.19, W * 0.013, rgba(p.ink, 0.55));
  text(ctx, "Dante", W / 2, H * 0.84, { font: NAME_FONT, weight: 600, size: H * 0.08, color: p.ink });
  detailLine(ctx, W, H * 0.905, "Rawr betyder jag älskar dig", p);
}

// ------------------------------------------------------------ 9. Alfabetet runt havet
export function v9(ctx, W, H) {
  const p = PALETTES.salvia;
  paper(ctx, W, H, p.bg);
  const cx = W / 2, cy = H * 0.43, R = W * 0.37, size = W * 0.07;
  // vattnet innanför kransen
  const water = { r: R * 0.78 };
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, water.r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = "#EAF1F1"; ctx.fillRect(cx - water.r, cy - water.r, water.r * 2, water.r * 2);
  waves(ctx, W, H, [{ y: (cy - water.r * 0.15) / H, amp: 0.006, freq: 6, phase: 0, color: "#CFE0E3" }, { y: (cy + water.r * 0.45) / H, amp: 0.005, freq: 5, phase: 1, color: "#BCD3D7" }]);
  seaweed(ctx, cx - water.r * 0.6, cy + water.r * 0.95, water.r * 0.45, "#93AA90");
  seaweed(ctx, cx - water.r * 0.48, cy + water.r * 0.97, water.r * 0.3, "#A9BDA6");
  seaweed(ctx, cx + water.r * 0.62, cy + water.r * 0.95, water.r * 0.38, "#93AA90");
  star(ctx, cx + water.r * 0.4, cy + water.r * 0.78, water.r * 0.09, "#E3A08C", 5, 0.2);
  ctx.restore();
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ".split("");
  const name = "Tyra";
  const hits = new Set(name.toLocaleUpperCase("sv"));
  const tones = [p.main, p.accent, mix(p.second, p.main, 0.35), mix(p.main, p.ink, 0.2)];
  ABC.forEach((ch, i) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / ABC.length;
    const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
    const hit = hits.has(ch);
    const s = hit ? size * 1.3 : size;
    drawLetter(ctx, ch, { x: x - s / 2, y: y - s / 2, w: s, h: s }, { fill: hit ? "flowers" : "solid", palette: hit ? { ...p, soft: tint(p.accent, 0.55) } : { ...p, main: tones[i % 4] }, seed: i, shadow: hit, edge: hit });
  });
  drawAnimal(ctx, "val", cx, cy + H * 0.02, H * 0.2, p);
  fish(ctx, cx - water.r * 0.55, cy - water.r * 0.35, W * 0.05, "#E9C46A");
  fish(ctx, cx + water.r * 0.6, cy - water.r * 0.15, W * 0.04, "#E3A08C", true);
  for (const [dx, dy, r] of [[-0.2, -0.55, 0.035], [-0.12, -0.68, 0.022], [0.28, -0.5, 0.026], [0.36, -0.64, 0.016]]) bubble(ctx, cx + dx * water.r, cy + dy * water.r, r * water.r * 2, "rgba(255,255,255,0.95)");
  text(ctx, name, cx, cy + H * 0.1, { font: NAME_FONT, weight: 600, size: H * 0.07, color: p.ink });
  detailLine(ctx, W, H * 0.79, "Född 20 mars 2027", p);
  for (const [x, y] of [[0.1, 0.1], [0.9, 0.09], [0.08, 0.72], [0.92, 0.73]]) bubble(ctx, W * x, H * y, W * 0.012, rgba("#8EA8C0", 0.7));
}

// ------------------------------------------------------------ 10. ABC med vimplar och vänner (liggande)
export function v10(ctx, W, H) {
  const p = PALETTES.rosa;
  paper(ctx, W, H, p.bg);
  bunting(ctx, -W * 0.02, H * 0.015, W * 1.02, H * 0.015, H * 0.045, 13, [p.main, "#BFCBB0", "#EBC3A1", tint(p.accent, 0.2)], { flagH: 0.075 });
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ".split("");
  const name = "Maja";
  const hits = new Set(name.toLocaleUpperCase("sv"));
  const cols = 10;
  const cell = Math.min((W * 0.78) / cols, (H * 0.4) / 3);
  const x0 = (W - cols * cell) / 2, y0 = H * 0.17;
  const fills = ["dots", "stripes", "dots"];
  let k = 0;
  ABC.forEach((ch, i) => {
    const x = x0 + (i % cols) * cell, y = y0 + Math.floor(i / cols) * cell;
    const hit = hits.has(ch);
    const pal = hit ? (k % 2 ? { ...p, main: p.accent, second: tint(p.accent, 0.45) } : { ...p, main: shade(p.main, 0.12), second: tint(p.main, 0.35) }) : { ...p, main: mix(p.second, p.bg, 0.2) };
    drawLetter(ctx, ch, { x: x + cell * 0.1, y: y + cell * 0.1, w: cell * 0.8, h: cell * 0.8 }, { fill: hit ? fills[k % 3] : "solid", palette: pal, seed: i, shadow: hit, edge: hit });
    if (hit) { circle(ctx, x + cell / 2, y + cell * 0.99, cell * 0.035, p.accent); k++; }
  });
  const back = hills(ctx, W, H, [{ y: 0.7, amp: 0.05, freq: 1.4, phase: 0.2, color: "#DCE4D2" }], 2)[0];
  drawAnimal(ctx, "kanin", W * 0.075, back(W * 0.075) + H * 0.03, H * 0.2, p);
  drawAnimal(ctx, "rav", W * 0.2, back(W * 0.2) + H * 0.035, H * 0.14, p);
  drawAnimal(ctx, "uggla", W * 0.79, back(W * 0.79) + H * 0.03, H * 0.13, p);
  drawAnimal(ctx, "nalle", W * 0.925, back(W * 0.925) + H * 0.03, H * 0.2, p);
  meadow(ctx, W, H, back, [W * 0.3, W * 0.38, W * 0.62, W * 0.7], { seed: 11, colors: [p.main, "#E9C46A"], s: W * 0.014 });
  butterfly(ctx, W * 0.32, H * 0.58, W * 0.026, p.accent, -0.3);
  butterfly(ctx, W * 0.68, H * 0.6, W * 0.022, "#8EA8C0", 0.3);
  text(ctx, name, W / 2, H * 0.81, { font: NAME_FONT, weight: 600, size: H * 0.1, color: p.ink });
  detailLine(ctx, W, H * 0.895, "Född 9 september 2026", p, 0.0125);
}
