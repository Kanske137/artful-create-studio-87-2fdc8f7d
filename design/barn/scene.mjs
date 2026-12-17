// Barnvänliga detaljer i samma stil som djuren: mjuka platta former, korn.
import { circle, fillEllipse, ellipse, rgba, mix, shade, tint, grainOver, rng, createCanvas } from "./lib.mjs";

export const INK = "#3B2E28";

// ------------------------------------------------------------ kullar
/** Kullar bakifrån och fram. Varje lager: { y, amp, freq, phase, color }.
 *  Returnerar en funktion som ger främsta kullens överkant vid x. */
export function hillFn(W, H, L) {
  return (x) => L.y * H - L.amp * H * (0.5 + 0.5 * Math.sin((x / W) * Math.PI * 2 * L.freq + L.phase));
}
export function hills(ctx, W, H, layers, seed = 3) {
  const tops = [];
  for (const L of layers) {
    const f = hillFn(W, H, L);
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let i = 0; i <= 240; i++) {
      const x = (i / 240) * W;
      ctx.lineTo(x, f(x));
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fillStyle = L.color;
    ctx.fill();
    tops.push(f);
  }
  grainOver(ctx, 0, 0, W, H, 0.05, seed);
  return tops;
}

export function grassTuft(ctx, x, y, s, color) {
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineWidth = s * 0.12;
  for (const [dx, h, bend] of [[-0.25, 0.8, -0.3], [0, 1, 0.1], [0.25, 0.75, 0.35]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * s, y);
    ctx.quadraticCurveTo(x + dx * s + bend * s * 0.3, y - h * s * 0.6, x + dx * s + bend * s, y - h * s);
    ctx.stroke();
  }
}

export function daisy(ctx, x, y, s, petal = "#FFFFFF", center = "#E9B949", stem = "#7E9B72") {
  ctx.strokeStyle = stem;
  ctx.lineWidth = s * 0.12;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y + s * 0.3); ctx.quadraticCurveTo(x + s * 0.15, y + s * 1.1, x, y + s * 1.7); ctx.stroke();
  fillEllipse(ctx, x + s * 0.32, y + s * 1.05, s * 0.28, s * 0.12, stem, -0.6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    fillEllipse(ctx, x + Math.cos(a) * s * 0.42, y + Math.sin(a) * s * 0.42, s * 0.36, s * 0.17, petal, a);
  }
  circle(ctx, x, y, s * 0.25, center);
}

export function tulip(ctx, x, y, s, color, stem = "#7E9B72") {
  ctx.strokeStyle = stem;
  ctx.lineWidth = s * 0.12;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y + s * 0.4); ctx.lineTo(x, y + s * 1.8); ctx.stroke();
  fillEllipse(ctx, x - s * 0.3, y + s * 1.3, s * 0.32, s * 0.12, stem, 0.7);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.42, y - s * 0.35);
  ctx.lineTo(x - s * 0.2, y - s * 0.05);
  ctx.lineTo(x, y - s * 0.45);
  ctx.lineTo(x + s * 0.2, y - s * 0.05);
  ctx.lineTo(x + s * 0.42, y - s * 0.35);
  ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.5, x, y + s * 0.5);
  ctx.quadraticCurveTo(x - s * 0.5, y + s * 0.5, x - s * 0.42, y - s * 0.35);
  ctx.fill();
}

export function mushroom(ctx, x, y, s, cap = "#D97862") {
  // y = marken
  ctx.fillStyle = "#F3E7D6";
  ctx.beginPath();
  ctx.moveTo(x - s * 0.22, y);
  ctx.quadraticCurveTo(x - s * 0.18, y - s * 0.5, x - s * 0.14, y - s * 0.7);
  ctx.lineTo(x + s * 0.14, y - s * 0.7);
  ctx.quadraticCurveTo(x + s * 0.18, y - s * 0.5, x + s * 0.22, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.62, y - s * 0.62);
  ctx.quadraticCurveTo(x - s * 0.55, y - s * 1.25, x, y - s * 1.28);
  ctx.quadraticCurveTo(x + s * 0.55, y - s * 1.25, x + s * 0.62, y - s * 0.62);
  ctx.quadraticCurveTo(x, y - s * 0.52, x - s * 0.62, y - s * 0.62);
  ctx.fill();
  for (const [dx, dy, r] of [[-0.3, -0.85, 0.09], [0.05, -1.08, 0.11], [0.33, -0.8, 0.08], [-0.05, -0.75, 0.06]]) circle(ctx, x + dx * s, y + dy * s, r * s, "#FFF8EE");
}

