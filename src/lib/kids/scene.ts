// Barnvänliga detaljer i samma stil som djuren: kullar, blommor, sol, moln,
// regnbåge, vimplar, ballonger, småkryp, hav och urtid. Mjuka platta former.
import { circle, fillEllipse, grainOver, makeCanvas, ctx2d, type Ctx, type Frame } from "./canvas";
import { rgba, rng, shade, tint, SCENE } from "./colors";

const INK = SCENE.ink;

// ------------------------------------------------------------ kullar

export interface HillSpec {
  /** Kullens mittlinje som andel av höjden. */
  y: number;
  amp: number;
  freq: number;
  phase: number;
  color: string;
}

/** Kullens överkant vid x (lokala koordinater). */
export function hillFn(f: Frame, L: HillSpec): (x: number) => number {
  return (x) => L.y * f.H - L.amp * f.H * (0.5 + 0.5 * Math.sin((x / f.W) * Math.PI * 2 * L.freq + L.phase));
}

/** Kullar bakifrån och fram, ut över hela ytan (även canvasens kant).
 *  Returnerar en funktion per kulle som ger överkanten vid x. */
export function hills(ctx: Ctx, f: Frame, layers: HillSpec[], seed = 3): Array<(x: number) => number> {
  const tops: Array<(x: number) => number> = [];
  const x0 = f.ox;
  const x1 = f.ox + f.OW;
  const bottom = f.oy + f.OH;
  for (const L of layers) {
    const fn = hillFn(f, L);
    ctx.beginPath();
    ctx.moveTo(x0, bottom);
    const n = 240;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      ctx.lineTo(x, fn(x));
    }
    ctx.lineTo(x1, bottom);
    ctx.closePath();
    ctx.fillStyle = L.color;
    ctx.fill();
    tops.push(fn);
  }
  grainOver(ctx, f.ox, f.oy, f.OW, f.OH, 0.05, seed, f.pxPerMm);
  return tops;
}

export function grassTuft(ctx: Ctx, x: number, y: number, s: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineWidth = s * 0.12;
  for (const [dx, h, bend] of [
    [-0.25, 0.8, -0.3],
    [0, 1, 0.1],
    [0.25, 0.75, 0.35],
  ] as Array<[number, number, number]>) {
    ctx.beginPath();
    ctx.moveTo(x + dx * s, y);
    ctx.quadraticCurveTo(x + dx * s + bend * s * 0.3, y - h * s * 0.6, x + dx * s + bend * s, y - h * s);
    ctx.stroke();
  }
}

export function daisy(ctx: Ctx, x: number, y: number, s: number, petal = "#FFFFFF", center = SCENE.gold, stem: string = SCENE.green): void {
  ctx.strokeStyle = stem;
  ctx.lineWidth = s * 0.12;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.quadraticCurveTo(x + s * 0.15, y + s * 1.1, x, y + s * 1.7);
  ctx.stroke();
  fillEllipse(ctx, x + s * 0.32, y + s * 1.05, s * 0.28, s * 0.12, stem, -0.6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    fillEllipse(ctx, x + Math.cos(a) * s * 0.42, y + Math.sin(a) * s * 0.42, s * 0.36, s * 0.17, petal, a);
  }
  circle(ctx, x, y, s * 0.25, center);
}

export function tulip(ctx: Ctx, x: number, y: number, s: number, color: string, stem: string = SCENE.green): void {
  ctx.strokeStyle = stem;
  ctx.lineWidth = s * 0.12;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.4);
  ctx.lineTo(x, y + s * 1.8);
  ctx.stroke();
  fillEllipse(ctx, x - s * 0.3, y + s * 1.3, s * 0.32, s * 0.12, stem, 0.7);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.42, y - s * 0.35);
  ctx.lineTo(x - s * 0.2, y - s * 0.05);
  ctx.lineTo(x, y - s * 0.45);
  ctx.lineTo(x + s * 0.2, y - s * 0.05);
  ctx.lineTo(x + s * 0.42, y - s * 0.35);
  ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.5, x, y + s * 0.5);
  ctx.quadraticCurveTo(x - s * 0.5, y + s * 0.5, x - s * 0.42, y - s * 0.35);
  ctx.fill();
}

