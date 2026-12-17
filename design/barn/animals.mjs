// Djurvänner i samma stil: mjuka platta former, rosiga kinder, korn.
// Ritas i en ruta 100 enheter hög; (cx, bottom) är mitten av fötterna.
import { ellipse, fillEllipse, circle, rgba, mix, shade, tint, grainOver, createCanvas } from "./lib.mjs";

const INK = "#3B2E28";

function eyes(g, x1, x2, y, r) {
  circle(g, x1, y, r, INK);
  circle(g, x2, y, r, INK);
  circle(g, x1 + r * 0.35, y - r * 0.35, r * 0.32, "#FFFFFF");
  circle(g, x2 + r * 0.35, y - r * 0.35, r * 0.32, "#FFFFFF");
}
function happyEyes(g, x1, x2, y, r) {
  g.strokeStyle = INK;
  g.lineWidth = r * 0.55;
  g.lineCap = "round";
  for (const x of [x1, x2]) {
    g.beginPath();
    g.arc(x, y + r * 0.5, r, Math.PI * 1.15, Math.PI * 1.85);
    g.stroke();
  }
}
function cheeks(g, x1, x2, y, r, color) {
  fillEllipse(g, x1, y, r, r * 0.75, rgba(color, 0.55));
  fillEllipse(g, x2, y, r, r * 0.75, rgba(color, 0.55));
}
function smile(g, x, y, w, lw = 1.1) {
  g.strokeStyle = INK;
  g.lineWidth = lw;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(x, y - w * 0.4);
  g.lineTo(x, y);
  g.moveTo(x - w, y - w * 0.15);
  g.quadraticCurveTo(x - w * 0.5, y + w * 0.6, x, y);
  g.quadraticCurveTo(x + w * 0.5, y + w * 0.6, x + w, y - w * 0.15);
  g.stroke();
}

// ------------------------------------------------------------ nalle
function bear(g, p, pose) {
  const fur = "#C79166", light = "#EFD7BB", pad = mix(light, p.accent, 0.25);
  if (pose === "peek") return bearHead(g, p, fur, light, 0);
  // öron bakom
  circle(g, -19, 12, 10, fur); circle(g, 19, 12, 10, fur);
  circle(g, -19, 13, 5.6, mix(light, p.accent, 0.35)); circle(g, 19, 13, 5.6, mix(light, p.accent, 0.35));
  // kropp
  fillEllipse(g, 0, 69, 26, 27, fur);
  fillEllipse(g, 0, 73, 16, 17, light);
  // armar
  fillEllipse(g, -23, 64, 8, 13.5, shade(fur, 0.06), 0.45);
  fillEllipse(g, 23, 64, 8, 13.5, shade(fur, 0.06), -0.45);
  // fötter
  fillEllipse(g, -15, 92, 12.5, 8.5, fur); fillEllipse(g, 15, 92, 12.5, 8.5, fur);
  fillEllipse(g, -15, 93, 6.5, 4.6, pad); fillEllipse(g, 15, 93, 6.5, 4.6, pad);
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) circle(g, s * 15 + k * 4.2, 88, 1.5, pad);
  bearHead(g, p, fur, light, 0, true);
}
function bearHead(g, p, fur, light, dy = 0, noEars = false) {
  if (!noEars) {
    circle(g, -19, 12 + dy, 10, fur); circle(g, 19, 12 + dy, 10, fur);
    circle(g, -19, 13 + dy, 5.6, mix(light, p.accent, 0.35)); circle(g, 19, 13 + dy, 5.6, mix(light, p.accent, 0.35));
  }
  fillEllipse(g, 0, 29 + dy, 25, 21.5, fur);
  fillEllipse(g, 0, 36 + dy, 10.5, 7.8, light);
  fillEllipse(g, 0, 32.4 + dy, 3.8, 2.7, INK);
  smile(g, 0, 37 + dy, 2.6, 1.05);
  eyes(g, -9.5, 9.5, 26.5 + dy, 2.4);
  cheeks(g, -16, 16, 34 + dy, 4.2, p.accent);
}

