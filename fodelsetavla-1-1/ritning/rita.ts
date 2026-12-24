import { writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { brush } from "./brush";
import * as P from "./poser";
import type { Pt } from "/home/claude/artful-create-studio-87-2fdc8f7d/src/lib/birth/geometry";
const INK = "#2B2724";
const W = 6;
const rotp = (p: Pt, deg: number, c: Pt): Pt => { const r = deg * Math.PI / 180, x = p[0], y = p[1]; return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)]; };
export function draw(pose: P.PoseArt, hair: P.S[] = P.DUN): string {
  let out = "";
  let k = 1;
  const all: P.S[] = [...pose.strokes, ...[...P.HEAD, ...hair].map((s) => ({ ...s, p: s.p.map((q) => rotp([q[0] * pose.head.k, q[1] * pose.head.k], pose.head.rot, pose.head.c)) }))];
  for (const s of all) out += `<path d="${brush(s.p, { w: W * (s.w ?? 1), t0: s.t?.[0], t1: s.t?.[1], seed: k++, closed: s.closed })}" fill="${INK}"/>`;
  return out;
}
const names = (process.argv[2] ?? "SOVER,GOSAR").split(",");
const cw = 620, ch = 1140;
let g = "";
names.forEach((n, i) => { g += `<g transform="translate(${i * cw + cw / 2} 70)">${draw((P as never)[n])}</g>`; });
const w = cw * names.length;
writeFileSync("ark.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${ch}"><rect width="${w}" height="${ch}" fill="#FAF8F4"/>${g}</svg>`);
execSync(`rsvg-convert -w ${Math.min(1900, names.length * 800)} ark.svg -o ark.png`);
