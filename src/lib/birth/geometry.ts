// Födelsetavlan: vektor- och banverktyg för den parametriska bebisen.
//
// Portat från ritverktyget i projektet (baby.py). Samma tal ger samma
// figur som på skisserna Akram godkände, så ändra inte konstanterna här
// utan att rita om skisserna.

export type Pt = readonly [number, number];

/** Talformat i SVG-banor: en decimal, utan ".0" och utan "-0". */
export function fmt(v: number): string {
  let s = v.toFixed(1);
  if (s.endsWith(".0")) s = s.slice(0, -2);
  if (s === "-0") s = "0";
  return s;
}

export const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: Pt, s: number): Pt => [a[0] * s, a[1] * s];
export const vlen = (a: Pt): number => Math.hypot(a[0], a[1]);
export function norm(a: Pt): Pt {
  const l = vlen(a) || 1;
  return [a[0] / l, a[1] / l];
}
export function rot(a: Pt, deg: number): Pt {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [a[0] * c - a[1] * s, a[0] * s + a[1] * c];
}
export const perp = (a: Pt): Pt => [-a[1], a[0]];
export const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const dot = (a: Pt, b: Pt): number => a[0] * b[0] + a[1] * b[1];
const deg = (rad: number) => (rad * 180) / Math.PI;

// ---------------------------------------------------------------- färger

function h2r(h: string): number[] {
  const x = h.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16));
}