// ------------------------------------------------------------ kanin
function bunny(g, p, pose) {
  const fur = "#D9CCBC", light = "#F7F2EB", inner = mix("#F2C9C0", p.accent, 0.3);
  const head = () => {
    fillEllipse(g, -9.5, 17, 6.8, 21, fur, -0.12); fillEllipse(g, 9.5, 17, 6.8, 21, fur, 0.12);
    fillEllipse(g, -9.5, 18, 3.4, 15, inner, -0.12); fillEllipse(g, 9.5, 18, 3.4, 15, inner, 0.12);
    fillEllipse(g, 0, 45, 20, 17.5, fur);
    fillEllipse(g, 0, 51, 9, 6.2, light);
    g.beginPath(); g.moveTo(-2.4, 48.3); g.lineTo(2.4, 48.3); g.lineTo(0, 51); g.closePath();
    g.fillStyle = mix(inner, "#C9787A", 0.4); g.fill();
    smile(g, 0, 53.3, 2.1, 0.95);
    eyes(g, -7.5, 7.5, 43, 2.2);
    cheeks(g, -13, 13, 49.5, 3.6, p.accent);
  };
  if (pose === "peek") return head();
  fillEllipse(g, 0, 75, 23, 24, fur);
  fillEllipse(g, 0, 79, 14.5, 15.5, light);
  fillEllipse(g, -12, 70, 5.8, 8.5, shade(fur, 0.05), 0.25); fillEllipse(g, 12, 70, 5.8, 8.5, shade(fur, 0.05), -0.25);
  fillEllipse(g, -12, 95, 13, 6, fur); fillEllipse(g, 12, 95, 13, 6, fur);
  fillEllipse(g, -14, 95.5, 6.5, 3.2, inner); fillEllipse(g, 14, 95.5, 6.5, 3.2, inner);
  head();
}

// ------------------------------------------------------------ räv
function fox(g, p, pose) {
  const fur = "#D9783E", white = "#FAF3EA", dark = "#4A3128";
  const head = (dy = 0) => {
    // öron
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(s * 22, 24 + dy); g.quadraticCurveTo(s * 20, 4 + dy, s * 13, 1 + dy); g.quadraticCurveTo(s * 8, 9 + dy, s * 5, 17 + dy); g.closePath();
      g.fillStyle = fur; g.fill();
      g.beginPath(); g.moveTo(s * 18, 20 + dy); g.quadraticCurveTo(s * 17, 8 + dy, s * 13, 6 + dy); g.quadraticCurveTo(s * 10, 12 + dy, s * 9, 17 + dy); g.closePath();
      g.fillStyle = dark; g.fill();
    }
    // huvud
    g.beginPath();
    g.moveTo(-25, 33 + dy);
    g.quadraticCurveTo(-24, 14 + dy, 0, 14 + dy);
    g.quadraticCurveTo(24, 14 + dy, 25, 33 + dy);
    g.quadraticCurveTo(16, 45 + dy, 0, 49 + dy);
    g.quadraticCurveTo(-16, 45 + dy, -25, 33 + dy);
    g.fillStyle = fur; g.fill();
    // vita kinder
    g.beginPath();
    g.moveTo(-25, 33 + dy);
    g.quadraticCurveTo(-12, 31 + dy, -3, 38 + dy);
    g.quadraticCurveTo(0, 40 + dy, 3, 38 + dy);
    g.quadraticCurveTo(12, 31 + dy, 25, 33 + dy);
    g.quadraticCurveTo(16, 45 + dy, 0, 49 + dy);
    g.quadraticCurveTo(-16, 45 + dy, -25, 33 + dy);
    g.fillStyle = white; g.fill();
    fillEllipse(g, 0, 45.5 + dy, 3.2, 2.4, dark);
    happyEyes(g, -10, 10, 28.5 + dy, 3.2);
    cheeks(g, -16.5, 16.5, 36.5 + dy, 3.6, p.accent);
  };
  if (pose === "peek") return head();
  // svans
  g.beginPath();
  g.moveTo(14, 90);
  g.bezierCurveTo(44, 96, 50, 66, 40, 50);
  g.bezierCurveTo(36, 62, 30, 74, 12, 76);
  g.closePath();
  g.fillStyle = fur; g.fill();
  g.beginPath();
  g.moveTo(44, 60); g.bezierCurveTo(46, 54, 43, 50, 40, 50); g.bezierCurveTo(38, 56, 37, 60, 36, 64); g.quadraticCurveTo(40, 64, 44, 60);
  g.fillStyle = white; g.fill();
  // kropp
  fillEllipse(g, 0, 70, 20.5, 26, fur);
  fillEllipse(g, 0, 64, 11, 15, white);
  // ben
  for (const s of [-1, 1]) {
    fillEllipse(g, s * 8.5, 86, 6.2, 11, fur);
    fillEllipse(g, s * 8.5, 94, 6.6, 4.6, dark);
  }
  head();
}

