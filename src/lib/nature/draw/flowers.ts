// Födelseblommor – blommor ritade i kod (akvarell + tusch). Utforskning, inte i appen än.
// Varje art ritar stjälk, blad och blomhuvud mellan en bas (stjälkens fot) och
// ett huvud. Samma kod ger färg (akvarell), linjeteckning och vintage.
import { rng, mix, rgba, shade, tint } from "@/lib/kids/colors";
import { grainPattern } from "./grain";

// ------------------------------------------------------------ vektorer
export interface P {
  x: number;
  y: number;
}
export type Mode = "color" | "line" | "vintage";
/** Ritstil: färgläge, tusch, skala (linjebredd i förhållande till en 900 px bred tavla) och papperets färg. */
export interface Style {
  mode: Mode;
  ink: string;
  inkW: number;
  scale: number;
  paper: string;
  lineColor?: string;
}
export interface StyleOpts {
  ink?: string;
  inkW?: number;
  scale?: number;
  paper?: string;
  lineColor?: string;
}
export interface WashOpts {
  knock?: boolean;
  jitter?: number;
  alpha?: number;
  grain?: boolean;
  base?: P;
  baseR?: number;
  baseAlpha?: number;
  light?: P;
  lightR?: number;
  edge?: number;
  edgeAlpha?: number;
}
export interface InkOpts {
  w?: number;
  wobble?: number;
  closed?: boolean;
  color?: string;
  alpha?: number;
}
interface ShapeOpts extends WashOpts {
  inkW?: number;
  inkAlpha?: number;
}
type Tip = "round" | "point" | "blunt" | "notch" | "fringe";
export interface PetalOpts {
  tip?: Tip;
  belly?: number;
  baseW?: number;
  asym?: number;
}
export interface LeafOpts {
  tip?: Tip;
  belly?: number;
  serrate?: number;
  squash?: number;
  veins?: boolean;
  bend?: number;
  sideVeins?: boolean;
}
/** Stjälkens kurva: punkter, punkt och riktning vid t (0–1) och längd. */
export interface Curve {
  pts: P[];
  at?: (t: number) => P;
  tan: (t: number) => P;
  L?: number;
}
/** En blomma ritas mellan stjälkens fot (base) och blomhuvudet (head); size är huvudets radie. */
export interface FlowerSpec {
  base: P;
  head: P;
  size: number;
  bend?: number;
  seed?: number;
  flip?: boolean;
  tilt?: number;
  leafScale?: number;
}
export type FlowerFn = (ctx: CanvasRenderingContext2D, spec: FlowerSpec, st: Style) => void;

export const V = (x: number, y: number): P => ({ x, y });
const add = (a, b) => V(a.x + b.x, a.y + b.y);
const sub = (a, b) => V(a.x - b.x, a.y - b.y);
const mul = (a, s) => V(a.x * s, a.y * s);
const len = (a) => Math.hypot(a.x, a.y);
const norm = (a) => {
  const l = len(a) || 1;
  return V(a.x / l, a.y / l);
};
const perp = (a) => V(-a.y, a.x);
const rot = (a, t) => V(a.x * Math.cos(t) - a.y * Math.sin(t), a.x * Math.sin(t) + a.y * Math.cos(t));
const lerp = (a, b, t) => V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
const ang = (a) => Math.atan2(a.y, a.x);

function cubic(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return V(
    u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  );
}
function cubicPts(p0, p1, p2, p3, n = 24) {
  const out = [];
  for (let i = 0; i <= n; i++) out.push(cubic(p0, p1, p2, p3, i / n));
  return out;
}
/** Punkter i lokala koordinater (x längs axeln) → världen: origo, vinkel, skala, plattning. */
function place(pts, o, a, s = 1, squash = 1, squashAngle = 0) {
  return pts.map((p) => {
    let q = V(p.x * s, p.y * s);
    if (squash !== 1) {
      // Platta till i en riktning (perspektiv på ett blomhuvud som lutar).
      q = rot(q, -squashAngle);
      q = V(q.x, q.y * squash);
      q = rot(q, squashAngle);
    }
    return add(o, rot(q, a));
  });
}

// ------------------------------------------------------------ stil
/**
 * mode: "color" (akvarell + tusch), "line" (bara tusch), "vintage" (dämpade färger, sepia).
 * scale: linjebredd och detaljer i förhållande till en tavla som är 900 px bred.
 */
export function makeStyle(mode: Mode = "color", o: StyleOpts = {}): Style {
  return {
    mode,
    ink: o.ink ?? (mode === "vintage" ? "#4A3826" : "#3B3430"),
    inkW: o.inkW ?? (mode === "line" ? 1.35 : 1.15),
    scale: o.scale ?? 1,
    paper: o.paper ?? "#FBF8F2",
    // Linjeteckning: färgen på tuschen (svart, grafit, guld …).
    lineColor: o.lineColor,
  };
}
const col = (st, c) => (st.mode === "vintage" ? mix(mix(c, "#A89070", 0.32), "#F2E6CC", 0.08) : c);

function smoothNoise(pts, amp, seed, closed = true) {
  if (!amp) return pts;
  const r = rng(seed);
  const ph1 = r() * 6.28, ph2 = r() * 6.28, f1 = 2 + Math.floor(r() * 3), f2 = 5 + Math.floor(r() * 4);
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const nn = norm(perp(sub(b, a)));
    const t = (i / n) * Math.PI * 2;
    const d = amp * (Math.sin(t * f1 + ph1) * 0.6 + Math.sin(t * f2 + ph2) * 0.4);
    return add(p, mul(nn, d));
  });
}
function pathOf(ctx, pts, closed = true) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  if (closed) ctx.closePath();
}

/**
 * Akvarellfyllning av en form: täcker det som ligger bakom (papperets färg),
 * lägger tre tunna lager med lite olika kant och mörkar kanten inåt.
 * o.base: punkt där färgen är mörkast (bladfäste, blommans mitt).
 */
export function wash(ctx: CanvasRenderingContext2D, pts: P[], color: string, st: Style, seed = 1, o: WashOpts = {}): void {
  ctx.save();
  if (o.knock !== false) {
    pathOf(ctx, pts);
    ctx.fillStyle = st.paper;
    ctx.fill();
  }
  if (st.mode === "line") {
    ctx.restore();
    return;
  }
  const c = col(st, color);
  const amp = (o.jitter ?? 1.1) * st.scale;
  ctx.globalCompositeOperation = "multiply";
  const a = o.alpha ?? 0.3;
  // Färgen hamnar lite vid sidan av tuschen, som när man målar för hand.
  const r = rng(seed * 7 + 3);
  const off = V((r() - 0.5) * 2.4 * st.scale, (r() - 0.5) * 2.4 * st.scale);
  for (let k = 0; k < 3; k++) {
    const p2 = smoothNoise(pts, amp * (0.6 + k * 0.5), seed + k * 17).map((p) => add(p, off));
    pathOf(ctx, p2);
    ctx.fillStyle = rgba(c, a);
    ctx.fill();
  }
  pathOf(ctx, pts);
  ctx.clip();
  if (o.grain !== false) {
    // Pigmentkorn
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = grainPattern(ctx, 5 + (seed % 7), st.scale);
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    const x0 = Math.min(...xs), y0 = Math.min(...ys);
    ctx.fillRect(x0 - 2, y0 - 2, Math.max(...xs) - x0 + 4, Math.max(...ys) - y0 + 4);
    ctx.globalAlpha = 1;
  }
  if (o.base) {
    const R = o.baseR ?? 40 * st.scale;
    const g = ctx.createRadialGradient(o.base.x, o.base.y, 0, o.base.x, o.base.y, R);
    g.addColorStop(0, rgba(shade(c, 0.25), o.baseAlpha ?? 0.45));
    g.addColorStop(1, rgba(shade(c, 0.25), 0));
    ctx.fillStyle = g;
    ctx.fillRect(o.base.x - R, o.base.y - R, R * 2, R * 2);
  }
  if (o.light) {
    // Ljus fläck (glans) mot spetsen.
    const R = o.lightR ?? 20 * st.scale;
    const g = ctx.createRadialGradient(o.light.x, o.light.y, 0, o.light.x, o.light.y, R);
    g.addColorStop(0, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = g;
    ctx.fillRect(o.light.x - R, o.light.y - R, R * 2, R * 2);
    ctx.globalCompositeOperation = "multiply";
  }
  pathOf(ctx, pts);
  ctx.lineWidth = (o.edge ?? 5) * 0.8 * st.scale;
  ctx.strokeStyle = rgba(shade(c, 0.18), o.edgeAlpha ?? 0.3);
  ctx.stroke();
  ctx.restore();
}

/** Tuschlinje (öppen eller sluten) med lite handdragen ojämnhet. */
export function ink(ctx: CanvasRenderingContext2D, pts: P[], st: Style, seed = 1, o: InkOpts = {}): void {
  const w = (o.w ?? 1) * st.inkW * st.scale;
  const p2 = smoothNoise(pts, (o.wobble ?? 0.45) * st.scale, seed + 99, !!o.closed);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = st.mode === "line" && st.lineColor ? st.lineColor : o.color ?? st.ink;
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.lineWidth = w;
  pathOf(ctx, p2, !!o.closed);
  ctx.stroke();
  ctx.restore();
}

/** Fylld form med tusch runt: det vanliga sättet att rita ett blad eller kronblad. */
function shape(ctx: CanvasRenderingContext2D, pts: P[], color: string, st: Style, seed: number, o: ShapeOpts = {}): void {
  wash(ctx, pts, color, st, seed, o);
  ink(ctx, pts, st, seed, { closed: true, w: o.inkW ?? 1, alpha: o.inkAlpha ?? 1 });
}

// ------------------------------------------------------------ grundformer
/** Kronblad eller blad i lokala koordinater: fot i origo, spets på (L, 0). */
export function petal(L: number, W: number, o: PetalOpts = {}): P[] {
  const tip = o.tip ?? "round";
  const belly = o.belly ?? 0.55;
  const bw = o.baseW ?? 0.06;
  const tipK = tip === "point" ? 0.2 : tip === "blunt" ? 0.42 : 0.6;
  const tipX = tip === "point" ? 0.82 : 1.04;
  const up = cubicPts(V(0, -W * bw), V(L * belly * 0.55, -W * 0.66), V(L * tipX, -W * tipK), V(L, 0), 18);
  const lo = cubicPts(V(L, 0), V(L * tipX, W * tipK), V(L * belly * 0.55, W * 0.66), V(0, W * bw), 18);
  let pts = [...up, ...lo.slice(1)];
  if (tip === "notch") {
    pts = pts.map((p) => {
      const d = Math.abs(p.y) / (W * 0.5);
      return p.x > L * 0.8 && d < 0.3 ? V(p.x - L * 0.07 * (1 - d / 0.3), p.y) : p;
    });
  }
  if (tip === "fringe") {
    pts = pts.map((p, i) => (p.x > L * 0.72 ? V(p.x + (i % 2 ? 1 : -1) * L * 0.045, p.y) : p));
  }
  if (o.asym) pts = pts.map((p) => (p.y < 0 ? V(p.x, p.y * (1 + o.asym)) : V(p.x, p.y * (1 - o.asym))));
  return pts;
}

function serrate(pts, amp, every = 2) {
  return pts.map((p, i) => {
    if (i % every) return p;
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    return add(p, mul(norm(perp(sub(b, a))), -amp));
  });
}

/** Ett blad med mittnerv och några sidonerver, fäst i `at` med vinkel `a`. */
export function leaf(ctx: CanvasRenderingContext2D, at: P, a: number, L: number, W: number, color: string, st: Style, seed: number, o: LeafOpts = {}): void {
  let pts = petal(L, W, { tip: o.tip ?? "point", belly: o.belly ?? 0.42, baseW: 0.04 });
  if (o.serrate) pts = serrate(pts, o.serrate * st.scale, 2);
  const w = place(pts, at, a, 1, o.squash ?? 1);
  shape(ctx, w, color, st, seed, { base: at, baseR: L * 0.7, baseAlpha: 0.35, edge: 4 });
  if (o.veins !== false) {
    const bend = o.bend ?? 0.06;
    const mid = place(cubicPts(V(0, 0), V(L * 0.3, -W * bend), V(L * 0.6, -W * bend), V(L * 0.92, 0), 12), at, a, 1, o.squash ?? 1);
    ink(ctx, mid, st, seed + 3, { w: 0.6, alpha: 0.75 });
    if (o.sideVeins !== false && L > 30 * st.scale) {
      for (let k = 1; k <= 3; k++) {
        const t = 0.2 + k * 0.18;
        for (const s of [-1, 1]) {
          const v = place([V(L * t, 0), V(L * (t + 0.14), s * W * 0.22)], at, a, 1, o.squash ?? 1);
          ink(ctx, v, st, seed + k * 7 + s, { w: 0.45, alpha: 0.55 });
        }
      }
    }
  }
}

/** Stjälk från bas till huvud, böjd åt sidan. Returnerar punkter och tangenter. */
export function stemCurve(base, head, bend = 0.15) {
  const d = sub(head, base);
  const L = len(d);
  const n = norm(perp(d));
  const p1 = add(add(base, mul(d, 0.35)), mul(n, bend * L * 0.35));
  const p2 = add(add(base, mul(d, 0.7)), mul(n, bend * L * 0.2));
  const pts = cubicPts(base, p1, p2, head, 30);
  const at = (t) => cubic(base, p1, p2, head, t);
  const tan = (t) => norm(sub(cubic(base, p1, p2, head, Math.min(1, t + 0.01)), cubic(base, p1, p2, head, Math.max(0, t - 0.01))));
  return { pts, at, tan, L };
}

/** Stjälk som smal form (två linjer) med grön akvarell. */
export function stem(ctx: CanvasRenderingContext2D, curve: Curve, w: number, color: string, st: Style, seed: number, o: { taper?: number } = {}): void {
  const left = [], right = [];
  curve.pts.forEach((p, i) => {
    const t = i / (curve.pts.length - 1);
    const tn = curve.tan(t);
    const ww = (w * (1 - t * (o.taper ?? 0.35))) / 2;
    left.push(add(p, mul(perp(tn), ww)));
    right.push(add(p, mul(perp(tn), -ww)));
  });
  const poly = [...left, ...right.reverse()];
  wash(ctx, poly, color, st, seed, { edge: 2, jitter: 0.3 });
  ink(ctx, left, st, seed + 1, { w: 0.8 });
  ink(ctx, right.slice().reverse(), st, seed + 2, { w: 0.8 });
}

function dots(ctx, c, R, n, color, st, seed, size = 1) {
  const r = rng(seed);
  ctx.save();
  ctx.fillStyle = st.mode === "line" && st.lineColor ? st.lineColor : color;
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R;
    ctx.beginPath();
    ctx.arc(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, (0.7 + r() * 0.8) * size * st.scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function ellipsePts(c, rx, ry, a = 0, n = 40) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    out.push(add(c, rot(V(Math.cos(t) * rx, Math.sin(t) * ry), a)));
  }
  return out;
}

// ------------------------------------------------------------ färger
export const C = {
  leaf: "#7C9A6A",
  leafDark: "#56764E",
  stem: "#88A574",
  white: "#F4F1EA",
  whiteShade: "#C9CCD6",
  yellow: "#F2C94C",
  gold: "#E9A93A",
  orange: "#EE8C2B",
  red: "#D6453A",
  pink: "#E7A1A9",
  rose: "#D97482",
  violet: "#7457A8",
  lilac: "#9B84C8",
  blue: "#5E7FC6",
  rust: "#C8714E",
  berry: "#C2352F",
  holly: "#3F6B4E",
};

// ------------------------------------------------------------ arterna
// Alla tar (ctx, spec, st) där spec = { base, head, size, bend, seed, tilt }.
// size ≈ blomhuvudets radie i px.

/** Margarit-typ: tusensköna, prästkrage, aster, ringblomma. */
function rayHead(ctx, c, R, st, seed, o) {
  const r = rng(seed);
  const tilt = o.tilt ?? 0;
  const squash = o.squash ?? 0.75;
  const layers = o.layers ?? 1;
  for (let layer = 0; layer < layers; layer++) {
    const n = o.n + layer * 2;
    const Lf = 1 - layer * 0.22;
    // Bakre kronblad först (de som pekar uppåt i perspektivet).
    const order = [...Array(n).keys()].sort((i, j) => Math.sin((j / n) * 6.283 + 0.3) - Math.sin((i / n) * 6.283 + 0.3));
    for (const i of order) {
      const a = (i / n) * Math.PI * 2 + layer * 0.17 + (r() - 0.5) * 0.08;
      const L = R * Lf * (0.86 + r() * 0.2);
      const pts = petal(L, o.w * R * (0.9 + r() * 0.25), { tip: o.tip ?? "round", belly: 0.62, baseW: 0.12 });
      // Kronbladet i huvudets plan, sedan perspektiv.
      const local = pts.map((p) => add(V(R * o.disc * 0.7, 0), p)).map((p) => rot(p, a));
      const w = local.map((p) => add(c, rot(V(p.x, p.y * squash), tilt)));
      const tipP = add(c, rot(V(Math.cos(a) * L, Math.sin(a) * L * squash), tilt));
      shape(ctx, w, o.color(layer), st, seed + i * 13 + layer * 101, {
        base: c,
        baseR: R * 0.9,
        baseAlpha: o.baseAlpha ?? 0.3,
        edge: 3,
        inkW: 0.75,
        light: o.light ? tipP : undefined,
        lightR: R * 0.35,
        grain: o.grain,
      });
    }
  }
  const disc = ellipsePts(c, R * o.disc, R * o.disc * squash, tilt);
  wash(ctx, disc, o.center, st, seed + 5, { base: add(c, rot(V(R * o.disc * 0.3, R * o.disc * 0.4), tilt)), baseR: R * o.disc * 1.2, baseAlpha: 0.5 });
  ink(ctx, disc, st, seed + 6, { closed: true, w: 0.8 });
  dots(ctx, add(c, rot(V(0, R * o.disc * 0.15), tilt)), R * o.disc * 0.75, Math.round(18 + R * 0.4), shade(col(st, o.center), 0.45), st, seed + 7, 0.9);
}

function standardStem(ctx, spec, st, color = C.stem, w = 4) {
  const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.12);
  stem(ctx, curve, w * st.scale, color, st, (spec.seed ?? 1) + 3);
  return curve;
}

