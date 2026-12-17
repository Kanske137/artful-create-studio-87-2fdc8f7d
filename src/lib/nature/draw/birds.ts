// Fåglar ritade i kod (akvarell + tusch) för Fågelplansch. Utforskning.
// Fågeln sitter på en kvist i profil med näbben åt vänster. Kroppen byggs
// av en silhuett (huvud + kropp) och färgfält klipps in i den.
import { rng, mix, rgba, shade } from "@/lib/kids/colors";
import { grainPattern } from "./grain";
import { V, makeStyle, ink, wash, type P } from "./flowers";

const add = (a, b) => V(a.x + b.x, a.y + b.y);
const rot = (a, t) => V(a.x * Math.cos(t) - a.y * Math.sin(t), a.x * Math.sin(t) + a.y * Math.cos(t));

function spline(pts, n = 8, closed = false) {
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
function pathOf(ctx, pts, closed = true) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  if (closed) ctx.closePath();
}
function circlePts(c, r, n = 28) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(V(c.x + Math.cos((i / n) * Math.PI * 2) * r, c.y + Math.sin((i / n) * Math.PI * 2) * r));
  return out;
}

/**
 * Arter. Koordinater i enheter av fågelns storlek (1 = kroppens längd utan stjärt),
 * x åt vänster är framåt (näbben), y nedåt. Kroppen lutar uppåt framåt.
 */
