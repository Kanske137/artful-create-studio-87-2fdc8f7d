// Akvarell som täthetsfält: konturer vid flera nivåer ger lavyr med torkränder
import { curve, noise1, rng, fmt2 } from "./brush";
import { add, mul, norm, perp, sub, mix, type Pt } from "/home/claude/artful-create-studio-87-2fdc8f7d/src/lib/birth/geometry";
export function noise2(seed: number) {
  const r = rng(seed);
  const N = 64; const g = Array.from({ length: N * N }, () => r());
  const at = (i: number, j: number) => g[(((j % N) + N) % N) * N + (((i % N) + N) % N)]!;
  return (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y); const u = x - i, v = y - j;
    const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
}
export function fbm(seed: number, oct = 4) {
  const n = noise2(seed);
  return (x: number, y: number) => { let s = 0, a = 0.5, f = 1, t = 0; for (let k = 0; k < oct; k++) { s += a * n(x * f + k * 13.7, y * f + k * 7.3); t += a; a *= 0.5; f *= 2.03; } return s / t; };
}
const smooth01 = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
export function marching(F: Float32Array, nx: number, ny: number, x0: number, y0: number, h: number, t: number): Pt[][] {
  // riktade segment, hög sida till vänster; länkas via kantnycklar
  const next = new Map<number, number>(); const pos = new Map<number, Pt>();
  const at = (i: number, j: number) => F[j * nx + i]!;
  const hk = (i: number, j: number) => (j * nx + i) * 2, vk = (i: number, j: number) => (j * nx + i) * 2 + 1;
  const hp = (i: number, j: number) => { const k = hk(i, j); if (!pos.has(k)) { const a = at(i, j), b = at(i + 1, j); pos.set(k, [x0 + (i + (t - a) / (b - a)) * h, y0 + j * h]); } return k; };
  const vp = (i: number, j: number) => { const k = vk(i, j); if (!pos.has(k)) { const a = at(i, j), b = at(i, j + 1); pos.set(k, [x0 + i * h, y0 + (j + (t - a) / (b - a)) * h]); } return k; };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = at(i, j) > t ? 1 : 0, b = at(i + 1, j) > t ? 1 : 0, c = at(i + 1, j + 1) > t ? 1 : 0, d = at(i, j + 1) > t ? 1 : 0;
    const m = a | (b << 1) | (c << 2) | (d << 3);
    if (m === 0 || m === 15) continue;
    const T = () => hp(i, j), B = () => hp(i, j + 1), L = () => vp(i, j), R = () => vp(i + 1, j);
    const seg = (p: number, q: number) => next.set(p, q);
    switch (m) {
      case 1: seg(L(), T()); break; case 2: seg(T(), R()); break; case 3: seg(L(), R()); break; case 4: seg(R(), B()); break;
      case 5: seg(L(), T()); seg(R(), B()); break; case 6: seg(T(), B()); break; case 7: seg(L(), B()); break; case 8: seg(B(), L()); break;
      case 9: seg(B(), T()); break; case 10: seg(T(), R()); seg(B(), L()); break; case 11: seg(B(), R()); break; case 12: seg(R(), L()); break;
      case 13: seg(R(), T()); break; case 14: seg(T(), L()); break;
    }
  }
  const loops: Pt[][] = [];
  while (next.size) {
    const s = next.keys().next().value as number; const loop: Pt[] = []; let k: number | undefined = s;
    while (k !== undefined && next.has(k)) { loop.push(pos.get(k)!); const n: number = next.get(k)!; next.delete(k); k = n; }
    if (loop.length > 5) loops.push(loop);
  }
  return loops;
}
const relax = (p: Pt[], it = 1): Pt[] => { let q = p; for (let k = 0; k < it; k++) q = q.map((v, i) => { const a = q[(i - 1 + q.length) % q.length]!, b = q[(i + 1) % q.length]!; return [(a[0] + 2 * v[0] + b[0]) / 4, (a[1] + 2 * v[1] + b[1]) / 4]; }); return q; };
export interface FieldOpts { seed: number; cell?: number; off?: Pt; levels?: number; strength?: number; bloomR?: number }
export function washField(outline: Pt[], col: string, o: FieldOpts): string {
  const h = o.cell ?? 5, off = o.off ?? [9, 7], seed = o.seed;
  const pts = curve(outline.map((q) => add(q, off)), 12, true);
  // vågig ytterkant
  const na = noise1(seed), nb = noise1(seed + 1); const n = pts.length;
  const wrap = (fn: (x: number) => number, i: number, f: number) => { const t = i / n; return fn(t * f) * (1 - t) + fn(t * f - f) * t; };
  const edge = pts.map((q, i) => { const N = perp(norm(sub(pts[(i + 1) % n]!, pts[(i - 1 + n) % n]!))); return add(q, mul(N, wrap(na, i, Math.round(n / 11)) * 7 + wrap(nb, i, Math.round(n / 3)) * 2)); });
  const xs = edge.map((p) => p[0]), ys = edge.map((p) => p[1]);
  const x0 = Math.min(...xs) - 3 * h, y0 = Math.min(...ys) - 3 * h;
  const nx = Math.ceil((Math.max(...xs) - x0) / h) + 4, ny = Math.ceil((Math.max(...ys) - y0) / h) + 4;
  const F = new Float32Array(nx * ny);
  const f1 = fbm(seed + 3, 4), f2 = fbm(seed + 4, 3), f3 = fbm(seed + 5, 5), warp = fbm(seed + 6, 3);
  const r = rng(seed + 9);
  // blomningar: vatten som trängt undan pigmentet
  const blooms: { c: Pt; R: number }[] = [];
  for (let tries = 0; blooms.length < 6 && tries < 200; tries++) {
    const c: Pt = [x0 + r() * nx * h, y0 + r() * ny * h];
    if (inside(edge, c) > 0 && blooms.every((b) => Math.hypot(b.c[0] - c[0], b.c[1] - c[1]) > b.R * 1.5)) blooms.push({ c, R: (o.bloomR ?? 44) * (0.6 + r() * 0.9) });
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * h, y = y0 + j * h;
    const d = inside(edge, [x, y]);
    if (d <= -h) { F[j * nx + i] = d / 40; continue; }
    const wx = x + (warp(x / 60, y / 60) - 0.5) * 60, wy = y + (warp(y / 60 + 9, x / 60 + 4) - 0.5) * 60;
    let v = 0.34 + 0.75 * (f1(wx / 150, wy / 150) - 0.32) + 0.22 * (f2(wx / 48, wy / 48) - 0.5);
    v += 0.13 * smooth01((x - x0) / (nx * h) * 0.9 + (y - y0) / (ny * h) * 0.5 - 0.35); // mörkare nedåt höger
    for (const b of blooms) {
      const dx = wx - b.c[0], dy = wy - b.c[1]; const rr = Math.hypot(dx, dy) * (1 + 0.28 * (f3(x / 26, y / 26) - 0.5) * 2);
      v -= 0.2 * smooth01((b.R - rr) / (b.R * 0.8)); v += 0.2 * Math.exp(-(((rr - b.R) / 6) ** 2));
    }
    v += 0.05 * (f3(x / 9, y / 9) - 0.5) * 2; // korn
    v += 0.3 * Math.exp(-((d / 5) ** 2)); // pigmentkant
    F[j * nx + i] = Math.min(1.05, Math.max(0.06, v)) * smooth01((d + 1.5) / 3);
  }
  const L = o.levels ?? 11; const dark = mix(col, "#20303A", 0.28);
  let out = ""; let count = 0;
  const S = o.strength ?? 0.1;
  for (let k = 0; k < L; k++) {
    const t = 0.05 + (0.92 * k) / L;
    const loops = marching(F, nx, ny, x0, y0, h, t);
    const d = loops.map((q) => { const s = relax(q, 2); count += s.length; return "M" + s.map((p) => `${fmt2(p[0])},${fmt2(p[1])}`).join("L") + "Z"; }).join("");
    if (d) out += `<path d="${d}" fill="${mix(col, dark, k / L)}" opacity="${(k === 0 ? S * 1.9 : S).toFixed(3)}"/>`;
  }
  (washField as unknown as { count: number }).count = count;
  return out;
}
/** avstånd till kanten, positivt inuti */
export function inside(poly: Pt[], p: Pt): number {
  let best = 1e9, c = false; const [x, y] = p; const n = poly.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [ax, ay] = poly[i]!, [bx, by] = poly[j]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c;
    const dx = bx - ax, dy = by - ay; let t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = x - ax - t * dx, ey = y - ay - t * dy; const q = ex * ex + ey * ey; if (q < best) best = q;
  }
  return (c ? 1 : -1) * Math.sqrt(best);
}
