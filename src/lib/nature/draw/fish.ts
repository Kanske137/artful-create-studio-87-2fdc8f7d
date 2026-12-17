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
/** Ligger punkten inuti polygonen? (för prickar i fenor) */
function inside(poly, p) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y || 1e-9) + a.x) c = !c;
  }
  return c;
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
  // ---------------------------------------------------- Fångsttavlans fler arter
  regnbage: {
    name: "Regnbåge", latin: "Oncorhynchus mykiss",
    top: 0.105, bottom: 0.1, xMax: 0.42, ped: 0.07, xPed: 0.84, snout: 0.055, headLen: 0.21,
    nose: [0, 0.008],
    topK: [[0.03, -0.026], [0.1, -0.062], [0.24, -0.096], [0.42, -0.108], [0.64, -0.088], [0.78, -0.05], [0.84, -0.036]],
    botK: [[0.03, 0.03], [0.1, 0.062], [0.24, 0.09], [0.46, 0.1], [0.68, 0.074], [0.8, 0.044], [0.84, 0.036]],
    eye: { x: 0.088, y: -0.022, r: 0.02, iris: "#D8CDA4" },
    back: "#4D5A3C", flank: "#C8C7B2", belly: "#F1EFE6", fin: "#A69C84",
    tail: { h: 0.12, fork: 0.025, round: 0.25, dots: true },
    dorsal: [{ x0: 0.4, x1: 0.55, h: 0.11, soft: true, dots: true }, { x0: 0.74, x1: 0.79, h: 0.035, adipose: true, dots: true }],
    anal: { x0: 0.7, x1: 0.79, h: 0.08 },
    pectoral: { x: 0.22, len: 0.1 }, pelvic: { x: 0.52, len: 0.08 },
    pattern: "rainbow", jaw: "normal",
  },
  havsoring: {
    name: "Havsöring", latin: "Salmo trutta",
    top: 0.098, bottom: 0.096, xMax: 0.42, ped: 0.068, xPed: 0.85, snout: 0.055, headLen: 0.21,
    nose: [0, 0.006],
    topK: [[0.03, -0.024], [0.1, -0.058], [0.24, -0.09], [0.42, -0.1], [0.64, -0.083], [0.79, -0.046], [0.85, -0.034]],
    botK: [[0.03, 0.028], [0.1, 0.056], [0.24, 0.084], [0.46, 0.096], [0.68, 0.07], [0.81, 0.04], [0.85, 0.034]],
    eye: { x: 0.086, y: -0.022, r: 0.019, iris: "#D9D4BC" },
    back: "#4F5E68", flank: "#D2D5CF", belly: "#F4F4EF", fin: "#8C939A",
    tail: { h: 0.125, fork: 0.012, round: 0.2 },
    dorsal: [{ x0: 0.4, x1: 0.54, h: 0.1, soft: true }, { x0: 0.75, x1: 0.8, h: 0.032, adipose: true }],
    anal: { x0: 0.71, x1: 0.8, h: 0.075 },
    pectoral: { x: 0.22, len: 0.1 }, pelvic: { x: 0.53, len: 0.08 },
    pattern: "seaTrout", jaw: "normal",
  },
  roding: {
    name: "Röding", latin: "Salvelinus alpinus",
    top: 0.1, bottom: 0.1, xMax: 0.44, ped: 0.068, xPed: 0.85, snout: 0.05, headLen: 0.2,
    nose: [0, 0.008],
    topK: [[0.03, -0.024], [0.1, -0.058], [0.24, -0.09], [0.44, -0.102], [0.66, -0.084], [0.79, -0.046], [0.85, -0.034]],
    botK: [[0.03, 0.03], [0.1, 0.06], [0.24, 0.09], [0.48, 0.1], [0.7, 0.072], [0.81, 0.042], [0.85, 0.034]],
    eye: { x: 0.085, y: -0.022, r: 0.02, iris: "#D9C9A0" },
    back: "#46553F", flank: "#99A086", belly: "#DE7438", fin: "#C9663A",
    tail: { h: 0.12, fork: 0.035, round: 0.2 },
    dorsal: [{ x0: 0.42, x1: 0.56, h: 0.1, soft: true }, { x0: 0.75, x1: 0.8, h: 0.032, adipose: true }],
    anal: { x0: 0.7, x1: 0.79, h: 0.08 },
    pectoral: { x: 0.22, len: 0.1 }, pelvic: { x: 0.53, len: 0.08 },
    finEdge: "#F6F2EA",
    pattern: "char", jaw: "normal",
  },
  harr: {
    name: "Harr", latin: "Thymallus thymallus",
    top: 0.09, bottom: 0.085, xMax: 0.4, ped: 0.062, xPed: 0.85, snout: 0.035, headLen: 0.19,
    nose: [0, 0.004],
    topK: [[0.03, -0.022], [0.09, -0.05], [0.2, -0.078], [0.36, -0.09], [0.58, -0.078], [0.76, -0.046], [0.85, -0.031]],
    botK: [[0.03, 0.024], [0.09, 0.048], [0.22, 0.074], [0.44, 0.085], [0.66, 0.066], [0.8, 0.038], [0.85, 0.031]],
    eye: { x: 0.072, y: -0.018, r: 0.024, iris: "#CFC2A2" },
    back: "#555A52", flank: "#B7B2A6", belly: "#ECE8DE", fin: "#8A6F7C",
    tail: { h: 0.115, fork: 0.05, round: 0.15 },
    dorsal: [{ x0: 0.26, x1: 0.56, h: 0.16, soft: true, sail: true }, { x0: 0.75, x1: 0.79, h: 0.03, adipose: true }],
    anal: { x0: 0.66, x1: 0.76, h: 0.07 },
    pectoral: { x: 0.2, len: 0.09 }, pelvic: { x: 0.5, len: 0.08 },
    pattern: "grayling", jaw: "small",
  },
  karp: {
    name: "Karp", latin: "Cyprinus carpio",
    top: 0.176, bottom: 0.126, xMax: 0.42, ped: 0.1, xPed: 0.83, snout: 0.06, headLen: 0.22,
    nose: [0, 0.016],
    topK: [[0.03, -0.012], [0.09, -0.045], [0.18, -0.098], [0.3, -0.155], [0.42, -0.176], [0.58, -0.158], [0.72, -0.1], [0.83, -0.056]],
    botK: [[0.03, 0.04], [0.1, 0.072], [0.24, 0.108], [0.44, 0.126], [0.64, 0.098], [0.77, 0.064], [0.83, 0.054]],
    eye: { x: 0.085, y: -0.006, r: 0.018, iris: "#D9B55E" },
    back: "#584F2E", flank: "#B48F48", belly: "#EAD9A4", fin: "#8D6B3C",
    tail: { h: 0.15, fork: 0.065, round: 0.35 },
    dorsal: [{ x0: 0.38, x1: 0.72, h: 0.09, soft: true }],
    anal: { x0: 0.66, x1: 0.75, h: 0.09 },
    pectoral: { x: 0.25, len: 0.1 }, pelvic: { x: 0.46, len: 0.09 },
    scale: 0.034, scaleAlpha: 0.34,
    barbels: [{ x: 0.01, y: 0.026, len: 0.032, a: 1.3, curl: 0.5 }, { x: 0.028, y: 0.03, len: 0.048, a: 1.15, curl: 0.5 }],
    pattern: "carp", jaw: "carp",
  },
  mal: {
    name: "Mal", latin: "Silurus glanis",
    top: 0.072, bottom: 0.076, xMax: 0.34, ped: 0.06, xPed: 0.93, snout: 0.05, headLen: 0.17,
    nose: [0, 0.012],
    topK: [[0.025, -0.022], [0.07, -0.042], [0.16, -0.06], [0.32, -0.072], [0.52, -0.066], [0.74, -0.052], [0.93, -0.03]],
    botK: [[0.02, 0.034], [0.07, 0.058], [0.2, 0.074], [0.4, 0.076], [0.62, 0.062], [0.82, 0.045], [0.93, 0.03]],
    eye: { x: 0.068, y: -0.022, r: 0.009, iris: "#C9B98A" },
    back: "#363A2D", flank: "#6C6A4E", belly: "#D8D1BB", fin: "#585543",
    tail: { h: 0.075, fork: -0.03, round: 0 },
    dorsal: [{ x0: 0.3, x1: 0.345, h: 0.04, soft: true }],
    anal: { x0: 0.42, x1: 0.915, h: 0.05 },
    pectoral: { x: 0.17, len: 0.07 }, pelvic: { x: 0.4, len: 0.05 },
    scale: 0,
    barbels: [
      { x: 0.03, y: 0.004, len: 0.2, a: 0.62, curl: 0.55, w: 1.3 },
      { x: 0.045, y: 0.05, len: 0.045, a: 1.35, curl: 0.3 },
      { x: 0.062, y: 0.054, len: 0.038, a: 1.25, curl: 0.3 },
    ],
    pattern: "wels", jaw: "wide",
  },
  torsk: {
    name: "Torsk", latin: "Gadus morhua",
    top: 0.1, bottom: 0.11, xMax: 0.34, ped: 0.055, xPed: 0.85, snout: 0.06, headLen: 0.26,
    nose: [0, 0.012],
    topK: [[0.03, -0.028], [0.1, -0.066], [0.22, -0.094], [0.36, -0.1], [0.56, -0.084], [0.76, -0.048], [0.85, -0.028]],
    botK: [[0.03, 0.03], [0.1, 0.066], [0.24, 0.104], [0.4, 0.11], [0.6, 0.08], [0.78, 0.04], [0.85, 0.028]],
    eye: { x: 0.092, y: -0.03, r: 0.022, iris: "#CFC39A" },
    back: "#5F5A39", flank: "#B0A574", belly: "#EFEADB", fin: "#8C8360",
    tail: { h: 0.1, fork: 0.008, round: 0.4 },
    dorsal: [{ x0: 0.27, x1: 0.4, h: 0.075, soft: true }, { x0: 0.44, x1: 0.6, h: 0.065, soft: true }, { x0: 0.64, x1: 0.79, h: 0.055, soft: true }],
    anal: { x0: 0.45, x1: 0.6, h: 0.06 },
    anal2: { x0: 0.64, x1: 0.79, h: 0.055 },
    pectoral: { x: 0.27, len: 0.09 }, pelvic: { x: 0.24, len: 0.07 },
    lateral: "pale",
    barbels: [{ x: 0.045, y: 0.042, len: 0.034, a: 1.5, curl: 0.2 }],
    pattern: "cod", jaw: "under",
  },
  makrill: {
    name: "Makrill", latin: "Scomber scombrus",
    top: 0.086, bottom: 0.08, xMax: 0.4, ped: 0.03, xPed: 0.86, snout: 0.05, headLen: 0.21,
    nose: [0, 0.006],
    topK: [[0.03, -0.022], [0.1, -0.054], [0.24, -0.08], [0.4, -0.086], [0.6, -0.07], [0.76, -0.036], [0.86, -0.016]],
    botK: [[0.03, 0.024], [0.1, 0.052], [0.24, 0.074], [0.42, 0.08], [0.62, 0.064], [0.78, 0.032], [0.86, 0.016]],
    eye: { x: 0.08, y: -0.018, r: 0.02, iris: "#D5D2C0" },
    back: "#2C5A62", flank: "#B8C7C3", belly: "#F2F2EE", fin: "#6E888A",
    tail: { h: 0.14, fork: 0.11, round: 0.05 },
    dorsal: [{ x0: 0.3, x1: 0.42, h: 0.065, spiny: true }, { x0: 0.55, x1: 0.62, h: 0.04, soft: true }],
    anal: { x0: 0.59, x1: 0.66, h: 0.035 },
    finlets: [["top", 0.66, 0.84, 5], ["bottom", 0.68, 0.84, 5]],
    pectoral: { x: 0.22, len: 0.07 }, pelvic: { x: 0.3, len: 0.05 },
    scale: 0.009, scaleAlpha: 0.1,
    pattern: "mackerel", jaw: "normal",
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
  const finShape = (x0: number, x1: number, h: number, up: boolean, o2: { adipose?: boolean; spiny?: boolean; sail?: boolean } = {}) => {
    const yb0 = up ? body.topAt(x0) : body.botAt(x0);
    const yb1 = up ? body.topAt(x1) : body.botAt(x1);
    const dir = up ? -1 : 1;
    // Profil: stiger snabbt i framkant, högst efter en fjärdedel, sluttar bakåt
    const prof = o2.adipose ? [0, 0.8, 1, 0.6, 0] : o2.sail ? [0, 0.5, 0.66, 0.78, 0.87, 0.94, 0.99, 1, 0.95, 0.72, 0.3, 0.06] : o2.spiny ? [0, 0.82, 1, 0.97, 0.88, 0.7, 0.48, 0.24, 0.06] : [0, 0.92, 1, 0.84, 0.6, 0.32, 0.1];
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
  const dotsIn = (poly: P[], n: number, color: string, r0: number, r1: number, sd: number) => {
    if (st.mode === "line") return;
    const rr = rng(sd);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of poly) {
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    }
    ctx.save();
    ctx.fillStyle = rgba(col(color), 0.7);
    for (let k = 0, tries = 0; k < n && tries < n * 30; tries++) {
      const q = V(x0 + rr() * (x1 - x0), y0 + rr() * (y1 - y0));
      if (!inside(poly, q)) continue;
      // inte ända ute i kanten
      const m = (r1 + 0.004);
      if (!inside(poly, V(q.x + m, q.y)) || !inside(poly, V(q.x - m, q.y)) || !inside(poly, V(q.x, q.y + m)) || !inside(poly, V(q.x, q.y - m))) continue;
      const c = T(q);
      ctx.beginPath();
      ctx.arc(c.x, c.y, L * (r0 + rr() * (r1 - r0)), 0, Math.PI * 2);
      ctx.fill();
      k++;
    }
    ctx.restore();
  };
  const paintFin = (pts: P[], color: string, seedF: number, rays = true, o2: { spiny?: boolean; spot?: string; spotRows?: number; h?: number; sail?: boolean; dots?: boolean; edge?: string } = {}) => {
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
    if (o2.dots) dotsIn(pts, 12, "#1F1A14", 0.0025, 0.0045, seedF + 5);
    if (o2.sail && st.mode !== "line") {
      // Harrens segelfena: mörka fläckar i rader och en röd-violett kant.
      dotsIn(pts, 30, "#2A2430", 0.004, 0.0065, seedF + 6);
      ctx.save();
      ctx.lineWidth = L * 0.009;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = rgba(col("#B04460"), 0.5);
      pathOf(ctx, w.slice(2, -2), false);
      ctx.stroke();
      ctx.restore();
    }
    if (o2.edge && st.mode !== "line") {
      // Rödingens vita framkant på fenorna.
      ctx.save();
      ctx.lineWidth = L * 0.007;
      ctx.lineCap = "round";
      ctx.strokeStyle = rgba(o2.edge, 0.9);
      pathOf(ctx, w.slice(0, Math.max(3, Math.round(w.length * 0.28))), false);
      ctx.stroke();
      ctx.restore();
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
  if (tl.dots) dotsIn(tailPts, 26, "#1F1A14", 0.0025, 0.0045, seed + 5);
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const tip = V(1 - tl.fork * (1 - Math.abs(t - 0.5) * 2) - 0.01, -tl.h * 0.95 + t * tl.h * 1.9);
    ink(ctx, TP([V(xp + 0.01, (t - 0.5) * f.ped * 0.8), tip]), st, seed + 60 + i, { w: 0.45, alpha: 0.65 });
  }
  ink(ctx, tailW, st, seed + 4, { closed: true, w: 0.85 });

  // Rygg- och analfenor (bakom kroppen)
  f.dorsal.forEach((d, i) => paintFin(finShape(d.x0, d.x1, d.h, true, d), d.adipose ? f.flank : f.fin, seed + 10 + i, !d.adipose, d));
  const an = f.anal;
  paintFin(finShape(an.x0, an.x1, an.h, false), an.red ? "#D9562E" : f.fin, seed + 20, true, { edge: f.finEdge });
  if (f.anal2) paintFin(finShape(f.anal2.x0, f.anal2.x1, f.anal2.h, false), f.fin, seed + 21);
  if (f.finlets) {
    // Makrillens småfenor mellan andra ryggfenan/analfenan och stjärten.
    for (const [edge, fx0, fx1, n] of f.finlets) {
      const up = edge === "top";
      const dir = up ? -1 : 1;
      const step = (fx1 - fx0) / n;
      for (let i = 0; i < n; i++) {
        const x = fx0 + step * (i + 0.3);
        const yb = up ? body.topAt(x) : body.botAt(x);
        const tri = TP([V(x - step * 0.3, yb - dir * 0.003), V(x + step * 0.55, yb + dir * step * 0.75), V(x + step * 0.42, yb - dir * 0.003)]);
        wash(ctx, tri, col(f.fin), st, seed + 70 + i, { edge: 1, alpha: 0.35 });
        ink(ctx, tri, st, seed + 80 + i, { closed: true, w: 0.5 });
      }
    }
  }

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
    ctx.globalAlpha = f.scaleAlpha ?? 0.16;
    ctx.strokeStyle = shade(col(f.flank), 0.4);
    ctx.lineWidth = (f.scale > 0.025 ? 0.9 : 0.6) * st.scale;
    const sc = f.scale ?? (f.pattern === "pikeSpots" ? 0.011 : 0.016);
    for (let x = f.headLen; sc > 0 && x < f.xPed - 0.02; x += sc) {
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
  if (f.lateral === "pale" && st.mode !== "line") {
    ctx.save();
    ctx.lineWidth = L * 0.006;
    ctx.lineCap = "round";
    ctx.strokeStyle = rgba(col("#F4EFE0"), 0.85);
    pathOf(ctx, TP(ll), false);
    ctx.stroke();
    ctx.restore();
  }
  ink(ctx, TP(ll), st, seed + 31, { w: 0.5, alpha: 0.55 });

  // Gällock
  const gx = f.headLen;
  const gill = cubicPts(V(gx - 0.02, body.topAt(gx - 0.02) + 0.012), V(gx + 0.015, -f.top * 0.2), V(gx + 0.015, f.bottom * 0.3), V(gx - 0.025, body.botAt(gx - 0.025) - 0.01), 14);
  ink(ctx, TP(gill), st, seed + 32, { w: 0.85 });
  // Mun
  const ny = f.nose[1];
  const MOUTHS = {
    duck: [V(0.002, 0.004), V(0.06, 0.012), V(0.12, 0.01)],
    normal: [V(0.004, 0.006), V(0.045, 0.012), V(0.07, 0.006)],
    small: [V(0.003, ny + 0.002), V(0.018, ny + 0.007), V(0.03, ny + 0.004)],
    wide: [V(0.002, ny), V(0.05, ny + 0.01), V(0.095, ny + 0.004)],
    carp: [V(0.004, ny + 0.004), V(0.018, ny + 0.012), V(0.032, ny + 0.008)],
    under: [V(0.01, ny + 0.012), V(0.045, ny + 0.018), V(0.08, ny + 0.01)],
  };
  const mouth = MOUTHS[f.jaw] ?? MOUTHS.normal;
  ink(ctx, TP(mouth), st, seed + 33, { w: 0.8 });
  // Skäggtömmar (karp, mal, torsk)
  (f.barbels ?? []).forEach((b, i) => {
    const p0 = V(b.x, b.y);
    const dir = (a: number) => V(Math.cos(a), Math.sin(a));
    const d1 = dir(b.a - (b.curl ?? 0) * 0.5);
    const d2 = dir(b.a + (b.curl ?? 0) * 0.5);
    const p1 = V(p0.x + d1.x * b.len * 0.45, p0.y + d1.y * b.len * 0.45);
    const p3 = V(p1.x + d2.x * b.len * 0.55, p1.y + d2.y * b.len * 0.55);
    const p2 = V(p1.x + d1.x * b.len * 0.25, p1.y + d1.y * b.len * 0.25);
    const line = TP(cubicPts(p0, p1, p2, p3, 14));
    if (st.mode !== "line") {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = L * 0.0045 * (b.w ?? 1);
      ctx.strokeStyle = rgba(col(f.flank), 0.75);
      pathOf(ctx, line, false);
      ctx.stroke();
      ctx.restore();
    }
    ink(ctx, line, st, seed + 90 + i, { w: 0.7 * (b.w ?? 1) });
  });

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
    if (f.finEdge && st.mode !== "line") {
      ctx.save();
      ctx.lineWidth = L * 0.006;
      ctx.lineCap = "round";
      ctx.strokeStyle = rgba(f.finEdge, 0.9);
      pathOf(ctx, w.slice(0, 7), false);
      ctx.stroke();
      ctx.restore();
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
  } else if (f.pattern === "rainbow") {
    // Rosa band längs sidan och tätt med små svarta prickar på rygg och sida.
    const band = [];
    for (let i = 0; i <= 24; i++) {
      const x = 0.1 + (i / 24) * (f.xPed - 0.08);
      const yt = body.topAt(x), yb = body.botAt(x);
      band.push(V(x, yt + (yb - yt) * 0.36));
    }
    for (let i = 24; i >= 0; i--) {
      const x = 0.1 + (i / 24) * (f.xPed - 0.08);
      const yt = body.topAt(x), yb = body.botAt(x);
      band.push(V(x, yt + (yb - yt) * 0.6));
    }
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = rgba(col("#D9728E"), 0.26);
    pathOf(ctx, band.map(T));
    ctx.fill();
    ctx.lineWidth = L * 0.012;
    ctx.strokeStyle = rgba(col("#D9728E"), 0.12);
    ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 90; i++) {
      const x = 0.07 + r() * (f.xPed - 0.08);
      const yt = body.topAt(x), yb = body.botAt(x);
      const y = yt + (yb - yt) * (0.05 + r() * 0.55);
      const c = T(V(x, y));
      ctx.fillStyle = rgba(col("#1F1A14"), 0.68);
      ctx.beginPath();
      ctx.arc(c.x, c.y, L * (0.0022 + r() * 0.0024), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.pattern === "seaTrout") {
    // Silvrig: svarta runda och x-formade prickar, mest ovanför sidolinjen.
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < 44; i++) {
      const below = i >= 34;
      const x = 0.14 + r() * (f.xPed - 0.2);
      const yt = body.topAt(x), yb = body.botAt(x);
      const y = yt + (yb - yt) * (below ? 0.48 + r() * 0.14 : 0.08 + r() * 0.34);
      const c = T(V(x, y));
      const d = L * (0.004 + r() * 0.0025);
      if (r() < 0.45) {
        ctx.strokeStyle = rgba(col("#1C1A1A"), 0.75);
        ctx.lineWidth = Math.max(1, L * 0.0026);
        ctx.beginPath();
        ctx.moveTo(c.x - d, c.y - d);
        ctx.lineTo(c.x + d, c.y + d);
        ctx.moveTo(c.x + d, c.y - d);
        ctx.lineTo(c.x - d, c.y + d);
        ctx.stroke();
      } else {
        ctx.fillStyle = rgba(col("#1C1A1A"), 0.7);
        ctx.beginPath();
        ctx.arc(c.x, c.y, d * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = rgba(col("#1C1A1A"), 0.7);
    for (const [x, y] of [[0.13, -0.022], [0.155, -0.004], [0.14, 0.012]]) {
      const c = T(V(x, y));
      ctx.beginPath();
      ctx.arc(c.x, c.y, L * 0.0045, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (f.pattern === "char") {
    // Ljusa, rosa-gräddfärgade prickar på sidan (inga svarta).
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 44; i++) {
      const x = 0.12 + r() * (f.xPed - 0.16);
      const yt = body.topAt(x), yb = body.botAt(x);
      const y = yt + (yb - yt) * (0.12 + r() * 0.5);
      const c = T(V(x, y));
      ctx.fillStyle = rgba(col(y > (yt + yb) / 2 ? "#F6C9A8" : "#EFE3C8"), 0.72);
      ctx.beginPath();
      ctx.arc(c.x, c.y, L * (0.0045 + r() * 0.003), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (f.pattern === "grayling") {
    // Några svarta prickar framtill och svaga längsgående streck.
    ctx.save();
    for (let k = 0; k < 5; k++) {
      const pts = [];
      for (let i = 0; i <= 20; i++) {
        const x = f.headLen + (i / 20) * (f.xPed - f.headLen - 0.02);
        const yt = body.topAt(x), yb = body.botAt(x);
        pts.push(T(V(x, yt + (yb - yt) * (0.2 + k * 0.12))));
      }
      ctx.strokeStyle = rgba(col("#3A3A40"), 0.16);
      ctx.lineWidth = L * 0.003;
      pathOf(ctx, pts, false);
      ctx.stroke();
    }
    for (let i = 0; i < 10; i++) {
      const x = 0.2 + r() * 0.2;
      const yt = body.topAt(x), yb = body.botAt(x);
      const y = yt + (yb - yt) * (0.25 + r() * 0.35);
      const c = T(V(x, y));
      ctx.fillStyle = rgba(col("#1F1C22"), 0.7);
      ctx.beginPath();
      ctx.arc(c.x, c.y, L * (0.0035 + r() * 0.002), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (f.pattern === "wels") {
    // Marmorerad: mörka oregelbundna fläckar, tätast på ryggen.
    for (let i = 0; i < 70; i++) {
      const x = 0.05 + r() * (f.xPed - 0.04);
      const yt = body.topAt(x), yb = body.botAt(x);
      const y = yt + (yb - yt) * Math.pow(r(), 1.4) * 0.8;
      const c = T(V(x, y));
      ctx.fillStyle = rgba(col("#262A1E"), 0.24 + r() * 0.18);
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, L * (0.008 + r() * 0.014), L * (0.005 + r() * 0.008), r() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.pattern === "cod") {
    // Tätt med små bruna prickar på rygg och sida.
    for (let i = 0; i < 170; i++) {
      const x = 0.04 + r() * (f.xPed - 0.04);
      const yt = body.topAt(x), yb = body.botAt(x);
      const y = yt + (yb - yt) * (0.04 + r() * 0.6);
      const c = T(V(x, y));
      ctx.fillStyle = rgba(col("#4A4026"), 0.32 + r() * 0.2);
      ctx.beginPath();
      ctx.arc(c.x, c.y, L * (0.0025 + r() * 0.0035), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.pattern === "mackerel") {
    // Mörka vågiga tvärband på ryggen.
    ctx.save();
    ctx.lineCap = "round";
    for (let k = 0; k < 26; k++) {
      const x0 = 0.2 + k * 0.025;
      if (x0 > f.xPed - 0.02) break;
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const x = x0 + Math.sin(t * Math.PI * 2 + k) * 0.007 + t * 0.012;
        const yt = body.topAt(x), yb = body.botAt(x);
        pts.push(T(V(x, yt + (yb - yt) * (0.02 + t * 0.4))));
      }
      ctx.strokeStyle = rgba(col("#13232A"), 0.62);
      ctx.lineWidth = L * (0.0045 + (k % 3) * 0.0012);
      pathOf(ctx, pts, false);
      ctx.stroke();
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