function headTilt(curve) {
  // Huvudet lutar efter stjälkens riktning i toppen.
  const t = curve.tan(1);
  return ang(t) + Math.PI / 2;
}

export const SPECIES: Record<string, FlowerFn> = {
  // ---------- januari: snödroppe
  snodroppe(ctx, spec, st) {
    const seed = spec.seed ?? 11;
    const R = spec.size;
    const s = spec.flip ? -1 : 1;
    const d = sub(spec.head, spec.base);
    const dir = norm(d);
    const side = mul(perp(dir), s);
    // Stjälken: rak upp till `top`, sedan en båge över åt sidan och ned.
    const top = add(spec.base, mul(d, 0.86));
    const curve = stemCurve(spec.base, top, spec.bend ?? 0.06);
    // Två blågröna remsblad
    const ls = spec.leafScale ?? 1;
    leaf(ctx, add(spec.base, mul(side, -2)), ang(dir) - s * 0.16, curve.L * 0.6 * ls, R * 0.3 * ls, "#8FA79A", st, seed + 1, { tip: "blunt", belly: 0.5, sideVeins: false });
    leaf(ctx, add(spec.base, mul(side, 2)), ang(dir) + s * 0.2, curve.L * 0.52 * ls, R * 0.28 * ls, "#8FA79A", st, seed + 2, { tip: "blunt", belly: 0.5, sideVeins: false });
    // Stjälk + båge som en enda form
    const arcEnd = add(top, add(mul(side, R * 0.62), mul(dir, -R * 0.12)));
    const arcPts = cubicPts(top, add(top, mul(dir, R * 0.42)), add(arcEnd, add(mul(dir, R * 0.38), mul(side, R * 0.05))), arcEnd, 12);
    const fullPts = [...curve.pts, ...arcPts.slice(1)];
    const full: Curve = {
      pts: fullPts,
      tan: (t) => {
        const i = Math.min(fullPts.length - 2, Math.max(0, Math.floor(t * (fullPts.length - 1))));
        return norm(sub(fullPts[i + 1], fullPts[i]));
      },
    };
    stem(ctx, full, 3 * st.scale, "#93AB95", st, seed + 3, { taper: 0.3 });
    // Hölsterblad vid böjen
    const spatha = place(petal(R * 0.5, R * 0.17, { tip: "point" }), add(top, mul(dir, R * 0.18)), ang(dir) - s * 0.25);
    shape(ctx, spatha, "#B4C6AA", st, seed + 5, { edge: 2 });
    // Blomman hänger rakt ned från bågens slut
    const down = ang(mul(dir, -1)) + s * 0.12;
    const fa = arcEnd;
    const ov = ellipsePts(add(fa, rot(V(R * 0.1, 0), down)), R * 0.11, R * 0.13, down);
    shape(ctx, ov, "#9DBB8A", st, seed + 10, { edge: 2 });
    const fc = add(fa, rot(V(R * 0.2, 0), down));
    const inner = place(petal(R * 0.66, R * 0.34, { tip: "blunt", belly: 0.62 }), fc, down);
    shape(ctx, inner, "#EEF3EA", st, seed + 6, { edge: 3, grain: false });
    const mark = place(petal(R * 0.13, R * 0.2, { tip: "blunt" }), add(fc, rot(V(R * 0.5, 0), down)), down);
    wash(ctx, mark, "#79AE63", st, seed + 7, { knock: false, alpha: 0.65, grain: false });
    for (const [da, Lk, Wk] of [[-0.36, 1.02, 0.5], [0.36, 1.02, 0.5], [0, 1.1, 0.52]]) {
      const pts = place(petal(R * Lk, R * Wk, { tip: "round", belly: 0.64, baseW: 0.1 }), fc, down + da);
      shape(ctx, pts, C.white, st, seed + 8 + da * 10, { base: fc, baseR: R * 0.6, baseAlpha: 0.3, edge: 3, inkW: 0.85, grain: false });
      if (st.mode !== "line") wash(ctx, pts, C.whiteShade, st, seed + 9 + da * 10, { knock: false, alpha: 0.12, base: fc, baseR: R * 0.9, grain: false });
    }
  },

  // ---------- februari: viol
  viol(ctx, spec, st) {
    const seed = spec.seed ?? 21;
    const R = spec.size;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.25);
    // Hjärtformade blad på egna skaft nära basen
    const ls = spec.leafScale ?? 1;
    for (const [t, side, k0] of [[0.18, -1, 1], [0.3, 1, 0.85], [0.45, -1, 0.7]]) {
      const k = k0 * ls;
      const at = curve.at(t);
      const a = ang(curve.tan(t)) + side * 1.0;
      const petEnd = add(at, rot(V(R * 0.9 * k, 0), a));
      ink(ctx, [at, lerp(at, petEnd, 0.5), petEnd], st, seed + t * 100, { w: 0.8 });
      const heart = place(heartLeaf(R * 1.3 * k, R * 1.1 * k), petEnd, a);
      shape(ctx, heart, C.leaf, st, seed + t * 77, { base: petEnd, baseR: R, edge: 4 });
      ink(ctx, place([V(0, 0), V(R * 1.1 * k, 0)], petEnd, a), st, seed + t * 3, { w: 0.5, alpha: 0.7 });
    }
    stem(ctx, curve, 2.8 * st.scale, C.stem, st, seed + 2);
    // Blomman nickar: framsida mot betraktaren, lite lutad.
    const c = spec.head;
    const tilt = headTilt(curve) + (spec.tilt ?? 0);
    const up = (a) => tilt + a;
    const petals = [
      // två övre (bakom), två sidoblad, ett nedre läppblad
      { a: -2.05, L: 1.0, W: 0.62, color: C.violet },
      { a: -1.1, L: 1.0, W: 0.62, color: C.violet },
      { a: 2.75, L: 0.9, W: 0.58, color: C.lilac },
      { a: 0.4, L: 0.9, W: 0.58, color: C.lilac },
      { a: 1.57, L: 1.0, W: 0.78, color: C.lilac, lip: true },
    ];
    for (const p of petals) {
      const pts = place(petal(R * p.L, R * p.W, { tip: "round", belly: 0.6, baseW: 0.15 }), c, up(p.a), 1, 0.9);
      shape(ctx, pts, p.color, st, seed + p.a * 31, { base: c, baseR: R * 0.7, baseAlpha: 0.4, edge: 4, inkW: 0.85 });
      if (p.lip || p.a > 0 && p.a < 3) {
        // Mörka strimmor från svalget
        for (let k = -2; k <= 2; k++) {
          const v = place([V(R * 0.12, k * R * 0.05), V(R * (p.lip ? 0.55 : 0.4), k * R * 0.09)], c, up(p.a));
          ink(ctx, v, st, seed + k * 5 + p.a, { w: 0.5, color: shade(col(st, C.violet), 0.35), alpha: 0.8 });
        }
      }
    }
    // Svalg: vitt med gul fläck
    const throat = ellipsePts(c, R * 0.16, R * 0.13, tilt);
    wash(ctx, throat, "#F6E7A6", st, seed + 3, { alpha: 0.6 });
    ink(ctx, throat, st, seed + 4, { closed: true, w: 0.6 });
  },

  // ---------- mars: påsklilja
  pasklilja(ctx, spec, st) {
    const seed = spec.seed ?? 31;
    const R = spec.size;
    const s = spec.flip ? -1 : 1;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.06);
    const d = sub(spec.head, spec.base);
    const dir = norm(d);
    const ls = spec.leafScale ?? 1;
    leaf(ctx, add(spec.base, V(-3, 0)), ang(dir) - 0.2, curve.L * 0.72 * ls, R * 0.26 * ls, "#82A07A", st, seed + 1, { tip: "blunt", belly: 0.5, sideVeins: false });
    leaf(ctx, add(spec.base, V(3, 0)), ang(dir) + 0.16, curve.L * 0.64 * ls, R * 0.24 * ls, "#82A07A", st, seed + 2, { tip: "blunt", belly: 0.5, sideVeins: false });
    stem(ctx, curve, 3.8 * st.scale, "#8BA97C", st, seed + 3);
    // Blomman nickar lite och tittar åt sidan.
    const face = norm(add(mul(perp(dir), s), mul(dir, -0.15)));
    const c = add(spec.head, mul(face, R * 0.1));
    // Papperslikt hölsterblad
    const sp = place(petal(R * 0.5, R * 0.18, { tip: "point" }), spec.head, ang(dir) - s * 0.55);
    shape(ctx, sp, "#D9CDAA", st, seed + 4, { edge: 2 });
    // Sex breda hylleblad i stjärna, sedda snett (tryckta i blickriktningen)
    const fa = ang(face);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      const pts = petal(R * 0.98, R * 0.62, { tip: "point", belly: 0.58, baseW: 0.25 })
        .map((p) => rot(p, a))
        .map((p) => {
          const q = rot(p, -fa);
          return add(c, rot(V(q.x * 0.58, q.y), fa));
        });
      const tipP = add(c, rot(V(Math.cos(a) * R * 0.98 * 0.58, Math.sin(a) * R * 0.98), fa));
      shape(ctx, pts, "#F7DE77", st, seed + i * 9, { base: c, baseR: R * 0.75, baseAlpha: 0.28, edge: 3, inkW: 0.85, light: tipP, lightR: R * 0.3 });
    }
    // Trumpeten (bikronan) pekar ut åt sidan från mitten
    const Lt = R * 0.62, rB = R * 0.2, rM = R * 0.34;
    const n = perp(face);
    const mouthC = add(c, mul(face, Lt));
    const body = [
      ...cubicPts(add(c, mul(n, rB)), add(add(c, mul(face, Lt * 0.5)), mul(n, rB * 1.05)), add(mouthC, mul(n, rM * 0.95)), add(mouthC, mul(n, rM)), 10),
      ...cubicPts(add(mouthC, mul(n, -rM)), add(mouthC, mul(n, -rM * 0.95)), add(add(c, mul(face, Lt * 0.5)), mul(n, -rB * 1.05)), add(c, mul(n, -rB)), 10),
    ];
    shape(ctx, body, C.gold, st, seed + 70, { base: c, baseR: R * 0.7, baseAlpha: 0.4, edge: 3, inkW: 0.9 });
    const mouth = ellipsePts(mouthC, rM * 0.32, rM, fa, 40).map((p, i) => add(p, mul(norm(sub(p, mouthC)), Math.sin(i * 1.9) * R * 0.03)));
    shape(ctx, mouth, "#F2B847", st, seed + 71, { edge: 4, base: mouthC, baseR: rM * 0.9, baseAlpha: 0.5, inkW: 0.9 });
  },

  // ---------- april: tusensköna (prästkrage som variant)
  tusenskona(ctx, spec, st) {
    const seed = spec.seed ?? 41;
    const R = spec.size;
    const curve = standardStem(ctx, spec, st, C.stem, 3.4);
    for (const [t, side] of [[0.3, -1], [0.55, 1]]) {
      leaf(ctx, curve.at(t), ang(curve.tan(t)) + side * 0.7, R * 1.1 * (spec.leafScale ?? 1), R * 0.32 * (spec.leafScale ?? 1), C.leaf, st, seed + t * 50, { serrate: 1.6, belly: 0.6 });
    }
    rayHead(ctx, spec.head, R, st, seed, {
      n: 24,
      w: 0.2,
      disc: 0.28,
      squash: 0.72,
      tilt: headTilt(curve) + (spec.tilt ?? 0),
      color: () => C.white,
      center: C.yellow,
      tip: "notch",
      baseAlpha: 0.18,
      grain: false,
    });
  },

  // ---------- maj: liljekonvalj
  liljekonvalj(ctx, spec, st) {
    const seed = spec.seed ?? 51;
    const R = spec.size;
    const s = spec.flip ? -1 : 1;
    const d = sub(spec.head, spec.base);
    const L = len(d);
    const dir = norm(d);
    const side = mul(perp(dir), s);
    // Två blad som omsluter stjälken, lite åt andra hållet än blommorna
    const ls = spec.leafScale ?? 1;
    leaf(ctx, spec.base, ang(dir) - s * 0.22, L * 0.86 * ls, R * 1.0 * ls, "#6F9A6B", st, seed + 1, { tip: "point", belly: 0.45, bend: 0.12, sideVeins: false });
    leaf(ctx, spec.base, ang(dir) - s * 0.02, L * 0.72 * ls, R * 0.82 * ls, "#7FA877", st, seed + 2, { tip: "point", belly: 0.45, bend: 0.12, sideVeins: false });
    // Blomstjälken bågar ut åt sidan och böjer ned i toppen
    const top = add(spec.base, add(mul(dir, L * 0.86), mul(side, L * 0.42)));
    const p1 = add(spec.base, add(mul(dir, L * 0.55), mul(side, L * 0.02)));
    const p2 = add(spec.base, add(mul(dir, L * 1.0), mul(side, L * 0.22)));
    const pts = cubicPts(spec.base, p1, p2, top, 40);
    ink(ctx, pts, st, seed + 3, { w: 1.25 });
    const at = (t) => cubic(spec.base, p1, p2, top, t);
    const tanAt = (t) => norm(sub(at(Math.min(1, t + 0.01)), at(Math.max(0, t - 0.01))));
    // Klockor på bågens undersida, jämnt fördelade längs bågen från spetsen och
    // bakåt (mindre mot spetsen), med kort blomskaft.
    const arcLen = [0];
    for (let i = 1; i < pts.length; i++) arcLen.push(arcLen[i - 1] + len(sub(pts[i], pts[i - 1])));
    const total = arcLen[arcLen.length - 1];
    const tAtLen = (l) => {
      const i = arcLen.findIndex((v) => v >= l);
      return i < 0 ? 1 : i / (pts.length - 1);
    };
    const nb = 7;
    let lpos = total * 0.985;
    const items = [];
    for (let i = 0; i < nb; i++) {
      const k = 0.62 + (i / (nb - 1)) * 0.38; // spetsen minst
      const r = R * 0.3 * k;
      items.push({ t: tAtLen(lpos), r, bud: i === 0 });
      lpos -= r * 2.05 + R * 0.03;
      if (lpos < total * 0.35) break;
    }
    for (const [i, it] of items.entries()) {
      const a0 = at(it.t);
      const hang = add(a0, V(s * it.r * 0.1, it.r * 0.95));
      ink(ctx, cubicPts(a0, add(a0, mul(tanAt(it.t), it.r * 0.3)), add(hang, V(0, -it.r * 0.5)), hang, 8), st, seed + i * 3, { w: 0.7 });
      if (it.bud) {
        const bud = ellipsePts(add(hang, V(0, it.r * 0.55)), it.r * 0.5, it.r * 0.62, 0);
        shape(ctx, bud, "#F2F4EA", st, seed + 99, { edge: 2 });
      } else bell(ctx, add(hang, V(0, it.r * 0.95)), it.r, st, seed + i * 17, i < 2);
    }
  },

  // ---------- juni: ros
  ros(ctx, spec, st) {
    const seed = spec.seed ?? 61;
    const R = spec.size;
    const curve = standardStem(ctx, spec, st, "#7E9A68", 4.4);
    // Taggar
    for (const t of [0.25, 0.4, 0.62]) {
      const at = curve.at(t);
      const tn = curve.tan(t);
      const side = t === 0.4 ? -1 : 1;
      const p = perp(tn);
      const thorn = [add(at, mul(tn, -3 * st.scale)), add(add(at, mul(p, side * 7 * st.scale)), mul(tn, 3 * st.scale)), add(at, mul(tn, 3 * st.scale))];
      shape(ctx, thorn, "#9A6B4F", st, seed + t * 100, { edge: 1 });
    }
    // Sammansatt blad med tre småblad
    const ls = spec.leafScale ?? 1;
    for (const [t, side] of [[0.35, -1], [0.55, 1]]) {
      const at = curve.at(t);
      const a = ang(curve.tan(t)) + side * 0.8;
      const rachisEnd = add(at, rot(V(R * 1.1 * ls, 0), a));
      ink(ctx, [at, rachisEnd], st, seed + t * 9, { w: 0.8 });
      leaf(ctx, rachisEnd, a, R * 0.62 * ls, R * 0.38 * ls, C.leafDark, st, seed + t * 31, { serrate: 1.3, belly: 0.5 });
      for (const ss of [-1, 1]) {
        const lp = add(at, rot(V(R * 0.55 * ls, 0), a));
        leaf(ctx, lp, a + ss * 0.9, R * 0.5 * ls, R * 0.32 * ls, C.leafDark, st, seed + t * 41 + ss, { serrate: 1.2, belly: 0.5 });
      }
    }
    // Blomman: yttre kronblad i en kopp, inre i spiral
    const c = spec.head;
    const tilt = headTilt(curve) + (spec.tilt ?? 0);
    const r = rng(seed);
    // foderblad bakom
    for (const a of [2.3, 0.85]) {
      const sp = place(petal(R * 0.55, R * 0.18, { tip: "point" }), add(c, rot(V(0, R * 0.35), tilt)), tilt + a);
      shape(ctx, sp, "#7E9A68", st, seed + a * 10, { edge: 2 });
    }
    const outer = [
      { a: -2.6, L: 1.02 }, { a: -0.55, L: 1.02 }, { a: 2.65, L: 0.95 }, { a: 0.45, L: 0.95 }, { a: 1.6, L: 0.9 },
    ];
    for (const p of outer) {
      const pts = place(petal(R * p.L, R * 0.95, { tip: "round", belly: 0.7, baseW: 0.3 }), c, tilt + p.a, 1, 0.82);
      shape(ctx, pts, C.pink, st, seed + p.a * 23, { base: c, baseR: R * 0.9, baseAlpha: 0.45, edge: 5, inkW: 0.9 });
    }
    // Inre kopp: överlappande bågar
    const cupC = add(c, rot(V(0, -R * 0.08), tilt));
    const cup = ellipsePts(cupC, R * 0.62, R * 0.5, tilt);
    shape(ctx, cup, C.rose, st, seed + 5, { base: add(cupC, rot(V(0, R * 0.2), tilt)), baseR: R * 0.7, baseAlpha: 0.4, edge: 5, inkW: 0.9 });
    for (let k = 0; k < 4; k++) {
      const rr = R * (0.52 - k * 0.11);
      const off = rot(V((r() - 0.5) * R * 0.08, -R * 0.06 * k), tilt);
      const a0 = tilt + Math.PI * (1.05 + k * 0.35);
      const arc = [];
      for (let i = 0; i <= 16; i++) {
        const t = a0 + (i / 16) * Math.PI * (1.15 - k * 0.12);
        arc.push(add(add(cupC, off), V(Math.cos(t) * rr, Math.sin(t) * rr * 0.75)));
      }
      ink(ctx, arc, st, seed + k * 41, { w: 0.85 });
    }
    // Spiral i mitten
    const sp = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const aa = tilt + t * Math.PI * 3.2;
      const rr = R * 0.06 + t * R * 0.16;
      sp.push(add(add(cupC, rot(V(0, -R * 0.2), tilt)), V(Math.cos(aa) * rr, Math.sin(aa) * rr * 0.7)));
    }
    ink(ctx, sp, st, seed + 99, { w: 0.85 });
  },

  // ---------- juli: riddarsporre
  riddarsporre(ctx, spec, st) {
    const seed = spec.seed ?? 71;
    const R = spec.size;
    const curve = standardStem(ctx, spec, st, C.stem, 3.6);
    // Fjäderlika blad längst ned
    for (const [t, side] of [[0.12, -1], [0.2, 1], [0.3, -1]]) {
      const at = curve.at(t);
      const a = ang(curve.tan(t)) + side * 0.9;
      for (let k = -1; k <= 1; k++) {
        const end = add(at, rot(V(R * (1.0 - Math.abs(k) * 0.2) * (spec.leafScale ?? 1), 0), a + k * 0.35));
        ink(ctx, cubicPts(at, lerp(at, end, 0.3), lerp(at, end, 0.7), end, 6), st, seed + t * 70 + k, { w: 1.6, color: st.mode === "line" ? undefined : col(st, C.leafDark), alpha: st.mode === "line" ? 1 : 0.9 });
      }
    }
    // Blomax: blommor från 45 % till toppen, knoppar överst
    const n = 11;
    for (let i = 0; i < n; i++) {
      const t = 0.42 + (i / (n - 1)) * 0.58;
      const at = curve.at(t);
      const tn = curve.tan(t);
      const side = i % 2 ? 1 : -1;
      const k = 1 - (i / n) * 0.65;
      const pos = add(at, mul(perp(tn), side * R * 0.35 * k));
      ink(ctx, [at, pos], st, seed + i, { w: 0.6 });
      if (i < n - 3) floret(ctx, pos, R * 0.42 * k, ang(tn) + side * 0.4, C.blue, st, seed + i * 13);
      else {
        const bud = ellipsePts(pos, R * 0.12 * k + 2, R * 0.18 * k + 2, ang(tn) + Math.PI / 2);
        shape(ctx, bud, "#8EA6DA", st, seed + i * 7, { edge: 2 });
      }
    }
  },

  // ---------- augusti: vallmo
  vallmo(ctx, spec, st) {
    const seed = spec.seed ?? 81;
    const R = spec.size;
    const curve = standardStem(ctx, spec, st, "#8DA67A", 3.4);
    // Hår på stjälken
    const r = rng(seed);
    for (let i = 0; i < 18; i++) {
      const t = 0.1 + r() * 0.85;
      const at = curve.at(t);
      const tn = curve.tan(t);
      const s = r() < 0.5 ? -1 : 1;
      ink(ctx, [add(at, mul(perp(tn), s * 2 * st.scale)), add(add(at, mul(perp(tn), s * 6 * st.scale)), mul(tn, 2 * st.scale))], st, seed + i, { w: 0.4, alpha: 0.6 });
    }
    // Flikiga blad vid basen
    for (const [t, side] of [[0.12, -1], [0.22, 1]]) {
      leaf(ctx, curve.at(t), ang(curve.tan(t)) + side * 0.75, R * 1.3 * (spec.leafScale ?? 1), R * 0.45 * (spec.leafScale ?? 1), "#8AA27C", st, seed + t * 60, { serrate: 3.2, belly: 0.5 });
    }
    // Knopp på eget skaft
    const budAt = curve.at(0.45);
    const budEnd = add(budAt, V(R * 0.9 * (spec.flip ? -1 : 1), -R * 0.3));
    const bc = stemCurve(budAt, budEnd, 0.4);
    ink(ctx, bc.pts, st, seed + 9, { w: 1.1 });
    const bud = ellipsePts(add(budEnd, V(0, R * 0.22)), R * 0.17, R * 0.26, 0.4);
    shape(ctx, bud, "#8DA67A", st, seed + 10, { edge: 2 });
    // Fyra breda, skrynkliga kronblad i en skål
    const c = spec.head;
    const tilt = headTilt(curve) + (spec.tilt ?? 0);
    const cupPetals = [
      { a: -2.5, L: 1.05, W: 1.15, col: C.red },
      { a: -0.65, L: 1.05, W: 1.15, col: C.red },
      { a: 2.55, L: 0.98, W: 1.08, col: "#E0573F" },
      { a: 0.6, L: 0.98, W: 1.08, col: "#E0573F" },
    ];
    for (const p of cupPetals) {
      let pts = petal(R * p.L, R * p.W, { tip: "round", belly: 0.72, baseW: 0.2 });
      pts = smoothNoise(pts, R * 0.035, seed + p.a * 5);
      const w = place(pts, c, tilt + p.a, 1, 0.85);
      shape(ctx, w, p.col, st, seed + p.a * 17, { base: c, baseR: R * 0.55, baseAlpha: 0.6, edge: 6, inkW: 0.9, jitter: 2 });
      // Veck
      for (let k = -1; k <= 1; k++) {
        const v = place([V(R * 0.25, k * R * 0.12), V(R * 0.75, k * R * 0.32)], c, tilt + p.a, 1, 0.85);
        ink(ctx, v, st, seed + k + p.a, { w: 0.4, alpha: 0.45 });
      }
    }
    // Svarta fläckar vid basen och ståndare
    const stamR = R * 0.32;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const p0 = add(c, rot(V(Math.cos(a) * R * 0.12, Math.sin(a) * R * 0.1), tilt));
      const p1 = add(c, rot(V(Math.cos(a) * stamR, Math.sin(a) * stamR * 0.8), tilt));
      ink(ctx, [p0, p1], st, seed + i * 3, { w: 0.5, color: "#2A2522" });
      dots(ctx, p1, 1, 1, "#2A2522", st, seed + i, 1.6);
    }
    const pod = ellipsePts(c, R * 0.13, R * 0.12, tilt);
    shape(ctx, pod, "#5E6E4A", st, seed + 40, { edge: 2 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ink(ctx, [c, add(c, rot(V(Math.cos(a) * R * 0.12, Math.sin(a) * R * 0.11), tilt))], st, seed + 50 + i, { w: 0.5 });
    }
  },

  // ---------- september: aster
  aster(ctx, spec, st) {
    const seed = spec.seed ?? 91;
    const R = spec.size;
    const curve = standardStem(ctx, spec, st, C.stem, 3.2);
    for (const [t, side] of [[0.3, 1], [0.5, -1], [0.68, 1]]) {
      leaf(ctx, curve.at(t), ang(curve.tan(t)) + side * 0.65, R * 0.9 * (spec.leafScale ?? 1), R * 0.22 * (spec.leafScale ?? 1), C.leaf, st, seed + t * 40, { belly: 0.5 });
    }
    rayHead(ctx, spec.head, R, st, seed, {
      n: 30,
      w: 0.12,
      disc: 0.24,
      squash: 0.78,
      tilt: headTilt(curve) + (spec.tilt ?? 0),
      color: () => C.lilac,
      center: "#E9B949",
      tip: "point",
      baseAlpha: 0.35,
    });
  },

  // ---------- oktober: ringblomma
  ringblomma(ctx, spec, st) {
    const seed = spec.seed ?? 101;
    const R = spec.size;
    const curve = standardStem(ctx, spec, st, C.stem, 3.6);
    for (const [t, side] of [[0.25, -1], [0.45, 1]]) {
      leaf(ctx, curve.at(t), ang(curve.tan(t)) + side * 0.7, R * 1.0 * (spec.leafScale ?? 1), R * 0.36 * (spec.leafScale ?? 1), C.leaf, st, seed + t * 40, { tip: "blunt", belly: 0.65 });
    }
    rayHead(ctx, spec.head, R, st, seed, {
      n: 18,
      layers: 3,
      w: 0.26,
      disc: 0.2,
      squash: 0.75,
      tilt: headTilt(curve) + (spec.tilt ?? 0),
      color: (layer) => [C.orange, "#F4A23C", "#F7B54E"][layer],
      center: "#8A5A2B",
      tip: "notch",
      baseAlpha: 0.35,
    });
  },

  // ---------- november: krysantemum
  krysantemum(ctx, spec, st) {
    const seed = spec.seed ?? 111;
    const R = spec.size;
    const curve = standardStem(ctx, spec, st, C.stem, 3.8);
    for (const [t, side] of [[0.3, 1], [0.52, -1]]) {
      leaf(ctx, curve.at(t), ang(curve.tan(t)) + side * 0.75, R * 1.0 * (spec.leafScale ?? 1), R * 0.55 * (spec.leafScale ?? 1), C.leafDark, st, seed + t * 40, { serrate: 3, belly: 0.5 });
    }
    const c = spec.head;
    const tilt = headTilt(curve) + (spec.tilt ?? 0);
    const r = rng(seed);
    // Pompong: många lager av inåtböjda kronblad, ytterst först
    const rings = 6;
    for (let k = 0; k < rings; k++) {
      const n = 22 - k * 2;
      const L = R * (1 - k * 0.14);
      const color = mix(C.rust, "#E9B66A", k / rings);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + k * 0.31 + (r() - 0.5) * 0.1;
        const local = petal(L * 0.55, R * 0.2 * (1 - k * 0.06), { tip: "round", belly: 0.7, baseW: 0.3 }).map((p) => add(V(L * 0.4, 0), p)).map((p) => rot(p, a));
        const w = local.map((p) => add(c, rot(V(p.x, p.y * 0.8), tilt)));
        shape(ctx, w, color, st, seed + k * 100 + i, { base: c, baseR: R * 0.9, baseAlpha: 0.25, edge: 3, inkW: 0.65 });
      }
    }
    const mid = ellipsePts(c, R * 0.18, R * 0.15, tilt);
    shape(ctx, mid, "#EBC27A", st, seed + 3, { edge: 3, inkW: 0.6 });
  },

  // ---------- december: järnek
  jarnek(ctx, spec, st) {
    const seed = spec.seed ?? 121;
    const R = spec.size;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.12);
    ink(ctx, curve.pts, st, seed + 1, { w: 2.2, color: st.mode === "line" ? undefined : col(st, "#6B5440") });
    // Taggiga blad längs kvisten
    for (const [t, side, k] of [[0.35, -1, 1], [0.5, 1, 1.05], [0.68, -1, 0.95], [0.85, 1, 0.85], [0.97, -1, 0.75]]) {
      const at = curve.at(t);
      const a = ang(curve.tan(t)) + side * 0.95;
      let pts = petal(R * 1.15 * k, R * 0.6 * k, { tip: "point", belly: 0.5, baseW: 0.05 });
      pts = pts.map((p, i) => {
        // Spetsiga taggar: dra ut var femte punkt
        if (i % 5 === 0 && p.x > R * 0.15 && p.x < R * 1.05 * k) {
          const out = p.y < 0 ? -1 : 1;
          return V(p.x + R * 0.06, p.y + out * R * 0.12 * k);
        }
        return p;
      });
      const w = place(pts, at, a, 1, 0.9);
      shape(ctx, w, C.holly, st, seed + t * 70, { base: at, baseR: R, baseAlpha: 0.4, edge: 4, light: add(at, rot(V(R * 0.6 * k, -R * 0.08), a)), lightR: R * 0.25 });
      ink(ctx, place([V(0, 0), V(R * 1.05 * k, 0)], at, a, 1, 0.9), st, seed + t * 3, { w: 0.6, alpha: 0.8 });
    }
    // Röda bär i en klase vid toppen
    const bc = add(curve.at(0.62), mul(perp(curve.tan(0.62)), R * 0.2));
    const r = rng(seed);
    for (let i = 0; i < 6; i++) {
      const a = r() * Math.PI * 2, d = r() * R * 0.32;
      const p = add(bc, V(Math.cos(a) * d, Math.sin(a) * d));
      const br = R * (0.15 + r() * 0.04);
      const berry = ellipsePts(p, br, br, 0, 24);
      shape(ctx, berry, C.berry, st, seed + i * 9, { base: add(p, V(br * 0.4, br * 0.4)), baseR: br * 1.5, baseAlpha: 0.5, edge: 2, light: add(p, V(-br * 0.35, -br * 0.35)), lightR: br * 0.6 });
    }
  },
};

