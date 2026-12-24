// Prototyp: penseldrag med varierande bredd
import type { Pt } from "/home/claude/artful-create-studio-87-2fdc8f7d/src/lib/birth/geometry";
import { add, mul, norm, perp, sub, vlen, smooth, fmt } from "/home/claude/artful-create-studio-87-2fdc8f7d/src/lib/birth/geometry";

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** mjukt 1D-brus −1..1 */
export function noise1(seed: number) {
  const r = rng(seed);
  const v = Array.from({ length: 256 }, () => r() * 2 - 1);
  return (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    return v[((i % 256) + 256) % 256]! * (1 - u) + v[(((i + 1) % 256) + 256) % 256]! * u;
  };
}
/** Centripetal Catmull-Rom, jämnt samplad längs båglängden */
export function curve(pts: Pt[], step = 5, closed = false): Pt[] {
  if (pts.length < 3 && !closed) return resample(pts, step);
  const n = pts.length;
  const P = (i: number): Pt => {
    if (closed) return pts[((i % n) + n) % n]!;
    if (i < 0) return sub(mul(pts[0]!, 2), pts[1]!);
    if (i >= n) return sub(mul(pts[n - 1]!, 2), pts[n - 2]!);
    return pts[i]!;
  };
  const out: Pt[] = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const t0 = 0, t1 = t0 + Math.max(1e-3, Math.sqrt(vlen(sub(p1, p0)))), t2 = t1 + Math.max(1e-3, Math.sqrt(vlen(sub(p2, p1)))), t3 = t2 + Math.max(1e-3, Math.sqrt(vlen(sub(p3, p2))));
    const m = Math.max(4, Math.ceil(vlen(sub(p2, p1)) / 3));
    for (let j = 0; j < m; j++) {
      const t = t1 + ((t2 - t1) * j) / m;
      const L = (a: Pt, b: Pt, ta: number, tb: number): Pt => add(mul(a, (tb - t) / (tb - ta)), mul(b, (t - ta) / (tb - ta)));
      const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
      const B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3);
      out.push(L(B1, B2, t1, t2));
    }
  }
  if (!closed) out.push(pts[n - 1]!);
  return resample(out, step, closed);
}
export function resample(pts: Pt[], step: number, closed = false): Pt[] {
  const src = closed ? [...pts, pts[0]!] : pts;
  let total = 0;
  for (let i = 1; i < src.length; i++) total += vlen(sub(src[i]!, src[i - 1]!));
  const n = Math.max(2, Math.round(total / step));
  const d = total / n;
  const out: Pt[] = [src[0]!];
  let acc = 0, k = 1, prev = src[0]!;
  let need = d;
  while (k < src.length && out.length < n) {
    const seg = vlen(sub(src[k]!, prev));
    if (acc + seg >= need) {
      const t = (need - acc) / (seg || 1);
      const p = add(prev, mul(sub(src[k]!, prev), t));
      out.push(p);
      acc = need; prev = p; need += d;
    } else { acc += seg; prev = src[k]!; k++; }
  }
  if (!closed) out.push(src[src.length - 1]!);
  return out;
}
export interface BrushOpts { w: number; t0?: number; t1?: number; min?: number; seed?: number; wobble?: number; nib?: number; nibAmt?: number; vary?: number; closed?: boolean; step?: number }
export function brush(pts: Pt[], o: BrushOpts): string {
  const S = curve(pts, o.step ?? 2.5, o.closed);
  const n = S.length;
  const seed = o.seed ?? 1;
  const nx = noise1(seed * 7 + 1), ny = noise1(seed * 7 + 2), nw = noise1(seed * 7 + 3);
  const wob = o.wobble ?? 0.7;
  const L: Pt[] = [], R: Pt[] = [];
  let len = 0; const s: number[] = [0];
  for (let i = 1; i < n; i++) { len += vlen(sub(S[i]!, S[i - 1]!)); s.push(len); }
  const t0 = o.t0 ?? 50, t1 = o.t1 ?? 50, mn = o.min ?? 0.28;
  const ease = (x: number) => Math.sin((Math.min(1, Math.max(0, x)) * Math.PI) / 2);
  for (let i = 0; i < n; i++) {
    const a = S[Math.max(0, i - 1)]!, b = S[Math.min(n - 1, i + 1)]!;
    const T = norm(sub(b, a)); const N = perp(T);
    const p: Pt = [S[i]![0] + nx(s[i]! / 70) * wob, S[i]![1] + ny(s[i]! / 70) * wob];
    const tp = o.closed ? 1 : Math.min(ease(s[i]! / t0), ease((len - s[i]!) / t1));
    const ang = Math.atan2(T[1], T[0]);
    const nib = 1 + (o.nibAmt ?? 0.22) * (Math.abs(Math.sin(ang - (o.nib ?? -0.6))) * 2 - 1);
    const w = o.w * (mn + (1 - mn) * tp) * nib * (1 + (o.vary ?? 0.12) * nw(s[i]! / 60));
    L.push(add(p, mul(N, w / 2))); R.push(sub(p, mul(N, w / 2)));
  }
  const poly = [...L, ...R.reverse()];
  return "M" + poly.map((q) => `${fmt2(q[0])},${fmt2(q[1])}`).join("L") + "Z";
}
export const fmt2 = (v: number) => { let s = v.toFixed(1); if (s.endsWith(".0")) s = s.slice(0, -2); return s === "-0" ? "0" : s; };