export const BIRDS = {
  talgoxe: {
    name: "Talgoxe", latin: "Parus major",
    beak: { len: 0.13, h: 0.055, color: "#2A2A2A" },
    head: { r: 0.2 }, tail: { len: 0.5, w: 0.13, color: "#6E7E8E" },
    back: "#8E9A55", belly: "#F0CE4A", wing: "#7F8FA0", bar: "#F4F1E6",
    patches: [
      { kind: "cap", color: "#1E1E1E" },
      { kind: "bib", color: "#1E1E1E" },
      { kind: "stripe", color: "#1E1E1E" },
      { kind: "cheek", color: "#F8F6F0" },
    ],
  },
  blames: {
    name: "Blåmes", latin: "Cyanistes caeruleus",
    beak: { len: 0.09, h: 0.05, color: "#2A2A2A" },
    head: { r: 0.2 }, tail: { len: 0.42, w: 0.12, color: "#5F84C4" },
    back: "#A3AD6C", belly: "#F2D35A", wing: "#5F84C4", bar: "#F4F1E6",
    patches: [
      { kind: "face", color: "#F8F6F0" },
      { kind: "cap", color: "#4F7CC8" },
      { kind: "eyestripe", color: "#22314E" },
      { kind: "collar", color: "#22314E" },
    ],
  },
  domherre: {
    name: "Domherre", latin: "Pyrrhula pyrrhula",
    beak: { len: 0.1, h: 0.085, color: "#1E1E1E", thick: true },
    head: { r: 0.22 }, tail: { len: 0.45, w: 0.14, color: "#1E1E1E" },
    back: "#8A8E95", belly: "#E06A5A", wing: "#2A2A2A", bar: "#D8D8D4",
    patches: [
      { kind: "cheekRed", color: "#E06A5A" },
      { kind: "cap", color: "#1A1A1A" },
      { kind: "chin", color: "#1A1A1A" },
      { kind: "vent", color: "#F4F2EC" },
    ],
  },
  koltrast: {
    name: "Koltrast", latin: "Turdus merula",
    beak: { len: 0.12, h: 0.05, color: "#E3A22E" },
    head: { r: 0.185 }, tail: { len: 0.66, w: 0.13, color: "#1E1B1A" },
    back: "#2A2624", belly: "#2D2927", wing: "#24201E", bar: null,
    eyeRing: "#E3A22E",
    patches: [{ kind: "gloss", color: "#8E8780" }],
  },
  bofink: {
    name: "Bofink", latin: "Fringilla coelebs",
    beak: { len: 0.1, h: 0.065, color: "#8E9DAC", thick: true },
    head: { r: 0.2 }, tail: { len: 0.5, w: 0.13, color: "#3A3533" },
    back: "#8E6449", belly: "#DA977E", wing: "#2E2A29", bar: "#F3EFE6", bar2: "#F3EFE6",
    patches: [
      { kind: "cap", color: "#7D93AE", over: true },
      { kind: "nape", color: "#7D93AE", over: true },
      { kind: "cheekRed", color: "#D88D73" },
      { kind: "rump", color: "#8DA066" },
    ],
  },
  rodhake: {
    name: "Rödhake", latin: "Erithacus rubecula",
    beak: { len: 0.1, h: 0.04, color: "#2A2A2A" },
    head: { r: 0.21 }, tail: { len: 0.45, w: 0.13, color: "#7A6A50" },
    back: "#8C7B5C", belly: "#F1EDE3", wing: "#7E6E52", bar: null,
    patches: [
      { kind: "breast", color: "#E8834A" },
      { kind: "border", color: "#A9B0B6" },
    ],
  },
  // ---------- Fågelplanschen (vanliga fåglar vid fågelbordet)
  grasparv: {
    name: "Gråsparv", latin: "Passer domesticus",
    beak: { len: 0.1, h: 0.075, color: "#3A3836", thick: true },
    head: { r: 0.2 }, tail: { len: 0.46, w: 0.13, color: "#6A5444" },
    back: "#93704C", belly: "#CFCAC0", wing: "#8A6444", bar: "#F2EEE6",
    patches: [
      { kind: "cap", color: "#8E9196", over: true },
      { kind: "poly", color: "#8A4E2C", over: true, pts: [[-0.33, -0.31], [-0.2, -0.36], [-0.1, -0.3], [-0.08, -0.2], [-0.15, -0.17], [-0.26, -0.25]] },
      { kind: "cheek", color: "#E6E3DD" },
      { kind: "poly", color: "#1E1C1A", pts: [[-0.55, -0.15], [-0.46, -0.12], [-0.4, -0.02], [-0.42, 0.1], [-0.5, 0.06], [-0.55, -0.04]] },
      { kind: "streaks", color: "#3A2818", box: [-0.1, -0.33, 0.38, -0.15], n: 26, len: 0.08 },
    ],
    wingMarks: [{ kind: "streaks", color: "#3A2414", box: [-0.05, -0.18, 0.45, 0.06], n: 18, len: 0.1, w: 0.02 }],
  },
  pilfink: {
    name: "Pilfink", latin: "Passer montanus",
    beak: { len: 0.09, h: 0.07, color: "#2A2826", thick: true },
    head: { r: 0.2 }, tail: { len: 0.44, w: 0.12, color: "#6E5442" },
    back: "#9A7450", belly: "#D6D0C2", wing: "#8C6648", bar: "#F4F0E8", bar2: "#F4F0E8",
    patches: [
      { kind: "cap", color: "#8A4426", over: true },
      { kind: "poly", color: "#8A4426", over: true, pts: [[-0.3, -0.36], [-0.16, -0.36], [-0.1, -0.28], [-0.16, -0.26], [-0.28, -0.3]] },
      { kind: "cheek", color: "#F6F3EE" },
      { kind: "poly", color: "#F4F1EA", light: true, alpha: 0.85, pts: [[-0.16, -0.24], [-0.08, -0.24], [-0.06, -0.12], [-0.14, -0.08], [-0.2, -0.14]] },
      { kind: "spot", c: [-0.27, -0.12], r: 0.038, color: "#1A1816" },
      { kind: "chin", color: "#1A1816" },
      { kind: "streaks", color: "#3A2818", box: [-0.06, -0.33, 0.38, -0.16], n: 22, len: 0.08 },
    ],
    wingMarks: [{ kind: "streaks", color: "#3A2414", box: [0.05, -0.1, 0.48, 0.06], n: 14, len: 0.1, w: 0.02 }],
  },
  gronfink: {
    name: "Grönfink", latin: "Chloris chloris",
    beak: { len: 0.11, h: 0.085, color: "#D9B9A6", thick: true },
    head: { r: 0.21 }, tail: { len: 0.42, w: 0.14, color: "#4E5A3A", edge: "#E2CC3A" },
    back: "#748A44", belly: "#B9C75A", wing: "#7D8A84", bar: null,
    patches: [
      { kind: "poly", color: "#8A9488", alpha: 0.55, pts: [[-0.5, -0.27], [-0.42, -0.29], [-0.36, -0.24], [-0.42, -0.19], [-0.5, -0.2]] },
    ],
    wingMarks: [
      { kind: "poly", color: "#5E6A60", alpha: 0.5, pts: [[0.1, 0.0], [0.42, -0.1], [0.56, 0.0], [0.4, 0.06], [0.12, 0.12]] },
      { kind: "poly", color: "#EAD23C", over: true, pts: [[-0.02, 0.06], [0.3, -0.03], [0.5, -0.02], [0.32, 0.03], [0.02, 0.11]] },
    ],
  },
  steglits: {
    name: "Steglits", latin: "Carduelis carduelis",
    beak: { len: 0.13, h: 0.06, color: "#E9DCCB" },
    head: { r: 0.2 }, tail: { len: 0.4, w: 0.13, color: "#1E1C1C", edge: "#F2EEE6" },
    back: "#B58D66", belly: "#EFE8DC", wing: "#1E1C1C", bar: null,
    patches: [
      { kind: "poly", color: "#F7F5F0", light: true, pts: [[-0.46, -0.2], [-0.34, -0.26], [-0.22, -0.2], [-0.2, -0.06], [-0.32, 0.0], [-0.46, -0.06]] },
      { kind: "cap", color: "#161414" },
      { kind: "poly", color: "#161414", pts: [[-0.26, -0.38], [-0.13, -0.33], [-0.1, -0.18], [-0.15, -0.04], [-0.22, -0.08], [-0.2, -0.22], [-0.24, -0.3]] },
      { kind: "poly", color: "#C8302A", over: true, pts: [[-0.56, -0.27], [-0.48, -0.36], [-0.41, -0.35], [-0.42, -0.22], [-0.45, -0.1], [-0.53, -0.07], [-0.57, -0.16]] },
      { kind: "poly", color: "#C9A27A", alpha: 0.7, pts: [[-0.46, 0.0], [-0.28, -0.02], [-0.2, 0.08], [-0.36, 0.16], [-0.48, 0.08]] },
    ],
    wingMarks: [
      { kind: "poly", color: "#F1C52E", over: true, pts: [[-0.12, -0.08], [0.16, -0.17], [0.26, -0.11], [0.0, -0.01], [-0.12, 0.0]] },
      { kind: "dots", color: "#F4F1EA", at: [[0.2, 0.06], [0.3, 0.03], [0.4, 0.0], [0.5, -0.02]], size: 0.018 },
    ],
  },
  notvacka: {
    name: "Nötväcka", latin: "Sitta europaea",
    shape: { tilt: 0.12, legs: 0.75, sx: 1.05 },
    beak: { len: 0.18, h: 0.055, color: "#33363C" },
    head: { r: 0.2 }, tail: { len: 0.28, w: 0.13, color: "#5D6E88" },
    back: "#6F829E", belly: "#E6AE78", wing: "#6A7C96", bar: null,
    patches: [
      { kind: "poly", color: "#F6F2EC", light: true, pts: [[-0.54, -0.17], [-0.42, -0.2], [-0.24, -0.19], [-0.16, -0.1], [-0.26, -0.02], [-0.42, 0.0], [-0.52, -0.08]] },
      { kind: "poly", color: "#1C1D22", pts: [[-0.56, -0.235], [-0.44, -0.265], [-0.28, -0.27], [-0.12, -0.25], [-0.11, -0.21], [-0.28, -0.215], [-0.44, -0.205], [-0.55, -0.205]] },
      { kind: "poly", color: "#A9573A", over: true, alpha: 0.85, pts: [[0.12, 0.2], [0.34, 0.1], [0.44, 0.04], [0.38, 0.15], [0.16, 0.27]] },
    ],
  },
  stjartmes: {
    name: "Stjärtmes", latin: "Aegithalos caudatus",
    shape: { sx: 0.78, sy: 0.92, legs: 0.6 },
    beak: { len: 0.05, h: 0.045, color: "#1E1E1E", thick: true },
    head: { r: 0.22 }, tail: { len: 0.9, w: 0.09, color: "#262222", edge: "#EEEAE4", angle: 0.08 },
    back: "#2A2626", belly: "#F3EFEB", wing: "#2C2828", bar: null,
    eyeRing: "#D9705A", eyeRingW: 0.35, eyeRingR: 1.35,
    patches: [
      { kind: "spot", c: [-0.34, -0.2], r: 0.225, color: "#F6F4F1", light: true },
      { kind: "poly", color: "#D9A1A6", over: true, alpha: 0.85, pts: [[-0.08, -0.29], [0.16, -0.29], [0.3, -0.18], [0.14, -0.16], [-0.04, -0.2]] },
      { kind: "poly", color: "#E7B9BC", over: true, alpha: 0.8, pts: [[0.04, 0.2], [0.28, 0.1], [0.4, 0.04], [0.32, 0.17], [0.1, 0.28]] },
    ],
    wingMarks: [{ kind: "poly", color: "#EDE8E2", light: true, alpha: 0.85, pts: [[0.2, -0.06], [0.44, -0.1], [0.5, -0.06], [0.24, -0.02]] }],
  },
  gardsmyg: {
    name: "Gärdsmyg", latin: "Troglodytes troglodytes",
    shape: { sx: 0.82, sy: 0.95, legs: 0.7, tilt: 0.22 },
    beak: { len: 0.12, h: 0.035, color: "#4A3B30" },
    head: { r: 0.19 }, tail: { len: 0.3, w: 0.11, color: "#6E4C30", angle: -1.15 },
    back: "#7B5535", belly: "#C8AC8A", wing: "#70502F", bar: null,
    patches: [
      { kind: "poly", color: "#E8D9C0", light: true, alpha: 0.85, pts: [[-0.48, -0.275], [-0.36, -0.3], [-0.2, -0.29], [-0.2, -0.265], [-0.36, -0.275], [-0.48, -0.255]] },
      { kind: "bars", color: "#3A2614", box: [0.0, -0.3, 0.45, 0.25], n: 46, len: 0.04, w: 0.008, alpha: 0.5 },
    ],
    wingMarks: [{ kind: "bars", color: "#2E1E10", box: [-0.12, -0.2, 0.55, 0.1], n: 34, len: 0.05, w: 0.009, alpha: 0.55 }],
  },
  sidensvans: {
    name: "Sidensvans", latin: "Bombycilla garrulus",
    beak: { len: 0.075, h: 0.055, color: "#1E1E1E", thick: true },
    head: { r: 0.2 }, tail: { len: 0.42, w: 0.13, color: "#6F6A68", tip: "#F0C23C" },
    crest: { len: 0.9, back: 1.15, color: "#D4B29C" },
    back: "#B28F78", belly: "#C9AE98", wing: "#4A4442", bar: null,
    patches: [
      { kind: "poly", color: "#161414", pts: [[-0.56, -0.22], [-0.46, -0.27], [-0.36, -0.29], [-0.22, -0.33], [-0.15, -0.3], [-0.22, -0.24], [-0.36, -0.2], [-0.48, -0.18]] },
      { kind: "chin", color: "#161414" },
      { kind: "poly", color: "#9A4E34", over: true, alpha: 0.8, pts: [[0.18, 0.18], [0.38, 0.08], [0.44, 0.02], [0.36, 0.14], [0.2, 0.25]] },
      { kind: "rump", color: "#9C9A9A" },
    ],
    wingMarks: [
      { kind: "poly", color: "#F4F0E8", light: true, alpha: 0.9, pts: [[0.06, 0.08], [0.4, 0.0], [0.5, 0.01], [0.12, 0.11]] },
      { kind: "poly", color: "#E9C63C", over: true, pts: [[0.16, 0.04], [0.46, -0.04], [0.56, -0.01], [0.2, 0.08]] },
      { kind: "dots", color: "#C8282A", at: [[0.02, -0.06], [0.1, -0.08], [0.18, -0.1]], size: 0.016 },
    ],
  },
  tofsmes: {
    name: "Tofsmes", latin: "Lophophanes cristatus",
    beak: { len: 0.07, h: 0.045, color: "#1E1E1E" },
    head: { r: 0.205 }, tail: { len: 0.4, w: 0.12, color: "#7D6C56" },
    crest: { len: 0.95, back: 0.35, color: "#DAD6CE", speckle: "#1E1C1A" },
    back: "#8C7A60", belly: "#E7DCC8", wing: "#7A6A54", bar: null,
    patches: [
      { kind: "face", color: "#F6F4F0" },
      { kind: "poly", color: "#161414", pts: [[-0.4, -0.238], [-0.28, -0.236], [-0.21, -0.2], [-0.205, -0.13], [-0.25, -0.085], [-0.31, -0.075], [-0.31, -0.092], [-0.26, -0.104], [-0.228, -0.14], [-0.232, -0.19], [-0.285, -0.222], [-0.4, -0.226]] },
      { kind: "chin", color: "#161414" },
      { kind: "collar", color: "#161414" },
    ],
  },
  svartmes: {
    name: "Svartmes", latin: "Periparus ater",
    shape: { sx: 0.9 },
    beak: { len: 0.08, h: 0.045, color: "#1E1E1E" },
    head: { r: 0.215 }, tail: { len: 0.4, w: 0.12, color: "#5E636A" },
    back: "#767C84", belly: "#E4D7C2", wing: "#666C74", bar: "#F4F1EA", bar2: "#F4F1EA",
    patches: [
      { kind: "cap", color: "#1A1A1A" },
      { kind: "poly", color: "#1A1A1A", pts: [[-0.22, -0.37], [-0.12, -0.27], [-0.16, -0.06], [-0.28, -0.03], [-0.25, -0.2]] },
      { kind: "poly", color: "#1A1A1A", pts: [[-0.55, -0.14], [-0.44, -0.1], [-0.34, -0.04], [-0.36, 0.06], [-0.46, 0.06], [-0.54, 0.0]] },
      { kind: "cheek", color: "#F8F6F0" },
      { kind: "poly", color: "#F8F6F0", light: true, pts: [[-0.21, -0.38], [-0.13, -0.36], [-0.11, -0.3], [-0.16, -0.27], [-0.21, -0.31]] },
    ],
  },
  skata: {
    name: "Skata", latin: "Pica pica",
    shape: { sx: 1.08, sy: 0.98, tilt: 0.26 },
    beak: { len: 0.14, h: 0.075, color: "#1A1A1C", thick: true },
    head: { r: 0.19 }, tail: { len: 1.15, w: 0.12, color: "#1E2A30", gloss: "#2E6A6E" },
    back: "#1C1C20", belly: "#1E1E22", wing: "#1C2030", bar: null, legColor: "#2A2A2C",
    patches: [
      { kind: "poly", color: "#F6F5F2", light: true, pts: [[-0.34, 0.06], [-0.1, 0.0], [0.18, 0.0], [0.36, 0.06], [0.34, 0.13], [0.12, 0.27], [-0.12, 0.29], [-0.3, 0.18]] },
    ],
    wingMarks: [
      { kind: "poly", color: "#F6F5F2", light: true, pts: [[-0.14, -0.17], [0.08, -0.22], [0.2, -0.18], [0.06, -0.12], [-0.1, -0.1]] },
      { kind: "poly", color: "#3A5A9A", over: true, alpha: 0.5, pts: [[0.12, 0.04], [0.42, -0.06], [0.54, 0.0], [0.38, 0.05], [0.14, 0.1]] },
    ],
  },
  gulsparv: {
    name: "Gulsparv", latin: "Emberiza citrinella",
    shape: { sx: 1.05, sy: 0.96 },
    beak: { len: 0.1, h: 0.065, color: "#8A96A2", thick: true },
    head: { r: 0.195 }, tail: { len: 0.55, w: 0.12, color: "#5A4836" },
    back: "#9B7147", belly: "#EFD33A", wing: "#8A6542", bar: null,
    patches: [
      { kind: "spot", c: [-0.34, -0.2], r: 0.2, color: "#F1D63A", light: true },
      { kind: "poly", color: "#7E7A3A", alpha: 0.7, pts: [[-0.44, -0.34], [-0.3, -0.39], [-0.18, -0.34], [-0.2, -0.31], [-0.31, -0.35], [-0.43, -0.31]] },
      { kind: "poly", color: "#7E7A3A", alpha: 0.6, pts: [[-0.36, -0.17], [-0.22, -0.18], [-0.18, -0.11], [-0.22, -0.1], [-0.25, -0.15], [-0.36, -0.15]] },
      { kind: "rump", color: "#B0623A" },
      { kind: "streaks", color: "#4A2E1C", box: [-0.1, -0.33, 0.4, -0.12], n: 22, len: 0.08 },
      { kind: "streaks", color: "#B2643C", box: [-0.4, 0.02, 0.2, 0.24], n: 14, len: 0.07, alpha: 0.5 },
    ],
    wingMarks: [{ kind: "streaks", color: "#3A2414", box: [-0.05, -0.18, 0.45, 0.06], n: 16, len: 0.1, w: 0.02 }],
  },
  stare: {
    name: "Stare", latin: "Sturnus vulgaris",
    shape: { tilt: 0.22, legs: 0.95 },
    beak: { len: 0.19, h: 0.055, color: "#E5BE3A" },
    head: { r: 0.185 }, tail: { len: 0.3, w: 0.13, color: "#2A2826" },
    back: "#26262C", belly: "#2A2830", wing: "#33302E", bar: null, legColor: "#B87A68",
    patches: [
      { kind: "gloss", color: "#5E9A72" },
      { kind: "poly", color: "#8A5A9A", over: true, alpha: 0.35, pts: [[-0.52, -0.1], [-0.38, -0.06], [-0.3, 0.08], [-0.42, 0.14], [-0.5, 0.04]] },
      { kind: "dots", color: "#EFE6CC", box: [-0.5, -0.05, 0.4, 0.28], n: 55, size: 0.011 },
      { kind: "dots", color: "#E6D6AA", box: [-0.15, -0.32, 0.4, -0.12], n: 25, size: 0.01 },
    ],
  },
  kungsfagel: {
    name: "Kungsfågel", latin: "Regulus regulus",
    shape: { sx: 0.8, sy: 0.92, legs: 0.6 },
    beak: { len: 0.06, h: 0.03, color: "#2A2A28" },
    head: { r: 0.22 }, tail: { len: 0.36, w: 0.11, color: "#5E6A3C" },
    back: "#8B9A55", belly: "#DCDCC2", wing: "#5F6A3E", bar: "#F3F2E8",
    eyeR: 1.2,
    patches: [
      { kind: "poly", color: "#E8E8D8", light: true, alpha: 0.7, pts: [[-0.5, -0.27], [-0.38, -0.31], [-0.3, -0.27], [-0.32, -0.18], [-0.42, -0.16], [-0.5, -0.2]] },
      { kind: "poly", color: "#1C1C1A", pts: [[-0.46, -0.37], [-0.34, -0.425], [-0.2, -0.4], [-0.12, -0.33], [-0.17, -0.315], [-0.25, -0.35], [-0.35, -0.36], [-0.45, -0.33]] },
      { kind: "poly", color: "#F2C02E", over: true, pts: [[-0.43, -0.38], [-0.34, -0.42], [-0.22, -0.4], [-0.15, -0.35], [-0.22, -0.355], [-0.34, -0.375]] },
    ],
    wingMarks: [{ kind: "poly", color: "#2A2C1E", alpha: 0.8, pts: [[-0.06, -0.08], [0.16, -0.14], [0.2, -0.1], [-0.02, -0.04]] }],
  },
};