// ------------------------------------------------------------ landskapsblommor
Object.assign(SPECIES, {
  // ---------- Närke: gullviva (Primula veris)
  gullviva(ctx, spec, st) {
    const seed = spec.seed ?? 131;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const s = spec.flip ? -1 : 1;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.06);
    const dir = norm(sub(spec.head, spec.base));
    // Bladrosett: skrynkliga, avlånga blad
    for (const [da, k] of [[-0.95, 0.9], [0.85, 0.95], [-0.45, 1.05], [0.4, 1.0]]) {
      const a = ang(dir) + da;
      const L = R * 1.5 * k * ls, Wd = R * 0.62 * k * ls;
      const pts = smoothNoise(petal(L, Wd, { tip: "blunt", belly: 0.62, baseW: 0.05 }), 1.2 * st.scale, seed + da * 9);
      const w = place(pts, spec.base, a);
      shape(ctx, w, "#8DAA72", st, seed + da * 13, { base: spec.base, baseR: L * 0.6, baseAlpha: 0.3, edge: 4 });
      ink(ctx, place([V(0, 0), V(L * 0.9, 0)], spec.base, a), st, seed + da, { w: 0.6, alpha: 0.7 });
      for (let k2 = 1; k2 <= 5; k2++) {
        for (const sd of [-1, 1]) {
          const v = place([V(L * (0.12 + k2 * 0.14), 0), V(L * (0.2 + k2 * 0.14), sd * Wd * 0.34)], spec.base, a);
          ink(ctx, v, st, seed + k2 * 3 + sd + da, { w: 0.4, alpha: 0.5 });
        }
      }
    }
    stem(ctx, curve, 3.2 * st.scale, "#9BB37E", st, seed + 3);
    // Flocken: skaften välver ut från stjälkens topp och blommorna hänger som
    // en nyckelknippa, de flesta åt ena sidan. Bakre raden först.
    const top = spec.head;
    const bell = (x: number, y: number, k: number, sd: number) => {
      const end = V(top.x + x * R * s, top.y + y * R);
      const lift = R * (0.34 + 0.1 * Math.abs(x));
      ink(ctx, cubicPts(top, V(top.x + (end.x - top.x) * 0.3, top.y - lift), V(end.x, Math.min(top.y, end.y) - lift * 0.9), end, 32), st, sd, { w: 0.9, color: st.mode === "line" ? undefined : col(st, "#7F9A62") });
      const a = Math.PI / 2 - x * 0.34 * s;
      const L = R * 0.56 * k;
      const tip = add(end, rot(V(L * 0.94, 0), a));
      // Kronan i foderrörets mynning: gula flikar med en skåra
      for (const da of [-0.95, 0.95, -0.48, 0.48, 0]) {
        const lobe = place(petal(R * 0.33 * k, R * 0.27 * k, { tip: "notch", belly: 0.62, baseW: 0.3 }), add(tip, rot(V(-R * 0.03, 0), a)), a + da);
        shape(ctx, lobe, "#F3C431", st, sd + 11 + da * 7, { edge: 2, inkW: 0.65, base: tip, baseR: R * 0.26 * k, baseAlpha: 0.4 });
      }
      // Uppblåst, blekgrönt foder med åsar
      const calyx = place(petal(L, R * 0.42 * k, { tip: "blunt", belly: 0.5, baseW: 0.07 }), end, a);
      shape(ctx, calyx, "#D3DFA6", st, sd + 5, { base: end, baseR: L * 0.7, baseAlpha: 0.3, edge: 2, inkW: 0.75 });
      for (const w of [-0.2, 0.2]) {
        ink(ctx, place(cubicPts(V(L * 0.08, 0), V(L * 0.35, w * R * 0.46 * k), V(L * 0.7, w * R * 0.46 * k), V(L * 0.92, w * R * 0.24 * k), 6), end, a), st, sd + w * 10, { w: 0.4, alpha: 0.6 });
      }
    };
    const back: Array<[number, number, number]> = [[-0.52, -0.04, 0.86], [0.12, -0.14, 0.86], [0.66, -0.1, 0.88], [1.12, 0.12, 0.86]];
    const front: Array<[number, number, number]> = [[-0.86, 0.2, 0.92], [-0.24, 0.16, 1], [0.38, 0.14, 1.02], [0.9, 0.34, 0.98]];
    back.forEach(([x, y, k], i) => bell(x, y, k, seed + 40 + i * 23));
    front.forEach(([x, y, k], i) => bell(x, y, k, seed + 140 + i * 23));
    // Små svepeblad där skaften möts
    for (const da of [-0.7, 0, 0.7]) {
      shape(ctx, place(petal(R * 0.24, R * 0.09, { tip: "point" }), V(top.x, top.y + R * 0.03), ang(dir) + da), "#A9BE86", st, seed + 300 + da * 10, { edge: 1, inkW: 0.5 });
    }
  },

  // ---------- Uppland: kungsängslilja (Fritillaria meleagris)
  kungsangslilja(ctx, spec, st) {
    const seed = spec.seed ?? 141;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const s = spec.flip ? -1 : 1;
    const d = sub(spec.head, spec.base);
    const dir = norm(d);
    const top = spec.head;
    const curve = stemCurve(spec.base, top, spec.bend ?? 0.05);
    // Smala, grågröna blad längs stjälken
    for (const [t, side] of [[0.32, -1], [0.5, 1], [0.66, -1]]) {
      leaf(ctx, curve.at(t), ang(curve.tan(t)) + side * 0.35, R * 1.25 * ls, R * 0.12 * ls, "#9AAE98", st, seed + t * 40, { veins: false, belly: 0.4 });
    }
    // Stjälken böjer över så att klockan hänger
    const hookEnd = add(top, add(mul(perp(dir), s * R * 0.35), mul(dir, -R * 0.05)));
    const arc = cubicPts(top, add(top, mul(dir, R * 0.3)), add(hookEnd, mul(dir, R * 0.3)), hookEnd, 10);
    const fullPts = [...curve.pts, ...arc.slice(1)];
    const full: Curve = {
      pts: fullPts,
      tan: (t) => {
        const i = Math.min(fullPts.length - 2, Math.max(0, Math.floor(t * (fullPts.length - 1))));
        return norm(sub(fullPts[i + 1], fullPts[i]));
      },
    };
    stem(ctx, full, 2.6 * st.scale, "#93A88F", st, seed + 3, { taper: 0.25 });
    // Klockan: kantig axel, hänger nedåt
    const c = add(hookEnd, V(0, R * 0.78));
    const bw = R * 0.5, bh = R * 0.82;
    // Breda axlar upptill, raka sidor som smalnar lite mot mynningen, tre spetsar
    const outline = [
      ...cubicPts(V(c.x - bw * 0.18, c.y - bh * 0.95), V(c.x - bw * 1.08, c.y - bh * 0.92), V(c.x - bw * 0.98, c.y + bh * 0.25), V(c.x - bw * 0.78, c.y + bh * 0.72), 14),
      V(c.x - bw * 0.5, c.y + bh * 0.62), V(c.x - bw * 0.25, c.y + bh * 0.8), V(c.x, c.y + bh * 0.66), V(c.x + bw * 0.25, c.y + bh * 0.8), V(c.x + bw * 0.5, c.y + bh * 0.62),
      ...cubicPts(V(c.x + bw * 0.78, c.y + bh * 0.72), V(c.x + bw * 0.98, c.y + bh * 0.25), V(c.x + bw * 1.08, c.y - bh * 0.92), V(c.x + bw * 0.18, c.y - bh * 0.95), 14),
    ];
    wash(ctx, outline, "#A3759F", st, seed + 5, { base: V(c.x + bw * 0.45, c.y + bh * 0.2), baseR: R * 1.0, baseAlpha: 0.4, edge: 4 });
    // Schackrutor: rutnät som följer klockans form, varannan ruta mörk
    if (st.mode !== "line") {
      ctx.save();
      pathOf(ctx, outline);
      ctx.clip();
      ctx.globalCompositeOperation = "multiply";
      const rows = 10, cols = 7;
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          if ((i + j) % 2) continue;
          const y0 = c.y - bh * 0.95 + (i / rows) * bh * 1.75;
          const y1 = y0 + bh * 1.75 / rows;
          const wAt = (y) => bw * (0.35 + 0.7 * Math.sin(Math.min(1, (y - (c.y - bh)) / (bh * 1.6)) * Math.PI * 0.75));
          const xa0 = c.x - wAt(y0) + (j / cols) * 2 * wAt(y0), xa1 = c.x - wAt(y0) + ((j + 1) / cols) * 2 * wAt(y0);
          const xb0 = c.x - wAt(y1) + (j / cols) * 2 * wAt(y1), xb1 = c.x - wAt(y1) + ((j + 1) / cols) * 2 * wAt(y1);
          ctx.beginPath();
          ctx.moveTo(xa0, y0);
          ctx.lineTo(xa1, y0);
          ctx.lineTo(xb1, y1);
          ctx.lineTo(xb0, y1);
          ctx.closePath();
          ctx.fillStyle = rgba(col(st, "#5B2F5E"), 0.3);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    ink(ctx, outline, st, seed + 6, { closed: true, w: 0.95 });
    // Mittnerver
    for (const k of [-0.35, 0.1, 0.5]) {
      ink(ctx, [V(c.x + k * bw * 0.5, c.y - bh * 0.85), V(c.x + k * bw * 0.9, c.y + bh * 0.66)], st, seed + k * 10, { w: 0.45, alpha: 0.5 });
    }
  },

  // ---------- Skåne: prästkrage (Leucanthemum vulgare)
  prastkrage(ctx, spec, st) {
    const seed = spec.seed ?? 151;
    const R = spec.size;
    const curve = standardStem(ctx, spec, st, C.stem, 3.2);
    for (const [t, side] of [[0.25, -1], [0.45, 1], [0.62, -1]]) {
      leaf(ctx, curve.at(t), ang(curve.tan(t)) + side * 0.55, R * 0.85 * (spec.leafScale ?? 1), R * 0.2 * (spec.leafScale ?? 1), C.leaf, st, seed + t * 50, { serrate: 2.4, belly: 0.55, sideVeins: false });
    }
    rayHead(ctx, spec.head, R, st, seed, {
      n: 21, w: 0.24, disc: 0.27, squash: 0.74,
      tilt: headTilt(curve) + (spec.tilt ?? 0),
      color: () => C.white, center: "#F0C43C", tip: "notch", baseAlpha: 0.15, grain: false,
    });
  },

  // ---------- Dalarna: blåklocka (Campanula rotundifolia)
  blaklocka(ctx, spec, st) {
    const seed = spec.seed ?? 161;
    const R = spec.size;
    const s = spec.flip ? -1 : 1;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.1);
    ink(ctx, curve.pts, st, seed + 1, { w: 1.3, color: st.mode === "line" ? undefined : col(st, "#6F8A60") });
    for (const [t, side] of [[0.22, 1], [0.38, -1], [0.52, 1]]) {
      leaf(ctx, curve.at(t), ang(curve.tan(t)) + side * 0.4, R * 0.9 * (spec.leafScale ?? 1), R * 0.08, C.leaf, st, seed + t * 30, { veins: false });
    }
    // Tre klockor på tunna skaft, den översta störst
    const bells = [[1.0, 0, 1.0], [0.72, s, 0.82], [0.58, -s, 0.7]];
    bells.forEach(([t, side, k], i) => {
      const at = curve.at(t);
      const tn = curve.tan(t);
      const end = i === 0 ? add(at, mul(perp(tn), s * R * 0.25)) : add(at, add(mul(perp(tn), side * R * 0.55), mul(tn, R * 0.2)));
      ink(ctx, cubicPts(at, add(at, mul(tn, R * 0.25)), add(end, V(0, -R * 0.15)), end, 6), st, seed + i * 3, { w: 0.7 });
      campanulaBell(ctx, add(end, V(0, R * 0.42 * k)), R * 0.5 * k, st, seed + i * 19, (side || s) * 0.25);
    });
  },

  // ---------- Östergötland: blåklint (Centaurea cyanus)
  blaklint(ctx, spec, st) {
    const seed = spec.seed ?? 171;
    const R = spec.size;
    const curve = standardStem(ctx, spec, st, "#93A88F", 2.8);
    for (const [t, side] of [[0.3, 1], [0.52, -1], [0.7, 1]]) {
      leaf(ctx, curve.at(t), ang(curve.tan(t)) + side * 0.45, R * 1.1 * (spec.leafScale ?? 1), R * 0.12 * (spec.leafScale ?? 1), "#9AAE98", st, seed + t * 40, { veins: false });
    }
    const c = spec.head;
    const tilt = headTilt(curve);
    // Holk: fjällig knopp under blomman
    const inv = place(petal(R * 0.55, R * 0.5, { tip: "round", belly: 0.5, baseW: 0.3 }), add(c, rot(V(0, R * 0.55), tilt)), tilt - Math.PI / 2);
    shape(ctx, inv, "#A9B98F", st, seed + 2, { edge: 2 });
    for (let k = 0; k < 4; k++) {
      const y = R * (0.2 + k * 0.1);
      const arc = [];
      for (let i = 0; i <= 8; i++) arc.push(add(c, rot(V(-R * 0.22 + (i / 8) * R * 0.44, R * 0.55 - y + Math.sin((i / 8) * Math.PI) * R * 0.05), tilt)));
      ink(ctx, arc, st, seed + k * 7, { w: 0.5, alpha: 0.7 });
    }
    // Trattformade småblommor runt kanten, flikiga i spetsen
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = tilt - Math.PI / 2 + (i / (n - 1) - 0.5) * 2.6;
      const base = add(c, rot(V(0, R * 0.05), tilt));
      const L = R * (0.78 + (i % 2) * 0.12);
      const pts = petal(L, R * 0.34, { tip: "fringe", belly: 0.85, baseW: 0.08 });
      const w = place(pts, base, a);
      shape(ctx, w, "#3E6FC4", st, seed + i * 13, { base, baseR: R * 0.5, baseAlpha: 0.35, edge: 3, inkW: 0.75 });
    }
    const mid = ellipsePts(add(c, rot(V(0, -R * 0.05), tilt)), R * 0.2, R * 0.13, tilt);
    shape(ctx, mid, "#384B8C", st, seed + 9, { edge: 2 });
    dots(ctx, add(c, rot(V(0, -R * 0.08), tilt)), R * 0.14, 10, "#1F2A55", st, seed + 10, 1);
  },

  // ---------- Småland: linnea (Linnaea borealis)
  linnea(ctx, spec, st) {
    const seed = spec.seed ?? 181;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const d = sub(spec.head, spec.base);
    const dir = norm(d);
    // Krypande ranka med små runda blad i motsatta par
    const runner = cubicPts(add(spec.base, V(-R * 1.5, R * 0.02)), add(spec.base, V(-R * 0.6, -R * 0.2)), add(spec.base, V(R * 0.6, R * 0.12)), add(spec.base, V(R * 1.5, -R * 0.1)), 24);
    ink(ctx, runner, st, seed, { w: 1.5, color: st.mode === "line" ? undefined : col(st, "#8A6B52") });
    for (let i = 0; i < 7; i++) {
      const p = runner[1 + Math.round(i * 3.7)]!;
      const k = 1 - Math.abs(i - 3) * 0.07;
      for (const sd of [-1, 1]) {
        const a = -Math.PI / 2 + sd * 0.98;
        const lf = place(petal(R * 0.42 * k * ls, R * 0.34 * k * ls, { tip: "round", belly: 0.62, baseW: 0.12 }), p, a);
        shape(ctx, lf, i % 2 ? "#6F9466" : "#7FA374", st, seed + i * 7 + sd, { edge: 2, inkW: 0.75, base: p, baseR: R * 0.3, baseAlpha: 0.3 });
        ink(ctx, place([V(R * 0.05, 0), V(R * 0.32 * k * ls, 0)], p, a), st, seed + i * 9 + sd, { w: 0.4, alpha: 0.6 });
      }
    }
    // Upprätt, rödlätt skaft som delar sig i två nickande klockor
    const fork = add(spec.base, mul(d, 0.8));
    const curve = stemCurve(spec.base, fork, spec.bend ?? 0.05);
    stem(ctx, curve, 2 * st.scale, "#B08A6E", st, seed + 2, { taper: 0.25 });
    for (const sd of [-1, 1]) {
      const end = add(fork, add(mul(perp(dir), sd * R * 0.62), mul(dir, R * 0.12)));
      ink(ctx, cubicPts(fork, add(fork, mul(dir, R * 0.34)), add(end, mul(dir, R * 0.3)), end, 28), st, seed + 3 + sd, { w: 1, color: st.mode === "line" ? undefined : col(st, "#9A7A60") });
      // Klockan: smal upptill, vidgar sig i fem flikar, mörkare rosa inuti
      const down = Math.PI / 2 - sd * 0.16;
      const L = R * 0.95;
      const edgeAt = (t: number, side: number) => V(L * t, side * R * (0.1 + 0.3 * t ** 1.5));
      const bell: P[] = [];
      for (let i = 0; i <= 10; i++) bell.push(edgeAt(i / 10, -1));
      for (const [x, y] of [[1.14, -0.3], [1.0, -0.17], [1.2, 0], [1.0, 0.17], [1.14, 0.3]] as const) bell.push(V(L * x, R * y * 1.15));
      for (let i = 10; i >= 0; i--) bell.push(edgeAt(i / 10, 1));
      const w = place(bell, end, down);
      shape(ctx, w, "#F0AEC0", st, seed + 5 + sd, { edge: 3, inkW: 0.9, base: add(end, rot(V(L * 1.05, 0), down)), baseR: R * 0.55, baseAlpha: 0.45, light: add(end, rot(V(L * 0.45, -R * 0.1), down)), lightR: R * 0.22 });
      for (const y of [-0.16, 0, 0.16]) ink(ctx, place([V(L * 0.3, R * y * 0.5), V(L * 0.95, R * y)], end, down), st, seed + 20 + sd + y * 9, { w: 0.4, alpha: 0.6, color: st.mode === "line" ? undefined : col(st, "#B0536E") });
      shape(ctx, place(petal(R * 0.2, R * 0.2, { tip: "blunt", belly: 0.6, baseW: 0.4 }), add(end, rot(V(-R * 0.06, 0), down)), down), "#9DB07A", st, seed + 30 + sd, { edge: 1, inkW: 0.6 });
    }
  },

  // ---------- Lappland: fjällsippa (Dryas octopetala)
  fjallsippa(ctx, spec, st) {
    const seed = spec.seed ?? 191;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const curve = standardStem(ctx, spec, st, "#8C9A7A", 2.6);
    // Små naggade blad vid basen
    for (const [da, k] of [[-1.1, 1], [1.0, 0.95], [-0.5, 0.85], [0.55, 0.9]]) {
      const a = ang(sub(spec.head, spec.base)) + da;
      let pts = petal(R * 0.9 * k * ls, R * 0.34 * k * ls, { tip: "blunt", belly: 0.55, baseW: 0.06 });
      pts = serrate(pts, 1.6 * st.scale, 2);
      shape(ctx, place(pts, spec.base, a), "#55704E", st, seed + da * 11, { edge: 3, base: spec.base, baseR: R * 0.6 });
    }
    rayHead(ctx, spec.head, R, st, seed, {
      n: 8, w: 0.55, disc: 0.3, squash: 0.8,
      tilt: headTilt(curve) + (spec.tilt ?? 0),
      color: () => C.white, center: "#E9C24A", tip: "round", baseAlpha: 0.12, grain: false,
    });
  },

  // ---------- Värmland: skogsstjärna (Lysimachia europaea)
  skogsstjarna(ctx, spec, st) {
    const seed = spec.seed ?? 201;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const d = sub(spec.head, spec.base);
    const dir = norm(d);
    const whorl = add(spec.base, mul(d, 0.62));
    const curve = stemCurve(spec.base, whorl, spec.bend ?? 0.04);
    stem(ctx, curve, 2.2 * st.scale, "#94A67E", st, seed + 1, { taper: 0.2 });
    // Bladkrans
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const L = R * (1.05 + (i % 2) * 0.15) * ls;
      const pts = petal(L, L * 0.48, { tip: "point", belly: 0.68, baseW: 0.05 }).map((p) => rot(p, a)).map((p) => add(whorl, V(p.x, p.y * 0.42)));
      shape(ctx, pts, i % 2 ? "#7FA06E" : "#6F9462", st, seed + i * 9, { base: whorl, baseR: L * 0.6, baseAlpha: 0.3, edge: 3 });
    }
    // En eller två vita stjärnor på tunna skaft
    const flowers = [[0.86, 0.8], [-0.12, 1]];
    flowers.forEach(([off, k], i) => {
      const fc = add(spec.head, V(off * R * (spec.flip ? -1 : 1), Math.abs(off) * R * 0.55));
      ink(ctx, cubicPts(whorl, add(whorl, mul(dir, R * 0.3)), add(fc, V(0, R * 0.3)), fc, 8), st, seed + i, { w: 0.9, color: st.mode === "line" ? undefined : col(st, "#7F9A62") });
      const r = R * 0.78 * k;
      for (let j = 0; j < 7; j++) {
        const a = (j / 7) * Math.PI * 2 - Math.PI / 2;
        const pts = place(petal(r, r * 0.58, { tip: "point", belly: 0.55, baseW: 0.15 }), fc, a);
        shape(ctx, pts, C.white, st, seed + i * 31 + j, { edge: 2, inkW: 0.85, grain: false, base: fc, baseR: r * 0.6, baseAlpha: 0.22 });
        ink(ctx, place([V(r * 0.2, 0), V(r * 0.78, 0)], fc, a), st, seed + i * 37 + j, { w: 0.35, alpha: 0.5 });
      }
      // Sju ståndare med gula knappar
      for (let j = 0; j < 7; j++) {
        const p = add(fc, rot(V(r * 0.28, 0), (j / 7) * Math.PI * 2));
        ink(ctx, [fc, p], st, seed + i * 41 + j, { w: 0.4, alpha: 0.7 });
        shape(ctx, ellipsePts(p, r * 0.055, r * 0.055, 0, 24), "#E3B23C", st, seed + i * 43 + j, { edge: 1, inkW: 0.4, grain: false });
      }
    });
  },

  // ---------- vitsippa (Anemone nemorosa): krans av tre handflikiga blad under en vit blomma
  vitsippa(ctx, spec, st) {
    const seed = spec.seed ?? 211;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.08);
    stem(ctx, curve, 2.4 * st.scale, "#8C8868", st, seed + 3);
    const t0 = 0.58;
    const whorl = curve.at(t0);
    const up = ang(curve.tan(t0));
    const fl = spec.flip ? -1 : 1;
    for (const [da, k] of [[-1.75 * fl, 1], [1.85 * fl, 0.95], [0.75 * fl, 0.7]] as const) {
      const a = up + da;
      const stalkEnd = add(whorl, V(Math.cos(a) * R * 0.38 * k * ls, Math.sin(a) * R * 0.38 * k * ls));
      ink(ctx, [whorl, stalkEnd], st, seed + da * 10, { w: 0.8 });
      for (const [db, kk] of [[-0.55, 0.82], [0, 1], [0.55, 0.82]] as const) {
        leaf(ctx, stalkEnd, a + db, R * 0.95 * k * kk * ls, R * 0.42 * k * kk * ls, k < 0.8 ? "#6E9160" : "#7A9C69", st, seed + da * 31 + db * 17, { serrate: 1.5, belly: 0.5, sideVeins: false });
      }
    }
    rayHead(ctx, spec.head, R, st, seed, {
      n: 7, w: 0.62, disc: 0.2, squash: 0.82,
      tilt: headTilt(curve) + (spec.tilt ?? 0),
      color: () => "#F6F1EC", center: "#E6C04A", tip: "round", baseAlpha: 0.18, grain: false,
    });
  },

  // ---------- blåsippa (Hepatica nobilis): blå blommor på håriga skaft och treflikiga blad vid marken
  blasippa(ctx, spec, st) {
    const seed = spec.seed ?? 221;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const fl = spec.flip ? -1 : 1;
    const up = ang(sub(spec.head, spec.base));
    // Bladen: tre rundade flikar, mörkgröna med lila kant.
    for (const [da, k] of [[-1.1 * fl, 1], [1.0 * fl, 0.95], [-0.3 * fl, 0.85]] as const) {
      const a = up + da;
      const bb = add(spec.base, V(Math.cos(a) * R * 0.9 * k * ls, Math.sin(a) * R * 0.9 * k * ls));
      ink(ctx, cubicPts(spec.base, add(spec.base, V(Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.2 - R * 0.1)), bb, bb, 6), st, seed + da * 9, { w: 0.8 });
      for (const [db, kk] of [[-0.75, 0.85], [0.75, 0.85], [0, 1]] as const) {
        const pts = petal(R * 0.85 * k * kk * ls, R * 0.85 * k * kk * ls, { tip: "round", belly: 0.62, baseW: 0.3 });
        shape(ctx, place(pts, bb, a + db), "#4F6C46", st, seed + da * 13 + db * 7, { edge: 5, base: bb, baseR: R * 0.5, baseAlpha: 0.35 });
      }
      ink(ctx, [bb, add(bb, V(Math.cos(a) * R * 0.65 * k * ls, Math.sin(a) * R * 0.65 * k * ls))], st, seed + da * 5, { w: 0.5, alpha: 0.6 });
    }
    // Två blommor på håriga skaft, den andra lite lägre och åt sidan.
    const heads: Array<[P, number]> = [[spec.head, 1], [add(spec.head, V(-R * 1.5 * fl, R * 0.9)), 0.82]];
    heads.forEach(([hc, k], i) => {
      const curve = stemCurve(spec.base, hc, (spec.bend ?? 0.1) * (i ? -1.4 : 1));
      stem(ctx, curve, 1.9 * st.scale, "#8A7A70", st, seed + 40 + i);
      for (let j = 0; j < 9; j++) {
        const t = 0.15 + (j / 9) * 0.8;
        const p = curve.at(t);
        const n = perp(curve.tan(t));
        const sgn = j % 2 ? 1 : -1;
        ink(ctx, [p, add(p, add(mul(n, sgn * R * 0.07), mul(curve.tan(t), R * 0.03)))], st, seed + 50 + j + i * 11, { w: 0.4, alpha: 0.6 });
      }
      const tilt = headTilt(curve);
      // Tre gröna svepeblad direkt under blomman.
      for (const db of [-0.9, 0, 0.9]) {
        const a = tilt + Math.PI / 2 + db;
        shape(ctx, place(petal(R * 0.34 * k, R * 0.2 * k, { tip: "round", belly: 0.55 }), hc, a, 1, 0.75), "#6F8F5C", st, seed + 60 + db * 10 + i, { edge: 2, inkW: 0.7 });
      }
      rayHead(ctx, hc, R * k, st, seed + i * 17, {
        n: 7, w: 0.52, disc: 0.24, squash: 0.82, tilt: tilt + (spec.tilt ?? 0),
        color: () => "#6E7FD0", center: "#EFEAF3", tip: "round", baseAlpha: 0.35,
      });
    });
  },
});