// ------------------------------------------------------------ himmel
export function cloud(ctx, x, y, s, color = "#FFFFFF", face = false) {
  for (const [dx, dy, r] of [[-0.9, 0.15, 0.55], [-0.3, -0.25, 0.75], [0.45, -0.05, 0.62], [1.0, 0.2, 0.45]]) circle(ctx, x + dx * s, y + dy * s, r * s, color);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 0.9 * s, y + 0.1 * s);
  ctx.lineTo(x + 1.0 * s, y + 0.1 * s);
  ctx.lineTo(x + 1.0 * s, y + 0.62 * s);
  ctx.arcTo(x + 1.0 * s, y + 0.65 * s, x + 0.9 * s, y + 0.65 * s, 0.05 * s);
  ctx.lineTo(x - 0.8 * s, y + 0.65 * s);
  ctx.arcTo(x - 0.9 * s, y + 0.65 * s, x - 0.9 * s, y + 0.55 * s, 0.1 * s);
  ctx.closePath();
  ctx.fill();
  if (face) {
    ctx.strokeStyle = rgba(INK, 0.7);
    ctx.lineWidth = s * 0.06;
    ctx.lineCap = "round";
    for (const ex of [-0.28, 0.28]) { ctx.beginPath(); ctx.arc(x + ex * s, y + 0.15 * s, s * 0.09, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
    fillEllipse(ctx, x - 0.5 * s, y + 0.34 * s, s * 0.12, s * 0.08, "rgba(233,150,140,0.45)");
    fillEllipse(ctx, x + 0.5 * s, y + 0.34 * s, s * 0.12, s * 0.08, "rgba(233,150,140,0.45)");
    ctx.beginPath(); ctx.arc(x, y + 0.3 * s, s * 0.1, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  }
}

export function sun(ctx, x, y, r, color = "#EBC26B", face = true) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineWidth = r * 0.2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r1 = r * 1.3, r2 = r * (i % 2 ? 1.55 : 1.7);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
    ctx.stroke();
  }
  circle(ctx, x, y, r, color);
  if (face) {
    ctx.strokeStyle = rgba(INK, 0.75);
    ctx.lineWidth = r * 0.08;
    for (const ex of [-0.33, 0.33]) { ctx.beginPath(); ctx.arc(x + ex * r, y - r * 0.02, r * 0.13, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
    fillEllipse(ctx, x - r * 0.55, y + r * 0.22, r * 0.16, r * 0.11, "rgba(222,120,100,0.45)");
    fillEllipse(ctx, x + r * 0.55, y + r * 0.22, r * 0.16, r * 0.11, "rgba(222,120,100,0.45)");
    ctx.beginPath(); ctx.arc(x, y + r * 0.12, r * 0.18, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  }
  ctx.restore();
}

export function moon(ctx, x, y, r, color = "#F1DFA6") {
  const c = createCanvas(Math.ceil(r * 2.4), Math.ceil(r * 2.4));
  const g = c.getContext("2d");
  circle(g, r * 1.2, r * 1.2, r, color);
  g.globalCompositeOperation = "destination-out";
  circle(g, r * 1.62, r * 0.95, r * 0.86, "#000");
  ctx.drawImage(c, x - r * 1.2, y - r * 1.2);
}

/** Boho-regnbåge: halvbågar med rundade ändar, (cx, base) = mitten av foten. */
export function rainbow(ctx, cx, base, r, colors, band) {
  ctx.save();
  ctx.lineCap = "butt";
  colors.forEach((c, i) => {
    const rr = r - i * band;
    ctx.strokeStyle = c;
    ctx.lineWidth = band * 0.92;
    ctx.beginPath();
    ctx.arc(cx, base, rr - band / 2, Math.PI, 0);
    ctx.stroke();
  });
  ctx.restore();
}

export function star(ctx, x, y, r, color, points = 5, rot = 0) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineJoin = "round";
  ctx.lineWidth = r * 0.35;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / points;
    const rr = i % 2 ? r * 0.45 : r * 0.82;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function sparkle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

export function heart(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 0.9, y - s * 0.25, x - s * 0.45, y - s * 0.85, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.45, y - s * 0.85, x + s * 0.9, y - s * 0.25, x, y + s * 0.35);
  ctx.fill();
}

// ------------------------------------------------------------ småkryp och fåglar
export function butterfly(ctx, x, y, s, color, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  fillEllipse(ctx, -s * 0.42, -s * 0.28, s * 0.42, s * 0.32, color, -0.5);
  fillEllipse(ctx, s * 0.42, -s * 0.28, s * 0.42, s * 0.32, color, 0.5);
  fillEllipse(ctx, -s * 0.3, s * 0.22, s * 0.28, s * 0.22, tint(color, 0.3), 0.5);
  fillEllipse(ctx, s * 0.3, s * 0.22, s * 0.28, s * 0.22, tint(color, 0.3), -0.5);
  circle(ctx, -s * 0.45, -s * 0.3, s * 0.1, tint(color, 0.55));
  circle(ctx, s * 0.45, -s * 0.3, s * 0.1, tint(color, 0.55));
  fillEllipse(ctx, 0, 0, s * 0.08, s * 0.38, INK);
  ctx.strokeStyle = INK;
  ctx.lineWidth = s * 0.04;
  ctx.lineCap = "round";
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -s * 0.32); ctx.quadraticCurveTo(k * s * 0.1, -s * 0.6, k * s * 0.22, -s * 0.66); ctx.stroke(); circle(ctx, k * s * 0.22, -s * 0.66, s * 0.04, INK); }
  ctx.restore();
}