const DEF_TILT = 0.3;
const LEG_TOP = [V(0.02, 0.28), V(0.14, 0.26)];
/** Kroppens proportioner skalas runt den här punkten (nära nacken). */
const ANCHOR = V(-0.19, -0.08);

/**
 * Ritar en fågel. o: { x, y (där fötterna griper kvisten), size (kroppslängd px), id, st, seed, flip }
 *
 * Valfritt per art: shape { sx, sy (kroppens längd och höjd), tilt (hållning),
 * legs (benlängd) }, tail { angle (uppåt < 0), fork, tip, edge, gloss }, crest,
 * wingMarks (fält och streck på vingen), legColor och iris. Utan dem ritas
 * fågeln precis som tidigare.
 */
export function drawBird(ctx, o) {
  const b = BIRDS[o.id];
  const st = o.st;
  const S = o.size;
  const s = o.flip ? -1 : 1;
  const seed = o.seed ?? 3;
  const col = (c) => (st.mode === "vintage" ? mix(mix(c, "#A89070", 0.3), "#F2E6CC", 0.06) : c);
  const sh = b.shape ?? {};
  const sx = sh.sx ?? 1;
  const sy = sh.sy ?? 1;
  const tilt = sh.tilt ?? DEF_TILT;
  const hr = b.head.r;
  const headC = V(-0.34, -0.2);
  // Punkter långt från huvudet skalas runt nacken; huvudet behåller sin form.
  const M = (p) => {
    if (sx === 1 && sy === 1) return p;
    const d = Math.hypot(p.x - headC.x, p.y - headC.y);
    const t = Math.max(0, Math.min(1, (d - hr * 0.9) / (hr * 1.2)));
    const q = V(ANCHOR.x + (p.x - ANCHOR.x) * sx, ANCHOR.y + (p.y - ANCHOR.y) * sy);
    return V(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t);
  };
  // Lokala koordinater: origo i kroppens mitt, lutning uppåt framåt. Benen är
  // lika långa som förut (legs = 1) oavsett kroppens form.
  const legLen = (0.5 - rot(LEG_TOP[0], DEF_TILT).y) * (sh.legs ?? 1);
  const origin = V(o.x, o.y - S * (rot(M(LEG_TOP[0]), tilt).y + legLen));
  const Tn = (m) => {
    const q = rot(V(m.x * s, m.y), tilt * s);
    return V(origin.x + q.x * S, origin.y + q.y * S);
  };
  const T = (p) => Tn(M(p));
  const TP = (pts) => pts.map(T);
  const ex = { tilt, s, S, T, TP, col, headC, hr };

  // ---------- stjärt (bakom). Ritas från den skalade kroppens bakkant, i egen längd.
  const tl = b.tail;
  const tb = M(V(0.38, 0));
  const ta = tl.angle ?? 0;
  const TT = (p) => Tn(add(tb, rot(V(p.x - 0.38, p.y), ta)));
  const TTP = (pts) => pts.map(TT);
  const end = 0.38 + tl.len;
  const tailKeys = tl.fork
    ? [V(0.38, -0.06), V(0.38 + tl.len * 0.6, -tl.w * 0.6), V(end + 0.02, -tl.w * 0.75), V(end - tl.len * tl.fork, 0), V(end + 0.02, tl.w * 0.65), V(0.38 + tl.len * 0.6, tl.w * 0.5), V(0.36, 0.08)]
    : [V(0.38, -0.06), V(0.38 + tl.len * 0.6, -tl.w * 0.6), V(end, -tl.w * 0.55), V(end + 0.02, 0), V(end, tl.w * 0.45), V(0.38 + tl.len * 0.6, tl.w * 0.5), V(0.36, 0.08)];
  const tailPts = TTP(tailKeys);
  const tail = spline(tailPts, 5, true);
  wash(ctx, tail, col(tl.color), st, seed + 1, { edge: 3, base: tailPts[0], baseR: S * 0.3, baseAlpha: 0.3 });
  if (st.mode !== "line" && (tl.tip || tl.edge || tl.gloss)) {
    ctx.save();
    pathOf(ctx, tail);
    ctx.clip();
    if (tl.gloss) {
      ctx.fillStyle = rgba(col(tl.gloss), 0.45);
      pathOf(ctx, spline(TTP([V(0.42, -0.02), V(0.38 + tl.len * 0.7, -tl.w * 0.3), V(end, -tl.w * 0.15), V(0.38 + tl.len * 0.7, tl.w * 0.15), V(0.42, 0.03)]), 5, true));
      ctx.fill();
    }
    if (tl.edge) {
      ctx.fillStyle = rgba(col(tl.edge), 0.92);
      pathOf(ctx, spline(TTP([V(0.4, 0.05), V(0.38 + tl.len * 0.6, tl.w * 0.32), V(end, tl.w * 0.28), V(end + 0.03, tl.w * 0.6), V(0.38 + tl.len * 0.6, tl.w * 0.7), V(0.36, 0.1)]), 5, true));
      ctx.fill();
    }
    if (tl.tip) {
      ctx.fillStyle = rgba(col(tl.tip), 0.95);
      pathOf(ctx, TTP([V(end - tl.len * 0.16, -tl.w), V(end + 0.1, -tl.w), V(end + 0.1, tl.w), V(end - tl.len * 0.16, tl.w)]));
      ctx.fill();
    }
    ctx.restore();
  }
  for (let k = -1; k <= 1; k++) ink(ctx, TTP([V(0.45, k * 0.03), V(0.36 + tl.len, k * tl.w * 0.35)]), st, seed + 2 + k, { w: 0.5, alpha: 0.6 });
  ink(ctx, tail, st, seed + 3, { closed: true, w: 0.9 });

  // ---------- ben och fötter (bakom kroppen)
  const legCol = st.mode === "line" ? undefined : col(b.legColor ?? "#6B5A4C");
  const legTop = LEG_TOP.map(T);
  for (const [i, lt] of legTop.entries()) {
    const foot = V(o.x + (i ? 0.06 : -0.07) * S * s, o.y);
    ink(ctx, [lt, foot], st, seed + 10 + i, { w: 1.4, color: legCol });
    for (const d of [-1, 0.2, 1]) ink(ctx, [foot, V(foot.x + d * S * 0.05 * s, foot.y + S * 0.025)], st, seed + 12 + i + d, { w: 1.0, color: legCol });
  }

  // ---------- tofs (bakom huvudet, som sticker upp)
  if (b.crest) {
    const c = b.crest;
    const at = (a, r = hr) => add(headC, V(Math.cos(a) * r, Math.sin(a) * r));
    const tip = add(headC, V(hr * (c.back ?? 0.7), -hr * (1 + c.len)));
    const keys = [at(-2.0), add(headC, V(-hr * 0.15 + hr * (c.back ?? 0.7) * 0.3, -hr * (1 + c.len * 0.55))), tip, add(headC, V(hr * (0.55 + (c.back ?? 0.7) * 0.35), -hr * (0.95 + c.len * 0.2))), at(-0.45)];
    const crest = spline(TP(keys), 6, true);
    wash(ctx, crest, col(c.color), st, seed + 5, { edge: 2, alpha: 0.9 });
    if (c.speckle && st.mode !== "line") {
      const r = rng(seed + 6);
      ctx.save();
      pathOf(ctx, crest);
      ctx.clip();
      ctx.fillStyle = rgba(col(c.speckle), 0.85);
      for (let i = 0; i < 40; i++) {
        const q = T(add(headC, V(hr * (-0.6 + r() * 2), -hr * (0.6 + r() * (c.len + 0.5)))));
        ctx.beginPath();
        ctx.ellipse(q.x, q.y, S * 0.016, S * 0.007, tilt * s - 0.9 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ink(ctx, crest, st, seed + 7, { closed: true, w: 0.85 });
  }

  // ---------- silhuett: kropp + huvud
  const bodyKeys = [
    V(-0.18, -0.34), // nacke
    V(0.12, -0.3), V(0.36, -0.18), // rygg
    V(0.46, -0.04), // övergump
    V(0.36, 0.12), V(0.12, 0.28), V(-0.12, 0.3), // buk
    V(-0.36, 0.18), V(-0.48, 0.02), // bröst
    V(-0.52, -0.12), // strupe
  ];
  const headPts = circlePts(headC, hr, 30);
  const body = spline(TP(bodyKeys), 6, true);
  const head = TP(headPts);
  // Täck bakgrunden
  ctx.save();
  ctx.fillStyle = st.paper;
  pathOf(ctx, body);
  ctx.fill();
  pathOf(ctx, head);
  ctx.fill();
  ctx.restore();
  if (st.mode !== "line") {
    ctx.save();
    // Klipp till kropp ∪ huvud
    ctx.beginPath();
    body.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    head.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.clip("nonzero");
    ctx.globalCompositeOperation = "multiply";
    // Grund: rygg uppe, buk nere (i fågelns lutande koordinater)
    const top = T(V(0, -0.5)), bot = T(V(0, 0.35));
    const g = ctx.createLinearGradient(top.x, top.y, bot.x, bot.y);
    g.addColorStop(0, rgba(col(b.back), 0.95));
    g.addColorStop(0.45, rgba(col(b.back), 0.85));
    g.addColorStop(0.58, rgba(col(b.belly), 0.9));
    g.addColorStop(1, rgba(col(b.belly), 0.85));
    ctx.fillStyle = g;
    ctx.fillRect(origin.x - S * 1.2, origin.y - S * 1.2, S * 2.4, S * 2.4);
    // Färgfält
    for (const [i, p] of b.patches.entries()) patch(ctx, p, ex, seed + 50 + i);
    // Korn
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = grainPattern(ctx, 13, st.scale);
    ctx.fillRect(origin.x - S * 1.2, origin.y - S * 1.2, S * 2.4, S * 2.4);
    ctx.restore();
  }
  // Konturen: kroppen och huvudets övre båge (inte där de möts)
  ink(ctx, body, st, seed + 20, { closed: true, w: 1.0 });
  const headArc = TP(circlePts(headC, hr, 40).filter((p) => !(p.x > headC.x + hr * 0.2 && p.y > headC.y - hr * 0.1)));
  ink(ctx, headArc.slice(0, -1), st, seed + 21, { w: 1.0 });

  // ---------- vinge
  const wingKeys = [V(-0.16, -0.18), V(0.1, -0.24), V(0.42, -0.12), V(0.56, 0.0), V(0.4, 0.06), V(0.12, 0.12), V(-0.12, 0.08)];
  const wing = spline(TP(wingKeys), 6, true);
  wash(ctx, wing, col(b.wing), st, seed + 30, { edge: 4, base: T(V(-0.1, -0.05)), baseR: S * 0.4, baseAlpha: 0.3 });
  if (b.wingMarks && st.mode !== "line") {
    ctx.save();
    pathOf(ctx, wing);
    ctx.clip();
    ctx.globalCompositeOperation = "multiply";
    for (const [i, p] of b.wingMarks.entries()) patch(ctx, p, ex, seed + 70 + i);
    ctx.restore();
  }
  // Fjädrar: korta bågar längs vingens bakkant
  for (let k = 0; k < 5; k++) {
    const x0 = 0.05 + k * 0.1;
    ink(ctx, TP([V(x0, 0.08 - k * 0.012), V(x0 + 0.12, -0.02 - k * 0.012)]), st, seed + 31 + k, { w: 0.55, alpha: 0.7 });
  }
  if (b.bar && st.mode !== "line") {
    const bar = spline(TP([V(-0.12, -0.13), V(0.1, -0.18), V(0.13, -0.165), V(-0.1, -0.11)]), 5, true);
    ctx.save();
    ctx.fillStyle = rgba(col(b.bar), 0.9);
    pathOf(ctx, bar);
    ctx.fill();
    if (b.bar2) {
      const bar2 = spline(TP([V(0.0, -0.04), V(0.22, -0.085), V(0.245, -0.065), V(0.02, -0.012)]), 5, true);
      ctx.fillStyle = rgba(col(b.bar2), 0.9);
      pathOf(ctx, bar2);
      ctx.fill();
    }
    ctx.restore();
  }
  ink(ctx, wing, st, seed + 32, { closed: true, w: 0.85 });

  // ---------- näbb och öga
  const bk = b.beak;
  const bBase = V(-0.34 - hr * 0.92, -0.2 + 0.01);
  const beak = TP([V(bBase.x + 0.02, bBase.y - bk.h * 0.55), V(bBase.x - bk.len, bBase.y + (bk.thick ? 0.01 : 0.004)), V(bBase.x + 0.02, bBase.y + bk.h * 0.5)]);
  const beakS = bk.thick ? spline(beak, 5, true) : beak;
  wash(ctx, beakS, col(bk.color), st, seed + 40, { edge: 2, alpha: 0.7, grain: false });
  ink(ctx, beakS, st, seed + 41, { closed: true, w: 0.85 });
  ink(ctx, TP([V(bBase.x + 0.01, bBase.y + 0.004), V(bBase.x - bk.len * 0.8, bBase.y + 0.006)]), st, seed + 42, { w: 0.5, alpha: 0.6 });
  const eye = T(V(-0.4, -0.23));
  const er = S * 0.032 * (b.eyeR ?? 1);
  ctx.save();
  if (b.iris && st.mode !== "line") {
    // Ljus iris (kajan): ring runt en liten pupill.
    ctx.fillStyle = col(b.iris);
    ctx.beginPath();
    ctx.arc(eye.x, eye.y, er * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(20,18,16,0.6)";
    ctx.lineWidth = Math.max(0.6, er * 0.12);
    ctx.stroke();
    ctx.fillStyle = "#141210";
    ctx.beginPath();
    ctx.arc(eye.x, eye.y, er * 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = st.mode === "line" && st.lineColor ? st.lineColor : "#141210";
    ctx.beginPath();
    ctx.arc(eye.x, eye.y, er, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(eye.x - er * 0.3 * s, eye.y - er * 0.35, er * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (b.eyeRing) {
    // Koltrastens gula ögonring (stjärtmesens röda är smalare).
    ctx.strokeStyle = st.mode === "line" ? st.lineColor ?? st.ink : col(b.eyeRing);
    ctx.lineWidth = st.mode === "line" ? Math.max(1, er * 0.22) : er * (b.eyeRingW ?? 0.5);
    ctx.beginPath();
    ctx.arc(eye.x, eye.y, er * (b.eyeRingR ?? 1.45), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function patch(ctx, p, ex, seed) {
  const { T, TP, S, col, headC, hr, tilt, s } = ex;
  const fill = (pts, a = p.alpha ?? 0.92) => {
    // over: fältet målas ovanpå (blågrå hjässa på brun grund) i stället för att multipliceras.
    if (p.over) {
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.fillStyle = rgba(col(p.color), a);
    pathOf(ctx, spline(TP(pts), 6, true));
    ctx.fill();
    if (p.over) ctx.restore();
  };
  const lighten = (pts) => {
    // Vita fält: rita med source-over så att de blir ljusa på mörk grund
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = rgba(col(p.color), p.alpha ?? 0.95);
    pathOf(ctx, spline(TP(pts), 6, true));
    ctx.fill();
    ctx.restore();
  };
  // Streck i en ruta (x0, y0, x1, y1) i fågelns koordinater: längs kroppen
  // (streaks, ryggens fjädrar) eller tvärs (bars, gärdsmygens vattring).
  const strokes = (across) => {
    const r = rng(seed);
    const [x0, y0, x1, y1] = p.box;
    const len = p.len ?? 0.07;
    ctx.save();
    ctx.strokeStyle = rgba(col(p.color), p.alpha ?? 0.6);
    ctx.lineCap = "round";
    ctx.lineWidth = S * (p.w ?? 0.013);
    for (let i = 0; i < (p.n ?? 20); i++) {
      const c = V(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0));
      const j = (r() - 0.5) * 0.25;
      const a = across ? T(V(c.x - len * 0.15, c.y - len / 2)) : T(V(c.x - len / 2, c.y - len * j));
      const bb = across ? T(V(c.x + len * 0.15, c.y + len / 2)) : T(V(c.x + len / 2, c.y + len * j));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(bb.x, bb.y);
      ctx.stroke();
    }
    ctx.restore();
  };
  const hx = headC.x, hy = headC.y;
  switch (p.kind) {
    case "cap":
      fill([V(hx - hr * 1.05, hy - hr * 0.05), V(hx - hr * 0.5, hy - hr * 1.05), V(hx + hr * 0.6, hy - hr * 1.0), V(hx + hr * 1.15, hy - hr * 0.3), V(hx + hr * 0.6, hy - hr * 0.05), V(hx - hr * 0.3, hy - hr * 0.25)]);
      break;
    case "bib":
      fill([V(hx - hr * 1.05, hy + hr * 0.1), V(hx - hr * 0.2, hy + hr * 0.35), V(hx + hr * 0.4, hy + hr * 1.1), V(hx - hr * 0.1, hy + hr * 1.6), V(hx - hr * 0.9, hy + hr * 1.2), V(hx - hr * 1.2, hy + hr * 0.5)]);
      break;
    case "stripe":
      fill([V(-0.34, 0.0), V(-0.24, 0.02), V(-0.06, 0.26), V(0.06, 0.34), V(-0.02, 0.36), V(-0.2, 0.2), V(-0.38, 0.06)]);
      break;
    case "cheek":
      lighten([V(hx - hr * 0.6, hy + hr * 0.05), V(hx + hr * 0.1, hy - hr * 0.05), V(hx + hr * 0.75, hy + hr * 0.2), V(hx + hr * 0.3, hy + hr * 0.6), V(hx - hr * 0.5, hy + hr * 0.45)]);
      break;
    case "face":
      lighten([V(hx - hr * 1.0, hy - hr * 0.2), V(hx + hr * 0.6, hy - hr * 0.5), V(hx + hr * 1.0, hy + hr * 0.3), V(hx + hr * 0.2, hy + hr * 0.9), V(hx - hr * 0.9, hy + hr * 0.6)]);
      break;
    case "eyestripe":
      fill([V(hx - hr * 1.0, hy - hr * 0.12), V(hx + hr * 1.0, hy - hr * 0.05), V(hx + hr * 1.05, hy + hr * 0.12), V(hx - hr * 0.95, hy + hr * 0.08)]);
      break;
    case "collar":
      fill([V(hx + hr * 0.7, hy - hr * 0.1), V(hx + hr * 1.15, hy + hr * 0.4), V(hx + hr * 0.5, hy + hr * 1.0), V(hx - hr * 0.6, hy + hr * 1.05), V(hx - hr * 0.5, hy + hr * 0.85), V(hx + hr * 0.4, hy + hr * 0.75), V(hx + hr * 0.85, hy + hr * 0.35)]);
      break;
    case "cheekRed":
      fill([V(hx - hr * 0.7, hy + hr * 0.15), V(hx + hr * 0.5, hy - hr * 0.1), V(hx + hr * 1.1, hy + hr * 0.5), V(hx + hr * 0.4, hy + hr * 1.3), V(hx - hr * 0.6, hy + hr * 1.1)], 0.85);
      break;
    case "chin":
      fill([V(hx - hr * 1.05, hy + hr * 0.05), V(hx - hr * 0.55, hy + hr * 0.25), V(hx - hr * 0.6, hy + hr * 0.6), V(hx - hr * 1.05, hy + hr * 0.45)]);
      break;
    case "vent":
      lighten([V(0.1, 0.18), V(0.38, 0.08), V(0.44, 0.0), V(0.3, 0.2), V(0.1, 0.3)]);
      break;
    case "breast":
      fill([V(hx - hr * 1.02, hy - hr * 0.3), V(hx - hr * 0.1, hy - hr * 0.5), V(hx + hr * 0.25, hy + hr * 0.4), V(-0.2, 0.1), V(-0.34, 0.18), V(-0.48, 0.02), V(-0.54, -0.12)], 0.9);
      break;
    case "gloss":
      // Svag glans längs ryggen på en svart fågel.
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = rgba(col(p.color), 0.28);
      pathOf(ctx, spline(TP([V(-0.16, -0.3), V(0.12, -0.27), V(0.34, -0.17), V(0.3, -0.13), V(0.08, -0.21), V(-0.14, -0.25)]), 6, true));
      ctx.fill();
      ctx.restore();
      break;
    case "nape":
      fill([V(hx + hr * 0.4, hy - hr * 0.85), V(-0.12, -0.34), V(0.02, -0.3), V(-0.04, -0.2), V(hx + hr * 0.9, hy + hr * 0.2), V(hx + hr * 0.6, hy - hr * 0.3)]);
      break;
    case "rump":
      fill([V(0.3, -0.16), V(0.44, -0.06), V(0.42, 0.02), V(0.32, -0.04)], 0.85);
      break;
    case "poly":
      (p.light ? lighten : fill)(p.pts.map(([x, y]) => V(x, y)));
      break;
    case "spot":
      (p.light ? lighten : fill)(circlePts(V(p.c[0], p.c[1]), p.r, 16));
      break;
    case "streaks":
      strokes(false);
      break;
    case "bars":
      strokes(true);
      break;
    case "dots": {
      // Prickar (starens vinterdräkt, sidensvansens vaxdroppar): ljusa ovanpå.
      const r = rng(seed);
      const [x0, y0, x1, y1] = p.box ?? [0, 0, 0, 0];
      const at = p.at ?? Array.from({ length: p.n ?? 40 }, () => [x0 + r() * (x1 - x0), y0 + r() * (y1 - y0)]);
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = rgba(col(p.color), p.alpha ?? 0.85);
      for (const [x, y] of at) {
        const q = T(V(x, y));
        const rr = S * (p.size ?? 0.012) * (0.75 + r() * 0.5);
        ctx.beginPath();
        ctx.ellipse(q.x, q.y, rr * 1.25, rr, tilt * s + (r() - 0.5) * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }
    case "border":
      fill([V(hx + hr * 0.25, hy - hr * 0.55), V(hx + hr * 0.75, hy + hr * 0.35), V(-0.12, 0.14), V(-0.16, 0.18), V(hx + hr * 0.55, hy + hr * 0.45), V(hx + hr * 0.1, hy - hr * 0.4)], 0.6);
      break;
  }
}