/** Blåklockans klocka: öppen klocka med fem spetsiga flikar som hänger nedåt. */
function campanulaBell(ctx, c, r, st, seed, lean = 0) {
  const pts = [];
  const top = V(c.x, c.y - r * 0.9);
  pts.push(...cubicPts(top, V(c.x - r * 0.55, c.y - r * 0.9), V(c.x - r * 0.75, c.y + r * 0.1), V(c.x - r * 1.0, c.y + r * 0.72), 10));
  // Fem flikar längs mynningen
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x0 = c.x - r * 1.0 + (i / n) * r * 2.0;
    const x1 = c.x - r * 1.0 + ((i + 1) / n) * r * 2.0;
    pts.push(V((x0 + x1) / 2, c.y + r * 0.95), V(x1, c.y + r * 0.72));
  }
  pts.push(...cubicPts(V(c.x + r * 1.0, c.y + r * 0.72), V(c.x + r * 0.75, c.y + r * 0.1), V(c.x + r * 0.55, c.y - r * 0.9), top, 10).slice(1));
  const rp = pts.map((p) => add(c, rot(sub(p, c), lean)));
  shape(ctx, rp, "#6E86D4", st, seed, { base: add(c, rot(V(0, -r * 0.7), lean)), baseR: r * 1.3, baseAlpha: 0.35, edge: 4, inkW: 0.8 });
  for (const k of [-0.5, 0, 0.5]) ink(ctx, [add(c, rot(V(k * r * 0.3, -r * 0.75), lean)), add(c, rot(V(k * r * 0.85, r * 0.7), lean))], st, seed + k * 10, { w: 0.4, alpha: 0.45 });
}