export function bee(ctx, x, y, s, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  fillEllipse(ctx, -s * 0.12, -s * 0.42, s * 0.28, s * 0.2, "rgba(255,255,255,0.85)", -0.5);
  fillEllipse(ctx, s * 0.14, -s * 0.44, s * 0.26, s * 0.18, "rgba(255,255,255,0.85)", 0.4);
  const c = createCanvas(Math.ceil(s * 1.2), Math.ceil(s * 0.9));
  const g = c.getContext("2d");
  fillEllipse(g, s * 0.6, s * 0.45, s * 0.5, s * 0.36, "#EBC157");
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = INK;
  for (const bx of [0.42, 0.66]) g.fillRect(bx * s, 0, s * 0.1, s * 0.9);
  ctx.drawImage(c, -s * 0.6, -s * 0.45);
  circle(ctx, s * 0.32, -s * 0.06, s * 0.05, INK);
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.moveTo(-s * 0.52, -s * 0.04); ctx.lineTo(-s * 0.66, 0); ctx.lineTo(-s * 0.52, s * 0.06); ctx.fill();
  ctx.restore();
}

export function ladybug(ctx, x, y, s) {
  circle(ctx, x + s * 0.42, y, s * 0.22, INK);
  circle(ctx, x, y, s * 0.42, "#D4574A");
  ctx.strokeStyle = INK;
  ctx.lineWidth = s * 0.05;
  ctx.beginPath(); ctx.moveTo(x + s * 0.38, y); ctx.lineTo(x - s * 0.42, y); ctx.stroke();
  for (const [dx, dy] of [[0.1, -0.2], [-0.18, -0.16], [0.1, 0.2], [-0.18, 0.18]]) circle(ctx, x + dx * s, y + dy * s, s * 0.08, INK);
}

export function bird(ctx, x, y, s, color, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = shade(color, 0.08);
  ctx.beginPath(); ctx.moveTo(-s * 0.45, -s * 0.05); ctx.lineTo(-s * 0.85, -s * 0.3); ctx.lineTo(-s * 0.8, s * 0.12); ctx.closePath(); ctx.fill();
  fillEllipse(ctx, 0, 0, s * 0.5, s * 0.42, color);
  fillEllipse(ctx, -s * 0.05, s * 0.05, s * 0.28, s * 0.18, shade(color, 0.12), -0.35);
  fillEllipse(ctx, s * 0.12, s * 0.18, s * 0.26, s * 0.16, tint(color, 0.45));
  ctx.fillStyle = "#E9A94C";
  ctx.beginPath(); ctx.moveTo(s * 0.46, -s * 0.06); ctx.lineTo(s * 0.7, 0); ctx.lineTo(s * 0.46, s * 0.08); ctx.closePath(); ctx.fill();
  circle(ctx, s * 0.24, -s * 0.12, s * 0.06, INK);
  fillEllipse(ctx, s * 0.22, s * 0.04, s * 0.07, s * 0.05, "rgba(230,130,120,0.5)");
  ctx.restore();
}

/** Fågel på flykt, två bågar. */
export function flyingBird(ctx, x, y, s, color = INK) {
  ctx.strokeStyle = color;
  ctx.lineWidth = s * 0.12;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - s, y);
  ctx.quadraticCurveTo(x - s * 0.5, y - s * 0.55, x, y);
  ctx.quadraticCurveTo(x + s * 0.5, y - s * 0.55, x + s, y);
  ctx.stroke();
}

