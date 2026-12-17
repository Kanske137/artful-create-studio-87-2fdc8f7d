// Däggdjur och kattugglan ritade i kod (akvarell + tusch) för faktaplanschen.
// Djuren står i profil med nosen åt vänster (flip: åt höger). Marken är y = 0
// och size är djurets längd från nos till bak i px; ekorren och ugglan sitter
// upprätt och där är size höjden.
import { rng, mix, rgba } from "@/lib/kids/colors";
import { V, ink, wash, type P, type Style } from "./flowers";
import { ellipsePts, inside, pathOf, spline, vcol } from "./creatures";

export interface AnimalOpts {
  x: number;
  y: number;
  size: number;
  st: Style;
  seed?: number;
  flip?: boolean;
}

interface Frame {
  S: number;
  s: number;
  T: (p: P) => P;
  TP: (pts: P[]) => P[];
  st: Style;
  seed: number;
  line: boolean;
}

function frame(o: AnimalOpts): Frame {
  const S = o.size;
  const s = o.flip ? -1 : 1;
  const T = (p: P) => V(o.x + p.x * S * s, o.y + p.y * S);
  return { S, s, T, TP: (pts) => pts.map(T), st: o.st, seed: o.seed ?? 1, line: o.st.mode === "line" };
}

type Pt = [number, number];
const pts = (arr: Pt[]): P[] => arr.map(([x, y]) => V(x, y));

interface PartOpts {
  n?: number;
  base?: Pt;
  baseR?: number;
  baseAlpha?: number;
  inkW?: number;
  inkAlpha?: number;
  edge?: number;
  alpha?: number;
  noInk?: boolean;
  grain?: boolean;
}

/** Fylld form (akvarell) med tuschkontur. keys i djurets enheter; returnerar den mjuka konturen (enheter). */
function part(ctx: CanvasRenderingContext2D, f: Frame, keys: Pt[], color: string, seed: number, o: PartOpts = {}): P[] {
  const local = spline(pts(keys), o.n ?? 6, true);
  const w = f.TP(local);
  wash(ctx, w, vcol(f.st, color), f.st, seed, {
    edge: o.edge ?? 3,
    alpha: o.alpha,
    grain: o.grain,
    base: o.base ? f.T(V(o.base[0], o.base[1])) : undefined,
    baseR: (o.baseR ?? 0.2) * f.S,
    baseAlpha: o.baseAlpha ?? 0.3,
  });
  if (!o.noInk) ink(ctx, w, f.st, seed + 1, { closed: true, w: o.inkW ?? 1, alpha: o.inkAlpha });
  return local;
}

/**
 * Färg som läggs inuti en redan ritad form (vit bringa, svarta strumpor …) utan egen kontur.
 * fade: [y0, y1] i enheter – färgen tonas in från y0 (osynlig) till y1 (full).
 */
function tint(ctx: CanvasRenderingContext2D, f: Frame, clip: P[], keys: Pt[], color: string, seed: number, alpha = 0.9, n = 6, fade?: [number, number]): void {
  if (f.line) return;
  ctx.save();
  pathOf(ctx, f.TP(clip));
  ctx.clip();
  // Fyra punkter är ett grovt fält (rektangel) som klipps av formen: inga mjuka hörn.
  const w = f.TP(spline(pts(keys), keys.length <= 4 ? 1 : n, true));
  const c = vcol(f.st, color);
  if (fade) {
    const a = f.T(V(0, fade[0])), b = f.T(V(0, fade[1]));
    const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    g.addColorStop(0, rgba(c, 0));
    g.addColorStop(1, rgba(c, alpha));
    ctx.fillStyle = g;
  } else ctx.fillStyle = rgba(c, alpha);
  pathOf(ctx, w);
  ctx.fill();
  if (!fade) wash(ctx, w, c, f.st, seed, { edge: 2, knock: false, alpha: 0.25 });
  ctx.restore();
}

const shift = (seg: Pt[], dx: number, dy = 0): Pt[] => seg.map(([x, y]) => [x + dx, y + dy] as Pt);
/** Bortre benet: samma form som det närmre, förskjutet, och stängt uppe i kroppen. */
function farLeg(seg: Pt[], dx: number, topY: number): Pt[] {
  const sft = shift(seg, dx);
  return [[sft[0]![0], topY], ...sft, [sft[sft.length - 1]![0], topY]];
}

/** Korta penseldrag (päls) inuti en form, längs en riktning. */
function fur(ctx: CanvasRenderingContext2D, f: Frame, clip: P[], n: number, len: number, angle: number, seed: number, color?: string, alpha = 0.35, w = 0.55): void {
  const r = rng(seed);
  const xs = clip.map((p) => p.x), ys = clip.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  for (let k = 0, tries = 0; k < n && tries < n * 8; tries++) {
    const px = x0 + r() * (x1 - x0), py = y0 + r() * (y1 - y0);
    if (!inside(clip, px, py)) continue;
    const a = angle + (r() - 0.5) * 0.5;
    const l = len * (0.6 + r() * 0.6);
    const q = V(px + Math.cos(a) * l, py + Math.sin(a) * l);
    if (!inside(clip, q.x, q.y)) continue;
    ink(ctx, [f.T(V(px, py)), f.T(q)], f.st, seed + k * 7, { w, alpha, color: color ? vcol(f.st, color) : undefined, wobble: 0.1 });
    k++;
  }
}

