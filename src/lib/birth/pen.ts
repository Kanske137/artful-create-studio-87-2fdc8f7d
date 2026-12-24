// Penna och blyerts: mjuka kurvor genom styrpunkter, drag med varierande bredd
// och skissade drag. Allt slumpas med fasta frön, så att editorn, stilbilderna
// och tryckfilen får exakt samma drag.
import { add, fmt, mul, norm, perp, smooth, sub, vlen, type Pt } from "./geometry";

/** Deterministiska slumptal 0..1 (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mjukt brus i en dimension, −1..1. */
export function noise1(seed: number): (x: number) => number {
  const r = seeded(seed);
  const v = Array.from({ length: 256 }, () => r() * 2 - 1);
  return (x) => {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    return v[((i % 256) + 256) % 256]! * (1 - u) + v[(((i + 1) % 256) + 256) % 256]! * u;
  };
}

/** Jämnt fördelade punkter längs en polylinje, ungefär `step` enheter isär. */
export function resample(pts: readonly Pt[], step: number, closed = false): Pt[] {
  const src = closed ? [...pts, pts[0]!] : pts;
  let total = 0;
  for (let i = 1; i < src.length; i++) total += vlen(sub(src[i]!, src[i - 1]!));
  const n = Math.max(2, Math.round(total / step));
  const d = total / n;
  const out: Pt[] = [src[0]!];
  let prev = src[0]!;
  let left = d;
  for (let k = 1; k < src.length && out.length < n; ) {
    const seg = vlen(sub(src[k]!, prev));
    if (seg >= left) {
      prev = add(prev, mul(sub(src[k]!, prev), left / (seg || 1)));
      out.push(prev);
      left = d;
    } else {
      left -= seg;
      prev = src[k]!;
      k++;
    }
  }
  if (!closed) out.push(src[src.length - 1]!);
  return out;
}

/** Kurvan genom styrpunkterna (centripetal Catmull-Rom, inga överslängar),
 *  med punkter ungefär `step` enheter isär. */
export function curve(pts: readonly Pt[], step = 3, closed = false): Pt[] {
  if (pts.length < 3) return resample(pts, step, closed);
  const n = pts.length;
  const at = (i: number): Pt => {
    if (closed) return pts[((i % n) + n) % n]!;
    if (i < 0) return sub(mul(pts[0]!, 2), pts[1]!);
    if (i >= n) return sub(mul(pts[n - 1]!, 2), pts[n - 2]!);
    return pts[i]!;
  };
  const gap = (a: Pt, b: Pt) => Math.max(1e-3, Math.sqrt(vlen(sub(b, a))));
  const out: Pt[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const t1 = gap(p0, p1);
    const t2 = t1 + gap(p1, p2);
    const t3 = t2 + gap(p2, p3);
    const m = Math.max(4, Math.ceil(vlen(sub(p2, p1)) / 4));
    for (let j = 0; j < m; j++) {
      const t = t1 + ((t2 - t1) * j) / m;
      const L = (a: Pt, b: Pt, ta: number, tb: number): Pt => add(mul(a, (tb - t) / (tb - ta)), mul(b, (t - ta) / (tb - ta)));
      const a2 = L(p1, p2, t1, t2);
      out.push(L(L(L(p0, p1, 0, t1), a2, 0, t2), L(a2, L(p2, p3, t2, t3), t1, t3), t1, t2));
    }
  }
  if (!closed) out.push(pts[n - 1]!);
  return resample(out, step, closed);
}

export const polyPath = (p: readonly Pt[], closed = true): string =>
  "M" + p.map((q) => `${fmt(q[0])},${fmt(q[1])}`).join("L") + (closed ? "Z" : "");

export interface BrushOptions {
  w: number;
  /** Hur långt draget smalnar av i början och slutet (enheter). */
  t0?: number;
  t1?: number;
  /** Bredden längst ut i spetsen, i andelar av w. */
  min?: number;
  seed?: number;
  /** Handens darr (enheter). */
  wobble?: number;
  /** Bredare och smalare med dragets riktning, som en snedskuren spets. */
  nib?: number;
  /** Ojämnt tryck längs draget. */
  vary?: number;
  step?: number;
}