// ------------------------------------------------------------ fest
/** Vimpelgirlang mellan två punkter med häng. fills: färger; letters: valfri text per vimpel. */
export function bunting(ctx, x0, y0, x1, y1, sag, n, colors, opts = {}) {
  const { letters = null, font = "Fredoka", ink = "#FFFFFF", flagH = 0.09, string = rgba(INK, 0.5), patterns = true } = opts;
  const P = (t) => {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag;
    return { x: (1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1, y: (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1 };
  };
  ctx.strokeStyle = string;
  ctx.lineWidth = Math.max(1.5, Math.abs(x1 - x0) * 0.0025);
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) { const p = P(i / 60); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
  ctx.stroke();
  const len = Math.hypot(x1 - x0, y1 - y0);
  const fw = (len / n) * 0.78, fh = len * flagH;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const a = P(t - 0.39 / n), b = P(t + 0.39 / n), m = P(t);
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(ang);
    const c = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(-fw / 2, 0);
    ctx.lineTo(fw / 2, 0);
    ctx.lineTo(fw * 0.04, fh);
    ctx.quadraticCurveTo(0, fh * 1.04, -fw * 0.04, fh);
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
    if (patterns) {
      ctx.save();
      ctx.clip();
      if (i % 3 === 1) {
        for (let yy = fh * 0.12; yy < fh; yy += fh * 0.2) for (let xx = -fw / 2 + ((yy / (fh * 0.2)) % 2) * fw * 0.1; xx < fw / 2; xx += fw * 0.2) circle(ctx, xx, yy, fw * 0.035, rgba("#FFFFFF", 0.55));
      } else if (i % 3 === 2) {
        ctx.strokeStyle = rgba("#FFFFFF", 0.4);
        ctx.lineWidth = fw * 0.06;
        for (let k = -fw; k < fw * 2; k += fw * 0.2) { ctx.beginPath(); ctx.moveTo(-fw / 2 + k, 0); ctx.lineTo(-fw / 2 + k - fh, fh); ctx.stroke(); }
      }
      ctx.restore();
    }
    if (letters && letters[i]) {
      ctx.fillStyle = ink;
      ctx.font = `600 ${fh * 0.5}px "${font}"`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(letters[i], 0, fh * 0.36);
    }
    ctx.restore();
  }
}

export function balloon(ctx, x, y, s, color, tx, ty) {
  // snöre till (tx, ty)
  ctx.strokeStyle = rgba(INK, 0.45);
  ctx.lineWidth = Math.max(1.2, s * 0.025);
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.62);
  ctx.bezierCurveTo(x + s * 0.2, y + s * 1.2, tx - s * 0.2, ty - s * 0.6, tx, ty);
  ctx.stroke();
  fillEllipse(ctx, x, y, s * 0.46, s * 0.56, color);
  fillEllipse(ctx, x - s * 0.16, y - s * 0.2, s * 0.09, s * 0.16, rgba("#FFFFFF", 0.5), 0.5);
  ctx.fillStyle = shade(color, 0.1);
  ctx.beginPath(); ctx.moveTo(x - s * 0.07, y + s * 0.62); ctx.lineTo(x + s * 0.07, y + s * 0.62); ctx.lineTo(x, y + s * 0.54); ctx.closePath(); ctx.fill();
}

/** Strödda prickar, stjärnor och små hjärtan i fria ytor. avoid: [{x,y,w,h}]. */
export function confetti(ctx, W, H, area, colors, n, seed = 9, avoid = [], kinds = ["dot", "sparkle", "star"]) {
  const r = rng(seed);
  let placed = 0, tries = 0;
  const pts = [];
  while (placed < n && tries < n * 40) {
    tries++;
    const x = area.x + r() * area.w, y = area.y + r() * area.h;
    if (avoid.some((a) => x > a.x && x < a.x + a.w && y > a.y && y < a.y + a.h)) continue;
    if (pts.some((p) => Math.hypot(p.x - x, p.y - y) < W * 0.05)) continue;
    pts.push({ x, y });
    const c = colors[placed % colors.length];
    const k = kinds[Math.floor(r() * kinds.length)];
    const s = W * (0.008 + r() * 0.01);
    if (k === "dot") circle(ctx, x, y, s * 0.6, c);
    else if (k === "sparkle") sparkle(ctx, x, y, s * 1.4, c);
    else if (k === "star") star(ctx, x, y, s * 1.2, c, 5, r() * 0.6);
    else if (k === "heart") heart(ctx, x, y, s * 1.4, c);
    placed++;
  }
}