function r2h(c: number[]): string {
  return (
    "#" +
    c
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

/** Blanda två hexfärger (t = 0 ⇒ a, t = 1 ⇒ b). */
export function mix(a: string, b: string, t: number): string {
  const A = h2r(a);
  const B = h2r(b);
  return r2h(A.map((v, i) => v + (B[i]! - v) * t));
}

// ---------------------------------------------------------------- banor

/** Mjuk sluten (eller öppen) kurva genom punkterna (Catmull-Rom som Bézier). */
export function smooth(pts: Pt[], closed = true, k = 1 / 6): string {
  const n = pts.length;
  let d = `M${fmt(pts[0]![0])},${fmt(pts[0]![1])}`;
  const count = closed ? n : n - 1;
  for (let i = 0; i < count; i++) {
    const p0 = closed ? pts[(i - 1 + n) % n]! : pts[Math.max(i - 1, 0)]!;
    const p1 = pts[i]!;
    const p2 = pts[(i + 1) % n]!;
    const p3 = closed ? pts[(i + 2) % n]! : pts[Math.min(i + 2, n - 1)]!;
    const c1x = p1[0] + (p2[0] - p0[0]) * k;
    const c1y = p1[1] + (p2[1] - p0[1]) * k;
    const c2x = p2[0] - (p3[0] - p1[0]) * k;
    const c2y = p2[1] - (p3[1] - p1[1]) * k;
    d += `C${fmt(c1x)},${fmt(c1y)} ${fmt(c2x)},${fmt(c2y)} ${fmt(p2[0])},${fmt(p2[1])}`;
  }
  if (closed) d += "Z";
  return d;
}

export function ellipsePts(c: Pt, rx: number, ry: number, rotdeg = 0, n = 40, a0 = 0, a1 = 360): Pt[] {
  const out: Pt[] = [];
  const full = Math.abs(a1 - a0) >= 360;
  const cnt = full ? n : n + 1;
  for (let i = 0; i < cnt; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    out.push(add(c, rot([rx * Math.cos(a), ry * Math.sin(a)], rotdeg)));
  }
  return out;
}

export const ellipse = (c: Pt, rx: number, ry: number, rotdeg = 0, n = 40): string =>
  smooth(ellipsePts(c, rx, ry, rotdeg, n));

export const circle = (c: Pt, r: number, n = 32): string => smooth(ellipsePts(c, r, r, 0, n));

function crPoint(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const t2 = t * t;
  const t3 = t2 * t;
  const f = (i: 0 | 1) =>
    0.5 *
    (2 * p1[i] +
      (-p0[i] + p2[i]) * t +
      (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 +
      (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3);
  return [f(0), f(1)];
}

export type Sample = { p: Pt; u: number };

/** Catmull-Rom genom styrpunkterna; u går från 0 till antal punkter − 1. */
export function spline(ctrl: Pt[], n = 26): Sample[] {
  if (ctrl.length === 2) {
    const out: Sample[] = [];
    for (let j = 0; j <= n; j++) out.push({ p: lerp(ctrl[0]!, ctrl[1]!, j / n), u: j / n });
    return out;
  }
  const first = sub(mul(ctrl[0]!, 2), ctrl[1]!);
  const last = sub(mul(ctrl[ctrl.length - 1]!, 2), ctrl[ctrl.length - 2]!);
  const P: Pt[] = [first, ...ctrl, last];
  const out: Sample[] = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    for (let j = 0; j < n; j++) {
      const t = j / n;
      out.push({ p: crPoint(P[i]!, P[i + 1]!, P[i + 2]!, P[i + 3]!, t), u: i + t });
    }
  }
  out.push({ p: ctrl[ctrl.length - 1]!, u: ctrl.length - 1 });
  return out;
}

export type Knots = ReadonlyArray<readonly [number, number]>;

/** Radien längs en lem (cosinusövergång mellan knutpunkterna). */
export function interp(knots: Knots, u: number): number {
  if (u <= knots[0]![0]) return knots[0]![1];
  for (let i = 0; i < knots.length - 1; i++) {
    const [u0, r0] = knots[i]!;
    const [u1, r1] = knots[i + 1]!;
    if (u <= u1) {
      let t = u1 > u0 ? (u - u0) / (u1 - u0) : 0;
      t = (1 - Math.cos(Math.PI * t)) / 2;
      return r0 + (r1 - r0) * t;
    }
  }
  return knots[knots.length - 1]![1];
}

function frameAt(S: Sample[], i: number): { T: Pt; N: Pt } {
  const a = S[Math.max(i - 1, 0)]!.p;
  const b = S[Math.min(i + 1, S.length - 1)]!.p;
  const T = norm(sub(b, a));
  return { T, N: perp(T) };
}

export function pointAt(ctrl: Pt[], u: number, n = 26): { p: Pt; T: Pt; N: Pt } {
  const S = spline(ctrl, n);
  let best = 0;
  for (let i = 1; i < S.length; i++) if (Math.abs(S[i]!.u - u) < Math.abs(S[best]!.u - u)) best = i;
  const { T, N } = frameAt(S, best);
  return { p: S[best]!.p, T, N };
}

export interface TubeOpts {
  ua?: number;
  ub?: number;
  caps?: readonly [boolean, boolean];
  expand?: number;
  n?: number;
  track?: Pt[];
  smoothIter?: number;
}

/** En lem: ett rör längs styrpunkterna med radie enligt knutarna. */
export function tube(ctrl: Pt[], knots: Knots, opts: TubeOpts = {}): string {
  const n = opts.n ?? 26;
  const S = spline(ctrl, n);
  const ua = opts.ua ?? 0;
  const ub = opts.ub ?? ctrl.length - 1;
  const caps = opts.caps ?? [true, true];
  const expand = opts.expand ?? 0;
  let left: Pt[] = [];
  let right: Pt[] = [];
  const frames: { p: Pt; T: Pt; N: Pt; r: number }[] = [];
  S.forEach((s, i) => {
    if (s.u < ua - 1e-9 || s.u > ub + 1e-9) return;
    const { T, N } = frameAt(S, i);
    const r = interp(knots, s.u) + expand;
    left.push(add(s.p, mul(N, r)));
    right.push(sub(s.p, mul(N, r)));
    frames.push({ p: s.p, T, N, r });
  });
  for (let it = 0; it < (opts.smoothIter ?? 0); it++) {
    const relax = (arr: Pt[]): Pt[] =>
      arr.length > 4
        ? arr.map((p, i) => (i === 0 || i === arr.length - 1 ? p : lerp(p, lerp(arr[i - 1]!, arr[i + 1]!, 0.5), 0.5)))
        : arr;
    left = relax(left);
    right = relax(right);
  }
  const out: Pt[] = [...left];
  const end = frames[frames.length - 1]!;
  if (caps[1]) {
    for (let k = 1; k < 12; k++) {
      const ph = (Math.PI * k) / 12;
      out.push(add(end.p, add(mul(end.N, end.r * Math.cos(ph)), mul(end.T, end.r * Math.sin(ph)))));
    }
  }
  out.push(...[...right].reverse());
  const start = frames[0]!;
  if (caps[0]) {
    for (let k = 1; k < 12; k++) {
      const ph = (Math.PI * k) / 12;
      out.push(sub(start.p, add(mul(start.N, start.r * Math.cos(ph)), mul(start.T, start.r * Math.sin(ph)))));
    }
  }
  opts.track?.push(...out);
  return smooth(out.length > 90 ? out.filter((_, i) => i % 2 === 0) : out, true);
}

/** Kort böjd veck-linje tvärs över en lem vid parametern u. */
export function arcAcross(ctrl: Pt[], knots: Knots, u: number, frac = 0.75, bow = 0.35, side = 0): string {
  const { p, T, N } = pointAt(ctrl, u);
  const r = interp(knots, u);
  const c = add(p, mul(N, side * r));
  const a = add(c, mul(N, r * frac));
  const b = sub(c, mul(N, r * frac));
  const m = add(c, mul(T, r * bow));
  return `M${fmt(a[0])},${fmt(a[1])} Q${fmt(m[0])},${fmt(m[1])} ${fmt(b[0])},${fmt(b[1])}`;
}

export const qline = (a: Pt, m: Pt, b: Pt): string =>
  `M${fmt(a[0])},${fmt(a[1])} Q${fmt(m[0])},${fmt(m[1])} ${fmt(b[0])},${fmt(b[1])}`;

export const line = (a: Pt, b: Pt): string => `M${fmt(a[0])},${fmt(a[1])} L${fmt(b[0])},${fmt(b[1])}`;

export const angleOf = (d: Pt): number => deg(Math.atan2(d[1], d[0]));
