// Fiskar ritade i kod (akvarell + tusch) för Fångsttavla. Utforskning.
// Fisken ritas i sidovy med nosen åt vänster: kropp, fenor, mönster, öga.
import { rng, mix, rgba, shade } from "@/lib/kids/colors";
import { grainPattern } from "./grain";
import { V, makeStyle, ink, wash, type P } from "./flowers";

const add = (a, b) => V(a.x + b.x, a.y + b.y);

function cubicPts(p0, p1, p2, p3, n = 24) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push(V(
      u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    ));
  }
  return out;
}
/** Mjuk kurva genom punkterna (Catmull-Rom). */
function spline(pts, n = 10) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push(V(
        0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      ));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function pathOf(ctx, pts, closed = true) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  if (closed) ctx.closePath();
}

/**
 * Artparametrar i andelar av längden L (nos x=0 → stjärtspets x=1).
 * top/bottom: kroppens höjd över/under mittlinjen vid max, xMax = var den är störst.
 * ped: stjärtspolens höjd, xPed: var stjärtfenan börjar.
 */
export const FISH = {
  gadda: {
    name: "Gädda", latin: "Esox lucius",
    top: 0.075, bottom: 0.072, xMax: 0.42, ped: 0.06, xPed: 0.84, snout: 0.045, headLen: 0.24,
    nose: [0, 0.004],
    topK: [[0.05, -0.016], [0.13, -0.034], [0.3, -0.058], [0.52, -0.07], [0.7, -0.062], [0.84, -0.03]],
    botK: [[0.02, 0.016], [0.08, 0.034], [0.2, 0.058], [0.45, 0.07], [0.7, 0.058], [0.84, 0.03]],
    eye: { x: 0.11, y: -0.025, r: 0.018, iris: "#E3C15A" },
    back: "#4A5636", flank: "#7D8A4E", belly: "#ECE5C6", fin: "#B8834C",
    tail: { h: 0.11, fork: 0.05, round: 0.6 },
    dorsal: [{ x0: 0.66, x1: 0.8, h: 0.075, soft: true }],
    anal: { x0: 0.68, x1: 0.8, h: 0.065 },
    pectoral: { x: 0.25, len: 0.09 }, pelvic: { x: 0.5, len: 0.07 },
    pattern: "pikeSpots", jaw: "duck",
  },
  abborre: {
    name: "Abborre", latin: "Perca fluviatilis",
    top: 0.16, bottom: 0.12, xMax: 0.38, ped: 0.085, xPed: 0.82, snout: 0.05, headLen: 0.27,
    nose: [0, 0.012],
    topK: [[0.04, -0.03], [0.12, -0.085], [0.25, -0.145], [0.4, -0.16], [0.6, -0.125], [0.76, -0.06], [0.82, -0.042]],
    botK: [[0.03, 0.04], [0.1, 0.075], [0.25, 0.11], [0.45, 0.125], [0.64, 0.1], [0.76, 0.055], [0.82, 0.042]],
    eye: { x: 0.1, y: -0.035, r: 0.028, iris: "#E8B53A" },
    back: "#3F5233", flank: "#A2A75C", belly: "#EEE8CF", fin: "#D9562E",
    tail: { h: 0.13, fork: 0.06, round: 0.3 },
    dorsal: [{ x0: 0.3, x1: 0.56, h: 0.13, spiny: true, spot: true }, { x0: 0.58, x1: 0.74, h: 0.1, soft: true }],
    anal: { x0: 0.64, x1: 0.74, h: 0.08, red: true },
    pectoral: { x: 0.28, len: 0.1 }, pelvic: { x: 0.32, len: 0.1, red: true },
    pattern: "bars", jaw: "normal",
  },
  oring: {
    name: "Öring", latin: "Salmo trutta",
    top: 0.1, bottom: 0.1, xMax: 0.42, ped: 0.07, xPed: 0.84, snout: 0.06, headLen: 0.22,
    nose: [0, 0.006],
    topK: [[0.03, -0.025], [0.1, -0.06], [0.24, -0.092], [0.42, -0.104], [0.64, -0.086], [0.78, -0.05], [0.84, -0.036]],
    botK: [[0.03, 0.03], [0.1, 0.06], [0.24, 0.088], [0.46, 0.1], [0.68, 0.075], [0.8, 0.045], [0.84, 0.036]],
    eye: { x: 0.09, y: -0.025, r: 0.02, iris: "#D9B45A" },
    back: "#5A4E33", flank: "#BFA060", belly: "#F0E4C2", fin: "#9B8657",
    tail: { h: 0.12, fork: 0.025, round: 0.2 },
    dorsal: [{ x0: 0.4, x1: 0.55, h: 0.11, soft: true }, { x0: 0.74, x1: 0.79, h: 0.035, adipose: true }],
    anal: { x0: 0.7, x1: 0.79, h: 0.08 },
    pectoral: { x: 0.23, len: 0.1 }, pelvic: { x: 0.52, len: 0.08 },
    pattern: "trout", jaw: "normal",
  },
  lax: {
    name: "Lax", latin: "Salmo salar",
    top: 0.09, bottom: 0.09, xMax: 0.42, ped: 0.05, xPed: 0.86, snout: 0.055, headLen: 0.2,
    nose: [0, 0.004],
    topK: [[0.03, -0.022], [0.1, -0.055], [0.24, -0.085], [0.42, -0.094], [0.64, -0.078], [0.79, -0.04], [0.86, -0.026]],
    botK: [[0.03, 0.026], [0.1, 0.052], [0.24, 0.078], [0.46, 0.088], [0.68, 0.064], [0.81, 0.032], [0.86, 0.026]],
    eye: { x: 0.085, y: -0.022, r: 0.017, iris: "#D8D2B8" },
    back: "#4A5D6E", flank: "#C3CDD3", belly: "#F2F3EF", fin: "#6E7A84",
    tail: { h: 0.13, fork: 0.07, round: 0.1 },
    dorsal: [{ x0: 0.4, x1: 0.54, h: 0.1, soft: true }, { x0: 0.75, x1: 0.8, h: 0.03, adipose: true }],
    anal: { x0: 0.71, x1: 0.8, h: 0.07 },
    pectoral: { x: 0.22, len: 0.1 }, pelvic: { x: 0.53, len: 0.08 },
    pattern: "salmon", jaw: "normal",
  },
  gos: {
    name: "Gös", latin: "Sander lucioperca",
    top: 0.095, bottom: 0.085, xMax: 0.38, ped: 0.065, xPed: 0.84, snout: 0.05, headLen: 0.25,
    nose: [0, 0.008],
    topK: [[0.04, -0.022], [0.11, -0.05], [0.24, -0.082], [0.4, -0.096], [0.62, -0.08], [0.78, -0.045], [0.84, -0.033]],
    botK: [[0.03, 0.03], [0.1, 0.05], [0.24, 0.075], [0.44, 0.087], [0.66, 0.07], [0.8, 0.04], [0.84, 0.033]],
    eye: { x: 0.1, y: -0.028, r: 0.026, iris: "#E6E2B8" },
    back: "#58655A", flank: "#AAB4A4", belly: "#EEF0E8", fin: "#8F9A88",
    tail: { h: 0.12, fork: 0.07, round: 0.25 },
    dorsal: [{ x0: 0.32, x1: 0.54, h: 0.11, spiny: true, spotRows: true }, { x0: 0.56, x1: 0.78, h: 0.085, soft: true, spotRows: true }],
    anal: { x0: 0.66, x1: 0.78, h: 0.07 },
    pectoral: { x: 0.27, len: 0.09 }, pelvic: { x: 0.31, len: 0.09 },
    pattern: "faintBars", jaw: "normal",
  },
};