/** Liljekonvaljens klocka (hänger nedåt): rund kupol som vidgar sig mot en
 *  kant med sex små utåtböjda flikar. c = klockans mitt, r = halva bredden. */
function bell(ctx, c, r, st, seed, small) {
  const pts = [];
  // Kupolen: från vänster kant över toppen till höger kant
  const L = V(c.x - r * 0.92, c.y + r * 0.55), Rr = V(c.x + r * 0.92, c.y + r * 0.55);
  pts.push(...cubicPts(L, V(c.x - r * 1.05, c.y - r * 0.55), V(c.x - r * 0.45, c.y - r * 0.95), V(c.x, c.y - r * 0.95), 10));
  pts.push(...cubicPts(V(c.x, c.y - r * 0.95), V(c.x + r * 0.45, c.y - r * 0.95), V(c.x + r * 1.05, c.y - r * 0.55), Rr, 10).slice(1));
  // Kanten: fem bågar mellan sex spetsar som vänder utåt
  const tips = 5;
  for (let i = 0; i < tips; i++) {
    const x0 = c.x + r * 0.92 - (i / tips) * r * 1.84;
    const x1 = c.x + r * 0.92 - ((i + 1) / tips) * r * 1.84;
    const flare = i === 0 ? r * 0.12 : 0;
    pts.push(...cubicPts(V(x0 + flare, c.y + r * 0.62), V(x0 - r * 0.06, c.y + r * 0.42), V(x1 + r * 0.06, c.y + r * 0.42), V(x1, c.y + r * 0.62), 5).slice(1));
  }
  shape(ctx, pts, "#FAF9F4", st, seed, { base: V(c.x - r * 0.3, c.y - r * 0.5), baseR: r * 1.4, baseAlpha: 0.08, edge: 2, inkW: 0.8, grain: false });
  if (st.mode !== "line") wash(ctx, pts, C.whiteShade, st, seed + 1, { knock: false, alpha: 0.07, base: V(c.x + r * 0.6, c.y + r * 0.2), baseR: r * 1.1, grain: false });
  if (!small) ink(ctx, [V(c.x - r * 0.3, c.y - r * 0.6), V(c.x - r * 0.42, c.y + r * 0.25)], st, seed + 2, { w: 0.4, alpha: 0.45 });
}

/** Riddarsporrens lilla blomma: fem kronblad och en sporre. */
function floret(ctx, c, r, a, color, st, seed) {
  const sp = place(petal(r * 0.9, r * 0.25, { tip: "point" }), c, a - Math.PI / 2 - 0.3);
  shape(ctx, sp, mix(color, "#ffffff", 0.15), st, seed + 1, { edge: 2, inkW: 0.7 });
  for (let i = 0; i < 5; i++) {
    const pa = a + (i / 5) * Math.PI * 2;
    const pts = place(petal(r, r * 0.62, { tip: "round", belly: 0.6, baseW: 0.2 }), c, pa, 1, 0.85);
    shape(ctx, pts, color, st, seed + i * 7, { base: c, baseR: r * 0.9, baseAlpha: 0.4, edge: 3, inkW: 0.7 });
  }
  const eye = ellipsePts(c, r * 0.22, r * 0.2, a);
  shape(ctx, eye, "#2F3E6B", st, seed + 9, { edge: 1, inkW: 0.6 });
}

function heartLeaf(L, W) {
  // Hjärtform med fästet i origo och spetsen på (L, 0)
  const up = cubicPts(V(0, 0), V(-L * 0.25, -W * 0.65), V(L * 0.55, -W * 0.6), V(L, 0), 18);
  const lo = cubicPts(V(L, 0), V(L * 0.55, W * 0.6), V(-L * 0.25, W * 0.65), V(0, 0), 18);
  return [...up, ...lo.slice(1)];
}

/** Gröna fyllnadskvistar till buketter (eukalyptus och fjäderblad). */
export function greenery(ctx, kind, spec, st) {
  const seed = spec.seed ?? 200;
  const R = spec.size;
  const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.2);
  ink(ctx, curve.pts, st, seed, { w: 1.1 });
  if (kind === "eukalyptus") {
    for (let i = 0; i < 9; i++) {
      const t = 0.25 + (i / 8) * 0.75;
      const at = curve.at(t);
      const k = 1 - i * 0.06;
      const side = i % 2 ? 1 : -1;
      const c = add(at, mul(perp(curve.tan(t)), side * R * 0.28 * k));
      const disc = ellipsePts(c, R * 0.3 * k, R * 0.26 * k, ang(curve.tan(t)));
      shape(ctx, disc, "#9BB5A6", st, seed + i * 11, { edge: 3, base: at, baseR: R * 0.4 });
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const t = 0.15 + (i / 11) * 0.85;
      const at = curve.at(t);
      const a = ang(curve.tan(t));
      const k = 1 - i * 0.06;
      for (const s of [-1, 1]) leaf(ctx, at, a + s * 0.9, R * 0.55 * k, R * 0.16 * k, "#8FAE7E", st, seed + i * 5 + s, { veins: false });
    }
  }
}

export const MONTH_FLOWERS = [
  ["januari", "snodroppe", "Snödroppe"],
  ["februari", "viol", "Viol"],
  ["mars", "pasklilja", "Påsklilja"],
  ["april", "tusenskona", "Tusensköna"],
  ["maj", "liljekonvalj", "Liljekonvalj"],
  ["juni", "ros", "Ros"],
  ["juli", "riddarsporre", "Riddarsporre"],
  ["augusti", "vallmo", "Vallmo"],
  ["september", "aster", "Aster"],
  ["oktober", "ringblomma", "Ringblomma"],
  ["november", "krysantemum", "Krysantemum"],
  ["december", "jarnek", "Järnek"],
];

export function drawFlower(ctx, id, spec, st) {
  const fn = SPECIES[id];
  if (!fn) throw new Error(`okänd art ${id}`);
  fn(ctx, spec, st);
}

// ------------------------------------------------------------ landskapsblommor, del 2
// De sexton som saknades för Tavla med landskapsblomma. Samma regler som ovan:
// stjälken går från base till head och size är blomhuvudets radie.

/** Ekblad: omvänt äggrunt med fyra–fem rundade flikar per sida och små öron vid basen. */
function oakLeaf(L: number, W: number): P[] {
  const top: P[] = [];
  const bot: P[] = [];
  const n = 64;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const env = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.04)), 0.85) * (0.5 + 0.5 * t);
    const lobes = 0.58 + 0.42 * Math.abs(Math.sin(Math.PI * 4.5 * t + 0.35));
    const ear = t < 0.1 ? 0.32 * Math.sin((t / 0.1) * Math.PI) : 0;
    const w = W * (env * lobes + ear);
    top.push(V(L * t, -w));
    bot.push(V(L * t, w));
  }
  return [...top, ...bot.reverse()];
}

/** Murgrönans blad: fem flikar (handflikigt) med hjärtformad bas. Fäste i origo, spets mot +x. */
function ivyLeaf(L: number): P[] {
  const lobes: Array<[number, number]> = [[-1.5, 0.62], [-0.78, 0.82], [0, 1], [0.78, 0.82], [1.5, 0.62]];
  const c = V(L * 0.3, 0);
  const pts: P[] = [V(0, 0)];
  pts.push(add(c, rot(V(L * 0.42, 0), -2.3)));
  lobes.forEach(([a, k], i) => {
    if (i > 0) {
      const mid = (a + lobes[i - 1][0]) / 2;
      pts.push(add(c, rot(V(L * 0.5, 0), mid)));
    }
    pts.push(add(c, rot(V(L * 0.66 * k, 0), a - 0.2)), add(c, rot(V(L * 0.72 * k, 0), a)), add(c, rot(V(L * 0.66 * k, 0), a + 0.2)));
  });
  pts.push(add(c, rot(V(L * 0.42, 0), 2.3)));
  return pts;
}

/** Femtalig, öppen blomma sedd snett framifrån (lin, förgätmigej, åkerbär, solvända). */
function flower5(ctx, c: P, r: number, a: number, color: string, eye: string, st: Style, seed: number, o: { squash?: number; belly?: number; veins?: string; ring?: string; tip?: Tip; n?: number; stamens?: string } = {}): void {
  const n = o.n ?? 5;
  for (let k = 0; k < n; k++) {
    const pa = a + (k / n) * Math.PI * 2;
    const pts = place(petal(r, r * 0.92, { tip: o.tip ?? "round", belly: o.belly ?? 0.62, baseW: 0.28 }), c, pa, 1, o.squash ?? 1, a);
    shape(ctx, pts, color, st, seed + k * 7, { base: c, baseR: r * 0.85, baseAlpha: 0.32, edge: 3, inkW: 0.6 });
    if (o.veins) {
      for (const d of [-0.22, 0, 0.22]) {
        const v = place([V(r * 0.2, 0), V(r * 0.78, d * r)], c, pa, 1, o.squash ?? 1, a);
        ink(ctx, v, st, seed + k * 3 + d * 10, { w: 0.4, alpha: 0.7, color: col(st, o.veins) });
      }
    }
  }
  if (o.ring) {
    const ring = ellipsePts(c, r * 0.34, r * 0.34 * (o.squash ?? 1), a, 40);
    wash(ctx, ring, o.ring, st, seed + 9, { alpha: 0.9 });
  }
  if (o.stamens) dots(ctx, c, r * 0.32, 14, o.stamens, st, seed + 13, 1.1);
  const e = ellipsePts(c, r * 0.17, r * 0.17 * (o.squash ?? 1), a, 32);
  shape(ctx, e, eye, st, seed + 11, { edge: 1, inkW: 0.5 });
}

