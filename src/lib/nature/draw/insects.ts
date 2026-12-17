// Insekter ritade i kod (akvarell + tusch) för faktaplanschen: mörk jordhumla
// och sjuprickig nyckelpiga ovanifrån, citronfjäril med utbredda vingar
// (ovansidan) och med vingarnas undersida.
import { rng, mix, rgba } from "@/lib/kids/colors";
import { V, ink, wash, type P, type Style } from "./flowers";
import { ellipsePts, pathOf, spline, vcol } from "./creatures";

export interface InsectOpts {
  x: number;
  y: number;
  size: number;
  st: Style;
  seed?: number;
  view?: "open" | "closed";
}

type Pt = [number, number];
const pts = (arr: Pt[]): P[] => arr.map(([x, y]) => V(x, y));

/** Insektens koordinater: origo i mitten, y nedåt, m = 1 höger sida och -1 vänster. */
function frame(o: InsectOpts) {
  const S = o.size;
  const T = (p: P, m = 1) => V(o.x + p.x * m * S, o.y + p.y * S);
  return { S, T, TP: (ps: P[], m = 1) => ps.map((p) => T(p, m)), st: o.st, seed: o.seed ?? 1, line: o.st.mode === "line" };
}
type F = ReturnType<typeof frame>;

function fill(ctx: CanvasRenderingContext2D, f: F, local: P[], color: string, seed: number, m = 1, o: { alpha?: number; base?: Pt; baseR?: number; inkW?: number; noInk?: boolean; grain?: boolean } = {}): P[] {
  const w = f.TP(local, m);
  wash(ctx, w, vcol(f.st, color), f.st, seed, { edge: 2, alpha: o.alpha, grain: o.grain, base: o.base ? f.T(V(o.base[0], o.base[1]), m) : undefined, baseR: (o.baseR ?? 0.1) * f.S, baseAlpha: 0.35 });
  if (!o.noInk) ink(ctx, w, f.st, seed + 1, { closed: true, w: o.inkW ?? 0.9 });
  return w;
}

function blob(ctx: CanvasRenderingContext2D, f: F, c: Pt, rx: number, ry: number, color: string, m = 1, rot = 0, alpha = 0.95): void {
  if (f.line) return;
  pathOf(ctx, ellipsePts(f.T(V(c[0], c[1]), m), rx * f.S, ry * f.S, 20, rot * m));
  ctx.fillStyle = rgba(vcol(f.st, color), alpha);
  ctx.fill();
}

/** Fält i en färg inne i en form (klipps av formen). */
function band(ctx: CanvasRenderingContext2D, clip: P[], area: P[], color: string, st: Style, alpha = 0.92): void {
  if (st.mode === "line") return;
  ctx.save();
  pathOf(ctx, clip);
  ctx.clip();
  pathOf(ctx, area);
  ctx.fillStyle = rgba(vcol(st, color), alpha);
  ctx.fill();
  ctx.restore();
}

/** Ben eller antenn: en tunn form längs leden. */
function limb(ctx: CanvasRenderingContext2D, f: F, joints: Pt[], w0: number, w1: number, color: string, seed: number, m = 1, alpha = 0.75): void {
  const c = spline(pts(joints), 4, false);
  const left: P[] = [], right: P[] = [];
  c.forEach((p, i) => {
    const a = c[Math.max(0, i - 1)]!, b = c[Math.min(c.length - 1, i + 1)]!;
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    const w = (w0 + (w1 - w0) * (i / (c.length - 1))) / 2;
    left.push(V(p.x - (dy / l) * w, p.y + (dx / l) * w));
    right.push(V(p.x + (dy / l) * w, p.y - (dx / l) * w));
  });
  fill(ctx, f, [...left, ...right.reverse()], color, seed, m, { inkW: 0.6, grain: false, alpha });
}