/** Band (svans, ben) runt en mittlinje med bredd w(t), t = 0…1. */
function ribbon(center: P[], w: (t: number) => number): Pt[] {
  const left: Pt[] = [], right: Pt[] = [];
  for (let i = 0; i < center.length; i++) {
    const a = center[Math.max(0, i - 1)]!, b = center[Math.min(center.length - 1, i + 1)]!;
    const dx = b.x - a.x, dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l;
    const ww = w(i / (center.length - 1)) / 2;
    const c = center[i]!;
    left.push([c.x + nx * ww, c.y + ny * ww]);
    right.push([c.x - nx * ww, c.y - ny * ww]);
  }
  return [...left, ...right.reverse()];
}

function eye(ctx: CanvasRenderingContext2D, f: Frame, c: Pt, r: number, iris?: string): void {
  const p = f.T(V(c[0], c[1]));
  const R = r * f.S;
  ctx.save();
  if (iris && !f.line) {
    ctx.fillStyle = vcol(f.st, iris);
    ctx.beginPath();
    ctx.arc(p.x, p.y, R, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = f.line ? f.st.lineColor ?? f.st.ink : "#17120F";
  ctx.beginPath();
  ctx.arc(p.x, p.y, iris ? R * 0.62 : R, 0, Math.PI * 2);
  ctx.fill();
  if (iris) ink(ctx, ellipsePts(p, R, R, 20), f.st, 3, { closed: true, w: 0.6, alpha: 0.8 });
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.arc(p.x - R * 0.32 * f.s, p.y - R * 0.34, R * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function dot(ctx: CanvasRenderingContext2D, f: Frame, c: Pt, rx: number, ry: number, color: string, rot = 0): void {
  const p = f.T(V(c[0], c[1]));
  pathOf(ctx, ellipsePts(p, rx * f.S, ry * f.S, 18, rot * f.s));
  ctx.fillStyle = f.line ? f.st.lineColor ?? f.st.ink : vcol(f.st, color);
  ctx.fill();
}

function line(ctx: CanvasRenderingContext2D, f: Frame, keys: Pt[], seed: number, w = 0.7, alpha = 0.8, n = 5): void {
  ink(ctx, f.TP(spline(pts(keys), n, false)), f.st, seed, { w, alpha });
}

const darker = (f: Frame, c: string, k = 0.18) => mix(vcol(f.st, c), "#2A211C", k);

// ------------------------------------------------------------ rödräv

/** Rödräv i profil, stående, med svansen bakåt. Kroppen, de närmre benen och huvudet är en kontur. */
export function drawFox(ctx: CanvasRenderingContext2D, o: AnimalOpts): void {
  const f = frame(o);
  const sd = f.seed;
  const RED = "#C96A30", RED_D = "#A5502A", WHITE = "#F3EDE2", BLACK = "#2B2321";

  const top: Pt[] = [[-0.61, -0.49], [-0.565, -0.507], [-0.5, -0.538], [-0.45, -0.565], [-0.4, -0.572], [-0.355, -0.556], [-0.31, -0.535], [-0.2, -0.536], [0.0, -0.516], [0.18, -0.51], [0.3, -0.505], [0.36, -0.486], [0.385, -0.456], [0.41, -0.41]];
  const hind: Pt[] = [[0.405, -0.34], [0.38, -0.25], [0.396, -0.13], [0.386, -0.05], [0.392, -0.016], [0.378, 0], [0.312, 0], [0.318, -0.02], [0.345, -0.06], [0.346, -0.14], [0.322, -0.22], [0.3, -0.29]];
  const belly: Pt[] = [[0.22, -0.305], [0.05, -0.287], [-0.12, -0.282]];
  const front: Pt[] = [[-0.21, -0.272], [-0.226, -0.17], [-0.232, -0.07], [-0.236, -0.026], [-0.228, 0], [-0.3, 0], [-0.296, -0.02], [-0.286, -0.08], [-0.281, -0.2]];
  const chest: Pt[] = [[-0.3, -0.29], [-0.356, -0.362], [-0.39, -0.43], [-0.44, -0.447], [-0.5, -0.462], [-0.555, -0.473], [-0.595, -0.479]];

  // Bortre ben (mörkare) med svarta strumpor.
  for (const [k, leg] of [farLeg(front, 0.055, -0.33), farLeg(hind, -0.05, -0.36)].entries()) {
    const l = part(ctx, f, leg, darker(f, RED, 0.22), sd + 10 + k, { inkW: 0.75, base: [leg[1]![0], -0.3], baseR: 0.15 });
    tint(ctx, f, l, [[-1, -0.2], [1, -0.2], [1, 0.05], [-1, 0.05]], BLACK, sd + 12 + k, 0.92, 6, [-0.2, -0.1]);
  }

  // Svansen bakom kroppen, yvig, med vit spets.
  const tailC = spline(pts([[0.34, -0.47], [0.5, -0.45], [0.66, -0.38], [0.79, -0.29], [0.9, -0.21]]), 6, false);
  const tailK = ribbon(tailC, (t) => 0.05 + Math.sin(Math.PI * Math.min(1, t * 1.1)) * 0.115 - (t > 0.92 ? 0.03 : 0));
  const tail = part(ctx, f, tailK, RED, sd + 20, { n: 3, base: [0.4, -0.45], baseR: 0.3, baseAlpha: 0.25 });
  tint(ctx, f, tail, [[0.8, -0.34], [1.0, -0.3], [1.0, -0.1], [0.79, -0.16]], WHITE, sd + 21, 0.95);
  fur(ctx, f, tail, 30, 0.035, 0.6, sd + 22, RED_D, 0.4);

  // Bortre örat bakom huvudet.
  part(ctx, f, [[-0.395, -0.56], [-0.36, -0.672], [-0.33, -0.55]], BLACK, sd + 25, { n: 3, inkW: 0.75 });

  // Kroppen, de närmre benen och huvudet.
  const sil = part(ctx, f, [...top, ...hind, ...belly, ...front, ...chest], RED, sd + 30, { base: [0.02, -0.5], baseR: 0.38, baseAlpha: 0.22 });
  tint(ctx, f, sil, [[-0.62, -0.484], [-0.55, -0.495], [-0.48, -0.496], [-0.43, -0.48], [-0.38, -0.445], [-0.33, -0.38], [-0.3, -0.31], [-0.42, -0.29], [-0.7, -0.42]], WHITE, sd + 31, 0.93);
  tint(ctx, f, sil, [[-0.4, -0.2], [-0.15, -0.2], [-0.15, 0.05], [-0.4, 0.05]], BLACK, sd + 32, 0.92, 6, [-0.19, -0.1]);
  tint(ctx, f, sil, [[0.28, -0.16], [0.45, -0.16], [0.45, 0.05], [0.28, 0.05]], BLACK, sd + 33, 0.92, 6, [-0.16, -0.08]);
  fur(ctx, f, sil, 34, 0.03, 0.15, sd + 35, RED_D, 0.28);
  // Skuldra och lår.
  line(ctx, f, [[-0.24, -0.52], [-0.2, -0.44], [-0.215, -0.33], [-0.21, -0.28]], sd + 36, 0.6, 0.45);
  line(ctx, f, [[0.34, -0.48], [0.25, -0.42], [0.25, -0.34], [0.3, -0.29]], sd + 37, 0.65, 0.5);

  // Närmre örat, kindens krage, nos, mun och öga.
  const ear = part(ctx, f, [[-0.425, -0.567], [-0.39, -0.68], [-0.358, -0.56]], RED, sd + 40, { n: 3, inkW: 0.9 });
  tint(ctx, f, ear, [[-0.44, -0.632], [-0.34, -0.632], [-0.34, -0.7], [-0.44, -0.7]], BLACK, sd + 41, 0.9);
  if (!f.line) tint(ctx, f, ear, [[-0.41, -0.572], [-0.392, -0.64], [-0.374, -0.572]], "#E9D7C2", sd + 42, 0.7);
  line(ctx, f, [[-0.43, -0.465], [-0.405, -0.445], [-0.39, -0.465], [-0.365, -0.445]], sd + 43, 0.55, 0.55, 3);
  dot(ctx, f, [-0.607, -0.492], 0.016, 0.012, "#1E1816");
  line(ctx, f, [[-0.594, -0.479], [-0.56, -0.474], [-0.525, -0.475]], sd + 44, 0.55, 0.65);
  eye(ctx, f, [-0.485, -0.528], 0.012, "#C9902E");
  line(ctx, f, [[-0.503, -0.533], [-0.467, -0.539]], sd + 45, 0.5, 0.55);
}

// ------------------------------------------------------------ rådjur

/** Rådjursbock i profil med huvudet högt och korta horn. */
export function drawRoeDeer(ctx: CanvasRenderingContext2D, o: AnimalOpts): void {
  const f = frame(o);
  const sd = f.seed;
  const COAT = "#B86A3E", COAT_D = "#8F4F2E", BELLY = "#D9AE86", DARK = "#2B221E", WHITE = "#F2EBDD", ANTLER = "#8A7458";

  const top: Pt[] = [[-0.637, -0.806], [-0.59, -0.836], [-0.52, -0.878], [-0.465, -0.905], [-0.425, -0.896], [-0.385, -0.84], [-0.32, -0.74], [-0.2, -0.66], [0.0, -0.626], [0.18, -0.626], [0.31, -0.64], [0.37, -0.615], [0.4, -0.555]];
  const hind: Pt[] = [[0.398, -0.47], [0.37, -0.36], [0.392, -0.2], [0.376, -0.06], [0.381, -0.024], [0.386, 0], [0.344, 0], [0.349, -0.02], [0.355, -0.07], [0.35, -0.21], [0.33, -0.3], [0.3, -0.39]];
  const belly: Pt[] = [[0.22, -0.4], [0.05, -0.378], [-0.12, -0.372]];
  const front: Pt[] = [[-0.21, -0.37], [-0.226, -0.27], [-0.236, -0.15], [-0.24, -0.06], [-0.235, -0.024], [-0.226, 0], [-0.27, 0], [-0.27, -0.024], [-0.266, -0.07], [-0.265, -0.16], [-0.271, -0.29]];
  const chest: Pt[] = [[-0.29, -0.39], [-0.325, -0.47], [-0.36, -0.58], [-0.415, -0.68], [-0.465, -0.775], [-0.52, -0.79], [-0.59, -0.79], [-0.627, -0.793]];

  const hoofs = (l: P[]) => tint(ctx, f, l, [[-1, -0.03], [1, -0.03], [1, 0.05], [-1, 0.05]], DARK, sd + 9, 0.92);
  for (const [k, leg] of [farLeg(front, 0.05, -0.42), farLeg(hind, -0.045, -0.48)].entries()) {
    const l = part(ctx, f, leg, darker(f, COAT, 0.22), sd + 10 + k, { inkW: 0.75, base: [leg[1]![0], -0.36], baseR: 0.15 });
    hoofs(l);
  }

  // Hornet: en kort stång med en tagg framåt och en bakåt, pärlor vid basen.
  const antler = (seed: number, color: string) => {
    const beam = spline(pts([[-0.45, -0.895], [-0.455, -0.96], [-0.44, -1.05]]), 5, false);
    part(ctx, f, ribbon(beam, (t) => 0.03 - t * 0.016), color, seed, { n: 2, inkW: 0.8, grain: false });
    const t1 = spline(pts([[-0.455, -0.962], [-0.478, -0.98], [-0.497, -1.005]]), 4, false);
    part(ctx, f, ribbon(t1, (t) => 0.016 - t * 0.009), color, seed + 1, { n: 2, inkW: 0.75, grain: false });
    const t2 = spline(pts([[-0.445, -1.005], [-0.428, -1.025], [-0.414, -1.04]]), 4, false);
    part(ctx, f, ribbon(t2, (t) => 0.014 - t * 0.008), color, seed + 2, { n: 2, inkW: 0.75, grain: false });
    part(ctx, f, [[-0.472, -0.89], [-0.45, -0.912], [-0.426, -0.892], [-0.45, -0.88]], color, seed + 3, { n: 3, inkW: 0.75 });
    if (!f.line) for (let k = 0; k < 5; k++) dot(ctx, f, [-0.466 + (k % 2) * 0.026, -0.915 - k * 0.011], 0.0055, 0.0045, "#4E4032");
  };
  part(ctx, f, [[-0.405, -0.87], [-0.345, -0.975], [-0.322, -0.952], [-0.375, -0.85]], darker(f, COAT, 0.25), sd + 25, { n: 4, inkW: 0.75 });

  const sil = part(ctx, f, [...top, ...hind, ...belly, ...front, ...chest], COAT, sd + 30, { base: [0.02, -0.62], baseR: 0.38, baseAlpha: 0.22 });
  tint(ctx, f, sil, [[-0.3, -0.45], [0.3, -0.43], [0.3, -0.34], [-0.3, -0.34]], BELLY, sd + 31, 0.6, 6, [-0.46, -0.38]);
  tint(ctx, f, sil, [[0.33, -0.62], [0.42, -0.6], [0.43, -0.48], [0.38, -0.47], [0.34, -0.55]], WHITE, sd + 32, 0.9);
  hoofs(sil);
  tint(ctx, f, sil, [[-0.645, -0.84], [-0.598, -0.84], [-0.588, -0.79], [-0.645, -0.785]], DARK, sd + 33, 0.92);
  tint(ctx, f, sil, [[-0.6, -0.806], [-0.55, -0.804], [-0.53, -0.78], [-0.6, -0.775]], WHITE, sd + 34, 0.92);
  fur(ctx, f, sil, 24, 0.03, 0.2, sd + 35, COAT_D, 0.25);
  line(ctx, f, [[-0.23, -0.64], [-0.195, -0.52], [-0.215, -0.42], [-0.21, -0.37]], sd + 36, 0.6, 0.45);
  line(ctx, f, [[0.33, -0.62], [0.25, -0.54], [0.26, -0.45], [0.3, -0.39]], sd + 37, 0.65, 0.5);
  line(ctx, f, [[-0.43, -0.83], [-0.4, -0.76], [-0.36, -0.68]], sd + 38, 0.45, 0.35);

  // Närmre örat, hornet framför, öga och nos.
  const ear = part(ctx, f, [[-0.43, -0.885], [-0.39, -0.99], [-0.362, -0.995], [-0.37, -0.935], [-0.405, -0.866]], COAT, sd + 40, { n: 4, inkW: 0.85 });
  tint(ctx, f, ear, [[-0.418, -0.89], [-0.388, -0.975], [-0.375, -0.975], [-0.39, -0.89]], "#E6CFB5", sd + 41, 0.8);
  antler(sd + 42, ANTLER);
  eye(ctx, f, [-0.51, -0.85], 0.014, "#3A2A20");
  line(ctx, f, [[-0.53, -0.855], [-0.49, -0.862]], sd + 43, 0.5, 0.5);
  dot(ctx, f, [-0.626, -0.822], 0.009, 0.007, "#15100E");
}

// ------------------------------------------------------------ älg

/** Älgtjur i profil med skovelhorn, puckel och klocka. */
export function drawMoose(ctx: CanvasRenderingContext2D, o: AnimalOpts): void {
  const f = frame(o);
  const sd = f.seed;
  const BODY = "#523D2B", BODY_D = "#30241A", LEG = "#B2A38E", DARK = "#2A201A", ANTLER = "#D6C7A5";

  const top: Pt[] = [[-0.715, -0.53], [-0.7, -0.565], [-0.66, -0.588], [-0.6, -0.615], [-0.54, -0.645], [-0.47, -0.668], [-0.4, -0.668], [-0.3, -0.702], [-0.18, -0.738], [0.0, -0.702], [0.18, -0.668], [0.32, -0.66], [0.39, -0.62], [0.415, -0.55]];
  const hind: Pt[] = [[0.41, -0.47], [0.385, -0.36], [0.405, -0.2], [0.39, -0.06], [0.395, -0.025], [0.4, 0], [0.34, 0], [0.345, -0.025], [0.35, -0.07], [0.345, -0.22], [0.33, -0.33], [0.3, -0.43]];
  const belly: Pt[] = [[0.22, -0.423], [0.0, -0.403], [-0.14, -0.406]];
  const front: Pt[] = [[-0.23, -0.4], [-0.246, -0.29], [-0.25, -0.15], [-0.255, -0.06], [-0.25, -0.025], [-0.24, 0], [-0.3, 0], [-0.296, -0.025], [-0.29, -0.07], [-0.29, -0.16], [-0.296, -0.3]];
  const chest: Pt[] = [[-0.32, -0.42], [-0.356, -0.5], [-0.382, -0.56], [-0.46, -0.553], [-0.53, -0.528], [-0.6, -0.5], [-0.66, -0.478], [-0.69, -0.476], [-0.708, -0.49]];

  const lower = (l: P[], seed: number) => {
    tint(ctx, f, l, [[-1, -0.3], [1, -0.3], [1, 0.05], [-1, 0.05]], LEG, seed, 0.9, 6, [-0.32, -0.24]);
    tint(ctx, f, l, [[-1, -0.03], [1, -0.03], [1, 0.05], [-1, 0.05]], DARK, seed + 1, 0.92);
  };
  for (const [k, leg] of [farLeg(front, 0.055, -0.45), farLeg(hind, -0.05, -0.5)].entries()) {
    const l = part(ctx, f, leg, darker(f, BODY, 0.15), sd + 10 + k, { inkW: 0.8, base: [leg[1]![0], -0.4], baseR: 0.15 });
    lower(l, sd + 12 + k * 2);
  }

  // Skovelhorn: det bortre bakom huvudet.
  const palm = (dx: number, dy: number, seed: number, color: string) => {
    const k: Pt[] = [[-0.43, -0.66], [-0.47, -0.71], [-0.535, -0.77], [-0.56, -0.81], [-0.525, -0.808], [-0.5, -0.845], [-0.49, -0.885], [-0.465, -0.86], [-0.445, -0.905], [-0.42, -0.875], [-0.39, -0.915], [-0.375, -0.88], [-0.34, -0.9], [-0.335, -0.855], [-0.31, -0.845], [-0.33, -0.8], [-0.37, -0.74], [-0.4, -0.68]];
    const p = part(ctx, f, shift(k, dx, dy), color, seed, { n: 3, inkW: 0.85, base: [-0.41 + dx, -0.68 + dy], baseR: 0.12 });
    if (!f.line) fur(ctx, f, p, 8, 0.04, -1.2, seed + 3, "#8C7A5C", 0.35);
  };
  palm(0.045, -0.01, sd + 20, darker(f, ANTLER, 0.15));
  part(ctx, f, [[-0.39, -0.66], [-0.335, -0.745], [-0.31, -0.73], [-0.35, -0.648]], darker(f, BODY, 0.25), sd + 25, { n: 4, inkW: 0.75 });

  const sil = part(ctx, f, [...top, ...hind, ...belly, ...front, ...chest], BODY, sd + 30, { base: [-0.12, -0.68], baseR: 0.38, baseAlpha: 0.25 });
  lower(sil, sd + 31);
  tint(ctx, f, sil, [[-0.75, -0.59], [-0.665, -0.59], [-0.665, -0.46], [-0.75, -0.46]], BODY_D, sd + 33, 0.4);
  fur(ctx, f, sil, 34, 0.03, 0.25, sd + 34, BODY_D, 0.3);
  line(ctx, f, [[-0.25, -0.69], [-0.22, -0.56], [-0.24, -0.45], [-0.235, -0.4]], sd + 35, 0.6, 0.4);
  line(ctx, f, [[0.34, -0.64], [0.25, -0.56], [0.26, -0.47], [0.3, -0.43]], sd + 36, 0.65, 0.45);

  // Klockan under strupen.
  const bell = part(ctx, f, [[-0.5, -0.555], [-0.48, -0.49], [-0.462, -0.448], [-0.448, -0.49], [-0.44, -0.56]], BODY, sd + 40, { n: 4, inkW: 0.8 });
  fur(ctx, f, bell, 6, 0.03, 1.5, sd + 41, BODY_D, 0.35);

  // Närmre örat, hornet, öga och mule.
  const ear = part(ctx, f, [[-0.425, -0.655], [-0.37, -0.75], [-0.345, -0.75], [-0.355, -0.69], [-0.395, -0.645]], BODY, sd + 45, { n: 4, inkW: 0.85 });
  tint(ctx, f, ear, [[-0.41, -0.66], [-0.37, -0.735], [-0.358, -0.735], [-0.375, -0.66]], "#8C7765", sd + 46, 0.7);
  palm(0, 0, sd + 47, ANTLER);
  eye(ctx, f, [-0.52, -0.628], 0.012, "#2F231B");
  line(ctx, f, [[-0.695, -0.556], [-0.706, -0.538], [-0.696, -0.526]], sd + 48, 0.6, 0.7, 3);
  line(ctx, f, [[-0.703, -0.489], [-0.66, -0.486], [-0.62, -0.495]], sd + 49, 0.55, 0.6);
}

// ------------------------------------------------------------ fälthare

/** Fälthare som sitter vaksam i profil med långa öron. */
export function drawHare(ctx: CanvasRenderingContext2D, o: AnimalOpts): void {
  const f = frame(o);
  const sd = f.seed;
  const FUR = "#A87A4B", FUR_D = "#6E4D2E", BELLY = "#EADFCB", BLACK = "#2A2421";

  // Bortre framben, bortre öra och svansen.
  const frontLeg: Pt[] = [[-0.17, -0.125], [-0.19, -0.03], [-0.18, 0], [-0.265, 0], [-0.255, -0.04], [-0.25, -0.2], [-0.24, -0.26]];
  part(ctx, f, farLeg(frontLeg, 0.045, -0.3), darker(f, FUR, 0.2), sd + 10, { inkW: 0.75, n: 4 });
  const farEar = part(ctx, f, [[-0.24, -0.6], [-0.17, -0.73], [-0.07, -0.93], [-0.04, -0.935], [-0.075, -0.82], [-0.15, -0.65], [-0.19, -0.585]], darker(f, FUR, 0.2), sd + 11, { n: 4, inkW: 0.8 });
  tint(ctx, f, farEar, [[-0.13, -0.84], [0, -0.84], [0, -0.98], [-0.13, -0.98]], BLACK, sd + 12, 0.9);
  const tail = part(ctx, f, [[0.39, -0.35], [0.46, -0.375], [0.48, -0.31], [0.44, -0.27], [0.4, -0.28]], BELLY, sd + 13, { n: 4, inkW: 0.75 });
  tint(ctx, f, tail, [[0.37, -0.41], [0.51, -0.41], [0.5, -0.325], [0.38, -0.31]], BLACK, sd + 14, 0.9);

  const sil = part(ctx, f, [
    [-0.535, -0.47], [-0.5, -0.522], [-0.44, -0.586], [-0.33, -0.62], [-0.24, -0.6], [-0.17, -0.56], [-0.03, -0.586], [0.15, -0.576], [0.31, -0.5], [0.41, -0.38], [0.445, -0.22], [0.42, -0.08],
    [0.41, -0.02], [0.3, 0], [0.0, 0], [-0.05, -0.012], [-0.01, -0.04], [0.12, -0.05], [0.16, -0.085], [0.0, -0.105],
    ...frontLeg,
    [-0.27, -0.32], [-0.28, -0.4], [-0.36, -0.42], [-0.46, -0.435], [-0.52, -0.452],
  ], FUR, sd + 20, { base: [0.08, -0.52], baseR: 0.38, baseAlpha: 0.25 });
  tint(ctx, f, sil, [[-0.55, -0.465], [-0.42, -0.445], [-0.3, -0.43], [-0.26, -0.3], [-0.2, -0.14], [-0.3, -0.1], [-0.6, -0.4]], BELLY, sd + 21, 0.85);
  fur(ctx, f, sil, 46, 0.03, 0.5, sd + 22, FUR_D, 0.32);
  // Låret och frambenets överdel.
  line(ctx, f, [[0.06, -0.47], [0.03, -0.32], [0.1, -0.16], [0.28, -0.11], [0.38, -0.08]], sd + 23, 0.7, 0.5);
  line(ctx, f, [[-0.2, -0.36], [-0.17, -0.22], [-0.175, -0.13]], sd + 24, 0.55, 0.4);

  // Närmre örat, ögat, nosen och morrhåren.
  const ear = part(ctx, f, [[-0.3, -0.605], [-0.23, -0.755], [-0.13, -0.965], [-0.095, -0.97], [-0.13, -0.845], [-0.21, -0.655], [-0.24, -0.59]], FUR, sd + 30, { n: 4, inkW: 0.9 });
  tint(ctx, f, ear, [[-0.18, -0.865], [-0.05, -0.865], [-0.05, -1.0], [-0.18, -1.0]], BLACK, sd + 31, 0.9);
  if (!f.line) line(ctx, f, [[-0.265, -0.635], [-0.2, -0.755], [-0.13, -0.9]], sd + 32, 0.5, 0.4);
  eye(ctx, f, [-0.39, -0.545], 0.022, "#D19A2E");
  dot(ctx, f, [-0.528, -0.472], 0.01, 0.009, "#3A2B22");
  line(ctx, f, [[-0.522, -0.458], [-0.5, -0.444], [-0.47, -0.447]], sd + 33, 0.55, 0.6, 3);
  for (const a of [-0.25, 0.05, 0.3]) line(ctx, f, [[-0.51, -0.458], [-0.51 - 0.1 * Math.cos(a), -0.458 + 0.07 * Math.sin(a)]], sd + 34 + a * 10, 0.4, 0.45, 2);
}

// ------------------------------------------------------------ ekorre

/** Ekorre som sitter upprätt och håller en hasselnöt, med svansen uppåt längs ryggen. */
export function drawSquirrel(ctx: CanvasRenderingContext2D, o: AnimalOpts): void {
  const f = frame(o);
  const sd = f.seed;
  const FUR = "#B65A2E", FUR_D = "#93431F", BELLY = "#F2E9DA", NUT = "#A9733F";

  // Svansen bakom kroppen: från sätet upp längs ryggen och ett krulligt slut överst.
  const tailC = spline(pts([[0.16, -0.08], [0.32, -0.18], [0.41, -0.42], [0.38, -0.68], [0.29, -0.87], [0.17, -0.96], [0.08, -0.94]]), 8, false);
  const tailK = ribbon(tailC, (t) => 0.1 + Math.sin(Math.PI * Math.min(1, t * 1.05)) * 0.17 - (t > 0.8 ? (t - 0.8) * 0.5 : 0));
  const tail = part(ctx, f, tailK, FUR, sd + 10, { n: 2, base: [0.3, -0.4], baseR: 0.4, baseAlpha: 0.25, inkW: 0.9 });
  fur(ctx, f, tail, 60, 0.04, -1.3, sd + 11, FUR_D, 0.4);

  // Bakfoten och kroppen.
  part(ctx, f, [[0.14, -0.07], [0.15, -0.01], [-0.12, 0], [-0.17, -0.015], [-0.12, -0.05], [0.02, -0.06]], FUR, sd + 20, { n: 4, inkW: 0.85 });
  const bodyK: Pt[] = [[-0.1, -0.66], [-0.02, -0.7], [0.1, -0.62], [0.18, -0.45], [0.22, -0.25], [0.2, -0.08], [0.1, -0.02], [-0.08, -0.03], [-0.15, -0.12], [-0.19, -0.3], [-0.18, -0.48], [-0.14, -0.6]];
  const body = part(ctx, f, bodyK, FUR, sd + 21, { base: [0.05, -0.5], baseR: 0.35, baseAlpha: 0.25 });
  tint(ctx, f, body, [[-0.2, -0.62], [-0.1, -0.6], [-0.06, -0.4], [-0.05, -0.12], [-0.16, -0.08], [-0.21, -0.3]], BELLY, sd + 22, 0.92);
  fur(ctx, f, body, 26, 0.03, -1.1, sd + 23, FUR_D, 0.3);
  line(ctx, f, [[0.17, -0.36], [0.08, -0.26], [0.07, -0.12], [0.13, -0.05]], sd + 24, 0.7, 0.55);

  // Huvudet med örontofsar.
  const headK: Pt[] = [[-0.04, -0.74], [-0.06, -0.84], [-0.14, -0.89], [-0.22, -0.87], [-0.28, -0.81], [-0.32, -0.765], [-0.31, -0.735], [-0.26, -0.705], [-0.18, -0.675], [-0.09, -0.68]];
  const head = part(ctx, f, headK, FUR, sd + 31, { base: [-0.12, -0.8], baseR: 0.14, baseAlpha: 0.2 });
  tint(ctx, f, head, [[-0.31, -0.74], [-0.22, -0.72], [-0.14, -0.7], [-0.18, -0.672], [-0.28, -0.7]], BELLY, sd + 32, 0.9);
  const ear = part(ctx, f, [[-0.12, -0.86], [-0.08, -0.98], [-0.05, -0.86]], FUR, sd + 33, { n: 3, inkW: 0.85 });
  for (let k = 0; k < 9; k++) {
    const dx = (k - 4) * 0.005;
    ink(ctx, f.TP(spline(pts([[-0.08 + dx, -0.965], [-0.078 + dx * 1.8, -1.0], [-0.07 + dx * 2.6, -1.03 - (k % 3) * 0.008]]), 4, false)), f.st, sd + 34 + k, { w: 0.6, alpha: 0.75, color: f.line ? undefined : vcol(f.st, FUR_D) });
  }
  if (!f.line) tint(ctx, f, ear, [[-0.1, -0.87], [-0.08, -0.95], [-0.065, -0.87]], "#E0B48F", sd + 41, 0.6);
  eye(ctx, f, [-0.2, -0.8], 0.024);
  dot(ctx, f, [-0.315, -0.758], 0.011, 0.009, "#2E2420");
  line(ctx, f, [[-0.31, -0.742], [-0.29, -0.728], [-0.27, -0.73]], sd + 42, 0.5, 0.6, 3);

  // Framtassarna håller nöten vid munnen.
  const arm = part(ctx, f, [[-0.15, -0.57], [-0.09, -0.53], [-0.11, -0.48], [-0.19, -0.56], [-0.255, -0.62], [-0.29, -0.645], [-0.275, -0.68], [-0.23, -0.655]], FUR, sd + 50, { n: 4, inkW: 0.85 });
  fur(ctx, f, arm, 5, 0.025, -2.5, sd + 51, FUR_D, 0.35);
  const nut = part(ctx, f, [[-0.33, -0.69], [-0.3, -0.725], [-0.265, -0.705], [-0.27, -0.665], [-0.31, -0.655]], NUT, sd + 52, { n: 4, inkW: 0.8, base: [-0.3, -0.69], baseR: 0.04 });
  if (!f.line) tint(ctx, f, nut, [[-0.32, -0.725], [-0.29, -0.735], [-0.275, -0.72], [-0.31, -0.705]], "#D7C4A0", sd + 53, 0.85);
}

// ------------------------------------------------------------ kattuggla

/**
 * Kattuggla framifrån på en kvist. o.y är kvisten (fötterna), size är höjden
 * från fötterna till hjässan.
 */
export function drawOwl(ctx: CanvasRenderingContext2D, o: AnimalOpts): void {
  const f = frame(o);
  const sd = f.seed;
  const BROWN = "#8B5B34", DARKB = "#5E3B22", FACE = "#CDA67C", CHEST = "#C59A68", BEAK = "#D8C47F", PALE = "#F0E6D2";

  // Stjärten under kvisten.
  part(ctx, f, [[-0.075, -0.06], [0.075, -0.06], [0.06, 0.1], [0, 0.12], [-0.06, 0.1]], DARKB, sd + 10, { n: 4, inkW: 0.8 });

  // Kroppen (ägg) med vingar på sidorna.
  const bodyK: Pt[] = [[0, -0.8], [0.22, -0.74], [0.31, -0.55], [0.3, -0.3], [0.22, -0.08], [0, -0.01], [-0.22, -0.08], [-0.3, -0.3], [-0.31, -0.55], [-0.22, -0.74]];
  const body = part(ctx, f, bodyK, CHEST, sd + 20, { base: [0, -0.62], baseR: 0.35, baseAlpha: 0.2 });
  if (!f.line) {
    // Bröstets streck och tvärband.
    const r = rng(sd + 21);
    for (let k = 0; k < 34; k++) {
      const x = (r() - 0.5) * 0.36, y = -0.5 + r() * 0.44;
      if (!inside(body, x, y)) continue;
      line(ctx, f, [[x, y], [x + (r() - 0.5) * 0.01, y + 0.04 + r() * 0.03]], sd + 22 + k, 0.75, 0.5, 2);
    }
  }
  for (const m of [-1, 1]) {
    const wing: Pt[] = [[0.2 * m, -0.66], [0.3 * m, -0.6], [0.33 * m, -0.4], [0.3 * m, -0.18], [0.22 * m, -0.04], [0.18 * m, -0.1], [0.2 * m, -0.35], [0.18 * m, -0.55]];
    const w = part(ctx, f, wing, BROWN, sd + 30 + m, { n: 4, base: [0.25 * m, -0.6], baseR: 0.25, baseAlpha: 0.25 });
    fur(ctx, f, w, 14, 0.04, 1.6, sd + 33 + m, DARKB, 0.45);
    // Vita fläckar i en rad längs vingens överkant.
    if (!f.line) for (let k = 0; k < 4; k++) dot(ctx, f, [(0.235 + k * 0.012) * m, -0.56 + k * 0.06], 0.013, 0.009, PALE, 0.4 * m);
    else for (let k = 0; k < 4; k++) line(ctx, f, [[(0.228 + k * 0.012) * m, -0.56 + k * 0.06], [(0.242 + k * 0.012) * m, -0.56 + k * 0.06]], sd + 40 + k, 0.6, 0.8, 2);
  }

  // Huvudet med ansiktsskivan.
  const headK: Pt[] = [[0, -1.0], [0.16, -0.97], [0.25, -0.86], [0.25, -0.72], [0.16, -0.62], [0, -0.6], [-0.16, -0.62], [-0.25, -0.72], [-0.25, -0.86], [-0.16, -0.97]];
  const head = part(ctx, f, headK, BROWN, sd + 50, { base: [0, -0.92], baseR: 0.22, baseAlpha: 0.25 });
  fur(ctx, f, head, 18, 0.03, -1.57, sd + 51, DARKB, 0.4);
  const faceK: Pt[] = [[0, -0.86], [0.1, -0.91], [0.2, -0.86], [0.215, -0.76], [0.16, -0.67], [0.06, -0.65], [0, -0.68], [-0.06, -0.65], [-0.16, -0.67], [-0.215, -0.76], [-0.2, -0.86], [-0.1, -0.91]];
  const face = part(ctx, f, faceK, FACE, sd + 52, { n: 5, inkW: 0.9 });
  if (!f.line) {
    // Ljusa ögonbryn mellan ögonen och mörka strålar i ansiktsskivan.
    tint(ctx, f, face, [[-0.02, -0.86], [0.02, -0.86], [0.05, -0.8], [0.01, -0.72], [-0.01, -0.72], [-0.05, -0.8]], PALE, sd + 53, 0.85);
    for (const m of [-1, 1]) for (let k = 0; k < 9; k++) {
      const a = -Math.PI / 2 + (k - 4) * 0.33;
      line(ctx, f, [[0.095 * m + Math.cos(a) * 0.07 * m, -0.775 + Math.sin(a) * 0.07], [0.095 * m + Math.cos(a) * 0.1 * m, -0.775 + Math.sin(a) * 0.1]], sd + 54 + k, 0.5, 0.35, 2);
    }
  }
  for (const m of [-1, 1]) {
    eye(ctx, f, [0.088 * m, -0.775], 0.045);
    if (!f.line) ink(ctx, ellipsePts(f.T(V(0.088 * m, -0.775)), 0.058 * f.S, 0.056 * f.S, 24), f.st, sd + 70 + m, { closed: true, w: 0.7, alpha: 0.5 });
  }
  // Näbben.
  part(ctx, f, [[-0.022, -0.735], [0.022, -0.735], [0.012, -0.69], [0, -0.672], [-0.012, -0.69]], BEAK, sd + 75, { n: 3, inkW: 0.8, grain: false });

  // Fötterna griper kvisten.
  for (const m of [-1, 1]) {
    part(ctx, f, [[0.035 * m, -0.07], [0.11 * m, -0.07], [0.12 * m, -0.01], [0.03 * m, -0.01]], PALE, sd + 80 + m, { n: 4, inkW: 0.75 });
    for (let k = 0; k < 3; k++) line(ctx, f, [[(0.05 + k * 0.03) * m, -0.012], [(0.055 + k * 0.03) * m, 0.015], [(0.045 + k * 0.03) * m, 0.03]], sd + 84 + k, 0.8, 0.85, 3);
  }
}