/** Ekollon på skaft: avlång nöt med spets och en skålformad, fjällig hatt. a = skaftets riktning. */
function acorn(ctx, from: P, a: number, R: number, L: number, st: Style, seed: number): void {
  const end = add(from, rot(V(L, 0), a));
  ink(ctx, cubicPts(from, add(from, rot(V(L * 0.35, R * 0.06), a)), add(end, rot(V(-L * 0.25, 0), a)), end, 8), st, seed, { w: 1.0, color: st.mode === "line" ? undefined : col(st, "#7A5C3C") });
  const nutC = add(end, rot(V(R * 0.55, 0), a));
  const nut = ellipsePts(nutC, R * 0.5, R * 0.3, a, 30);
  shape(ctx, nut, "#C9A158", st, seed + 1, { base: add(nutC, rot(V(R * 0.2, R * 0.15), a)), baseR: R * 0.5, baseAlpha: 0.5, light: add(nutC, rot(V(R * 0.05, -R * 0.13), a)), lightR: R * 0.16, edge: 2 });
  ink(ctx, [add(nutC, rot(V(R * 0.48, 0), a)), add(nutC, rot(V(R * 0.6, 0), a))], st, seed + 4, { w: 0.8 });
  // Hatten: halvskål som omsluter nötens bas
  const capC = add(end, rot(V(R * 0.2, 0), a));
  const cap: P[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = -Math.PI / 2 + (i / 20) * Math.PI;
    cap.push(add(capC, rot(V(Math.cos(t) * R * 0.08 - R * 0.06, Math.sin(t) * R * 0.36), a)));
  }
  for (let i = 0; i <= 20; i++) {
    const t = Math.PI / 2 - (i / 20) * Math.PI;
    cap.push(add(capC, rot(V(Math.cos(t) * R * 0.3 + R * 0.02, Math.sin(t) * R * 0.36), a)));
  }
  shape(ctx, cap, "#7E5F3A", st, seed + 2, { edge: 2, inkW: 0.85 });
  for (let r0 = 0; r0 < 3; r0++) {
    for (let k = -2; k <= 2; k++) {
      const q = add(capC, rot(V(R * (0.02 + r0 * 0.09), k * R * 0.12), a));
      ink(ctx, cubicPts(add(q, rot(V(0, -R * 0.05), a)), add(q, rot(V(R * 0.04, -R * 0.02), a)), add(q, rot(V(R * 0.04, R * 0.02), a)), add(q, rot(V(0, R * 0.05), a)), 4), st, seed + r0 * 5 + k, { w: 0.4, alpha: 0.7 });
    }
  }
}

Object.assign(SPECIES, {
  // ---------- Blekinge: ek (Quercus robur) — kvist med flikiga blad och ekollon
  ek(ctx, spec, st) {
    const seed = spec.seed ?? 301;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const s = spec.flip ? -1 : 1;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.12);
    stem(ctx, curve, 4.4 * st.scale, "#8A6B4A", st, seed + 1, { taper: 0.55 });
    const leaves: Array<[number, number, number]> = [[0.3, -1, 0.9], [0.46, 1, 1.0], [0.6, -1, 1.05], [0.74, 1, 0.95], [0.88, -1, 0.85], [1.0, 0.25, 0.8]];
    for (const [t, side, k] of leaves) {
      const at = curve.at(t);
      const a = ang(curve.tan(t)) + side * s * 0.8;
      const L = R * 1.9 * k * ls;
      const W = R * 0.6 * k * ls;
      const pts = place(smoothNoise(oakLeaf(L, W), 0.7 * st.scale, seed + t * 50), at, a);
      shape(ctx, pts, t > 0.8 ? "#93B06C" : "#6F9258", st, seed + t * 70, { base: at, baseR: L * 0.7, baseAlpha: 0.35, edge: 4 });
      ink(ctx, place([V(0, 0), V(L * 0.92, 0)], at, a), st, seed + t * 9, { w: 0.6, alpha: 0.8 });
      for (let k2 = 1; k2 <= 4; k2++) {
        for (const sd of [-1, 1]) {
          const tt = 0.1 + k2 * 0.17;
          ink(ctx, place([V(L * tt, 0), V(L * (tt + 0.09), sd * W * 0.44 * Math.sin(Math.PI * Math.min(1, tt + 0.12)))], at, a), st, seed + k2 * 5 + sd + t, { w: 0.4, alpha: 0.55 });
        }
      }
    }
    // Ekollonen hänger på långa skaft (skogsek), framför bladen.
    const at0 = curve.at(0.55);
    const down = Math.PI / 2;
    acorn(ctx, at0, down - s * 0.3, R * 1.05, R * 1.35, st, seed + 21);
    acorn(ctx, at0, down - s * 1.05, R * 0.92, R * 0.95, st, seed + 37);
  },

  // ---------- Bohuslän: vildkaprifol (Lonicera periclymenum)
  vildkaprifol(ctx, spec, st) {
    const seed = spec.seed ?? 311;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.18);
    stem(ctx, curve, 2.6 * st.scale, "#8E7466", st, seed + 1);
    // Motsatta, ovala blad i par
    for (const [t, k] of [[0.26, 0.9], [0.46, 1], [0.66, 0.85]] as const) {
      const at = curve.at(t);
      const tn = ang(curve.tan(t));
      for (const sd of [-1, 1]) leaf(ctx, at, tn + sd * 1.1, R * 1.05 * k * ls, R * 0.48 * k * ls, "#6F8F5E", st, seed + t * 40 + sd, { tip: "blunt", belly: 0.5, sideVeins: false });
    }
    // Blomhuvud: rörformiga blommor i en solfjäder, krämvita med rosa utsida
    const c = spec.head;
    const up = ang(curve.tan(1));
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = up + (i / (n - 1) - 0.5) * 2.7;
      const L = R * (1.1 + (i % 2) * 0.14);
      const tube = place(petal(L, R * 0.15, { tip: "blunt", belly: 0.85, baseW: 0.3 }), c, a);
      shape(ctx, tube, i % 2 ? "#E8B4A6" : "#F1DDB9", st, seed + i * 13, { base: c, baseR: R * 0.8, baseAlpha: 0.5, edge: 3, inkW: 0.7 });
      const mouth = add(c, rot(V(L * 0.96, 0), a));
      const upLip = place(petal(R * 0.32, R * 0.2, { tip: "notch", belly: 0.6 }), mouth, a - 0.85);
      shape(ctx, upLip, "#F7ECCB", st, seed + i * 17, { edge: 2, inkW: 0.55 });
      const loLip = place(petal(R * 0.3, R * 0.07, { tip: "round", belly: 0.5 }), mouth, a + 1.25);
      shape(ctx, loLip, "#F7ECCB", st, seed + i * 19, { edge: 2, inkW: 0.5 });
      const sEnd = add(mouth, rot(V(R * 0.42, 0), a + 0.18));
      ink(ctx, cubicPts(mouth, add(mouth, rot(V(R * 0.15, 0), a)), sEnd, sEnd, 6), st, seed + i, { w: 0.4 });
      dots(ctx, sEnd, R * 0.03, 2, "#C79A3A", st, seed + i * 3, 1.2);
    }
    const bud = ellipsePts(c, R * 0.22, R * 0.18, up, 20);
    shape(ctx, bud, "#B9C98A", st, seed + 99, { edge: 2, inkW: 0.6 });
  },

  // ---------- Dalsland: förgätmigej (Myosotis scorpioides)
  forgatmigej(ctx, spec, st) {
    const seed = spec.seed ?? 321;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const s = spec.flip ? -1 : 1;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.12);
    stem(ctx, curve, 2.4 * st.scale, C.stem, st, seed + 1);
    for (const [t, side, k] of [[0.24, -1, 1], [0.4, 1, 0.9], [0.56, -1, 0.75]] as const) {
      leaf(ctx, curve.at(t), ang(curve.tan(t)) + side * 0.62, R * 1.15 * k * ls, R * 0.3 * k * ls, C.leaf, st, seed + t * 30, { tip: "blunt", belly: 0.5, sideVeins: false });
    }
    // Knippet: öppna blommor runt toppen och rosa knoppar som rullar ihop sig
    const c = spec.head;
    const up = ang(curve.tan(1));
    const U = (x: number, y: number) => add(c, rot(V(-y * R, x * R * s), up));
    const fl: Array<[number, number, number]> = [[0, 0, 1], [-0.95, -0.4, 0.88], [0.85, -0.3, 0.86], [-0.5, 0.8, 0.8], [0.55, 0.75, 0.74], [-0.2, -0.9, 0.7]];
    const hub = U(0, 1.1);
    for (const [x, y, k] of fl) ink(ctx, [hub, U(x * 0.8, y * 0.8)], st, seed + x * 10 + y, { w: 0.5 });