/** Ett drag med levande bredd, som en fylld form. */
export function brush(pts: readonly Pt[], o: BrushOptions): string {
  const S = curve(pts, o.step ?? 2.2);
  const n = S.length;
  const seed = (o.seed ?? 1) * 7;
  const [nx, ny, nw] = [noise1(seed + 1), noise1(seed + 2), noise1(seed + 3)];
  const wobble = o.wobble ?? 0.7;
  const s: number[] = [0];
  for (let i = 1; i < n; i++) s.push(s[i - 1]! + vlen(sub(S[i]!, S[i - 1]!)));
  const len = s[n - 1]!;
  const t0 = o.t0 ?? 50;
  const t1 = o.t1 ?? 50;
  const min = o.min ?? 0.28;
  const ease = (x: number) => Math.sin((Math.min(1, Math.max(0, x)) * Math.PI) / 2);
  const L: Pt[] = [];
  const R: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const T = norm(sub(S[Math.min(n - 1, i + 1)]!, S[Math.max(0, i - 1)]!));
    const p: Pt = [S[i]![0] + nx(s[i]! / 70) * wobble, S[i]![1] + ny(s[i]! / 70) * wobble];
    const taper = Math.min(ease(s[i]! / t0), ease((len - s[i]!) / t1));
    const nib = 1 + (o.nib ?? 0.22) * (Math.abs(Math.sin(Math.atan2(T[1], T[0]) + 0.6)) * 2 - 1);
    const w = o.w * (min + (1 - min) * taper) * nib * (1 + (o.vary ?? 0.12) * nw(s[i]! / 60));
    const N = mul(perp(T), w / 2);
    L.push(add(p, N));
    R.push(sub(p, N));
  }
  return polyPath([...L, ...R.reverse()]);
}

/** Ett drag i en skiss: banan, bredden och hur hårt pennan trycks. */
export interface PencilLine {
  d: string;
  w: number;
  op: number;
}

/** Samma kontur skissad flera gånger: ett stadigt drag och lösare drag runt
 *  om, uppdelade i kortare, överlappande bitar som går lite förbi ändarna. */
export function pencil(pts: readonly Pt[], main: boolean, seed: number, step = 2.2): { core: string; loose: PencilLine[] } {
  const S = curve(pts, 5);
  const len = S.length * 5;
  const loose: PencilLine[] = [];
  const core = brush(pts, { w: main ? 3.3 : 2.3, t0: 26, t1: 30, min: 0.35, seed, wobble: main ? 1.2 : 0.5, vary: 0.35, nib: 0.1, step });
  for (let k = 0; k < (main ? 3 : 1); k++) {
    const r = seeded(seed * 31 + k * 5 + 1);
    const nx = noise1(seed * 31 + k * 5 + 2);
    const ny = noise1(seed * 31 + k * 5 + 3);
    const amp = main ? 4.2 : 1.4;
    const parts = main ? Math.max(1, Math.round(len / (170 + r() * 90))) : 1;
    for (let j = 0; j < parts; j++) {
      const a = Math.max(0, Math.floor((S.length * j) / parts - (j ? 5 + r() * 5 : 0)));
      const b = Math.min(S.length, Math.ceil((S.length * (j + 1)) / parts + (j < parts - 1 ? 5 + r() * 5 : 0)));
      const line = S.slice(a, b).map((p, q): Pt => [p[0] + nx((a + q) / 18 + k * 9) * amp, p[1] + ny((a + q) / 18 + k * 9) * amp]);
      if (line.length < 3) continue;
      const ext = main ? 6 + r() * 10 : 2;
      const start = norm(sub(line[0]!, line[Math.min(3, line.length - 1)]!));
      const end = norm(sub(line[line.length - 1]!, line[Math.max(0, line.length - 4)]!));
      loose.push({
        d: smooth([add(line[0]!, mul(start, ext)), ...line.filter((_, q) => q % 2 === 0), add(line[line.length - 1]!, mul(end, ext))], false),
        w: (main ? 1.9 : 1.6) * (0.75 + r() * 0.5),
        op: 0.42 + r() * 0.26,
      });
    }
  }
  return { core, loose };
}