// ------------------------------------------------------------ hav
export function waves(ctx, W, H, layers) {
  for (const L of layers) {
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let i = 0; i <= 240; i++) {
      const x = (i / 240) * W;
      ctx.lineTo(x, L.y * H + Math.sin((x / W) * Math.PI * 2 * L.freq + L.phase) * L.amp * H);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fillStyle = L.color;
    ctx.fill();
  }
}

export function fish(ctx, x, y, s, color, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = shade(color, 0.06);
  ctx.beginPath(); ctx.moveTo(-s * 0.4, 0); ctx.lineTo(-s * 0.8, -s * 0.3); ctx.quadraticCurveTo(-s * 0.7, 0, -s * 0.8, s * 0.3); ctx.closePath(); ctx.fill();
  fillEllipse(ctx, 0, 0, s * 0.5, s * 0.32, color);
  ctx.strokeStyle = rgba("#FFFFFF", 0.5);
  ctx.lineWidth = s * 0.05;
  for (const k of [-0.1, 0.08]) { ctx.beginPath(); ctx.arc(k * s, 0, s * 0.25, -0.9, 0.9); ctx.stroke(); }
  circle(ctx, s * 0.27, -s * 0.06, s * 0.06, INK);
  ctx.restore();
}

export function bubble(ctx, x, y, r, color = "rgba(255,255,255,0.8)") {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, r * 0.18);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.6, Math.PI * 1.1, Math.PI * 1.5); ctx.stroke();
}

export function seaweed(ctx, x, y, h, color) {
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineWidth = h * 0.09;
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 1; i <= 6; i++) ctx.quadraticCurveTo(x + (i % 2 ? 1 : -1) * h * 0.14, y - (i - 0.5) * h / 6, x, y - (i * h) / 6);
  ctx.stroke();
}

// ------------------------------------------------------------ urtid
export function fern(ctx, x, y, h, color, lean = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  ctx.strokeStyle = color;
  ctx.lineWidth = h * 0.035;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(h * 0.08, -h * 0.5, 0, -h); ctx.stroke();
  for (let i = 1; i < 10; i++) {
    const t = i / 10;
    const py = -h * t, px = h * 0.08 * Math.sin(t * Math.PI) * 0.9;
    const L = h * 0.26 * (1 - t * 0.7);
    for (const k of [-1, 1]) fillEllipse(ctx, px + k * L * 0.5, py + L * 0.12, L * 0.55, L * 0.17, color, k * -0.5);
  }
  ctx.restore();
}

export function volcano(ctx, x, base, w, h, color, smoke = "#FFFFFF") {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, base);
  ctx.lineTo(x - w * 0.12, base - h);
  ctx.quadraticCurveTo(x, base - h * 1.04, x + w * 0.12, base - h);
  ctx.lineTo(x + w / 2, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#E58C63";
  ctx.beginPath();
  ctx.moveTo(x - w * 0.12, base - h);
  ctx.quadraticCurveTo(x - w * 0.06, base - h * 0.82, x - w * 0.02, base - h * 0.88);
  ctx.quadraticCurveTo(x + w * 0.04, base - h * 0.72, x + w * 0.07, base - h * 0.86);
  ctx.lineTo(x + w * 0.12, base - h);
  ctx.closePath();
  ctx.fill();
  cloud(ctx, x + w * 0.02, base - h * 1.12, w * 0.09, smoke);
  cloud(ctx, x + w * 0.12, base - h * 1.38, w * 0.065, smoke);
}

export function footprint(ctx, x, y, s, color, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  fillEllipse(ctx, 0, 0, s * 0.32, s * 0.38, color);
  for (const [dx, dy] of [[-0.3, -0.5], [0, -0.62], [0.3, -0.5]]) fillEllipse(ctx, dx * s, dy * s, s * 0.11, s * 0.17, color, dx);
  ctx.restore();
}

export function egg(ctx, x, y, s, color, spot) {
  fillEllipse(ctx, x, y, s * 0.32, s * 0.42, color);
  for (const [dx, dy, r] of [[-0.1, -0.15, 0.06], [0.12, 0.02, 0.05], [-0.05, 0.18, 0.045]]) circle(ctx, x + dx * s, y + dy * s, r * s, spot);
}