/** Blommor och tuvor längs en kulle (fn = kullens överkant). */
export function meadow(
  ctx: Ctx,
  f: Frame,
  fn: (x: number) => number,
  xs: number[],
  o: { colors?: string[]; s?: number; seed?: number; sink?: number; tufts?: string } = {},
): void {
  const colors = o.colors ?? ["#FFFFFF", "#E8A598", SCENE.yellow];
  const s = o.s ?? f.W * 0.024;
  const r = rng(o.seed ?? 5);
  const tufts = o.tufts ?? SCENE.green;
  const sink = o.sink ?? 0.6;
  xs.forEach((x, i) => {
    const y = fn(x) + s * sink;
    const k = i % 3;
    if (k === 0) daisy(ctx, x, y - s * 1.7, s, "#FFFFFF", SCENE.gold, tufts);
    else if (k === 1) tulip(ctx, x, y - s * 1.8, s, colors[(i >> 1) % colors.length]!, tufts);
    else grassTuft(ctx, x, y + s * 0.2, s * 1.4, shade(tufts, 0.05));
    if (r() < 0.35) grassTuft(ctx, x + s * 1.6, fn(x + s * 1.6) + s * 0.8, s * 1.1, tufts);
  });
}

// ------------------------------------------------------------ himmel

export function cloud(ctx: Ctx, x: number, y: number, s: number, color = "#FFFFFF", face = false): void {
  for (const [dx, dy, r] of [
    [-0.9, 0.15, 0.55],
    [-0.3, -0.25, 0.75],
    [0.45, -0.05, 0.62],
    [1.0, 0.2, 0.45],
  ] as Array<[number, number, number]>) {
    circle(ctx, x + dx * s, y + dy * s, r * s, color);
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 0.9 * s, y + 0.1 * s);
  ctx.lineTo(x + 1.0 * s, y + 0.1 * s);
  ctx.lineTo(x + 1.0 * s, y + 0.62 * s);
  ctx.arcTo(x + 1.0 * s, y + 0.65 * s, x + 0.9 * s, y + 0.65 * s, 0.05 * s);
  ctx.lineTo(x - 0.8 * s, y + 0.65 * s);
  ctx.arcTo(x - 0.9 * s, y + 0.65 * s, x - 0.9 * s, y + 0.55 * s, 0.1 * s);
  ctx.closePath();
  ctx.fill();
  if (face) {
    ctx.strokeStyle = rgba(INK, 0.7);
    ctx.lineWidth = s * 0.06;
    ctx.lineCap = "round";
    for (const ex of [-0.28, 0.28]) {
      ctx.beginPath();
      ctx.arc(x + ex * s, y + 0.15 * s, s * 0.09, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    fillEllipse(ctx, x - 0.5 * s, y + 0.34 * s, s * 0.12, s * 0.08, "rgba(233,150,140,0.45)");
    fillEllipse(ctx, x + 0.5 * s, y + 0.34 * s, s * 0.12, s * 0.08, "rgba(233,150,140,0.45)");
    ctx.beginPath();
    ctx.arc(x, y + 0.3 * s, s * 0.1, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
}

export function sun(ctx: Ctx, x: number, y: number, r: number, color: string = SCENE.sun, face = true): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineWidth = r * 0.2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r1 = r * 1.3;
    const r2 = r * (i % 2 ? 1.55 : 1.7);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
    ctx.stroke();
  }
  circle(ctx, x, y, r, color);
  if (face) {
    ctx.strokeStyle = rgba(INK, 0.75);
    ctx.lineWidth = r * 0.08;
    for (const ex of [-0.33, 0.33]) {
      ctx.beginPath();
      ctx.arc(x + ex * r, y - r * 0.02, r * 0.13, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    fillEllipse(ctx, x - r * 0.55, y + r * 0.22, r * 0.16, r * 0.11, "rgba(222,120,100,0.45)");
    fillEllipse(ctx, x + r * 0.55, y + r * 0.22, r * 0.16, r * 0.11, "rgba(222,120,100,0.45)");
    ctx.beginPath();
    ctx.arc(x, y + r * 0.12, r * 0.18, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

export function moon(ctx: Ctx, x: number, y: number, r: number, color = "#F1DFA6"): void {
  const c = makeCanvas(r * 2.4, r * 2.4);
  const g = ctx2d(c);
  circle(g, r * 1.2, r * 1.2, r, color);
  g.globalCompositeOperation = "destination-out";
  circle(g, r * 1.62, r * 0.95, r * 0.86, "#000");
  ctx.drawImage(c as unknown as CanvasImageSource, x - r * 1.2, y - r * 1.2);
}

/** Boho-regnbåge: halvbågar, (cx, base) = mitten av foten. */
export function rainbow(ctx: Ctx, cx: number, base: number, r: number, colors: string[], band: number): void {
  ctx.save();
  ctx.lineCap = "butt";
  colors.forEach((c, i) => {
    const rr = r - i * band;
    ctx.strokeStyle = c;
    ctx.lineWidth = band * 0.92;
    ctx.beginPath();
    ctx.arc(cx, base, Math.max(1, rr - band / 2), Math.PI, 0);
    ctx.stroke();
  });
  ctx.restore();
}

export function star(ctx: Ctx, x: number, y: number, r: number, color: string, points = 5, rot = 0): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineJoin = "round";
  ctx.lineWidth = r * 0.35;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / points;
    const rr = i % 2 ? r * 0.45 : r * 0.82;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function sparkle(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

export function heart(ctx: Ctx, x: number, y: number, s: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 0.9, y - s * 0.25, x - s * 0.45, y - s * 0.85, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.45, y - s * 0.85, x + s * 0.9, y - s * 0.25, x, y + s * 0.35);
  ctx.fill();
}

// ------------------------------------------------------------ småkryp och fåglar

export function butterfly(ctx: Ctx, x: number, y: number, s: number, color: string, rot = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  fillEllipse(ctx, -s * 0.42, -s * 0.28, s * 0.42, s * 0.32, color, -0.5);
  fillEllipse(ctx, s * 0.42, -s * 0.28, s * 0.42, s * 0.32, color, 0.5);
  fillEllipse(ctx, -s * 0.3, s * 0.22, s * 0.28, s * 0.22, tint(color, 0.3), 0.5);
  fillEllipse(ctx, s * 0.3, s * 0.22, s * 0.28, s * 0.22, tint(color, 0.3), -0.5);
  circle(ctx, -s * 0.45, -s * 0.3, s * 0.1, tint(color, 0.55));
  circle(ctx, s * 0.45, -s * 0.3, s * 0.1, tint(color, 0.55));
  fillEllipse(ctx, 0, 0, s * 0.08, s * 0.38, INK);
  ctx.strokeStyle = INK;
  ctx.lineWidth = s * 0.04;
  ctx.lineCap = "round";
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.32);
    ctx.quadraticCurveTo(k * s * 0.1, -s * 0.6, k * s * 0.22, -s * 0.66);
    ctx.stroke();
    circle(ctx, k * s * 0.22, -s * 0.66, s * 0.04, INK);
  }
  ctx.restore();
}

export function bee(ctx: Ctx, x: number, y: number, s: number, rot = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  fillEllipse(ctx, -s * 0.12, -s * 0.42, s * 0.28, s * 0.2, "rgba(255,255,255,0.85)", -0.5);
  fillEllipse(ctx, s * 0.14, -s * 0.44, s * 0.26, s * 0.18, "rgba(255,255,255,0.85)", 0.4);
  const c = makeCanvas(s * 1.2, s * 0.9);
  const g = ctx2d(c);
  fillEllipse(g, s * 0.6, s * 0.45, s * 0.5, s * 0.36, "#EBC157");
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = INK;
  for (const bx of [0.42, 0.66]) g.fillRect(bx * s, 0, s * 0.1, s * 0.9);
  ctx.drawImage(c as unknown as CanvasImageSource, -s * 0.6, -s * 0.45);
  circle(ctx, s * 0.32, -s * 0.06, s * 0.05, INK);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(-s * 0.52, -s * 0.04);
  ctx.lineTo(-s * 0.66, 0);
  ctx.lineTo(-s * 0.52, s * 0.06);
  ctx.fill();
  ctx.restore();
}

export function ladybug(ctx: Ctx, x: number, y: number, s: number): void {
  circle(ctx, x + s * 0.42, y, s * 0.22, INK);
  circle(ctx, x, y, s * 0.42, "#D4574A");
  ctx.strokeStyle = INK;
  ctx.lineWidth = s * 0.05;
  ctx.beginPath();
  ctx.moveTo(x + s * 0.38, y);
  ctx.lineTo(x - s * 0.42, y);
  ctx.stroke();
  for (const [dx, dy] of [
    [0.1, -0.2],
    [-0.18, -0.16],
    [0.1, 0.2],
    [-0.18, 0.18],
  ] as Array<[number, number]>) {
    circle(ctx, x + dx * s, y + dy * s, s * 0.08, INK);
  }
}

export function bird(ctx: Ctx, x: number, y: number, s: number, color: string, flip = false): void {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = shade(color, 0.08);
  ctx.beginPath();
  ctx.moveTo(-s * 0.45, -s * 0.05);
  ctx.lineTo(-s * 0.85, -s * 0.3);
  ctx.lineTo(-s * 0.8, s * 0.12);
  ctx.closePath();
  ctx.fill();
  fillEllipse(ctx, 0, 0, s * 0.5, s * 0.42, color);
  fillEllipse(ctx, -s * 0.05, s * 0.05, s * 0.28, s * 0.18, shade(color, 0.12), -0.35);
  fillEllipse(ctx, s * 0.12, s * 0.18, s * 0.26, s * 0.16, tint(color, 0.45));
  ctx.fillStyle = "#E9A94C";
  ctx.beginPath();
  ctx.moveTo(s * 0.46, -s * 0.06);
  ctx.lineTo(s * 0.7, 0);
  ctx.lineTo(s * 0.46, s * 0.08);
  ctx.closePath();
  ctx.fill();
  circle(ctx, s * 0.24, -s * 0.12, s * 0.06, INK);
  fillEllipse(ctx, s * 0.22, s * 0.04, s * 0.07, s * 0.05, "rgba(230,130,120,0.5)");
  ctx.restore();
}

/** Fågel på flykt, två bågar. */
export function flyingBird(ctx: Ctx, x: number, y: number, s: number, color: string = INK): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = s * 0.12;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - s, y);
  ctx.quadraticCurveTo(x - s * 0.5, y - s * 0.55, x, y);
  ctx.quadraticCurveTo(x + s * 0.5, y - s * 0.55, x + s, y);
  ctx.stroke();
}

// ------------------------------------------------------------ fest

export interface BuntingOpts {
  letters?: string[] | null;
  font?: string;
  ink?: string;
  /** Vimpelns höjd som andel av girlangens längd. */
  flagH?: number;
  string?: string;
  patterns?: boolean;
  /** Högsta vimpelbredd i px (långa girlanger med få vimplar). */
  maxFlagW?: number;
}

/** Vimpelgirlang mellan två punkter med häng. */
export function bunting(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, sag: number, n: number, colors: string[], o: BuntingOpts = {}): void {
  const letters = o.letters ?? null;
  const font = o.font ?? "Fredoka";
  const ink = o.ink ?? "#FFFFFF";
  const flagH = o.flagH ?? 0.09;
  const P = (t: number) => {
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2 + sag;
    return { x: (1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1, y: (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1 };
  };
  ctx.strokeStyle = o.string ?? rgba(INK, 0.5);
  ctx.lineWidth = Math.max(1, Math.abs(x1 - x0) * 0.0025);
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const p = P(i / 60);
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  }
  ctx.stroke();
  const len = Math.hypot(x1 - x0, y1 - y0);
  const fw = Math.min((len / n) * 0.78, o.maxFlagW ?? Infinity);
  const fh = Math.min(len * flagH, fw * 1.5);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const a = P(t - 0.39 / n);
    const b = P(t + 0.39 / n);
    const m = P(t);
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(ang);
    const c = colors[i % colors.length]!;
    ctx.beginPath();
    ctx.moveTo(-fw / 2, 0);
    ctx.lineTo(fw / 2, 0);
    ctx.lineTo(fw * 0.04, fh);
    ctx.quadraticCurveTo(0, fh * 1.04, -fw * 0.04, fh);
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
    if (o.patterns !== false) {
      ctx.save();
      ctx.clip();
      if (i % 3 === 1) {
        for (let yy = fh * 0.12; yy < fh; yy += fh * 0.2) {
          for (let xx = -fw / 2 + ((yy / (fh * 0.2)) % 2) * fw * 0.1; xx < fw / 2; xx += fw * 0.2) circle(ctx, xx, yy, fw * 0.035, rgba("#FFFFFF", 0.55));
        }
      } else if (i % 3 === 2) {
        ctx.strokeStyle = rgba("#FFFFFF", 0.4);
        ctx.lineWidth = fw * 0.06;
        for (let k = -fw; k < fw * 2; k += fw * 0.2) {
          ctx.beginPath();
          ctx.moveTo(-fw / 2 + k, 0);
          ctx.lineTo(-fw / 2 + k - fh, fh);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    const letter = letters?.[i];
    if (letter) {
      ctx.fillStyle = ink;
      ctx.font = `600 ${Math.min(fh * 0.5, fw * 0.62)}px "${font}"`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(letter, 0, fh * 0.36);
    }
    ctx.restore();
  }
}

export function balloon(ctx: Ctx, x: number, y: number, s: number, color: string, tx: number, ty: number): void {
  ctx.strokeStyle = rgba(INK, 0.45);
  ctx.lineWidth = Math.max(1, s * 0.025);
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.62);
  ctx.bezierCurveTo(x + s * 0.2, y + s * 1.2, tx - s * 0.2, ty - s * 0.6, tx, ty);
  ctx.stroke();
  fillEllipse(ctx, x, y, s * 0.46, s * 0.56, color);
  fillEllipse(ctx, x - s * 0.16, y - s * 0.2, s * 0.09, s * 0.16, rgba("#FFFFFF", 0.5), 0.5);
  ctx.fillStyle = shade(color, 0.1);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.07, y + s * 0.62);
  ctx.lineTo(x + s * 0.07, y + s * 0.62);
  ctx.lineTo(x, y + s * 0.54);
  ctx.closePath();
  ctx.fill();
}

type Area = { x: number; y: number; w: number; h: number };

/** Strödda prickar, stjärnor och små hjärtan i fria ytor. */
export function confetti(
  ctx: Ctx,
  W: number,
  area: Area,
  colors: string[],
  n: number,
  seed = 9,
  avoid: Area[] = [],
  kinds: Array<"dot" | "sparkle" | "star" | "heart"> = ["dot", "sparkle", "star"],
): void {
  const r = rng(seed);
  let placed = 0;
  let tries = 0;
  const pts: Array<{ x: number; y: number }> = [];
  while (placed < n && tries < n * 40) {
    tries++;
    const x = area.x + r() * area.w;
    const y = area.y + r() * area.h;
    if (avoid.some((a) => x > a.x && x < a.x + a.w && y > a.y && y < a.y + a.h)) continue;
    if (pts.some((p) => Math.hypot(p.x - x, p.y - y) < W * 0.05)) continue;
    pts.push({ x, y });
    const c = colors[placed % colors.length]!;
    const k = kinds[Math.floor(r() * kinds.length)]!;
    const s = W * (0.008 + r() * 0.01);
    if (k === "dot") circle(ctx, x, y, s * 0.6, c);
    else if (k === "sparkle") sparkle(ctx, x, y, s * 1.4, c);
    else if (k === "star") star(ctx, x, y, s * 1.2, c, 5, r() * 0.6);
    else heart(ctx, x, y, s * 1.4, c);
    placed++;
  }
}

// ------------------------------------------------------------ hav

export interface WaveSpec {
  y: number;
  amp: number;
  freq: number;
  phase: number;
  color: string;
}

/** Vågor inom [x0, x1] ned till bottom (lokala koordinater). */
export function waves(ctx: Ctx, f: Frame, layers: WaveSpec[], x0 = f.ox, x1 = f.ox + f.OW, bottom = f.oy + f.OH): void {
  for (const L of layers) {
    ctx.beginPath();
    ctx.moveTo(x0, bottom);
    for (let i = 0; i <= 240; i++) {
      const x = x0 + ((x1 - x0) * i) / 240;
      ctx.lineTo(x, L.y * f.H + Math.sin((x / f.W) * Math.PI * 2 * L.freq + L.phase) * L.amp * f.H);
    }
    ctx.lineTo(x1, bottom);
    ctx.closePath();
    ctx.fillStyle = L.color;
    ctx.fill();
  }
}

export function fish(ctx: Ctx, x: number, y: number, s: number, color: string, flip = false): void {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = shade(color, 0.06);
  ctx.beginPath();
  ctx.moveTo(-s * 0.4, 0);
  ctx.lineTo(-s * 0.8, -s * 0.3);
  ctx.quadraticCurveTo(-s * 0.7, 0, -s * 0.8, s * 0.3);
  ctx.closePath();
  ctx.fill();
  fillEllipse(ctx, 0, 0, s * 0.5, s * 0.32, color);
  ctx.strokeStyle = rgba("#FFFFFF", 0.5);
  ctx.lineWidth = s * 0.05;
  for (const k of [-0.1, 0.08]) {
    ctx.beginPath();
    ctx.arc(k * s, 0, s * 0.25, -0.9, 0.9);
    ctx.stroke();
  }
  circle(ctx, s * 0.27, -s * 0.06, s * 0.06, INK);
  ctx.restore();
}

export function bubble(ctx: Ctx, x: number, y: number, r: number, color = "rgba(255,255,255,0.8)"): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, r * 0.18);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.6, Math.PI * 1.1, Math.PI * 1.5);
  ctx.stroke();
}

export function seaweed(ctx: Ctx, x: number, y: number, h: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineWidth = h * 0.09;
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 1; i <= 6; i++) ctx.quadraticCurveTo(x + (i % 2 ? 1 : -1) * h * 0.14, y - ((i - 0.5) * h) / 6, x, y - (i * h) / 6);
  ctx.stroke();
}

