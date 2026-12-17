// Däggdjur och insekter ritade i kod (akvarell + tusch) för faktaplanschen.
// Utforskning: igelkott i profil och påfågelöga ovanifrån och med fällda vingar.
import { rng, mix, rgba, shade } from "@/lib/kids/colors";
import { V, ink, wash, type P } from "./flowers";

const add = (a, b) => V(a.x + b.x, a.y + b.y);

export function spline(pts, n = 8, closed = false) {
  const P = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  const out = [];
  for (let i = 1; i < P.length - 2; i++) {
    const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push(V(
        0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      ));
    }
  }
  if (!closed) out.push(pts[pts.length - 1]);
  return out;
}
export function pathOf(ctx, pts, closed = true) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  if (closed) ctx.closePath();
}
export function ellipsePts(c, rx, ry, n = 32, rot = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const x = Math.cos(t) * rx, y = Math.sin(t) * ry;
    out.push(V(c.x + x * Math.cos(rot) - y * Math.sin(rot), c.y + x * Math.sin(rot) + y * Math.cos(rot)));
  }
  return out;
}
export const vcol = (st, c) => (st.mode === "vintage" ? mix(mix(c, "#A89070", 0.3), "#F2E6CC", 0.06) : c);

// ------------------------------------------------------------ igelkott
export function inside(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}

/**
 * Igelkott i profil med nosen åt vänster (flip: åt höger).
 * o: { x, y (marken under fötterna), size (längd nos–bak i px), st, seed, flip }
 */
export function drawHedgehog(ctx, o) {
  const S = o.size, st = o.st, seed = o.seed ?? 5;
  const s = o.flip ? -1 : 1;
  const T = (p) => V(o.x + p.x * S * s, o.y + p.y * S);
  const TP = (pts) => pts.map(T);
  const r = rng(seed * 13 + 1);
  const lineOnly = st.mode === "line";

  // Fötter bakom kroppen.
  for (const fx of [-0.26, -0.13, 0.24, 0.37]) {
    const foot = ellipsePts(T(V(fx, -0.014)), S * 0.04, S * 0.017, 16);
    wash(ctx, foot, vcol(st, "#5E4A3C"), st, seed + fx * 10, { edge: 2, grain: false });
    ink(ctx, foot, st, seed + fx * 20, { closed: true, w: 0.7 });
  }

  // Ansiktet: en spetsig kon med ljus päls, nosen längst fram.
  const faceKeys = [V(-0.2, -0.36), V(-0.34, -0.3), V(-0.48, -0.21), V(-0.6, -0.14), V(-0.645, -0.11), V(-0.61, -0.075), V(-0.5, -0.05), V(-0.36, -0.035), V(-0.18, -0.03), V(-0.12, -0.2)];
  const face = TP(spline(faceKeys, 6, true));
  wash(ctx, face, vcol(st, "#CDB79B"), st, seed, { edge: 3, base: T(V(-0.2, -0.12)), baseR: S * 0.18, baseAlpha: 0.3 });
  ink(ctx, face, st, seed + 1, { closed: true, w: 1 });

  // Pälsen med taggar: nästan hela kroppen, från pannan över ryggen ner till marken.
  const coatKeys = [V(-0.27, -0.3), V(-0.2, -0.42), V(-0.04, -0.52), V(0.16, -0.53), V(0.34, -0.45), V(0.48, -0.3), V(0.54, -0.14), V(0.5, -0.035), V(0.2, -0.025), V(-0.08, -0.03), V(-0.18, -0.1), V(-0.24, -0.2)];
  const coatLocal = spline(coatKeys, 8, true);
  const coat = TP(coatLocal);
  wash(ctx, coat, vcol(st, "#6E5B4B"), st, seed + 2, { edge: 4, base: T(V(0.12, -0.42)), baseR: S * 0.4, baseAlpha: 0.25 });

  // Taggarna följer kroppens rundning bakåt (medurs runt mitten) och pekar lite utåt.
  const C = V(0.1, -0.12);
  const spineAt = (px, py, len, out) => {
    const rx = px - C.x, ry = py - C.y;
    const rl = Math.hypot(rx, ry) || 1;
    const tx = -ry / rl, ty = rx / rl;
    const dx = tx + (rx / rl) * out, dy = ty + (ry / rl) * out;
    const dl = Math.hypot(dx, dy) || 1;
    const b = V(px, py), mid = V(px + (dx / dl) * len * 0.62, py + (dy / dl) * len * 0.62), tip = V(px + (dx / dl) * len, py + (dy / dl) * len);
    if (lineOnly) {
      ink(ctx, [T(b), T(tip)], st, seed + px * 999 + py * 77, { w: 0.9, wobble: 0.05, alpha: 0.85 });
      return;
    }
    ink(ctx, [T(b), T(mid)], st, seed + px * 999 + py * 77, { w: 1.25, wobble: 0.05, color: vcol(st, "#2F2520"), alpha: 0.9 });
    ink(ctx, [T(mid), T(tip)], st, seed + px * 999 + py * 71, { w: 1.1, wobble: 0.05, color: vcol(st, "#EEE4D2"), alpha: 0.95 });
  };
  // Inuti pälsen.
  const xs = coatLocal.map((p) => p.x), ys = coatLocal.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const n = o.spines ?? 900;
  for (let k = 0, tries = 0; k < n && tries < n * 6; tries++) {
    const px = x0 + r() * (x1 - x0), py = y0 + r() * (y1 - y0);
    if (!inside(coatLocal, px, py) || py > -0.05) continue;
    spineAt(px, py, 0.075 + r() * 0.05, 0.25);
    k++;
  }
  // Längs ryggen sticker taggarna ut och gör kanten taggig.
  for (let k = 0; k < coatLocal.length; k++) {
    const p = coatLocal[k];
    if (p.y > -0.06 || p.x < -0.27) continue;
    for (let j = 0; j < 2; j++) spineAt(p.x + (r() - 0.5) * 0.01, p.y + 0.02 + r() * 0.02, 0.08 + r() * 0.05, 0.55);
  }

  // Öra, öga, nos och morrhår.
  const ear = TP(spline([V(-0.27, -0.31), V(-0.3, -0.36), V(-0.25, -0.38), V(-0.22, -0.33)], 5, false));
  wash(ctx, [...ear, T(V(-0.25, -0.3))], vcol(st, "#9C8069"), st, seed + 5, { edge: 2, grain: false });
  ink(ctx, ear, st, seed + 6, { w: 0.9 });
  const ec = T(V(-0.42, -0.205));
  pathOf(ctx, ellipsePts(ec, S * 0.017, S * 0.019, 14));
  ctx.fillStyle = lineOnly ? st.lineColor ?? st.ink : "#1A1411";
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.arc(ec.x - S * 0.005 * s, ec.y - S * 0.006, S * 0.0055, 0, Math.PI * 2);
  ctx.fill();
  pathOf(ctx, ellipsePts(T(V(-0.64, -0.11)), S * 0.021, S * 0.017, 14));
  ctx.fillStyle = lineOnly ? st.lineColor ?? st.ink : "#1F1814";
  ctx.fill();
  for (const a of [-0.3, 0.05, 0.35]) ink(ctx, [T(V(-0.6, -0.1)), T(V(-0.6 - 0.09 * Math.cos(a), -0.1 + 0.07 * Math.sin(a)))], st, seed + 30 + a * 10, { w: 0.45, alpha: 0.5 });
  ink(ctx, TP(spline([V(-0.61, -0.085), V(-0.56, -0.072), V(-0.5, -0.075)], 4)), st, seed + 40, { w: 0.6, alpha: 0.6 });
}