/** Lurvig päls: korta drag inom en ellips. */
function fuzz(ctx: CanvasRenderingContext2D, f: F, c: Pt, rx: number, ry: number, n: number, color: string, seed: number, alpha = 0.55): void {
  const r = rng(seed);
  for (let k = 0; k < n; k++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.95;
    const p = V(c[0] + Math.cos(a) * rx * d, c[1] + Math.sin(a) * ry * d);
    const out = V(Math.cos(a), Math.sin(a) * (ry / rx));
    const l = 0.012 + r() * 0.012;
    ink(ctx, [f.T(p), f.T(V(p.x + out.x * l, p.y + out.y * l))], f.st, seed + k, { w: 0.55, alpha, color: f.line ? undefined : vcol(f.st, color), wobble: 0.05 });
  }
}

// ------------------------------------------------------------ mörk jordhumla

/** Mörk jordhumla ovanifrån med utbredda vingar. size = vingbredd i px, o.x/o.y = mellankroppen. */
export function drawBumblebee(ctx: CanvasRenderingContext2D, o: InsectOpts): void {
  const f = frame(o);
  const sd = f.seed;
  const BLACK = "#211C1A", YELLOW = "#E2B03A", TAIL = "#EFE6D4", WING = "#B9C6CF";

  // Benen under kroppen.
  for (const m of [1, -1]) {
    limb(ctx, f, [[0.05, -0.14], [0.12, -0.22], [0.15, -0.3]], 0.026, 0.012, BLACK, sd + 1, m);
    limb(ctx, f, [[0.07, -0.07], [0.19, -0.04], [0.25, 0.04]], 0.028, 0.012, BLACK, sd + 3, m);
    limb(ctx, f, [[0.06, 0.0], [0.16, 0.12], [0.2, 0.26]], 0.034, 0.018, BLACK, sd + 5, m);
  }
  // Antenner (knäböjda).
  for (const m of [1, -1]) limb(ctx, f, [[0.025, -0.27], [0.05, -0.33], [0.11, -0.37]], 0.012, 0.01, BLACK, sd + 7, m);

  // Bakkroppen: svart med gult band och ljus spets.
  const abd = ellipsePts(f.T(V(0, 0.12)), 0.125 * f.S, 0.2 * f.S, 40);
  wash(ctx, abd, vcol(f.st, BLACK), f.st, sd + 10, { edge: 2, alpha: 0.6, base: f.T(V(0, 0.2)), baseR: 0.15 * f.S });
  band(ctx, abd, f.TP(pts([[-0.2, 0.0], [0.2, 0.0], [0.2, 0.07], [-0.2, 0.07]])), YELLOW, f.st);
  band(ctx, abd, f.TP(pts([[-0.2, 0.215], [0.2, 0.215], [0.2, 0.4], [-0.2, 0.4]])), TAIL, f.st);
  for (const y of [0.0, 0.07, 0.14, 0.215]) ink(ctx, f.TP(spline(pts([[-0.12, y + 0.01], [0, y + 0.03], [0.12, y + 0.01]]), 5, false)), f.st, sd + 11 + y * 100, { w: 0.5, alpha: f.line ? 0.7 : 0.35 });
  fuzz(ctx, f, [0, 0.12], 0.12, 0.19, 70, "#77706A", sd + 12, 0.5);
  ink(ctx, abd, f.st, sd + 13, { closed: true, w: 0.9 });

  // Mellankroppen med gul krage.
  const tho = ellipsePts(f.T(V(0, -0.11)), 0.11 * f.S, 0.1 * f.S, 36);
  wash(ctx, tho, vcol(f.st, BLACK), f.st, sd + 20, { edge: 2, alpha: 0.6 });
  band(ctx, tho, f.TP(pts([[-0.2, -0.3], [0.2, -0.3], [0.2, -0.155], [-0.2, -0.155]])), YELLOW, f.st);
  fuzz(ctx, f, [0, -0.11], 0.105, 0.095, 55, "#77706A", sd + 21, 0.5);
  ink(ctx, tho, f.st, sd + 22, { closed: true, w: 0.9 });

  // Huvudet.
  const head = ellipsePts(f.T(V(0, -0.235)), 0.062 * f.S, 0.05 * f.S, 28);
  wash(ctx, head, vcol(f.st, BLACK), f.st, sd + 30, { edge: 2, alpha: 0.6 });
  ink(ctx, head, f.st, sd + 31, { closed: true, w: 0.85 });
  for (const m of [1, -1]) blob(ctx, f, [0.042, -0.238], 0.016, 0.026, "#4A423C", m, 0.2, 0.9);

  // Vingarna: genomskinliga, med ådror, ovanpå kroppens sidor.
  for (const m of [1, -1]) {
    for (const [shape, sdd] of [
      [[[0.08, -0.13], [0.2, -0.19], [0.36, -0.18], [0.47, -0.11], [0.45, -0.05], [0.33, -0.04], [0.16, -0.08]], 40],
      [[[0.08, -0.06], [0.2, -0.03], [0.31, 0.02], [0.31, 0.07], [0.22, 0.08], [0.1, 0.02]], 44],
    ] as Array<[Pt[], number]>) {
      const w = f.TP(spline(pts(shape), 6, true), m);
      if (!f.line) {
        ctx.save();
        pathOf(ctx, w);
        ctx.fillStyle = rgba(vcol(f.st, WING), 0.22);
        ctx.fill();
        ctx.restore();
      }
      ink(ctx, w, f.st, sd + sdd + m, { closed: true, w: 0.7, alpha: 0.85 });
    }
    for (const v of [[[0.1, -0.12], [0.3, -0.15], [0.42, -0.1]], [[0.12, -0.1], [0.26, -0.09], [0.38, -0.06]], [[0.1, -0.04], [0.24, 0.02]]] as Pt[][]) {
      ink(ctx, f.TP(spline(pts(v), 4, false), m), f.st, sd + 50 + v[0]![1] * 100, { w: 0.45, alpha: 0.5 });
    }
  }
}