// Knopparna sitter tätt längs en krok (kvasten rullar ut sig när de slår ut).
    const crook: Array<[number, number, number]> = [[0.2, -1.12, 0.17], [0.4, -1.27, 0.155], [0.62, -1.31, 0.14], [0.81, -1.22, 0.125], [0.9, -1.05, 0.11], [0.83, -0.91, 0.09]];
    ink(ctx, cubicPts(U(0, 0.2), U(-0.05, -0.8), U(0.2, -1.5), U(0.86, -1.24), 14), st, seed + 80, { w: 0.8, color: st.mode === "line" ? undefined : col(st, "#7F9A62") });
    crook.forEach(([x, y, k], i) => {
      const b = ellipsePts(U(x, y), R * k, R * k * 0.82, up + 0.4 + i * 0.35, 30);
      shape(ctx, b, i < 2 ? "#B9A9DC" : "#E3AFC6", st, seed + 90 + i, { edge: 1.5, inkW: 0.5 });
    });
    fl.forEach(([x, y, k], i) => flower5(ctx, U(x, y), R * 0.42 * k, up + i * 0.4, "#86AEE6", "#F0C84A", st, seed + i * 31, { ring: "#F7F3E3", squash: 0.92 }));
  },

  // ---------- Gotland: murgröna (Hedera helix)
  murgrona(ctx, spec, st) {
    const seed = spec.seed ?? 331;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const s = spec.flip ? -1 : 1;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.22);
    stem(ctx, curve, 2.8 * st.scale, "#7A6A55", st, seed + 1, { taper: 0.4 });
    const leaves: Array<[number, number, number]> = [[0.18, 1, 1.0], [0.32, -1, 1.05], [0.47, 1, 0.95], [0.61, -1, 0.88], [0.75, 1, 0.78], [0.88, -1, 0.66]];
    for (const [t, side, k] of leaves) {
      const at = curve.at(t);
      const a = ang(curve.tan(t)) + side * s * 1.05;
      const petEnd = add(at, rot(V(R * 0.45 * k, 0), a));
      ink(ctx, [at, petEnd], st, seed + t * 31, { w: 0.7 });
      const L = R * 1.35 * k * ls;
      const pts = place(smoothNoise(ivyLeaf(L), 0.5 * st.scale, seed + t * 17), petEnd, a);
      shape(ctx, pts, t > 0.7 ? "#5E8452" : "#3F6247", st, seed + t * 70, { base: petEnd, baseR: L * 0.6, baseAlpha: 0.3, edge: 4 });
      // Ljusa nerver ut i flikarna
      for (const da of [-1.4, -0.72, 0, 0.72, 1.4]) {
        const tip = add(add(petEnd, rot(V(L * 0.32, 0), a)), rot(V(L * 0.5, 0), a + da));
        ink(ctx, [add(petEnd, rot(V(L * 0.3, 0), a)), tip], st, seed + da * 7 + t, { w: 0.45, alpha: 0.75, color: st.mode === "line" ? undefined : col(st, "#C9D7B3") });
      }
    }
    // Klase med mörka bär i toppen
    const c = spec.head;
    const r = rng(seed);
    for (let i = 0; i < 7; i++) {
      const a = r() * Math.PI * 2;
      const d = r() * R * 0.38;
      const p = add(c, V(Math.cos(a) * d, Math.sin(a) * d));
      ink(ctx, [add(c, V(0, R * 0.45)), p], st, seed + 60 + i, { w: 0.4 });
      const br = R * (0.15 + r() * 0.04);
      shape(ctx, ellipsePts(p, br, br, 0, 18), "#2F2F3E", st, seed + 70 + i, { edge: 2, light: add(p, V(-br * 0.35, -br * 0.35)), lightR: br * 0.5, inkW: 0.6 });
    }
  },

  // ---------- Halland: hårginst (Genista pilosa)
  harginst(ctx, spec, st) {
    const seed = spec.seed ?? 341;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const s = spec.flip ? -1 : 1;
    const d = sub(spec.head, spec.base);
    const Lh = len(d);
    // Fyra greniga skott från en vedartad bas; ärtblommorna sitter tätt mot skottet.
    const shoots: Array<[number, number]> = [[-0.36, 0.84], [0.34, 0.8], [-0.13, 0.95], [0.1, 1]];
    shoots.forEach(([dx, k], j) => {
      const head = add(spec.base, add(mul(d, k), mul(perp(norm(d)), dx * Lh * 0.42 * s)));
      const curve = stemCurve(spec.base, head, (spec.bend ?? 0.1) * (j % 2 ? -1 : 1));
      stem(ctx, curve, 2.4 * st.scale, "#7E6E52", st, seed + j * 5, { taper: 0.5 });
      for (let i = 0; i < 6; i++) {
        const t = 0.2 + i * 0.055;
        const side = i % 2 ? 1 : -1;
        leaf(ctx, curve.at(t), ang(curve.tan(t)) + side * 0.75, R * 0.44 * ls, R * 0.17 * ls, "#6F8A5C", st, seed + j * 40 + i, { tip: "blunt", veins: false });
      }
      const N = 9;
      for (let i = 0; i < N; i++) {
        const t = 0.52 + (i / (N - 1)) * 0.47;
        const at = curve.at(t);
        const side = i === N - 1 ? 0 : i % 2 ? 1 : -1;
        const a = ang(curve.tan(t)) + side * 0.95;
        const k2 = 1 - (i / (N - 1)) * 0.42;
        const fc = add(at, rot(V(R * 0.13, 0), a));
        ink(ctx, [at, fc], st, seed + j * 33 + i, { w: 0.8, color: st.mode === "line" ? undefined : col(st, "#7F9A62") });
        leaf(ctx, at, a - side * 0.5, R * 0.26 * ls * k2, R * 0.1 * ls * k2, "#7C9A6A", st, seed + j * 44 + i, { tip: "blunt", veins: false });
        // Seglet bakom, vingarna och kölen framför
        const banner = place(petal(R * 0.5 * k2, R * 0.46 * k2, { tip: "notch", belly: 0.62, baseW: 0.2 }), fc, a - (side || 0.4) * 0.5);
        shape(ctx, banner, "#F4C836", st, seed + j * 60 + i, { base: fc, baseR: R * 0.32, baseAlpha: 0.4, edge: 2, inkW: 0.6 });
        const keel = place(petal(R * 0.4 * k2, R * 0.23 * k2, { tip: "round", belly: 0.52, baseW: 0.2 }), fc, a + (side || 0.4) * 0.42);
        shape(ctx, keel, "#E9AE2B", st, seed + j * 70 + i, { edge: 2, inkW: 0.55 });
        shape(ctx, ellipsePts(fc, R * 0.09 * k2, R * 0.075 * k2, a, 28), "#9DB07A", st, seed + j * 80 + i, { edge: 1, inkW: 0.5 });
      }
    });
  },

  // ---------- Hälsingland: lin (Linum usitatissimum)
  lin(ctx, spec, st) {
    const seed = spec.seed ?? 351;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const s = spec.flip ? -1 : 1;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.08);
    // Smala blad längs hela stjälken
    for (let i = 0; i < 12; i++) {
      const t = 0.1 + (i / 11) * 0.62;
      const side = i % 2 ? 1 : -1;
      leaf(ctx, curve.at(t), ang(curve.tan(t)) + side * 0.42, R * 0.72 * ls * (1 - i * 0.03), R * 0.08 * ls, "#7E9C78", st, seed + i * 7, { veins: false, belly: 0.45 });
    }
    stem(ctx, curve, 1.9 * st.scale, "#8BA67E", st, seed + 1);
    // Toppen grenar sig: huvudblomman, en sidoblomma och en knopp
    const c = spec.head;
    const up = ang(curve.tan(1));
    const fork = curve.at(0.78);
    const side = add(c, rot(V(R * 0.9, -R * 1.55 * s), up));
    const bud = add(c, rot(V(-R * 0.4, R * 1.45 * s), up));
    for (const p of [side, bud]) ink(ctx, cubicPts(fork, lerp(fork, p, 0.4), lerp(fork, p, 0.7), p, 8), st, seed + p.x, { w: 0.9, color: st.mode === "line" ? undefined : col(st, "#8BA67E") });
    const b = ellipsePts(bud, R * 0.2, R * 0.13, up, 16);
    shape(ctx, b, "#9DB88A", st, seed + 5, { edge: 2, inkW: 0.6 });
    ink(ctx, [add(bud, rot(V(R * 0.18, 0), up)), add(bud, rot(V(R * 0.34, 0), up))], st, seed + 6, { w: 0.5 });
    flower5(ctx, side, R * 0.62, up + 0.5, "#7F9FE2", "#F0E7B8", st, seed + 40, { squash: 0.7, veins: "#3D4F9A", belly: 0.66 });
    flower5(ctx, c, R * 0.82, up + 0.2, "#7F9FE2", "#F0E7B8", st, seed + 20, { squash: 0.86, veins: "#3D4F9A", belly: 0.66 });
  },

  // ---------- Härjedalen: mosippa (Pulsatilla vernalis)
  mosippa(ctx, spec, st) {
    const seed = spec.seed ?? 361;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const s = spec.flip ? -1 : 1;
    const up0 = ang(sub(spec.head, spec.base));
    // Små, parbladiga och vintergröna blad vid basen
    for (const [da, k] of [[-1.15, 1], [1.05, 0.95], [-0.55, 0.8], [0.6, 0.85]] as const) {
      const a = up0 + da;
      const end = add(spec.base, rot(V(R * 0.95 * k * ls, 0), a));
      ink(ctx, [spec.base, end], st, seed + da * 9, { w: 0.7 });
      for (let i = 1; i <= 3; i++) {
        const p = lerp(spec.base, end, 0.3 + i * 0.22);
        for (const sd of [-1, 1]) {
          const lf = place(petal(R * 0.3 * k * ls, R * 0.17 * k * ls, { tip: "round", belly: 0.55 }), p, a + sd * 0.9);
          shape(ctx, lf, "#4D6A44", st, seed + da * 13 + i * 3 + sd, { edge: 3, inkW: 0.55 });
        }
      }
    }
    // Hårig stjälk som böjer blomman lite åt sidan
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.12);
    stem(ctx, curve, 2.4 * st.scale, "#8C7A62", st, seed + 1);
    for (let j = 0; j < 16; j++) {
      const t = 0.08 + (j / 16) * 0.86;
      const p = curve.at(t);
      const n = perp(curve.tan(t));
      const sg = j % 2 ? 1 : -1;
      ink(ctx, [p, add(p, add(mul(n, sg * R * 0.1), mul(curve.tan(t), R * 0.05)))], st, seed + 30 + j, { w: 0.4, alpha: 0.7, color: st.mode === "line" ? undefined : col(st, "#B08A4A") });
    }
    // Fjäderlika svepeblad strax under blomman
    const tilt = headTilt(curve);
    const under = add(spec.head, rot(V(R * 0.55, 0), tilt + Math.PI / 2));
    for (let i = 0; i < 9; i++) {
      const a = tilt + Math.PI / 2 + (i / 8 - 0.5) * 2.4;
      ink(ctx, cubicPts(under, add(under, rot(V(R * 0.2, 0), a)), add(under, rot(V(R * 0.45, R * 0.06), a)), add(under, rot(V(R * 0.62, R * 0.1), a)), 6), st, seed + 50 + i, { w: 0.45, color: st.mode === "line" ? undefined : col(st, "#9C8A5E") });
    }
    // Blomman: en öppen skål av sex hylleblad, vita inuti och violetta och håriga utanpå
    const c = spec.head;
    const upA = tilt - Math.PI / 2;
    const cupBase = add(c, rot(V(R * 0.45, 0), tilt + Math.PI / 2));
    for (const da of [-0.7, 0, 0.7]) {
      const p = place(petal(R * 1.3, R * 0.6, { tip: "round", belly: 0.6, baseW: 0.3 }), cupBase, upA + da, 1, 0.95);
      shape(ctx, p, "#F5F1EC", st, seed + da * 21, { base: cupBase, baseR: R * 0.9, baseAlpha: 0.18, edge: 3, inkW: 0.65, grain: false });
    }
    dots(ctx, add(c, rot(V(R * 0.05, 0), upA)), R * 0.3, 18, "#E7C64A", st, seed + 90, 1.3);
    for (const [da, k] of [[-0.42, 0.95], [0.08, 1.0], [0.5, 0.92]] as const) {
      const p = place(petal(R * 0.98 * k, R * 0.52, { tip: "round", belly: 0.58, baseW: 0.3 }), cupBase, upA + da, 1, 0.95);
      shape(ctx, p, "#B49BD2", st, seed + da * 33, { base: cupBase, baseR: R * 1.1, baseAlpha: 0.45, edge: 3, inkW: 0.7 });
      for (let i = 0; i < 6; i++) {
        const q = add(cupBase, rot(V(R * (0.12 + i * 0.13), (i % 2 ? 1 : -1) * R * 0.2), upA + da));
        ink(ctx, [q, add(q, rot(V(R * 0.08, R * 0.06 * (i % 2 ? 1 : -1)), upA + da))], st, seed + 70 + i + da * 9, { w: 0.35, alpha: 0.75, color: st.mode === "line" ? undefined : col(st, "#B0894A") });
      }
    }
    void s;
  },

  // ---------- Jämtland: brunkulla (Gymnadenia nigra)
  brunkulla(ctx, spec, st) {
    const seed = spec.seed ?? 371;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.06);
    // Gräslika blad vid basen
    for (const [da, k] of [[-0.55, 1], [0.5, 0.95], [-0.25, 0.8], [0.28, 0.85]] as const) {
      const a = ang(sub(spec.head, spec.base)) + da;
      leaf(ctx, spec.base, a, R * 1.8 * k * ls, R * 0.12 * ls, "#6D8A5C", st, seed + da * 17, { veins: false, belly: 0.4 });
    }
    stem(ctx, curve, 2.4 * st.scale, "#7E9468", st, seed + 1);
    // Blomax: tätt, konformigt ax av små mörkt rödbruna blommor (vaniljdoft)
    const c = spec.head;
    const up = ang(curve.tan(1));
    const P2 = (along: number, side: number) => add(c, rot(V(along, side), up));
    const halo: P[] = [];
    for (let i = 0; i < 30; i++) {
      const t = (i / 30) * Math.PI * 2;
      const along = Math.cos(t) * R * 0.85;
      const w = R * 0.5 * (0.35 + 0.65 * (1 - (along / (R * 0.85) + 1) / 2));
      halo.push(P2(along, Math.sin(t) * w));
    }
    wash(ctx, halo, "#7A2430", st, seed + 3, { alpha: 0.35, edge: 2 });
    const cols = ["#6E1A24", "#8E2732", "#A3363F"];
    const rows = 11;
    for (let row = rows - 1; row >= 0; row--) {
      const t = row / (rows - 1);
      const along = -R * 0.72 + t * R * 1.56;
      const halfW = R * 0.5 * (1 - t * 0.86);
      const n = Math.max(1, Math.round(5 - t * 4));
      const k = 1 - t * 0.3;
      for (let i = 0; i < n; i++) {
        const side = (n === 1 ? 0 : (i / (n - 1) - 0.5) * 2 * halfW) + (row % 2 ? R * 0.06 : -R * 0.04) * (n === 1 ? 0.4 : 1);
        const fc = P2(along, side);
        for (const da of [-0.95, 0, 0.95]) {
          const pts = place(petal(R * 0.21 * k, R * 0.135 * k, { tip: "round", belly: 0.6 }), fc, up + Math.PI + da);
          shape(ctx, pts, cols[(((row + i + Math.round(da)) % 3) + 3) % 3], st, seed + row * 13 + i * 5 + da * 3, { edge: 1, inkW: 0.45, grain: false });
        }
      }
    }
  },

  // ---------- Medelpad: gran (Picea abies) — kvist med barr och kotte
  gran(ctx, spec, st) {
    const seed = spec.seed ?? 381;
    const R = spec.size;
    const s = spec.flip ? -1 : 1;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.1);
    const needles = (cv: Curve, from: number, k: number, sd: number) => {
      const N = Math.round((cv.L / R) * 34);
      for (let i = 0; i < N; i++) {
        const t = from + (i / (N - 1)) * (1 - from);
        const at = cv.at(t);
        const side = i % 2 ? 1 : -1;
        const a = ang(cv.tan(t)) + side * (0.42 + ((i * 7) % 5) * 0.09);
        const L = R * 0.46 * k * (0.78 + 0.22 * Math.sin(i * 1.7)) * (t > 0.92 ? 0.75 : 1);
        ink(ctx, [at, add(at, rot(V(L, 0), a))], st, sd + i, { w: st.mode === "line" ? 0.55 : 1.45, color: st.mode === "line" ? undefined : col(st, i % 3 ? "#3C5C42" : "#58795B") });
      }
    };
    stem(ctx, curve, 3 * st.scale, "#7A5A3A", st, seed + 1, { taper: 0.5 });
    // Kvisten smalnar uppåt: längst grenar nederst, parvis som på en gran.
    const twigs: Array<[number, number, number]> = [[0.28, 1, 1], [0.33, -1, 0.95], [0.48, 1, 0.78], [0.53, -1, 0.74], [0.67, 1, 0.56], [0.72, -1, 0.52], [0.84, 1, 0.34], [0.88, -1, 0.3]];
    let coneAt: P | null = null;
    for (const [t, side, k] of twigs) {
      const at = curve.at(t);
      const end = add(at, rot(V(R * 1.95 * k, 0), ang(curve.tan(t)) + side * s * 0.92));
      const sc = stemCurve(at, end, -0.14 * side * s);
      stem(ctx, sc, 1.9 * st.scale, "#7A5A3A", st, seed + t * 90, { taper: 0.5 });
      needles(sc, 0.06, 0.88, seed + 200 + t * 1000);
      if (!coneAt && side > 0) coneAt = sc.at(0.86);
    }
    needles(curve, 0.12, 1, seed + 100);
    // Kotten hänger rakt ned från den nedersta grenens spets: rombiska fjäll.
    if (!coneAt) return;
    const cw = R * 0.36;
    const ch = R * 1.5;
    const topP = add(coneAt, V(0, R * 0.05));
    const width = (u: number) => cw * Math.max(0, Math.sin(Math.PI * Math.min(1, 0.015 + u * 0.965))) ** 0.5;
    const cone: P[] = [];
    for (let i = 0; i <= 32; i++) cone.push(V(topP.x + width(i / 32), topP.y + (i / 32) * ch));
    for (let i = 32; i >= 0; i--) cone.push(V(topP.x - width(i / 32), topP.y + (i / 32) * ch));
    shape(ctx, cone, "#A8784C", st, seed + 8, { base: V(topP.x + cw * 0.4, topP.y + ch * 0.6), baseR: ch * 0.6, baseAlpha: 0.4, edge: 3, inkW: 0.9 });
    const rows = 11;
    for (let row = 1; row < rows; row++) {
      const u = row / rows;
      const y = topP.y + u * ch;
      const w = width(u);
      const n = row % 2 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const x = topP.x + ((k + 0.5) / n - 0.5) * 2 * w;
        const hw = w / n;
        ink(ctx, cubicPts(V(x - hw, y - ch * 0.035), V(x - hw * 0.5, y + ch * 0.045), V(x + hw * 0.5, y + ch * 0.045), V(x + hw, y - ch * 0.035), 6), st, seed + row * 3 + k, { w: 0.6, alpha: 0.85 });
      }
    }
  },

  // ---------- Norrbotten: åkerbär (Rubus arcticus)
  akerbar(ctx, spec, st) {
    const seed = spec.seed ?? 391;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const s = spec.flip ? -1 : 1;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.1);
    // Två tredelade, sågade blad på skaft
    for (const [t, side, k] of [[0.3, -1, 1], [0.52, 1, 0.9]] as const) {
      const at = curve.at(t);
      const a = ang(curve.tan(t)) + side * s * 0.85;
      const hub = add(at, rot(V(R * 0.7 * k, 0), a));
      ink(ctx, [at, hub], st, seed + t * 31, { w: 0.8 });
      for (const db of [-0.85, 0, 0.85]) {
        let pts = petal(R * 0.82 * k * ls, R * 0.46 * k * ls, { tip: "blunt", belly: 0.55, baseW: 0.08 });
        pts = serrate(pts, 1.5 * st.scale, 2);
        shape(ctx, place(pts, hub, a + db), "#5F8450", st, seed + t * 50 + db * 9, { base: hub, baseR: R * 0.5, baseAlpha: 0.3, edge: 3, inkW: 0.65 });
        ink(ctx, place([V(0, 0), V(R * 0.7 * k * ls, 0)], hub, a + db), st, seed + db * 3, { w: 0.4, alpha: 0.6 });
      }
    }
    stem(ctx, curve, 2.2 * st.scale, "#8F7A5C", st, seed + 1);
    // Bäret på ett eget skaft: små röda stenfrukter i en kupol
    const at = curve.at(0.62);
    const bc = add(at, V(R * 1.15 * s, -R * 0.15));
    ink(ctx, cubicPts(at, add(at, V(R * 0.5 * s, -R * 0.45)), add(bc, V(0, -R * 0.4)), bc, 8), st, seed + 9, { w: 0.7 });
    const r = rng(seed + 3);
    const drupes: Array<[number, number]> = [
      ...Array.from({ length: 10 }, (_, i): [number, number] => [(i / 10) * Math.PI * 2 + r() * 0.15, 0.36]),
      ...Array.from({ length: 6 }, (_, i): [number, number] => [(i / 6) * Math.PI * 2 + 0.3 + r() * 0.15, 0.19]),
      [0, 0],
    ];
    for (let i = 0; i < drupes.length; i++) {
      const [a, d] = drupes[i]!;
      const p = add(bc, V(Math.cos(a) * d * R, Math.sin(a) * d * R * 0.92));
      const dr = R * 0.13;
      shape(ctx, ellipsePts(p, dr, dr, 0, 28), "#B3263A", st, seed + 30 + i, { edge: 1, light: add(p, V(-dr * 0.3, -dr * 0.3)), lightR: dr * 0.4, inkW: 0.45 });
    }
    // Blomman: rosaröd med fem–sex kronblad
    flower5(ctx, spec.head, R * 0.9, ang(curve.tan(1)) + 0.3, "#D9507A", "#F1C84B", st, seed + 60, { n: 6, squash: 0.86, belly: 0.6, stamens: "#C0303F" });
  },

  // ---------- Södermanland: vit näckros (Nymphaea alba)
  naeckros(ctx, spec, st) {
    const seed = spec.seed ?? 401;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const s = spec.flip ? -1 : 1;
    const c = spec.head;
    const X = (x: number, y: number) => V(c.x + x * R * s, c.y + y * R);
    // Skaften under vattnet: blommans, knoppens och bladens möts vid basen.
    const under: Array<[number, number, number]> = [[-1.12, 0.62, 2.2], [1.1, 0.68, 2.2], [0.86, 0.36, 2.4], [0, 0.22, 3]];
    under.forEach(([x, y, w], i) => {
      const cv = stemCurve(spec.base, X(x, y), x === 0 ? spec.bend ?? 0.08 : 0.16 * x * s);
      stem(ctx, cv, w * st.scale, "#93A372", st, seed + 2 + i, { taper: 0.2 });
    });
    // Vattenytan: korta krusningar, inte bredare än bladen
    for (const [x, w, y] of [[-1.25, 0.72, 1.06], [1.2, 0.66, 1.12], [0.05, 0.85, 1.24]] as const) {
      ink(ctx, cubicPts(X(x - w, y), X(x - w * 0.3, y - 0.06), X(x + w * 0.3, y + 0.06), X(x + w, y), 10), st, seed + x * 10 + 50, { w: 0.6, alpha: 0.6, color: st.mode === "line" ? undefined : col(st, "#7D93A6") });
    }
    // Flytblad: runda med ett snitt, platta i perspektiv
    for (const [x, y, k, cutAt] of [[-1.05, 0.62, 1, 0.9], [1.02, 0.7, 0.92, 2.2]] as const) {
      const pc = X(x, y);
      const pad: P[] = [pc];
      for (let i = 0; i <= 120; i++) {
        const t = cutAt + 0.2 + (i / 120) * (Math.PI * 2 - 0.4);
        pad.push(V(pc.x + Math.cos(t) * R * 0.98 * k * ls * s, pc.y + Math.sin(t) * R * 0.36 * k * ls));
      }
      shape(ctx, pad, "#5F8754", st, seed + x * 30, { base: pc, baseR: R * k, baseAlpha: 0.3, edge: 4, inkW: 0.85 });
      for (let i = 0; i < 9; i++) {
        const t = cutAt + 0.55 + (i / 8) * (Math.PI * 2 - 1.1);
        ink(ctx, [V(pc.x + Math.cos(t) * R * 0.16 * k * ls * s, pc.y + Math.sin(t) * R * 0.06 * k * ls), V(pc.x + Math.cos(t) * R * 0.78 * k * ls * s, pc.y + Math.sin(t) * R * 0.29 * k * ls)], st, seed + 120 + i, { w: 0.4, alpha: 0.5 });
      }
    }
    // En knopp på väg upp bredvid blomman
    const bud = X(0.98, 0.36);
    for (const [da, colr] of [[-0.34, "#7E9A62"], [0.34, "#7E9A62"], [0, "#EFEDE3"]] as const) {
      shape(ctx, place(petal(R * 0.62, R * 0.34, { tip: "point", belly: 0.5, baseW: 0.4 }), bud, -Math.PI / 2 + 0.16 * s + da), colr, st, seed + 60 + da * 10, { base: bud, baseR: R * 0.4, baseAlpha: 0.3, edge: 2, inkW: 0.75, grain: false });
    }
    // Blomman: gröna foderblad, tre kransar spetsiga vita kronblad och gul mitt
    for (const a of [-1.2, -0.45, 0.45, 1.2]) {
      const p = place(petal(R * 1.16, R * 0.42, { tip: "point", belly: 0.55, baseW: 0.2 }), V(c.x, c.y + R * 0.28), -Math.PI / 2 + a * 1.18, 1, 0.62, 0);
      shape(ctx, p, "#7E9A62", st, seed + a * 40, { edge: 2, inkW: 0.75 });
    }
    for (const [n, k, y, sq] of [[9, 1.2, 0.24, 0.72], [8, 1.0, 0.27, 0.84], [6, 0.76, 0.3, 0.95]] as const) {
      const o = V(c.x, c.y + R * y);
      // Ytterst först, mitten sist, så att kronbladen ligger som i en skål.
      const order = [...Array(n).keys()].sort((i, j) => Math.abs(j - (n - 1) / 2) - Math.abs(i - (n - 1) / 2));
      for (const i of order) {
        const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * (2.95 - (1.2 - k) * 1.5);
        const p = place(petal(R * k, R * (0.34 * k + 0.05), { tip: "point", belly: 0.56, baseW: 0.2 }), o, a, 1, sq, 0);
        shape(ctx, p, "#F7F5EF", st, seed + n * 13 + i, { base: o, baseR: R * 0.7 * k, baseAlpha: 0.16, edge: 2.5, inkW: 0.8, grain: false });
        if (st.mode !== "line") wash(ctx, p, "#C9CFD2", st, seed + n * 17 + i, { knock: false, alpha: 0.09, grain: false });
      }
    }
    // Ståndarna: ett tätt, gult knippe i mitten som täcker kronbladens fästen
    const mid = V(c.x, c.y + R * 0.2);
    for (let i = 0; i < 26; i++) {
      const a = -Math.PI * (0.04 + (i / 25) * 0.92);
      const k = 0.92 + 0.3 * Math.abs(Math.sin(i * 2.3));
      const from = V(mid.x + Math.cos(a) * R * 0.2, mid.y + Math.sin(a) * R * 0.1);
      const to = V(mid.x + Math.cos(a) * R * 0.36 * k, mid.y + Math.sin(a) * R * 0.25 * k);
      ink(ctx, [from, to], st, seed + 90 + i, { w: 1.5, color: st.mode === "line" ? undefined : col(st, i % 2 ? "#E3A52E" : "#F0C64B") });
    }
    shape(ctx, ellipsePts(mid, R * 0.27, R * 0.15, 0, 60), "#EDBF3C", st, seed + 80, { edge: 2, inkW: 0.7, base: V(mid.x, mid.y + R * 0.08), baseR: R * 0.26, baseAlpha: 0.35 });
    dots(ctx, mid, R * 0.12, 16, "#C9902A", st, seed + 81, 1.2);
  },

  // ---------- Västerbotten: kung Karls spira (Pedicularis sceptrum-carolinum)
  kungkarlsspira(ctx, spec, st) {
    const seed = spec.seed ?? 411;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.05);
    // Djupt flikiga blad vid basen
    for (const [da, k] of [[-0.85, 1], [0.8, 0.95], [-0.4, 0.8], [0.42, 0.85]] as const) {
      const a = ang(sub(spec.head, spec.base)) + da;
      let pts = petal(R * 1.5 * k * ls, R * 0.34 * k * ls, { tip: "blunt", belly: 0.5, baseW: 0.06 });
      pts = serrate(pts, 4.2 * st.scale * k, 1);
      shape(ctx, place(pts, spec.base, a), "#5E7E4E", st, seed + da * 11, { base: spec.base, baseR: R * 0.8, baseAlpha: 0.3, edge: 3, inkW: 0.65 });
      ink(ctx, place([V(0, 0), V(R * 1.35 * k * ls, 0)], spec.base, a), st, seed + da * 7, { w: 0.45, alpha: 0.6 });
    }
    stem(ctx, curve, 3.4 * st.scale, "#7F8E5A", st, seed + 1, { taper: 0.25 });
    // Glest ax med stora, slutna, svavelgula blommor med röd läppspets
    for (let i = 0; i < 7; i++) {
      const t = 0.5 + (i / 6) * 0.5;
      const at = curve.at(t);
      const side = i % 2 ? 1 : -1;
      const a = ang(curve.tan(t)) + side * 0.72;
      const k = 1 - i * 0.07;
      const fc = add(at, rot(V(R * 0.12, 0), a));
      const calyx = place(petal(R * 0.34 * k, R * 0.18 * k, { tip: "blunt", belly: 0.55 }), fc, a);
      shape(ctx, calyx, "#9DB07A", st, seed + i * 9, { edge: 2, inkW: 0.5 });
      const cor = place(petal(R * 0.8 * k, R * 0.3 * k, { tip: "round", belly: 0.62, baseW: 0.3 }), add(fc, rot(V(R * 0.18 * k, 0), a)), a - side * 0.12);
      shape(ctx, cor, "#F1DB7E", st, seed + i * 13, { base: fc, baseR: R * 0.4, baseAlpha: 0.3, edge: 3, inkW: 0.65 });
      const tip = add(fc, rot(V(R * 0.95 * k, 0), a - side * 0.12));
      shape(ctx, ellipsePts(tip, R * 0.1 * k, R * 0.08 * k, a, 12), "#C8402F", st, seed + i * 17, { edge: 1, inkW: 0.5 });
    }
  },

  // ---------- Västergötland: ljung (Calluna vulgaris)
  ljung(ctx, spec, st) {
    const seed = spec.seed ?? 421;
    const R = spec.size;
    const s = spec.flip ? -1 : 1;
    const d = sub(spec.head, spec.base);
    const Lh = len(d);
    const branches: Array<[number, number, number]> = [[0, 1, 0.06], [-0.4, 0.84, -0.12], [0.38, 0.8, 0.14]];
    branches.forEach(([dx, k, bend], j) => {
      const head = add(spec.base, add(mul(d, k), mul(perp(norm(d)), dx * Lh * 0.4 * s)));
      const curve = stemCurve(spec.base, head, bend);
      stem(ctx, curve, 2.4 * st.scale, "#6E5844", st, seed + j * 7, { taper: 0.55 });
      // Små fjällika blad längs nedre delen
      for (let i = 0; i < 14; i++) {
        const t = 0.12 + (i / 13) * 0.36;
        const at = curve.at(t);
        ink(ctx, [at, add(at, rot(V(R * 0.14, 0), ang(curve.tan(t)) + (i % 2 ? 0.7 : -0.7)))], st, seed + j * 30 + i, { w: 0.7, color: st.mode === "line" ? undefined : col(st, "#5B7A4E") });
      }
      // Täta ax: små ljuslila klockor som sitter an mot skottet och täcker det
      const r = rng(seed + j * 11);
      const N = 26;
      for (let i = 0; i < N; i++) {
        const t = 0.46 + (i / (N - 1)) * 0.54;
        const at = curve.at(t);
        const side = i % 3 === 2 ? 0 : i % 3 ? 1 : -1;
        const a = ang(curve.tan(t)) + side * (0.85 + r() * 0.3);
        const k2 = 1 - (i / (N - 1)) * 0.5;
        const p = add(at, rot(V(R * 0.05 * k2, 0), a));
        const bellPts = place(petal(R * 0.34 * k2, R * 0.24 * k2, { tip: "notch", belly: 0.58, baseW: 0.12 }), p, a);
        shape(ctx, bellPts, i % 4 === 0 ? "#DDB0D6" : i % 2 ? "#C684BE" : "#CF97C8", st, seed + j * 50 + i, { edge: 2, inkW: 0.5, base: p, baseR: R * 0.24, baseAlpha: 0.4 });
      }
    });
  },

  // ---------- Västmanland: mistel (Viscum album)
  mistel(ctx, spec, st) {
    const seed = spec.seed ?? 431;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const s = spec.flip ? -1 : 1;
    const d = sub(spec.head, spec.base);
    const Lh = len(d);
    const green = "#A8B85E";
    const r = rng(seed + 5);
    const leaves: Array<{ at: P; a: number; k: number; sd: number }> = [];
    const berries: Array<{ at: P; a: number; sd: number }> = [];
    // Gaffelgrenade, gulgröna skott i fyra led: tillsammans blir de ett runt klot.
    const grow = (from: P, a: number, L: number, depth: number, sd: number) => {
      const to = add(from, rot(V(L, 0), a));
      stem(ctx, stemCurve(from, to, 0.05 * (sd % 2 ? 1 : -1)), (3.2 - depth * 0.55) * st.scale, green, st, sd, { taper: 0.2 });
      if (depth === 3) {
        leaves.push({ at: to, a: a + 0.4, k: 1, sd: sd + 7 }, { at: to, a: a - 0.4, k: 1, sd: sd + 9 });
        return;
      }
      const spread = [0.46, 0.44, 0.4][depth]!;
      grow(to, a - spread - r() * 0.08, L * (0.74 + r() * 0.08), depth + 1, sd * 2 + 11);
      grow(to, a + spread + r() * 0.08, L * (0.74 + r() * 0.08), depth + 1, sd * 2 + 24);
      if (depth > 0) berries.push({ at: to, a, sd: sd + 3 });
      if (depth === 2) leaves.push({ at: to, a: a + 1.15, k: 0.72, sd: sd + 13 }, { at: to, a: a - 1.15, k: 0.72, sd: sd + 15 });
    };
    grow(spec.base, ang(norm(d)) + 0.03 * s, Lh * 0.34, 0, seed + 1);
    // Läderartade, avlånga blad i par
    for (const l of leaves) {
      const lf = place(petal(R * 0.92 * l.k * ls, R * 0.3 * l.k * ls, { tip: "round", belly: 0.6, baseW: 0.06 }), l.at, l.a);
      shape(ctx, lf, l.sd % 3 ? "#B2C066" : "#9FB058", st, l.sd, { base: l.at, baseR: R * 0.6, baseAlpha: 0.3, edge: 3, inkW: 0.75 });
      ink(ctx, place([V(R * 0.08, 0), V(R * 0.78 * l.k * ls, 0)], l.at, l.a), st, l.sd + 1, { w: 0.4, alpha: 0.6 });
    }
    // Vita bär i klykorna
    for (const b of berries) {
      for (const [x, y] of [[0.02, -0.15], [0.02, 0.15], [0.2, 0]] as const) {
        const bp = add(b.at, rot(V(R * x, R * y), b.a));
        const br = R * 0.15;
        shape(ctx, ellipsePts(bp, br, br, 0, 36), "#F4F2E6", st, b.sd + x * 50 + y * 20, { edge: 1.5, base: add(bp, V(br * 0.3, br * 0.4)), baseR: br * 1.1, baseAlpha: 0.22, light: add(bp, V(-br * 0.3, -br * 0.3)), lightR: br * 0.4, inkW: 0.7, grain: false });
      }
    }
  },

  // ---------- Ångermanland: styvmorsviol (Viola tricolor)
  styvmorsviol(ctx, spec, st) {
    const seed = spec.seed ?? 441;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const curve = stemCurve(spec.base, spec.head, spec.bend ?? 0.2);
    // Ovala, naggade blad med flikiga stipler
    for (const [t, side, k] of [[0.22, -1, 1], [0.38, 1, 0.9], [0.54, -1, 0.78]] as const) {
      const at = curve.at(t);
      const a = ang(curve.tan(t)) + side * 0.75;
      let pts = petal(R * 0.95 * k * ls, R * 0.42 * k * ls, { tip: "blunt", belly: 0.5, baseW: 0.08 });
      pts = serrate(pts, 1.4 * st.scale, 3);
      shape(ctx, place(pts, at, a), C.leaf, st, seed + t * 60, { base: at, baseR: R * 0.6, baseAlpha: 0.3, edge: 3, inkW: 0.65 });
      for (const db of [-0.5, 0.5]) {
        const sp = place(petal(R * 0.45 * k * ls, R * 0.08 * ls, { tip: "point", belly: 0.4 }), at, a + db + side * 0.3);
        shape(ctx, sp, "#86A272", st, seed + t * 80 + db * 9, { edge: 2, inkW: 0.5 });
      }
    }
    stem(ctx, curve, 2.4 * st.scale, C.stem, st, seed + 2);
    const c = spec.head;
    const tilt = headTilt(curve) + (spec.tilt ?? 0);
    const up = (a: number) => tilt + a;
    const petals = [
      { a: -2.05, L: 1.05, W: 0.66, color: "#6B4FA0" },
      { a: -1.1, L: 1.05, W: 0.66, color: "#6B4FA0" },
      { a: 2.75, L: 0.88, W: 0.58, color: "#EDE3B8" },
      { a: 0.4, L: 0.88, W: 0.58, color: "#EDE3B8" },
      { a: 1.57, L: 1.02, W: 0.8, color: "#F2CC3E", lip: true },
    ];
    for (const p of petals) {
      const pts = place(petal(R * p.L, R * p.W, { tip: "round", belly: 0.6, baseW: 0.15 }), c, up(p.a), 1, 0.9);
      shape(ctx, pts, p.color, st, seed + p.a * 31, { base: c, baseR: R * 0.6, baseAlpha: 0.35, edge: 4, inkW: 0.85 });
      if (p.a > 0) {
        // Mörka strimmor från svalget och violett kant på sidobladen
        for (let k = -2; k <= 2; k++) {
          const v = place([V(R * 0.12, k * R * 0.05), V(R * (p.lip ? 0.6 : 0.38), k * R * 0.1)], c, up(p.a));
          ink(ctx, v, st, seed + k * 5 + p.a, { w: 0.5, color: shade(col(st, "#4A2F7A"), 0.2), alpha: 0.85 });
        }
        if (!p.lip) {
          const tipW = place(petal(R * 0.3, R * 0.36, { tip: "round", belly: 0.6 }), add(c, rot(V(R * 0.6, 0), up(p.a))), up(p.a), 1, 0.9);
          wash(ctx, tipW, "#8E72C2", st, seed + p.a * 41, { alpha: 0.55 });
        }
      }
    }
    const throat = ellipsePts(c, R * 0.15, R * 0.12, tilt);
    wash(ctx, throat, "#F6E7A6", st, seed + 3, { alpha: 0.7 });
    ink(ctx, throat, st, seed + 4, { closed: true, w: 0.6 });
  },

  // ---------- Öland: ölandssolvända (Helianthemum oelandicum)
  solvanda(ctx, spec, st) {
    const seed = spec.seed ?? 451;
    const R = spec.size;
    const ls = spec.leafScale ?? 1;
    const s = spec.flip ? -1 : 1;
    const d = sub(spec.head, spec.base);
    // Låg tuva: tre korta skott med smala, gråfiltade blad
    const heads: Array<[P, number, number]> = [
      [spec.head, 1, 0],
      [add(spec.head, rot(V(-R * 0.9, R * 1.55 * s), ang(d))), 0.8, 1],
      [add(spec.head, rot(V(-R * 1.6, -R * 1.25 * s), ang(d))), 0.7, 2],
    ];
    heads.forEach(([hc, k, j]) => {
      const curve = stemCurve(spec.base, hc, (spec.bend ?? 0.12) * (j % 2 ? -1 : 1));
      stem(ctx, curve, 1.8 * st.scale, "#8A8462", st, seed + j * 7, { taper: 0.4 });
      for (let i = 0; i < 6; i++) {
        const t = 0.15 + (i / 5) * 0.55;
        leaf(ctx, curve.at(t), ang(curve.tan(t)) + (i % 2 ? 0.8 : -0.8), R * 0.55 * ls, R * 0.12 * ls, "#8E9C7A", st, seed + j * 30 + i, { veins: false, belly: 0.45 });
      }
      if (j === 2) {
        // Knopp med randiga foderblad
        const b = ellipsePts(hc, R * 0.22, R * 0.3, ang(curve.tan(1)) + Math.PI / 2, 16);
        shape(ctx, b, "#C9B96A", st, seed + 80, { edge: 2, inkW: 0.6 });
        return;
      }
      flower5(ctx, hc, R * 0.78 * k, ang(curve.tan(1)) + j * 0.5, "#F5CF2E", "#E59A2A", st, seed + 40 + j * 20, { squash: j ? 0.7 : 0.88, belly: 0.66, stamens: "#E08A28", tip: "notch" });
    });
  },
});

/** Ritningarnas storlek i buketter och rader (som BOUQUET_SIZE): höjd och huvudets radie. */
export const LANDSKAP_FLOWER_SIZE: Record<string, { h: number; r: number }> = {
  ek: { h: 0.95, r: 0.8 },
  vildkaprifol: { h: 0.9, r: 0.78 },
  forgatmigej: { h: 0.85, r: 0.75 },
  murgrona: { h: 0.9, r: 0.75 },
  harginst: { h: 0.85, r: 0.8 },
  lin: { h: 0.95, r: 0.8 },
  mosippa: { h: 0.82, r: 0.85 },
  brunkulla: { h: 0.85, r: 0.75 },
  gran: { h: 0.95, r: 0.8 },
  akerbar: { h: 0.75, r: 0.82 },
  naeckros: { h: 0.75, r: 0.95 },
  kungkarlsspira: { h: 1.05, r: 0.8 },
  ljung: { h: 0.9, r: 0.8 },
  mistel: { h: 0.85, r: 0.8 },
  styvmorsviol: { h: 0.75, r: 0.78 },
  solvanda: { h: 0.7, r: 0.78 },
};
