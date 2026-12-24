import { writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { brush, curve, noise1, rng, resample, fmt2 } from "./brush";
import * as P from "./poser";
import { add, mul, norm, perp, sub, vlen, mix, type Pt } from "/home/claude/artful-create-studio-87-2fdc8f7d/src/lib/birth/geometry";
const W = 6;
const rotp = (p: Pt, deg: number, c: Pt): Pt => { const r = deg * Math.PI / 180, x = p[0], y = p[1]; return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)]; };
export function strokesOf(pose: P.PoseArt, hair: P.S[] = P.DUN): P.S[] {
  return [...pose.strokes, ...[...P.HEAD, ...hair].map((s) => ({ ...s, p: s.p.map((q) => rotp([q[0] * pose.head.k, q[1] * pose.head.k], pose.head.rot, pose.head.c)) }))];
}
export const ink = (pose: P.PoseArt, col: string, w = W) => strokesOf(pose).map((s, i) => `<path d="${brush(s.p, { w: w * (s.w ?? 1), t0: s.t?.[0], t1: s.t?.[1], seed: i + 1 })}" fill="${col}"/>`).join("");
// ------------------------------------------------ skiss (blyerts)
export function sketch(pose: P.PoseArt, col: string): string {
  let out = "";
  strokesOf(pose).forEach((s, i) => {
    const big = (s.w ?? 1) > 0.7;
    const S = curve(s.p, 4);
    const len = S.length * 4;
    const passes = big ? 4 : 2;
    for (let k = 0; k < passes; k++) {
      const seed = 100 + i * 17 + k * 5;
      const r = rng(seed);
      const nx = noise1(seed + 1), ny = noise1(seed + 2);
      const amp = (big ? 3.2 : 1.4) * (k === 0 ? 0.35 : 1);
      // dela långa drag i kortare, överlappande
      const parts = big && k > 0 ? Math.max(1, Math.round(len / (170 + r() * 90))) : 1;
      for (let j = 0; j < parts; j++) {
        const a = Math.max(0, Math.floor((S.length * j) / parts - (j ? 6 + r() * 6 : 0)));
        const b = Math.min(S.length, Math.ceil((S.length * (j + 1)) / parts + (j < parts - 1 ? 6 + r() * 6 : 0)));
        const pts = S.slice(a, b).map((p, q): Pt => [p[0] + nx((a + q) / 22 + k * 9) * amp + (r() - 0.5) * 0.35, p[1] + ny((a + q) / 22 + k * 9) * amp + (r() - 0.5) * 0.35]);
        if (pts.length < 3) continue;
        // drag förlängs lite förbi ändarna
        const ext = big ? 8 + r() * 12 : 2;
        const t0 = norm(sub(pts[0]!, pts[Math.min(4, pts.length - 1)]!)); const t1 = norm(sub(pts[pts.length - 1]!, pts[Math.max(0, pts.length - 5)]!));
        const ctrl = [add(pts[0]!, mul(t0, ext)), ...pts.filter((_, q) => q % 3 === 0), pts[pts.length - 1]!, add(pts[pts.length - 1]!, mul(t1, ext))];
        const w = (big ? 2.5 : 2.0) * (0.8 + r() * 0.5) * (k === 0 ? 1.25 : 0.9);
        out += `<path d="${brush(ctrl, { w, t0: 26, t1: 30, min: 0.35, seed, wobble: 0.25, vary: 0.35, nibAmt: 0.1, step: 4 })}" fill="${col}" opacity="${(k === 0 ? 0.85 : 0.5 + r() * 0.25).toFixed(2)}"/>`;
      }
    }
  });
  return out;
}
// skuggning: lätta parallella blyertsdrag
export function hatch(zones: { a: Pt; b: Pt; w: number; ang: number; n: number; op: number }[], col: string, seed0 = 900): string {
  let out = "";
  zones.forEach((z, zi) => {
    const r = rng(seed0 + zi);
    for (let i = 0; i < z.n; i++) {
      const t = (i + 0.5) / z.n;
      const c: Pt = add(z.a, mul(sub(z.b, z.a), t));
      const L = z.w * (0.65 + 0.35 * Math.sin(Math.PI * t)) * (0.8 + r() * 0.4);
      const dir: Pt = [Math.cos(z.ang * Math.PI / 180), Math.sin(z.ang * Math.PI / 180)];
      const p0 = add(c, mul(dir, -L / 2 + (r() - 0.5) * 6)), p1 = add(c, mul(dir, L / 2 + (r() - 0.5) * 6));
      const m = add(mul(add(p0, p1), 0.5), mul(perp(dir), (r() - 0.5) * 5));
      out += `<path d="${brush([p0, m, p1], { w: 1.7, t0: 10, t1: 24, min: 0.3, seed: seed0 + zi * 50 + i, wobble: 0.4, step: 5 })}" fill="${col}" opacity="${(z.op * (0.7 + r() * 0.5)).toFixed(2)}"/>`;
    }
  });
  return out;
}
// ------------------------------------------------ akvarell
function gauss(r: () => number) { return Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r()); }
function area(p: Pt[]) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]!; a += p[i]![0] * q[1] - q[0] * p[i]![1]; } return a / 2; }
function deform(p: Pt[], amp: number, r: () => number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i]!, b = p[(i + 1) % p.length]!;
    const L = vlen(sub(b, a));
    const t = 0.5 + gauss(r) * 0.12;
    const m = add(a, mul(sub(b, a), t));
    const n = perp(norm(sub(b, a)));
    out.push(a, add(m, mul(n, gauss(r) * amp * Math.min(1, L / 30))));
  }
  return out;
}
const poly = (p: Pt[]) => "M" + p.map((q) => `${fmt2(q[0])},${fmt2(q[1])}`).join("L") + "Z";
export function wash(polys: Pt[][], col: string, o: { off?: Pt; layers?: number; op?: number; seed?: number; spread?: number } = {}): string {
  const r = rng(o.seed ?? 5);
  const off = o.off ?? [8, 6];
  const layers = o.layers ?? 14;
  const base = polys.map((p) => { const c = curve(p, 22, true).map((q) => add(q, off)); return area(c) < 0 ? c.reverse() : c; }).map((p) => deform(p, o.spread ?? 7, r));
  let out = "";
  for (let k = 0; k < layers; k++) {
    const d = base.map((p) => poly(deform(deform(p, 5.5, r), 2.6, r))).join("");
    out += `<path d="${d}" fill="${col}" opacity="${(o.op ?? 0.055).toFixed(3)}"/>`;
  }
  return out;
}
if (process.argv[1]?.endsWith("stilar.ts")) {
  const cw = 620, ch = 1140;
  const INK = "#2B2724";
  const head = strokesOf(P.SOVER, []).find((s) => s.id === "skull")!.p;
  const polys = [head, ...P.POLY.SOVER!];
  const zones = [
    { a: [150, 330] as Pt, b: [120, 640] as Pt, w: 46, ang: 28, n: 34, op: 0.45 },
    { a: [40, 470] as Pt, b: [-70, 492] as Pt, w: 40, ang: 62, n: 14, op: 0.45 },
    { a: [70, 690] as Pt, b: [-40, 700] as Pt, w: 36, ang: 60, n: 12, op: 0.42 },
    { a: [40, 760] as Pt, b: [20, 900] as Pt, w: 40, ang: 30, n: 16, op: 0.4 },
    { a: [100, 90] as Pt, b: [84, 190] as Pt, w: 40, ang: 28, n: 14, op: 0.4 },
  ];
  const cells = [
    ["#FAF8F4", ink(P.SOVER, INK)],
    ["#FAF8F4", hatch(zones, "#3B3835") + sketch(P.SOVER, "#33302D")],
    ["#FBF9F5", wash(polys, "#8FAE8E") + ink(P.SOVER, "#2F302C", 4.6)],
  ];
  let g = "";
  cells.forEach(([bg, c], i) => { g += `<rect x="${i * cw}" width="${cw}" height="${ch}" fill="${bg}"/><g transform="translate(${i * cw + cw / 2} 70)">${c}</g>`; });
  const w = cw * cells.length;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${ch}">${g}</svg>`;
  console.log((svg.length / 1024).toFixed(0), "kB");
  writeFileSync("stilar.svg", svg);
  execSync(`rsvg-convert -w 1860 stilar.svg -o stilar.png`);
}