// ------------------------------------------------------------ uggla
function owl(g, p, pose) {
  const body = "#A57C59", wing = "#86603F", belly = "#F0E2CD", disc = "#F4EADC", beak = "#E2A94C";
  const face = () => {
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(s * 13, 24); g.quadraticCurveTo(s * 25, 18, s * 26, 6); g.quadraticCurveTo(s * 18, 12, s * 6, 20); g.closePath();
      g.fillStyle = body; g.fill();
    }
    fillEllipse(g, 0, 40, 26.5, 24, body);
    circle(g, -10.6, 38, 11, disc); circle(g, 10.6, 38, 11, disc);
    circle(g, -10.6, 38, 6.2, INK); circle(g, 10.6, 38, 6.2, INK);
    circle(g, -8.6, 36, 2, "#FFFFFF"); circle(g, 12.6, 36, 2, "#FFFFFF");
    g.beginPath(); g.moveTo(-3.6, 45); g.lineTo(3.6, 45); g.lineTo(0, 51); g.closePath(); g.fillStyle = beak; g.fill();
    cheeks(g, -19, 19, 49, 3.4, p.accent);
  };
  if (pose === "peek") return face();
  fillEllipse(g, 0, 62, 27, 33, body);
  fillEllipse(g, 0, 70, 17, 22, belly);
  g.strokeStyle = rgba(shade(belly, 0.3), 0.7); g.lineWidth = 1.2; g.lineCap = "round";
  for (let row = 0; row < 4; row++) {
    const y = 58 + row * 8.5, n = row % 2 ? 3 : 4;
    for (let k = 0; k < n; k++) {
      const x = -((n - 1) * 7) / 2 + k * 7;
      g.beginPath(); g.arc(x, y, 3, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
    }
  }
  fillEllipse(g, -25, 64, 9, 21, wing, 0.22); fillEllipse(g, 25, 64, 9, 21, wing, -0.22);
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) fillEllipse(g, s * 9 + k * 3.4, 95.5, 2, 3.4, beak);
  face();
}

// ------------------------------------------------------------ val
function whale(g, p) {
  const blue = "#7595B5", belly = "#E1E9F1", water = "#B9D0E4";
  g.fillStyle = water;
  for (const [x, y, sc] of [[-20, 30, 0.9], [-12, 22, 1.2], [-4, 30, 0.9]]) {
    g.beginPath(); g.moveTo(x, y - 7 * sc); g.bezierCurveTo(x + 4.5 * sc, y, x + 3.4 * sc, y + 4.6 * sc, x, y + 4.6 * sc); g.bezierCurveTo(x - 3.4 * sc, y + 4.6 * sc, x - 4.5 * sc, y, x, y - 7 * sc); g.fill();
  }
  // stjärt med fena
  g.fillStyle = blue;
  g.beginPath();
  g.moveTo(24, 82); g.bezierCurveTo(38, 78, 44, 66, 44, 54); g.lineTo(38, 54); g.bezierCurveTo(38, 64, 32, 70, 22, 70); g.closePath(); g.fill();
  g.beginPath();
  g.moveTo(41, 57); g.bezierCurveTo(34, 52, 28, 46, 30, 38); g.bezierCurveTo(36, 40, 40, 46, 42, 52);
  g.bezierCurveTo(45, 45, 50, 40, 57, 39); g.bezierCurveTo(58, 47, 52, 54, 44, 57); g.closePath(); g.fill();
  // kropp
  g.beginPath();
  g.moveTo(-46, 74); g.bezierCurveTo(-46, 50, -26, 40, -4, 40); g.bezierCurveTo(18, 40, 32, 56, 32, 74);
  g.bezierCurveTo(32, 90, 16, 98, -8, 98); g.bezierCurveTo(-32, 98, -46, 90, -46, 74);
  g.fill();
  g.save(); g.clip();
  fillEllipse(g, -8, 104, 42, 19, belly);
  g.strokeStyle = rgba(shade(belly, 0.25), 0.8); g.lineWidth = 1.2; g.lineCap = "round";
  for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-36 + k * 11, 89); g.lineTo(-34 + k * 11, 97); g.stroke(); }
  g.restore();
  fillEllipse(g, 8, 80, 8.5, 4.2, shade(blue, 0.12), -0.6);
  circle(g, -26, 66, 2.6, INK); circle(g, -25.2, 65.2, 0.9, "#FFFFFF");
  fillEllipse(g, -33, 74, 4, 3, rgba(p.accent, 0.55));
  g.strokeStyle = INK; g.lineWidth = 1.1; g.beginPath(); g.arc(-37, 70, 4.2, Math.PI * 0.25, Math.PI * 0.75); g.stroke();
}

