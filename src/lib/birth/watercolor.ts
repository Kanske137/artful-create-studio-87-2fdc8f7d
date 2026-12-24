// Akvarell utan bildfiler: lavyren räknas ut som ett täthetsfält innanför en
// kontur (ojämn vattenmängd, blomningar och pigment som samlas i kanten) och
// ritas som nivåkurvor med låg täckning ovanpå varandra. Bara vektorbanor, så
// den blir skarp i trycket, och fasta frön, så den ser likadan ut överallt.
import { add, fmt, mix, mul, norm, perp, sub, type Pt } from "./geometry";
import { curve, noise1, seeded } from "./pen";

/** Mjukt brus i två dimensioner, flera oktaver, 0..1. */
function fbm(seed: number, octaves: number): (x: number, y: number) => number {
  const N = 64;
  const r = seeded(seed);
  const g = Float32Array.from({ length: N * N }, () => r());
  const at = (i: number, j: number) => g[(((j % N) + N) % N) * N + (((i % N) + N) % N)]!;
  const one = (x: number, y: number) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const u = x - i;
    const v = y - j;
    const a = u * u * (3 - 2 * u);
    const b = v * v * (3 - 2 * v);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
  return (x, y) => {
    let s = 0;
    let amp = 0.5;
    let f = 1;
    let tot = 0;
    for (let k = 0; k < octaves; k++) {
      s += amp * one(x * f + k * 13.7, y * f + k * 7.3);
      tot += amp;
      amp *= 0.5;
      f *= 2.03;
    }
    return s / tot;
  };
}

const smooth01 = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

function isInside(poly: readonly Pt[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i]!;
    const [bx, by] = poly[j]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** Avstånd till konturen i varje rutnätspunkt, positivt innanför. Räknas bara
 *  ut nära kanten (`reach`); längre in och längre ut räcker tecknet. */
function depthField(poly: readonly Pt[], nx: number, ny: number, x0: number, y0: number, h: number, reach: number): Float32Array {
  const D = new Float32Array(nx * ny).fill(reach);
  for (let k = 0, j = poly.length - 1; k < poly.length; j = k++) {
    const [ax, ay] = poly[j]!;
    const [bx, by] = poly[k]!;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - x0) / h));
    const i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + reach - x0) / h));
    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - reach - y0) / h));
    const j1 = Math.min(ny - 1, Math.ceil((Math.max(ay, by) + reach - y0) / h));
    for (let v = j0; v <= j1; v++) {
      for (let u = i0; u <= i1; u++) {
        const px = x0 + u * h - ax;
        const py = y0 + v * h - ay;
        const t = Math.min(1, Math.max(0, (px * dx + py * dy) / len2));
        const d = Math.hypot(px - t * dx, py - t * dy);
        if (d < D[v * nx + u]!) D[v * nx + u] = d;
      }
    }
  }
  // Tecknet: jämna och udda korsningar längs varje rad.
  for (let v = 0; v < ny; v++) {
    const y = y0 + v * h;
    const cross: number[] = [];
    for (let k = 0, j = poly.length - 1; k < poly.length; j = k++) {
      const [ax, ay] = poly[k]!;
      const [bx, by] = poly[j]!;
      if (ay > y !== by > y) cross.push(((bx - ax) * (y - ay)) / (by - ay) + ax);
    }
    cross.sort((a, b) => a - b);
    for (let u = 0, c = 0; u < nx; u++) {
      while (c < cross.length && cross[c]! < x0 + u * h) c++;
      if (c % 2 === 0) D[v * nx + u] = -D[v * nx + u]!;
    }
  }
  return D;
}

/** Nivåkurvorna där fältet passerar t, som slutna slingor (hål åt andra hållet). */
function contours(F: Float32Array, nx: number, ny: number, x0: number, y0: number, h: number, t: number): Pt[][] {
  const next = new Map<number, number>();
  const pos = new Map<number, Pt>();
  const at = (i: number, j: number) => F[j * nx + i]!;
  const horizontal = (i: number, j: number) => {
    const k = (j * nx + i) * 2;
    if (!pos.has(k)) pos.set(k, [x0 + (i + (t - at(i, j)) / (at(i + 1, j) - at(i, j))) * h, y0 + j * h]);
    return k;
  };
  const vertical = (i: number, j: number) => {
    const k = (j * nx + i) * 2 + 1;
    if (!pos.has(k)) pos.set(k, [x0 + i * h, y0 + (j + (t - at(i, j)) / (at(i, j + 1) - at(i, j))) * h]);
    return k;
  };
  // Vilka av rutans kanter kurvan går mellan: 0 upptill, 1 höger, 2 nertill, 3 vänster.
  const CASES: Record<number, readonly (readonly [number, number])[]> = {
    1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 0], [1, 2]], 6: [[0, 2]], 7: [[3, 2]],
    8: [[2, 3]], 9: [[2, 0]], 10: [[0, 1], [2, 3]], 11: [[2, 1]], 12: [[1, 3]], 13: [[1, 0]], 14: [[0, 3]],
  };
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const m =
        (at(i, j) > t ? 1 : 0) | (at(i + 1, j) > t ? 2 : 0) | (at(i + 1, j + 1) > t ? 4 : 0) | (at(i, j + 1) > t ? 8 : 0);
      for (const [a, b] of CASES[m] ?? []) {
        const key = (e: number) => (e === 0 ? horizontal(i, j) : e === 1 ? vertical(i + 1, j) : e === 2 ? horizontal(i, j + 1) : vertical(i, j));
        next.set(key(a), key(b));
      }
    }
  }
  const loops: Pt[][] = [];
  while (next.size > 0) {
    const loop: Pt[] = [];
    let k: number | undefined = next.keys().next().value;
    while (k !== undefined && next.has(k)) {
      loop.push(pos.get(k)!);
      const to: number = next.get(k)!;
      next.delete(k);
      k = to;
    }
    if (loop.length > 6) loops.push(loop);
  }
  return loops;
}