// ------------------------------------------------------------ sjuprickig nyckelpiga

/** Sjuprickig nyckelpiga ovanifrån. size = längd (huvud till bakkant) i px, o.x/o.y = mitten. */
export function drawLadybird(ctx: CanvasRenderingContext2D, o: InsectOpts): void {
  const f = frame(o);
  const sd = f.seed;
  const RED = "#C8352B", BLACK = "#1E1A19", WHITE = "#F4F0E8";

  for (const m of [1, -1]) {
    limb(ctx, f, [[0.22, -0.2], [0.33, -0.27], [0.37, -0.33]], 0.03, 0.018, BLACK, sd + 1, m);
    limb(ctx, f, [[0.3, -0.02], [0.43, 0.02], [0.47, 0.08]], 0.03, 0.018, BLACK, sd + 3, m);
    limb(ctx, f, [[0.26, 0.18], [0.37, 0.29], [0.4, 0.37]], 0.03, 0.018, BLACK, sd + 5, m);
    limb(ctx, f, [[0.05, -0.47], [0.09, -0.53], [0.11, -0.56]], 0.014, 0.018, BLACK, sd + 7, m);
  }
  // Huvudet och halsskölden med vita fält.
  const head = ellipsePts(f.T(V(0, -0.42)), 0.15 * f.S, 0.09 * f.S, 30);
  wash(ctx, head, vcol(f.st, BLACK), f.st, sd + 10, { edge: 2, alpha: 0.75 });
  ink(ctx, head, f.st, sd + 11, { closed: true, w: 0.9 });
  for (const m of [1, -1]) blob(ctx, f, [0.07, -0.44], 0.026, 0.018, WHITE, m);
  const pro = f.TP(spline(pts([[-0.29, -0.22], [-0.25, -0.33], [-0.12, -0.39], [0.12, -0.39], [0.25, -0.33], [0.29, -0.22], [0, -0.2]]), 6, true));
  wash(ctx, pro, vcol(f.st, BLACK), f.st, sd + 12, { edge: 2, alpha: 0.75 });
  for (const m of [1, -1]) blob(ctx, f, [0.2, -0.29], 0.065, 0.05, WHITE, m, 0.3);
  ink(ctx, pro, f.st, sd + 13, { closed: true, w: 0.9 });

  // Täckvingarna: röd kupol med sju prickar och en glansfläck.
  const ely = ellipsePts(f.T(V(0, 0.08)), 0.4 * f.S, 0.42 * f.S, 48);
  wash(ctx, ely, vcol(f.st, RED), f.st, sd + 20, { edge: 4, base: f.T(V(0.1, 0.25)), baseR: 0.45 * f.S, baseAlpha: 0.3 });
  if (!f.line) {
    ctx.save();
    pathOf(ctx, ely);
    ctx.clip();
    for (const [x, y, r] of [[0, -0.2, 0.075], [0.19, -0.06, 0.075], [-0.19, -0.06, 0.075], [0.27, 0.15, 0.09], [-0.27, 0.15, 0.09], [0.14, 0.33, 0.07], [-0.14, 0.33, 0.07]] as const) {
      blob(ctx, f, [x, y], r, r * 0.95, BLACK);
    }
    const g = f.T(V(-0.16, -0.06));
    const R = 0.22 * f.S;
    const grad = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, R);
    grad.addColorStop(0, "rgba(255,255,255,0.45)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(g.x - R, g.y - R, R * 2, R * 2);
    ctx.restore();
  } else {
    for (const [x, y, r] of [[0, -0.2, 0.075], [0.19, -0.06, 0.075], [-0.19, -0.06, 0.075], [0.27, 0.15, 0.09], [-0.27, 0.15, 0.09], [0.14, 0.33, 0.07], [-0.14, 0.33, 0.07]] as const) {
      ink(ctx, ellipsePts(f.T(V(x, y)), r * f.S, r * 0.95 * f.S, 18), f.st, sd + 30 + x * 10 + y * 10, { closed: true, w: 0.7 });
    }
  }
  ink(ctx, ely, f.st, sd + 21, { closed: true, w: 1 });
  // Mittsömmen mellan täckvingarna.
  ink(ctx, [f.T(V(0, -0.24)), f.T(V(0, 0.5))], f.st, sd + 22, { w: 0.8, alpha: 0.9 });
}

