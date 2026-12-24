import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { curve, noise1, rng, fmt2 } from "./brush";
import * as P from "./poser";
import { ink } from "./stilar";
import { add, mul, norm, perp, sub, mix, type Pt } from "/home/claude/artful-create-studio-87-2fdc8f7d/src/lib/birth/geometry";
const K = JSON.parse(readFileSync("konturer.json", "utf8")) as Record<string, { hole: boolean; pts: Pt[] }[]>;
const poly = (p: Pt[]) => "M" + p.map((q) => `${fmt2(q[0])},${fmt2(q[1])}`).join("L") + "Z";
function offsetNoise(p: Pt[], lo: number, hi: number, seed: number, bias = 0): Pt[] {
  const n = p.length, a = noise1(seed), b = noise1(seed + 1);
  // brusets period går jämnt upp runt konturen
  const f1 = Math.max(3, Math.round(n / 9)), f2 = Math.max(5, Math.round(n / 2.6));
  const wrap = (fn: (x: number) => number, i: number, f: number) => { const x = (i / n) * f, t = i / n; return fn(x) * (1 - t) + fn(x - f) * t; };
  return p.map((q, i) => {
    const N = perp(norm(sub(p[(i + 1) % n]!, p[(i - 1 + n) % n]!)));
    return add(q, mul(N, wrap(a, i, f1) * lo + wrap(b, i, f2) * hi + bias));
  });
}
export interface WashOpts { off?: Pt; seed?: number }
export function wash(name: string, col: string, paper: string, centers: { c: Pt; rx: number; ry: number; rot?: number }[], pools: { c: Pt; rx: number; ry: number; rot?: number }[], o: WashOpts = {}): string {
  const off = o.off ?? [9, 7];
  const seed = o.seed ?? 11;
  const base = K[name]!.find((k) => !k.hole)!.pts.map((q) => add(q, off));
  const dark = mix(col, "#1E2A2A", 0.18);
  let out = "";
  const r = rng(seed);
  const P1 = offsetNoise(base, 7, 2.2, seed);
  for (let k = 0; k < 9; k++) out += `<path d="${poly(curve(offsetNoise(P1, 2.6, 1.3, seed + 20 + k * 3, (r() - 0.5) * 3), 7, true))}" fill="${col}" opacity="0.075"/>`;
  // ljusare mitt: vattnet drar pigmentet mot kanten
  const blob = (b: { c: Pt; rx: number; ry: number; rot?: number }, t: number, sd: number): Pt[] => {
    const n = 40, no = noise1(sd), rt = ((b.rot ?? 0) * Math.PI) / 180;
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * Math.PI;
      const rr = t * (1 + 0.16 * (no((i / n) * 6) * (1 - i / n) + no((i / n) * 6 - 6) * (i / n)));
      const x = Math.cos(a) * b.rx * rr, y = Math.sin(a) * b.ry * rr;
      return add(add(b.c, off), [x * Math.cos(rt) - y * Math.sin(rt), x * Math.sin(rt) + y * Math.cos(rt)]);
    });
  };
  centers.forEach((b, i) => { for (let k = 0; k < 9; k++) out += `<path d="${poly(curve(blob(b, 1 - k * 0.085, seed + 200 + i * 31 + (k >> 1)), 8, true))}" fill="${paper}" opacity="0.085"/>`; });
  pools.forEach((b, i) => { for (let k = 0; k < 7; k++) out += `<path d="${poly(curve(blob(b, 1 - k * 0.1, seed + 400 + i * 37 + (k >> 1)), 8, true))}" fill="${dark}" opacity="0.05"/>`; });
  // pigmentkant
  const edge = poly(curve(offsetNoise(P1, 1.2, 0.8, seed + 77), 6, true));
  out += `<path d="${edge}" fill="none" stroke="${dark}" stroke-width="3.2" stroke-linejoin="round" opacity="0.16"/><path d="${edge}" fill="none" stroke="${dark}" stroke-width="1.3" stroke-linejoin="round" opacity="0.3"/>`;
  return out;
}
const centers = [
  { c: [-20, 110] as Pt, rx: 92, ry: 88 },
  { c: [70, 470] as Pt, rx: 78, ry: 170, rot: 8 },
  { c: [-120, 610] as Pt, rx: 62, ry: 66, rot: 20 },
  { c: [-60, 420] as Pt, rx: 70, ry: 24, rot: 35 },
  { c: [-40, 860] as Pt, rx: 26, ry: 60, rot: -10 },
];
const pools = [
  { c: [80, 190] as Pt, rx: 34, ry: 50, rot: 20 },
  { c: [70, 650] as Pt, rx: 80, ry: 46, rot: -20 },
  { c: [10, 930] as Pt, rx: 34, ry: 46, rot: 30 },
  { c: [-150, 660] as Pt, rx: 34, ry: 60, rot: -30 },
];
const cw = 620, ch = 1140;
const cols: [string, string, string][] = [["#FBF9F5", "#7FA287", "#2F302C"], ["#FBF9F5", "#8AA8C0", "#2B2F36"], ["#FBF9F5", "#D9988E", "#3A2C2A"], ["#FBF9F5", "#8E8A86", "#2B2724"]];
let g = "";
cols.forEach(([bg, col, line], i) => { g += `<rect x="${i * cw}" width="${cw}" height="${ch}" fill="${bg}"/><g transform="translate(${i * cw + cw / 2} 70)">${wash("SOVER", col, bg, centers, pools, { seed: 11 + i * 7 })}${ink(P.SOVER, line, 4.6)}</g>`; });
const w = cw * cols.length;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${ch}">${g}</svg>`;
console.log((svg.length / 1024).toFixed(0), "kB");
writeFileSync("akvarell.svg", svg);
execSync(`rsvg-convert -w 1900 akvarell.svg -o akvarell.png`);