// ------------------------------------------------------------ påfågelöga
/** Halva vingparet (höger sida) i enheter av vingbredden (1 = spann). */
const FORE = [V(0.02, -0.03), V(0.1, -0.2), V(0.24, -0.34), V(0.43, -0.39), V(0.5, -0.33), V(0.48, -0.25), V(0.47, -0.17), V(0.43, -0.08), V(0.38, -0.01), V(0.22, 0.02)];
const HIND = [V(0.02, -0.01), V(0.2, -0.01), V(0.35, 0.03), V(0.42, 0.1), V(0.41, 0.17), V(0.37, 0.22), V(0.33, 0.27), V(0.24, 0.3), V(0.17, 0.32), V(0.1, 0.29), V(0.05, 0.2), V(0.02, 0.09)];

/**
 * Påfågelöga. o: { x, y (kroppens mitt), size (vingbredd px), st, seed, view: "open" | "closed", rot }
 */
export function drawPeacock(ctx, o) {
  const S = o.size, st = o.st, seed = o.seed ?? 9;
  const R = o.rot ?? 0;
  const T = (p, mirror = 1) => {
    const x = p.x * mirror * S, y = p.y * S;
    return V(o.x + x * Math.cos(R) - y * Math.sin(R), o.y + x * Math.sin(R) + y * Math.cos(R));
  };
  const lineOnly = st.mode === "line";
  if (o.view === "closed") return drawPeacockClosed(ctx, o, T);
  for (const m of [1, -1]) {
    const TP = (pts) => pts.map((p) => T(p, m));
    // Bakvinge under framvinge.
    const hind = TP(spline(HIND, 6, true));
    wash(ctx, hind, vcol(st, "#A2301F"), st, seed + (m > 0 ? 1 : 2), { edge: 4, alpha: 0.44, base: T(V(0.06, 0.06), m), baseR: S * 0.2, baseAlpha: 0.55 });
    if (!lineOnly) {
      // Mörk kant och bakvingens öga: svart skiva med blå fläckar och ljus ring.
      ctx.save();
      pathOf(ctx, hind);
      ctx.clip();
      ctx.globalCompositeOperation = "multiply";
      ctx.lineWidth = S * 0.05;
      ctx.strokeStyle = rgba(vcol(st, "#4A2E26"), 0.55);
      pathOf(ctx, hind);
      ctx.stroke();
      ctx.restore();
    }
    const he = T(V(0.27, 0.15), m);
    const ring = ellipsePts(he, S * 0.095, S * 0.085, 28, 0.3 * m);
    wash(ctx, ring, vcol(st, "#CFC6B8"), st, seed + 3, { edge: 2, grain: false, alpha: 0.5 });
    const disk = ellipsePts(he, S * 0.072, S * 0.064, 28, 0.3 * m);
    wash(ctx, disk, vcol(st, "#1F1A1C"), st, seed + 4, { edge: 2, grain: false, alpha: 0.55 });
    for (let k = 0; k < 6; k++) {
      const a = -0.6 + k * 0.45;
      const p = V(he.x + Math.cos(a) * S * 0.036 * m, he.y + Math.sin(a) * S * 0.03);
      const blob = ellipsePts(p, S * 0.013, S * 0.009, 12, a);
      wash(ctx, blob, vcol(st, "#6F8FD0"), st, seed + 10 + k, { edge: 1, grain: false, alpha: 0.6 });
    }
    ink(ctx, hind, st, seed + 5, { closed: true, w: 1 });
    ink(ctx, disk, st, seed + 6, { closed: true, w: lineOnly ? 0.8 : 0.5, alpha: lineOnly ? 0.9 : 0.5 });
    if (lineOnly) ink(ctx, ring, st, seed + 7, { closed: true, w: 0.6, alpha: 0.7 });

    // Framvinge.
    const fore = TP(spline(FORE, 6, true));
    wash(ctx, fore, vcol(st, "#AC3524"), st, seed + 20 + m, { edge: 4, alpha: 0.44, base: T(V(0.08, -0.05), m), baseR: S * 0.22, baseAlpha: 0.55 });
    if (!lineOnly) {
      ctx.save();
      pathOf(ctx, fore);
      ctx.clip();
      ctx.globalCompositeOperation = "multiply";
      ctx.lineWidth = S * 0.045;
      ctx.strokeStyle = rgba(vcol(st, "#4A2E26"), 0.5);
      pathOf(ctx, fore);
      ctx.stroke();
      ctx.restore();
    }
    // Framvingens öga vid spetsen: gult fält, svarta fläckar, blått och vitt.
    const fe = T(V(0.37, -0.27), m);
    const eyeField = ellipsePts(fe, S * 0.095, S * 0.066, 28, -0.5 * m);
    wash(ctx, eyeField, vcol(st, "#E6CF86"), st, seed + 30, { edge: 2, grain: false, alpha: 0.5 });
    if (lineOnly) ink(ctx, eyeField, st, seed + 29, { closed: true, w: 0.7, alpha: 0.85 });
    const blk = ellipsePts(V(fe.x + S * 0.01 * m, fe.y + S * 0.004), S * 0.05, S * 0.034, 24, -0.5 * m);
    wash(ctx, blk, vcol(st, "#2A1E1E"), st, seed + 31, { edge: 2, grain: false, alpha: 0.5 });
    if (lineOnly) ink(ctx, blk, st, seed + 28, { closed: true, w: 0.6, alpha: 0.8 });
    for (let k = 0; k < 5; k++) {
      const p = V(fe.x + (k - 2) * S * 0.016 * m, fe.y + S * (0.012 - Math.abs(k - 2) * 0.004));
      const blob = ellipsePts(p, S * 0.011, S * 0.008, 12, -0.5 * m);
      wash(ctx, blob, vcol(st, k % 2 ? "#F2EFEA" : "#7896D4"), st, seed + 32 + k, { edge: 1, grain: false, alpha: 0.6 });
    }
    // Svarta fläckar längs framkanten.
    for (const [px, py, rr] of [[0.2, -0.24, 0.022], [0.27, -0.3, 0.02], [0.15, -0.15, 0.016]]) {
      const sp = ellipsePts(T(V(px, py), m), S * rr, S * rr * 0.7, 14, -0.6 * m);
      wash(ctx, sp, vcol(st, "#2A1E1E"), st, seed + px * 100, { edge: 1, grain: false, alpha: 0.45 });
      if (lineOnly) ink(ctx, sp, st, seed + px * 90, { closed: true, w: 0.6, alpha: 0.8 });
    }
    ink(ctx, fore, st, seed + 40, { closed: true, w: 1 });
    // Ådror.
    for (const [a, b] of [[V(0.04, -0.04), V(0.34, -0.17)], [V(0.05, -0.02), V(0.36, -0.06)], [V(0.04, 0.0), V(0.3, 0.2)], [V(0.04, 0.02), V(0.18, 0.26)]]) {
      ink(ctx, [T(a, m), T(b, m)], st, seed + a.x * 300 + b.y * 50, { w: 0.4, alpha: 0.35 });
    }
  }
  // Kroppen, huvudet och antennerna.
  const body = ellipsePts(T(V(0, 0.07)), S * 0.022, S * 0.13, 20, R);
  wash(ctx, body, vcol(st, "#3B2E2A"), st, seed + 50, { edge: 2, grain: false, alpha: 0.6 });
  ink(ctx, body, st, seed + 51, { closed: true, w: 0.9 });
  const head = ellipsePts(T(V(0, -0.075)), S * 0.024, S * 0.022, 16);
  wash(ctx, head, vcol(st, "#3B2E2A"), st, seed + 52, { edge: 2, grain: false, alpha: 0.6 });
  ink(ctx, head, st, seed + 53, { closed: true, w: 0.9 });
  for (const m of [1, -1]) {
    const ant = spline([V(0.008 * m, -0.09), V(0.04 * m, -0.17), V(0.07 * m, -0.24)], 6).map((p) => T(p));
    ink(ctx, ant, st, seed + 60 + m, { w: 0.8 });
    const club = ellipsePts(ant[ant.length - 1], S * 0.008, S * 0.006, 10);
    pathOf(ctx, club);
    ctx.fillStyle = lineOnly ? st.lineColor ?? st.ink : "#2A2020";
    ctx.fill();
  }
}