/** Kroppens kontur och hjälpfunktioner för över-/underkant vid x (lokalt, L=1). */
function bodyShape(f) {
  const nose = V(f.nose[0], f.nose[1]);
  const topPts = spline([nose, ...f.topK.map(([x, y]) => V(x, y))], 10);
  const botPts = spline([nose, ...f.botK.map(([x, y]) => V(x, y))], 10);
  const yAt = (pts, x) => {
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].x >= x) {
        const a = pts[i - 1], b = pts[i];
        const t = (x - a.x) / (b.x - a.x || 1);
        return a.y + (b.y - a.y) * t;
      }
    }
    return pts[pts.length - 1].y;
  };
  return { topPts, botPts, topAt: (x) => yAt(topPts, x), botAt: (x) => yAt(botPts, x) };
}

/** Ritar en fisk. o: { x, y (nosens mitt), L (längd i px), id, st, seed, flip } */
export function drawFish(ctx, o) {
  const f = FISH[o.id];
  const st = o.st;
  const L = o.L;
  const s = o.flip ? -1 : 1;
  const seed = o.seed ?? 7;
  const r = rng(seed);
  const T = (p) => V(o.x + s * p.x * L, o.y + p.y * L);
  const TP = (pts) => pts.map(T);
  const body = bodyShape(f);
  const col = (c) => (st.mode === "vintage" ? mix(mix(c, "#A89070", 0.3), "#F2E6CC", 0.06) : c);

  // ---------- fenor bakom kroppen (stjärt, rygg, anal, buk)
  const finShape = (x0: number, x1: number, h: number, up: boolean, o2: { adipose?: boolean; spiny?: boolean } = {}) => {
    const yb0 = up ? body.topAt(x0) : body.botAt(x0);
    const yb1 = up ? body.topAt(x1) : body.botAt(x1);
    const dir = up ? -1 : 1;
    // Profil: stiger snabbt i framkant, högst efter en fjärdedel, sluttar bakåt
    const prof = o2.adipose ? [0, 0.8, 1, 0.6, 0] : o2.spiny ? [0, 0.82, 1, 0.97, 0.88, 0.7, 0.48, 0.24, 0.06] : [0, 0.92, 1, 0.84, 0.6, 0.32, 0.1];
    const ctrl = prof.map((k, i) => {
      const t = i / (prof.length - 1);
      const x = x0 + (x1 - x0) * t + (o2.adipose ? 0 : h * 0.45 * t * t);
      const base = yb0 + (yb1 - yb0) * Math.min(1, t);
      return V(x, base + dir * h * k);
    });
    let edge = spline(ctrl, 6);
    if (o2.spiny) {
      // Taggad kant: hinnan buktar in mellan taggarna
      edge = edge.map((p, i) => (i % 6 === 3 ? V(p.x, p.y - dir * h * 0.12) : p));
    }
    return [V(x0, yb0 + dir * -0.006), ...edge, V(x1 + (o2.adipose ? 0 : h * 0.45), yb1 + dir * -0.006)];
  };
  const paintFin = (pts: P[], color: string, seedF: number, rays = true, o2: { spiny?: boolean; spot?: string; spotRows?: number; h?: number } = {}) => {
    const w = TP(pts);
    wash(ctx, w, col(color), st, seedF, { edge: 3, alpha: 0.28, base: w[0], baseR: L * 0.08, baseAlpha: 0.25 });
    if (rays) {
      const base0 = pts[0], base1 = pts[pts.length - 1];
      const tips = pts.slice(1, -1);
      const step = o2.spiny ? 6 : 3;
      tips.forEach((tp, i) => {
        if (i % step) return;
        const t = i / Math.max(1, tips.length - 1);
        const bp = V(base0.x + (base1.x - base0.x) * t, base0.y + (base1.y - base0.y) * t);
        const k = o2.spiny ? 1.06 : 0.94;
        ink(ctx, TP([bp, V(bp.x + (tp.x - bp.x) * k, bp.y + (tp.y - bp.y) * k)]), st, seedF + i, { w: o2.spiny ? 0.8 : 0.45, alpha: o2.spiny ? 0.85 : 0.65 });
      });
    }
    if (o2.spot && st.mode !== "line") {
      // Abborrens svarta fläck längst bak på första ryggfenan
      const sp = pts[pts.length - 3];
      const c = T(V(sp.x - 0.01, sp.y + 0.03));
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = rgba("#1E2218", 0.75);
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, L * 0.018, L * 0.024, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (o2.spotRows && st.mode !== "line") {
      for (let k = 0; k < 14; k++) {
        const t = ((k % 7) + 0.5) / 7;
        const row = k < 7 ? 0.32 : 0.6;
        const bpx = pts[0].x + (pts[pts.length - 1].x - pts[0].x) * t;
        const by = body.topAt(bpx);
        const prof = Math.sin(Math.min(1, t * 1.3 + 0.1) * Math.PI * 0.8);
        const c = T(V(bpx + 0.003, by - (o2.h ?? 0.1) * row * prof));
        ctx.fillStyle = rgba(col("#2C3328"), 0.5);
        ctx.beginPath();
        ctx.arc(c.x, c.y, L * 0.004, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ink(ctx, w, st, seedF + 50, { closed: true, w: 0.8 });
  };

  // Stjärtfena
  const tl = f.tail;
  const xp = f.xPed;
  const tailPts = [
    V(xp - 0.01, -f.ped / 2),
    ...cubicPts(V(xp, -f.ped / 2), V(xp + 0.05, -f.ped / 2 - tl.h * 0.4), V(1 - 0.03, -tl.h * 1.05), V(1, -tl.h), 8).slice(1),
    ...cubicPts(V(1, -tl.h), V(1 - tl.fork * (1 - tl.round), -tl.h * 0.5), V(1 - tl.fork, -tl.h * 0.1), V(1 - tl.fork, 0), 6).slice(1),
    ...cubicPts(V(1 - tl.fork, 0), V(1 - tl.fork, tl.h * 0.1), V(1 - tl.fork * (1 - tl.round), tl.h * 0.5), V(1, tl.h), 6).slice(1),
    ...cubicPts(V(1, tl.h), V(1 - 0.03, tl.h * 1.05), V(xp + 0.05, f.ped / 2 + tl.h * 0.4), V(xp, f.ped / 2), 8).slice(1),
    V(xp - 0.01, f.ped / 2),
  ];
  const tailW = TP(tailPts);
  wash(ctx, tailW, col(f.fin), st, seed + 3, { edge: 4, alpha: 0.28, base: T(V(xp, 0)), baseR: L * 0.12, baseAlpha: 0.3 });
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const tip = V(1 - tl.fork * (1 - Math.abs(t - 0.5) * 2) - 0.01, -tl.h * 0.95 + t * tl.h * 1.9);
    ink(ctx, TP([V(xp + 0.01, (t - 0.5) * f.ped * 0.8), tip]), st, seed + 60 + i, { w: 0.45, alpha: 0.65 });
  }
  ink(ctx, tailW, st, seed + 4, { closed: true, w: 0.85 });

  // Rygg- och analfenor (bakom kroppen)
  f.dorsal.forEach((d, i) => paintFin(finShape(d.x0, d.x1, d.h, true, d), d.adipose ? f.flank : f.fin, seed + 10 + i, !d.adipose, d));
  const an = f.anal;
  paintFin(finShape(an.x0, an.x1, an.h, false), an.red ? "#D9562E" : f.fin, seed + 20);

  // ---------- kroppen
  const outline = [...body.topPts, ...body.botPts.slice().reverse()];
  const bodyW = TP(outline);
  ctx.save();
  pathOf(ctx, bodyW);
  ctx.fillStyle = st.paper;
  ctx.fill();
  if (st.mode !== "line") {
    ctx.clip();
    // Rygg mörk → sida → buk ljus
    const yTop = o.y - f.top * L * 1.05, yBot = o.y + f.bottom * L * 1.05;
    const g = ctx.createLinearGradient(0, yTop, 0, yBot);
    g.addColorStop(0, rgba(col(f.back), 0.95));
    g.addColorStop(0.38, rgba(col(f.flank), 0.85));
    g.addColorStop(0.72, rgba(col(f.belly), 0.8));
    g.addColorStop(1, rgba(col(f.belly), 0.7));
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = g;
    ctx.fillRect(o.x - L * 1.1, yTop, L * 2.2, yBot - yTop);
    // Mönster
    pattern(ctx, f, T, L, st, seed, body, col);
    // Fjäll: små bågar
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = shade(col(f.flank), 0.4);
    ctx.lineWidth = 0.6 * st.scale;
    const sc = f.pattern === "pikeSpots" ? 0.011 : 0.016;
    for (let x = f.headLen; x < f.xPed - 0.02; x += sc) {
      for (let y = body.topAt(x) + sc; y < body.botAt(x) - sc * 0.5; y += sc * 0.9) {
        const c = T(V(x + ((Math.round(y / (sc * 0.9)) % 2) * sc) / 2, y));
        ctx.beginPath();
        ctx.arc(c.x, c.y, sc * L * 0.55, s > 0 ? -1.2 : Math.PI - 1.9, s > 0 ? 1.2 : Math.PI + 1.9);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    // Pigmentkorn och mörk kant
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = grainPattern(ctx, 9, st.scale);
    ctx.fillRect(o.x - L * 1.1, yTop, L * 2.2, yBot - yTop);
    ctx.globalAlpha = 1;
    pathOf(ctx, bodyW);
    ctx.lineWidth = 6 * st.scale;
    ctx.strokeStyle = rgba(shade(col(f.back), 0.2), 0.3);
    ctx.stroke();
  }
  ctx.restore();
  ink(ctx, bodyW, st, seed + 30, { closed: true, w: 1.05 });

  // Sidolinje
  const ll = [];
  for (let i = 0; i <= 20; i++) {
    const x = f.headLen + (i / 20) * (f.xPed - f.headLen);
    const yt = body.topAt(x), yb = body.botAt(x);
    ll.push(V(x, yt + (yb - yt) * 0.36));
  }
  ink(ctx, TP(ll), st, seed + 31, { w: 0.5, alpha: 0.55 });

  // Gällock
  const gx = f.headLen;
  const gill = cubicPts(V(gx - 0.02, body.topAt(gx - 0.02) + 0.012), V(gx + 0.015, -f.top * 0.2), V(gx + 0.015, f.bottom * 0.3), V(gx - 0.025, body.botAt(gx - 0.025) - 0.01), 14);
  ink(ctx, TP(gill), st, seed + 32, { w: 0.85 });
  // Mun
  const mouth = f.jaw === "duck"
    ? [V(0.002, 0.004), V(0.06, 0.012), V(0.12, 0.01)]
    : [V(0.004, 0.006), V(0.045, 0.012), V(0.07, 0.006)];
  ink(ctx, TP(mouth), st, seed + 33, { w: 0.8 });

  // Bröst- och bukfena (framför kroppen)
  const fin2 = (x, len, below, red, sd) => {
    const by = below ? body.botAt(x) - 0.01 : (body.topAt(x) + body.botAt(x)) * 0.5 + 0.01;
    const base = V(x, by);
    const pts = [base, V(x + len * 0.5, by + (below ? len * 0.35 : len * 0.12)), V(x + len, by + (below ? len * 0.5 : len * 0.3)), V(x + len * 0.85, by + (below ? len * 0.2 : len * 0.42)), V(x + len * 0.2, by + len * 0.12)];
    const w = TP(cubicPts(pts[0], pts[1], pts[2], pts[2], 6).concat(cubicPts(pts[2], pts[3], pts[4], pts[0], 6)));
    wash(ctx, w, col(red ? "#D9562E" : f.fin), st, sd, { edge: 3, alpha: 0.3, base: T(base), baseR: L * 0.05 });
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      ink(ctx, TP([base, V(x + len * (0.7 + t * 0.25), by + (below ? len * (0.5 - t * 0.25) : len * (0.3 + t * 0.1)))]), st, sd + i, { w: 0.4, alpha: 0.6 });
    }
    ink(ctx, w, st, sd + 9, { closed: true, w: 0.75 });
  };
  fin2(f.pelvic.x, f.pelvic.len, true, f.pelvic.red, seed + 40);
  fin2(f.pectoral.x, f.pectoral.len, false, false, seed + 41);

  // Öga
  const e = T(V(f.eye.x, f.eye.y));
  const er = f.eye.r * L;
  ctx.save();
  ctx.fillStyle = st.mode === "line" ? st.paper : col(f.eye.iris);
  ctx.beginPath();
  ctx.arc(e.x, e.y, er, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = st.mode === "line" && st.lineColor ? st.lineColor : "#1C1A17";
  ctx.beginPath();
  ctx.arc(e.x + s * er * 0.1, e.y, er * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.arc(e.x - s * er * 0.15, e.y - er * 0.25, er * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const eyeRing = [];
  for (let i = 0; i < 24; i++) eyeRing.push(V(e.x + Math.cos((i / 24) * Math.PI * 2) * er, e.y + Math.sin((i / 24) * Math.PI * 2) * er));
  ink(ctx, eyeRing, st, seed + 50, { closed: true, w: 0.7 });
}

function pattern(ctx, f, T, L, st, seed, body, col) {
  const r = rng(seed + 100);
  const S = st.scale;
  if (f.pattern === "pikeSpots") {
    // Ljusa, bönformade fläckar i rader
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    for (let row = 0; row < 5; row++) {
      for (let x = f.headLen + 0.02 + (row % 2) * 0.018; x < f.xPed - 0.03; x += 0.036) {
        const yt = body.topAt(x), yb = body.botAt(x);
        const y = yt + (yb - yt) * (0.14 + row * 0.13) + (r() - 0.5) * 0.006;
        const c = T(V(x, y));
        ctx.fillStyle = rgba(col("#E4DDA2"), 0.62);
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, L * (0.009 + r() * 0.004), L * (0.005 + r() * 0.002), (r() - 0.5) * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  } else if (f.pattern === "bars") {
    // Mörka kilformade tvärband
    for (let k = 0; k < 6; k++) {
      const x = 0.3 + k * 0.085;
      const yt = body.topAt(x);
      const yb = body.botAt(x);
      const w0 = 0.028, w1 = 0.008;
      const pts = [V(x - w0, yt), V(x + w0, yt), V(x + w1, yt + (yb - yt) * 0.72), V(x - w1, yt + (yb - yt) * 0.72)].map(T);
      ctx.fillStyle = rgba(col("#2B3624"), 0.42);
      pathOf(ctx, pts);
      ctx.fill();
    }
  } else if (f.pattern === "salmon") {
    // Små svarta kryss ovanför sidolinjen, nästan inga nedanför; några prickar på gällocket.
    ctx.save();
    ctx.strokeStyle = rgba(col("#1C1A1A"), 0.75);
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1, L * 0.0028);
    for (let i = 0; i < 40; i++) {
      const x = 0.18 + r() * (f.xPed - 0.24);
      const yt = body.topAt(x), yb = body.botAt(x);
      const y = yt + (yb - yt) * (0.1 + r() * 0.32);
      const c = T(V(x, y));
      const d = L * (0.0045 + r() * 0.002);
      ctx.beginPath();
      ctx.moveTo(c.x - d, c.y - d);
      ctx.lineTo(c.x + d, c.y + d);
      ctx.moveTo(c.x + d, c.y - d);
      ctx.lineTo(c.x - d, c.y + d);
      ctx.stroke();
    }
    ctx.fillStyle = rgba(col("#1C1A1A"), 0.7);
    for (const [x, y] of [[0.14, -0.02], [0.16, 0.0], [0.13, 0.012]]) {
      const c = T(V(x, y));
      ctx.beginPath();
      ctx.arc(c.x, c.y, L * 0.004, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (f.pattern === "trout") {
    // Svarta prickar på ryggen, röda med ljus ring längs sidolinjen
    for (let i = 0; i < 46; i++) {
      const x = 0.08 + r() * (f.xPed - 0.12);
      const yt = body.topAt(x), yb = body.botAt(x);
      const y = yt + (yb - yt) * (0.08 + r() * 0.42);
      const c = T(V(x, y));
      ctx.fillStyle = rgba(col("#1F1A14"), 0.7);
      ctx.beginPath();
      ctx.arc(c.x, c.y, L * (0.004 + r() * 0.004), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 12; i++) {
      const x = 0.25 + r() * (f.xPed - 0.32);
      const yt = body.topAt(x), yb = body.botAt(x);
      const y = yt + (yb - yt) * (0.36 + (r() - 0.5) * 0.12);
      const c = T(V(x, y));
      ctx.fillStyle = rgba("#F4EEDD", 0.75);
      ctx.beginPath();
      ctx.arc(c.x, c.y, L * 0.009, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba(col("#C8402F"), 0.85);
      ctx.beginPath();
      ctx.arc(c.x, c.y, L * 0.005, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (f.pattern === "faintBars") {
    for (let k = 0; k < 9; k++) {
      const x = 0.28 + k * 0.058;
      const yt = body.topAt(x), yb = body.botAt(x);
      const pts = [V(x - 0.016, yt), V(x + 0.016, yt), V(x + 0.006, yt + (yb - yt) * 0.55), V(x - 0.006, yt + (yb - yt) * 0.55)].map(T);
      ctx.fillStyle = rgba(col("#3E4A42"), 0.2);
      pathOf(ctx, pts);
      ctx.fill();
    }
  }
}