// ------------------------------------------------------------ dinosaurie
function dino(g, p) {
  const green = "#93AF8F", belly = "#D8E4D2", plate = "#E4B46F";
  // plattor
  const pts = [[-12, 44], [-4, 52], [6, 52], [16, 53], [26, 57], [35, 64], [43, 72]];
  g.fillStyle = plate;
  pts.forEach(([x, y], i) => {
    const s = 5.5 - Math.abs(i - 3) * 0.6;
    g.beginPath(); g.moveTo(x - s, y + 2); g.quadraticCurveTo(x, y - s * 2.1, x + s, y + 2); g.closePath(); g.fill();
  });
  // svans
  g.beginPath(); g.moveTo(22, 64); g.bezierCurveTo(40, 64, 50, 76, 56, 90); g.bezierCurveTo(44, 86, 34, 84, 20, 84); g.closePath();
  g.fillStyle = green; g.fill();
  // kropp
  fillEllipse(g, 4, 70, 26, 19, green);
  // hals och huvud
  g.beginPath(); g.moveTo(-16, 72); g.bezierCurveTo(-26, 60, -30, 46, -26, 36); g.lineTo(-12, 34); g.bezierCurveTo(-12, 46, -6, 56, 6, 60); g.closePath(); g.fill();
  fillEllipse(g, -21, 29, 14.5, 11.5, green, -0.15);
  // mage
  fillEllipse(g, 0, 78, 16, 9, belly);
  // ben
  for (const x of [-12, -2, 12, 22]) { fillEllipse(g, x, 88, 5.5, 9, x < 5 ? green : shade(green, 0.08)); fillEllipse(g, x, 95.5, 5.6, 2.6, shade(green, 0.18)); }
  // prickar
  for (const [x, y, r] of [[8, 62, 2.4], [16, 68, 1.8], [-4, 64, 1.6], [26, 74, 1.5]]) circle(g, x, y, r, shade(green, 0.12));
  // ansikte
  circle(g, -24, 26, 2.3, INK); circle(g, -23.2, 25.2, 0.8, "#FFFFFF");
  fillEllipse(g, -27, 33, 3.4, 2.4, rgba(p.accent, 0.55));
  g.strokeStyle = INK; g.lineWidth = 1.1; g.beginPath(); g.arc(-30, 30, 4, Math.PI * 0.25, Math.PI * 0.75); g.stroke();
}

export const ANIMALS = { nalle: bear, kanin: bunny, rav: fox, uggla: owl, val: whale, dinosaurie: dino };

/** Ritar djuret med fötterna mitt i (cx, bottom), så högt som h, med korn.
 *  pose "peek": bara huvudet (och tassar) för att titta fram bakom något. */
export function drawAnimal(ctx, kind, cx, bottom, h, p, opts = {}) {
  const { pose = "sit", flip = false, shadow = true, seed = 4 } = opts;
  const s = h / 100;
  const W = Math.ceil(140 * s), H = Math.ceil(110 * s);
  const c = createCanvas(W, H);
  const g = c.getContext("2d");
  g.translate(W / 2, 5 * s);
  g.scale(flip ? -s : s, s);
  ANIMALS[kind](g, p, pose);
  g.setTransform(1, 0, 0, 1, 0, 0);
  grainOver(g, 0, 0, W, H, 0.22, seed);
  if (shadow && pose !== "peek") {
    ctx.fillStyle = rgba(shade(p.bg, 0.5), 0.16);
    ellipse(ctx, cx, bottom - h * 0.01, h * 0.34, h * 0.045);
    ctx.fill();
  }
  ctx.drawImage(c, cx - W / 2, bottom - 100 * s - 5 * s);
  return { x: cx - W / 2, y: bottom - 105 * s, w: W, h: H };
}

/** Två tassar som håller i en kant (ritas ovanpå bokstaven). */
export function drawPaws(ctx, kind, cx, y, h, p, spread = 0.3) {
  const furs = { nalle: "#C79166", kanin: "#D9CCBC", rav: "#D9783E", uggla: "#86603F" };
  const fur = furs[kind] ?? "#C79166";
  const r = h * 0.09;
  for (const s of [-1, 1]) {
    fillEllipse(ctx, cx + s * h * spread, y, r, r * 0.8, fur);
    ctx.strokeStyle = rgba(shade(fur, 0.35), 0.8);
    ctx.lineWidth = Math.max(1, r * 0.1);
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * h * spread + k * r * 0.3, y - r * 0.1); ctx.lineTo(cx + s * h * spread + k * r * 0.3, y + r * 0.5); ctx.stroke(); }
  }
}