// ------------------------------------------------------------ citronfjäril

/** Höger sida i enheter av vingbredden: framvinge med krokig spets, bakvinge med en liten udd. */
const B_FORE: Pt[] = [[0.02, -0.035], [0.1, -0.19], [0.24, -0.3], [0.38, -0.355], [0.48, -0.372], [0.452, -0.312], [0.458, -0.22], [0.43, -0.13], [0.38, -0.05], [0.3, 0.0], [0.16, 0.012], [0.04, 0.0]];
const B_HIND: Pt[] = [[0.02, 0.0], [0.18, -0.008], [0.31, 0.03], [0.39, 0.09], [0.422, 0.148], [0.37, 0.2], [0.3, 0.27], [0.2, 0.31], [0.11, 0.3], [0.05, 0.22], [0.02, 0.1]];

/** Citronfjäril (hane). view "open": ovansidan; "closed": vingarnas undersida. size = vingbredd i px. */
export function drawBrimstone(ctx: CanvasRenderingContext2D, o: InsectOpts): void {
  const f = frame(o);
  const sd = f.seed + (o.view === "closed" ? 50 : 0);
  const under = o.view === "closed";
  const WING = under ? "#D4D98C" : "#E9D84C";
  const BASE = under ? "#B9C27A" : "#CFC456";
  const SPOT = under ? "#B9773E" : "#E58A2E";

  for (const m of [1, -1]) {
    for (const [shape, k, spot] of [[B_HIND, 1, [0.24, 0.135, 0.024]], [B_FORE, 2, [0.25, -0.165, 0.019]]] as Array<[Pt[], number, [number, number, number]]>) {
      const w = f.TP(spline(pts(shape), 6, true), m);
      wash(ctx, w, vcol(f.st, WING), f.st, sd + k + m, { edge: 3, alpha: 0.42, base: f.T(V(0.06, 0), m), baseR: 0.22 * f.S, baseAlpha: 0.35 });
      if (!f.line) {
        ctx.save();
        pathOf(ctx, w);
        ctx.clip();
        // Grönaktig ton närmast kroppen.
        const c = f.T(V(0.04, 0), m);
        const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 0.2 * f.S);
        g.addColorStop(0, rgba(vcol(f.st, BASE), 0.55));
        g.addColorStop(1, rgba(vcol(f.st, BASE), 0));
        ctx.fillStyle = g;
        ctx.fillRect(c.x - 0.2 * f.S, c.y - 0.2 * f.S, 0.4 * f.S, 0.4 * f.S);
        ctx.restore();
      }
      // Ådror: från vingens bas ut mot kanten.
      const veins = k === 2
        ? [[0.24, -0.28], [0.36, -0.3], [0.43, -0.25], [0.43, -0.16], [0.38, -0.07], [0.28, -0.01]]
        : [[0.3, 0.04], [0.37, 0.1], [0.38, 0.17], [0.3, 0.25], [0.2, 0.29], [0.11, 0.27]];
      for (const [j, [vx, vy]] of veins.entries()) {
        const from = k === 2 ? V(0.05 + j * 0.012, -0.03 - j * 0.006) : V(0.05, 0.03);
        ink(ctx, [f.T(from, m), f.T(V(vx * 0.97, vy * 0.97), m)], f.st, sd + 20 + j + k * 7, { w: under ? 0.6 : 0.4, alpha: under ? 0.6 : 0.3 });
      }
      // Den orange pricken och små prickar vid ådrornas slut.
      blob(ctx, f, [spot[0], spot[1]], spot[2], spot[2] * 0.9, SPOT, m);
      if (f.line) ink(ctx, ellipsePts(f.T(V(spot[0], spot[1]), m), spot[2] * f.S, spot[2] * 0.9 * f.S, 14), f.st, sd + 40 + k, { closed: true, w: 0.6 });
      for (const [vx, vy] of veins) blob(ctx, f, [vx, vy], 0.0055, 0.0055, "#8A5A3A", m, 0, 0.8);
      ink(ctx, w, f.st, sd + 30 + k + m, { closed: true, w: 1 });
    }
  }
  // Kroppen, huvudet och antennerna.
  const body = ellipsePts(f.T(V(0, 0.06)), 0.022 * f.S, 0.14 * f.S, 22);
  wash(ctx, body, vcol(f.st, "#4A4632"), f.st, sd + 60, { edge: 2, grain: false, alpha: 0.6 });
  ink(ctx, body, f.st, sd + 61, { closed: true, w: 0.9 });
  const head = ellipsePts(f.T(V(0, -0.095)), 0.024 * f.S, 0.022 * f.S, 16);
  wash(ctx, head, vcol(f.st, "#4A4632"), f.st, sd + 62, { edge: 2, grain: false, alpha: 0.6 });
  ink(ctx, head, f.st, sd + 63, { closed: true, w: 0.9 });
  for (const m of [1, -1]) {
    const ant = f.TP(spline(pts([[0.008, -0.11], [0.04, -0.18], [0.075, -0.24]]), 6, false), m);
    ink(ctx, ant, f.st, sd + 64 + m, { w: 0.8, color: f.line ? undefined : vcol(f.st, "#9A4A3A") });
    blob(ctx, f, [0.075, -0.24], 0.008, 0.006, "#7A3A2E", m);
  }
  if (!f.line) {
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ink(ctx, [f.T(V(0, -0.06)), f.T(V(0, 0.18))], f.st, sd + 70, { w: 0.6, alpha: 0.4, color: mix(vcol(f.st, WING), "#FFFFFF", 0.3) });
    ctx.restore();
  }
}