// ------------------------------------------------------------ urtid

export function fern(ctx: Ctx, x: number, y: number, h: number, color: string, lean = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  ctx.strokeStyle = color;
  ctx.lineWidth = h * 0.035;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(h * 0.08, -h * 0.5, 0, -h);
  ctx.stroke();
  for (let i = 1; i < 10; i++) {
    const t = i / 10;
    const py = -h * t;
    const px = h * 0.08 * Math.sin(t * Math.PI) * 0.9;
    const L = h * 0.26 * (1 - t * 0.7);
    for (const k of [-1, 1]) fillEllipse(ctx, px + k * L * 0.5, py + L * 0.12, L * 0.55, L * 0.17, color, k * -0.5);
  }
  ctx.restore();
}

export function volcano(ctx: Ctx, x: number, base: number, w: number, h: number, color: string, smoke = "#FFFFFF"): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, base);
  ctx.lineTo(x - w * 0.12, base - h);
  ctx.quadraticCurveTo(x, base - h * 1.04, x + w * 0.12, base - h);
  ctx.lineTo(x + w / 2, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#E58C63";
  ctx.beginPath();
  ctx.moveTo(x - w * 0.12, base - h);
  ctx.quadraticCurveTo(x - w * 0.06, base - h * 0.82, x - w * 0.02, base - h * 0.88);
  ctx.quadraticCurveTo(x + w * 0.04, base - h * 0.72, x + w * 0.07, base - h * 0.86);
  ctx.lineTo(x + w * 0.12, base - h);
  ctx.closePath();
  ctx.fill();
  cloud(ctx, x + w * 0.02, base - h * 1.12, w * 0.09, smoke);
  cloud(ctx, x + w * 0.12, base - h * 1.38, w * 0.065, smoke);
}

export function footprint(ctx: Ctx, x: number, y: number, s: number, color: string, rot = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  fillEllipse(ctx, 0, 0, s * 0.32, s * 0.38, color);
  for (const [dx, dy] of [
    [-0.3, -0.5],
    [0, -0.62],
    [0.3, -0.5],
  ] as Array<[number, number]>) {
    fillEllipse(ctx, dx * s, dy * s, s * 0.11, s * 0.17, color, dx);
  }
  ctx.restore();
}

export function egg(ctx: Ctx, x: number, y: number, s: number, color: string, spot: string): void {
  fillEllipse(ctx, x, y, s * 0.32, s * 0.42, color);
  for (const [dx, dy, r] of [
    [-0.1, -0.15, 0.06],
    [0.12, 0.02, 0.05],
    [-0.05, 0.18, 0.045],
  ] as Array<[number, number, number]>) {
    circle(ctx, x + dx * s, y + dy * s, r * s, spot);
  }
}