/** Undersidan med utbredda vingar: nästan svart med barkmönster och ljusare band. */
function drawPeacockClosed(ctx, o, T) {
  const S = o.size, st = o.st, seed = (o.seed ?? 9) + 70;
  const r = rng(seed);
  for (const m of [1, -1]) {
    const TP = (pts) => pts.map((p) => T(p, m));
    for (const [shape, sd] of [[HIND, 1], [FORE, 2]] as Array<[P[], number]>) {
      const w = TP(spline(shape, 6, true));
      wash(ctx, w, vcol(st, "#3B312C"), st, seed + sd + m, { edge: 4, alpha: 0.4, base: T(V(0.08, 0), m), baseR: S * 0.25, baseAlpha: 0.45 });
      if (st.mode !== "line") {
        ctx.save();
        pathOf(ctx, w);
        ctx.clip();
        for (let k = 0; k < 34; k++) {
          const a = V(0.04 + r() * 0.42, -0.34 + r() * 0.62);
          ink(ctx, [T(a, m), T(V(a.x + 0.05 + r() * 0.06, a.y + (r() - 0.5) * 0.03), m)], st, seed + k, { w: 0.55, alpha: 0.45, color: "#171211" });
        }
        // Ljusare band närmare kanten.
        ctx.globalCompositeOperation = "screen";
        ctx.lineWidth = S * 0.035;
        ctx.strokeStyle = "rgba(120,104,92,0.35)";
        pathOf(ctx, TP(spline(shape.map((p) => V(p.x * 0.84, p.y * 0.84)), 6, true)));
        ctx.stroke();
        ctx.restore();
      }
      ink(ctx, w, st, seed + sd + 10, { closed: true, w: 1 });
    }
  }
  const body = ellipsePts(T(V(0, 0.07)), S * 0.022, S * 0.13, 20);
  wash(ctx, body, vcol(st, "#2E2522"), st, seed + 50, { edge: 2, grain: false, alpha: 0.6 });
  ink(ctx, body, st, seed + 51, { closed: true, w: 0.9 });
  for (const m of [1, -1]) {
    const ant = spline([V(0.008 * m, -0.09), V(0.04 * m, -0.17), V(0.07 * m, -0.24)], 6).map((p) => T(p));
    ink(ctx, ant, st, seed + 60 + m, { w: 0.8 });
  }
}