/** Mjukar upp rutnätets trappsteg. */
const relax = (p: Pt[]): Pt[] =>
  p.map((v, i) => {
    const a = p[(i - 1 + p.length) % p.length]!;
    const b = p[(i + 1) % p.length]!;
    return [(a[0] + 2 * v[0] + b[0]) / 4, (a[1] + 2 * v[1] + b[1]) / 4];
  });

const LEVELS = 11;

/** Lavyrens form: en bana per nivå, från hela ytan till det mörkaste. */
export function washShape(outline: readonly Pt[], seed: number, cell = 5): string[] {
  const h = cell;
  const pts = curve(outline, 12, true);
  const n = pts.length;
  // Kanten vandrar lite in och ut, som när penseln inte följer linjen exakt.
  const [na, nb] = [noise1(seed), noise1(seed + 1)];
  const around = (fn: (x: number) => number, i: number, f: number) => {
    const t = i / n;
    return fn(t * f) * (1 - t) + fn(t * f - f) * t;
  };
  const edge = pts.map((q, i): Pt => {
    const N = perp(norm(sub(pts[(i + 1) % n]!, pts[(i - 1 + n) % n]!)));
    return add(q, mul(N, around(na, i, Math.max(3, Math.round(n / 11))) * 7 + around(nb, i, Math.max(5, Math.round(n / 3))) * 2));
  });
  const xs = edge.map((p) => p[0]);
  const ys = edge.map((p) => p[1]);
  const x0 = Math.min(...xs) - 3 * h;
  const y0 = Math.min(...ys) - 3 * h;
  const nx = Math.ceil((Math.max(...xs) - x0) / h) + 4;
  const ny = Math.ceil((Math.max(...ys) - y0) / h) + 4;
  const W = nx * h;
  const H = ny * h;

  // Blomningar: vatten som trängt undan pigmentet och lämnat en rand.
  const r = seeded(seed + 9);
  const blooms: { x: number; y: number; R: number }[] = [];
  const wanted = Math.max(1, Math.round(((W * H) / 420000) * 6));
  for (let i = 0; blooms.length < wanted && i < 200; i++) {
    const x = x0 + r() * W;
    const y = y0 + r() * H;
    const R = Math.min(44, W / 5) * (0.6 + r() * 0.9);
    if (isInside(edge, x, y) && blooms.every((b) => Math.hypot(b.x - x, b.y - y) > b.R * 1.6)) blooms.push({ x, y, R });
  }

  const water = fbm(seed + 3, 4);
  const mottle = fbm(seed + 4, 3);
  const grain = fbm(seed + 5, 4);
  const drift = fbm(seed + 6, 3);
  const D = depthField(edge, nx, ny, x0, y0, h, 20);
  const F = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * h;
      const y = y0 + j * h;
      const d = D[j * nx + i]!;
      if (d <= -h) {
        F[j * nx + i] = -1;
        continue;
      }
      const wx = x + (drift(x / 60, y / 60) - 0.5) * 60;
      const wy = y + (drift(y / 60 + 9, x / 60 + 4) - 0.5) * 60;
      let v = 0.32 + 0.95 * (water(wx / 150, wy / 150) - 0.36) + 0.16 * (mottle(wx / 48, wy / 48) - 0.5);
      // Pigmentet rinner nedåt och åt höger.
      v += 0.14 * smooth01(((x - x0) / W) * 0.9 + ((y - y0) / H) * 0.5 - 0.35);
      const ragged = 1 + 0.56 * (grain(x / 26, y / 26) - 0.5);
      for (const b of blooms) {
        const dist = Math.hypot(wx - b.x, wy - b.y) * ragged;
        v -= 0.2 * smooth01((b.R - dist) / (b.R * 0.8));
        v += 0.18 * Math.exp(-(((dist - b.R) / 6) ** 2));
      }
      v += 0.07 * (grain(x / 9 + 31, y / 9 + 17) - 0.5);
      v += 0.3 * Math.exp(-((d / 5) ** 2));
      F[j * nx + i] = Math.min(1.05, Math.max(0.07, v)) * smooth01((d + 1.5) / 3);
    }
  }
  return Array.from({ length: LEVELS }, (_, k) =>
    contours(F, nx, ny, x0, y0, h, 0.05 + (0.92 * k) / LEVELS)
      .map((loop) => "M" + relax(relax(loop)).map((p) => `${fmt(p[0])},${fmt(p[1])}`).join("L") + "Z")
      .join(""),
  );
}

/** Färg och täckning per nivå: tunnast först, lite mörkare för varje lager. */
export function washPaint(shape: readonly string[], color: string, strength = 0.1): { d: string; color: string; op: number }[] {
  const dark = mix(color, "#20303A", 0.28);
  return shape
    .map((d, k) => ({ d, color: mix(color, dark, k / LEVELS), op: k === 0 ? strength * 1.9 : strength }))
    .filter((l) => l.d !== "");
}
