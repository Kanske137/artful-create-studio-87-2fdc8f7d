// Fjäderdräkt i kod: verktygen som fåglarna i birds.ts målas med. Fågeln har en
// enda kontur (huvud och kropp i ett), och färgfälten läggs bakifrån och fram
// med korta fjäderstreck i kanten, så att fälten går in i varandra som på en
// riktig fågel. Vingen byggs av fjädrar i rader: handpennor, armpennor,
// tertialer och täckare.
//
// Allt ritas i fågelns egna koordinater (1 = kroppens längd utan stjärt, fötterna
// i origo, näbben åt vänster, y nedåt) och skalas till pixlar i Pen.
import { rng, mix, rgba, shade, tint } from "@/lib/kids/colors";
import { grainPattern } from "./grain";
import { V, ink, type P, type Style } from "./flowers";

export type Pt = readonly [number, number];

const add = (a: P, b: P): P => V(a.x + b.x, a.y + b.y);
const sub = (a: P, b: P): P => V(a.x - b.x, a.y - b.y);
const mul = (a: P, k: number): P => V(a.x * k, a.y * k);
const len = (a: P): number => Math.hypot(a.x, a.y);
const unit = (a: P): P => {
  const l = len(a) || 1;
  return V(a.x / l, a.y / l);
};
const perp = (a: P): P => V(-a.y, a.x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const mixP = (a: P, b: P, t: number): P => V(lerp(a.x, b.x, t), lerp(a.y, b.y, t));

/** Mjuk kurva genom punkterna (Catmull-Rom). */
export function curve(pts: readonly P[], closed = false, n = 8): P[] {
  const q = closed ? [pts[pts.length - 1]!, ...pts, pts[0]!, pts[1]!] : [pts[0]!, ...pts, pts[pts.length - 1]!];
  const out: P[] = [];
  for (let i = 1; i < q.length - 2; i++) {
    const [a, b, c, d] = [q[i - 1]!, q[i]!, q[i + 1]!, q[i + 2]!];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (p: number, r: number, s: number, u: number) => 0.5 * (2 * r + (-p + s) * t + (2 * p - 5 * r + 4 * s - u) * t2 + (-p + 3 * r - 3 * s + u) * t3);
      out.push(V(f(a.x, b.x, c.x, d.x), f(a.y, b.y, c.y, d.y)));
    }
  }
  if (!closed) out.push(pts[pts.length - 1]!);
  return out;
}

export function inside(p: P, poly: readonly P[]): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

function bounds(poly: readonly P[]): [number, number, number, number] {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of poly) {
    x0 = Math.min(x0, p.x);
    y0 = Math.min(y0, p.y);
    x1 = Math.max(x1, p.x);
    y1 = Math.max(y1, p.y);
  }
  return [x0, y0, x1, y1];
}

function area(poly: readonly P[]): number {
  let a = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) a += poly[j]!.x * poly[i]!.y - poly[i]!.x * poly[j]!.y;
  return Math.abs(a / 2);
}

/** n punkter i ytan, jämnt fördelade utan att ligga för nära varandra. */
export function scatter(poly: readonly P[], n: number, seed: number): P[] {
  const r = rng(seed);
  const [x0, y0, x1, y1] = bounds(poly);
  const gap = Math.sqrt(area(poly) / Math.max(1, n)) * 0.72;
  const out: P[] = [];
  for (let i = 0; i < n * 40 && out.length < n; i++) {
    const p = V(lerp(x0, x1, r()), lerp(y0, y1, r()));
    if (inside(p, poly) && out.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > gap)) out.push(p);
  }
  return out;
}

/** Hur mörk en färg är (0 = vit, 1 = svart): styr hur tätt linjeteckningen skrafferas. */
export function darkness(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 1 - (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

export interface FieldOpts {
  /** Fjäderstreckens längd i kanten (och i ytan). */
  len?: number;
  /** Täckning (1 = helt täckande). */
  alpha?: number;
  /** Hur mycket ljusare och mörkare streck som läggs i ytan (0 = slät). */
  texture?: number;
  /** Bara streck, ingen heltäckande botten (mjuka övergångar). */
  soft?: boolean;
  /** Streckens bredd. */
  w?: number;
}

/** Ritar en fågel: håller reda på skala, spegling, färgläge och fjädrarnas riktning. */
export class Pen {
  readonly line: boolean;
  /** Konturen: överkanten och underkanten från näbben till stjärten. */
  protected flowPts: Array<{ p: P; d: P }> = [];
  body: P[] = [];

  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly st: Style,
    readonly ox: number,
    readonly oy: number,
    readonly S: number,
    readonly s: 1 | -1,
    readonly seed: number,
  ) {
    this.line = st.mode === "line";
  }

  col(c: string): string {
    return this.st.mode === "vintage" ? mix(mix(c, "#A89070", 0.3), "#F2E6CC", 0.06) : c;
  }

  /** Fågelns koordinater → pixlar. */
  T(p: P): P {
    return V(this.ox + p.x * this.S * this.s, this.oy + p.y * this.S);
  }

  path(pts: readonly P[], closed = true): void {
    const { ctx } = this;
    ctx.beginPath();
    pts.forEach((p, i) => {
      const q = this.T(p);
      if (i) ctx.lineTo(q.x, q.y);
      else ctx.moveTo(q.x, q.y);
    });
    if (closed) ctx.closePath();
  }

  /** Konturen (näbb → stjärt, över- och undersida) som fjädrarna följer. */
  setBody(top: P[], bottom: P[]): void {
    this.body = [...top, ...[...bottom].reverse()];
    this.flowPts = [];
    for (const side of [top, bottom]) {
      for (let i = 0; i < side.length; i += 2) {
        const a = side[Math.max(0, i - 1)]!;
        const b = side[Math.min(side.length - 1, i + 1)]!;
        // Tofsens baksida går framåt: den styr inte fjädrarna.
        const d = unit(sub(b, a));
        if (d.x > -0.35) this.flowPts.push({ p: side[i]!, d });
      }
    }
  }

  /** Fjädrarnas riktning i en punkt: bakåt, längs närmaste konturer. */
  flow(p: P): P {
    let x = 0;
    let y = 0;
    for (const f of this.flowPts) {
      const dx = p.x - f.p.x;
      const dy = p.y - f.p.y;
      const w = 1 / (dx * dx + dy * dy + 0.004);
      x += f.d.x * w;
      y += f.d.y * w;
    }
    return unit(V(x, y));
  }

  clipBody<R>(fn: () => R): R {
    this.ctx.save();
    this.path(this.body);
    this.ctx.clip();
    const r = fn();
    this.ctx.restore();
    return r;
  }

  clip<R>(poly: readonly P[], fn: () => R): R {
    this.ctx.save();
    this.path(poly);
    this.ctx.clip();
    const r = fn();
    this.ctx.restore();
    return r;
  }

  fill(poly: readonly P[], color: string, alpha = 1): void {
    if (this.line) return;
    this.path(poly);
    this.ctx.fillStyle = rgba(this.col(color), alpha);
    this.ctx.fill();
  }

  /** Papperets färg: täcker kvisten och det som ligger bakom. */
  knock(poly: readonly P[]): void {
    this.path(poly);
    this.ctx.fillStyle = this.st.paper;
    this.ctx.fill();
  }

  /** Ett avsmalnande fjäderstreck från a i riktningen d. */
  barb(a: P, d: P, l: number, w: number, color: string, alpha: number, bend = 0): void {
    const n = perp(d);
    const tip = add(a, add(mul(d, l), mul(n, bend * l)));
    const mid = add(a, add(mul(d, l * 0.5), mul(n, bend * l * 0.25)));
    const { ctx } = this;
    const q = (p: P) => this.T(p);
    const [a1, m1, t, m2, a2] = [q(add(a, mul(n, w * 0.6))), q(add(mid, mul(n, w))), q(tip), q(add(mid, mul(n, -w))), q(add(a, mul(n, -w * 0.6)))];
    ctx.beginPath();
    ctx.moveTo(a1.x, a1.y);
    ctx.quadraticCurveTo(m1.x, m1.y, t.x, t.y);
    ctx.quadraticCurveTo(m2.x, m2.y, a2.x, a2.y);
    ctx.closePath();
    ctx.fillStyle = rgba(color, alpha);
    ctx.fill();
  }

  /**
   * Ett färgfält i fjäderdräkten. Fältet får fjäderkant bakåt, över fältet
   * bakom, och ljusare och mörkare streck i ytan. I linjeteckning blir mörka
   * fält skrafferade.
   */
  field(poly: readonly P[], color: string, seed: number, o: FieldOpts = {}): void {
    const l = o.len ?? 0.05;
    const w = o.w ?? 0.0075;
    const alpha = o.alpha ?? 1;
    const r = rng(this.seed * 131 + seed * 17 + 5);
    if (this.line) {
      this.engrave(poly, darkness(color), alpha, seed, l, w, !!o.soft);
      return;
    }
    const c = this.col(color);
    if (o.soft) {
      // Tonar ut mot kanten: samma form i krympande lager, och tunna streck ovanpå.
      const m = mul(poly.reduce(add, V(0, 0)), 1 / poly.length);
      const layers = 7;
      for (let k = 0; k < layers; k++) {
        const f = 1.12 - (k / layers) * 0.86;
        this.path(poly.map((p) => add(m, mul(sub(p, m), f))));
        this.ctx.fillStyle = rgba(c, 1 - (1 - Math.min(0.97, alpha)) ** (1 / (layers * 0.62)));
        this.ctx.fill();
      }
      this.speckle(poly, color, seed + 1, l, o.texture ?? 0.5, 0.34 * alpha, w * 0.8, 1.1);
      return;
    }
    this.path(poly);
    this.ctx.fillStyle = rgba(c, alpha);
    this.ctx.fill();
    // Kanten: streck som börjar i fältet och slutar utanför.
    const n = poly.length;
    let carry = 0;
    for (let i = 0; i < n; i++) {
      const a = poly[i]!;
      const b = poly[(i + 1) % n]!;
      const L = len(sub(b, a));
      carry += L;
      const step = w * 1.15;
      while (carry > step) {
        carry -= step;
        const p = mixP(b, a, Math.min(1, carry / (L || 1)));
        const d = this.flow(p);
        const k = 0.65 + r() * 0.7;
        const start = add(p, mul(d, -l * 0.55 * k));
        if (!inside(start, poly)) continue;
        this.barb(start, d, l * k, w * (0.8 + r() * 0.6), shade(tint(c, r() * 0.06), r() * 0.05), alpha * (0.75 + r() * 0.25), (r() - 0.5) * 0.24);
      }
    }
    const tex = o.texture ?? 0.5;
    if (tex > 0) this.speckle(poly, color, seed + 1, l, tex, 0.5, w);
  }

  /** Streck i ytan i samma färg, lite ljusare och mörkare. */
  speckle(poly: readonly P[], color: string, seed: number, l: number, tex: number, alpha: number, w = 0.0075, density = 1): void {
    if (this.line) return;
    const r = rng(this.seed * 71 + seed * 29 + 3);
    const [x0, y0, x1, y1] = bounds(poly);
    const n = Math.min(900, Math.round((area(poly) / (l * w)) * 0.62 * density));
    const c = this.col(color);
    const dark = shade(c, 0.24);
    const light = tint(c, lerp(0.3, 0.13, darkness(color)));
    const tries = Math.round((n * (x1 - x0) * (y1 - y0)) / (area(poly) || 1));
    for (let i = 0; i < Math.min(tries, 6000); i++) {
      const p = V(lerp(x0, x1, r()), lerp(y0, y1, r()));
      const [a, b, e, g] = [r(), r(), r(), r()];
      if (!inside(p, poly)) continue;
      const d = this.flow(p);
      const cc = a < 0.4 ? mix(c, dark, tex * b) : a < 0.75 ? mix(c, light, tex * b) : c;
      this.barb(p, d, l * (0.6 + e * 0.7), w * (0.7 + g * 0.7), cc, alpha * (0.5 + b * 0.5), (e - 0.5) * 0.2);
    }
  }

  /** Tuschens färg (linjeteckningens egen färg, t.ex. guld eller grafit). */
  get inkColor(): string {
    return this.st.lineColor ?? this.st.ink;
  }

  /** Fält i linjeteckning: svarta fält fylls med tusch och får fjäderkant och
   *  några ljusa streck, mellantoner skrafferas och ljusa fält lämnas vita. */
  engrave(poly: readonly P[], dark: number, alpha: number, seed: number, l: number, w: number, soft: boolean): void {
    if (dark < 0.72 || soft || alpha < 0.8) {
      if (!soft && alpha >= 0.8 && dark < 0.3) this.knock(poly);
      this.hatch(poly, dark * alpha, seed, l);
      return;
    }
    const r = rng(this.seed * 41 + seed * 23 + 7);
    this.path(poly);
    this.ctx.fillStyle = this.inkColor;
    this.ctx.fill();
    const n = poly.length;
    let carry = 0;
    for (let i = 0; i < n; i++) {
      const a = poly[i]!;
      const b = poly[(i + 1) % n]!;
      const L = len(sub(b, a));
      carry += L;
      while (carry > w * 1.5) {
        carry -= w * 1.5;
        const p = mixP(b, a, Math.min(1, carry / (L || 1)));
        const d = this.flow(p);
        const k = 0.6 + r() * 0.8;
        const start = add(p, mul(d, -l * 0.5 * k));
        if (inside(start, poly)) this.barb(start, d, l * k, w * 0.75, this.inkColor, 1, (r() - 0.5) * 0.24);
      }
    }
    // Ljusa streck där dagern faller.
    for (const p of scatter(poly, Math.round((area(poly) / (l * w)) * 0.045), this.seed * 61 + seed)) this.barb(p, this.flow(p), l * (0.5 + r() * 0.5), w * 0.3, this.st.paper, 0.85);
  }

  /** Skraffering: tätare ju mörkare fältet är. */
  hatch(poly: readonly P[], dark: number, seed: number, l: number): void {
    if (dark < 0.3) return;
    const r = rng(this.seed * 53 + seed * 31 + 9);
    const [x0, y0, x1, y1] = bounds(poly);
    const k = Math.min(1, (dark - 0.24) / 0.5);
    const spacing = lerp(0.03, 0.0105, k);
    const n = Math.round(((x1 - x0) * (y1 - y0)) / (spacing * Math.max(0.045, l)));
    const { ctx, st } = this;
    ctx.save();
    ctx.strokeStyle = this.inkColor;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(0.35, lerp(0.4, 0.6, k) * st.inkW * st.scale);
    for (let i = 0; i < Math.min(n, 2600); i++) {
      const p = V(lerp(x0, x1, r()), lerp(y0, y1, r()));
      const e = r();
      if (!inside(p, poly)) continue;
      const d = this.flow(p);
      const q = add(p, mul(d, Math.max(0.03, l) * (0.55 + e * 0.6)));
      const [a, b] = [this.T(p), this.T(q)];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Skugga eller dager: mjuk toning över en yta (gångrar in färgen). */
  glow(at: P, radius: number, color: string, alpha: number, mode: "multiply" | "source-over" = "multiply", squash = 1, angle = 0): void {
    if (this.line) return;
    const { ctx } = this;
    const c = this.T(at);
    const R = radius * this.S;
    ctx.save();
    ctx.globalCompositeOperation = mode;
    ctx.translate(c.x, c.y);
    ctx.rotate(angle * this.s);
    ctx.scale(1, squash);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(0.55, rgba(color, alpha * 0.55));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-R, -R, R * 2, R * 2);
    ctx.restore();
  }

  /** Mjukt mörkt band längs en linje (skuggan under vingen och buken). */
  shadeAlong(pts: readonly P[], width: number, color: string, alpha: number): void {
    if (this.line) return;
    const { ctx } = this;
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const n = 10;
    for (let k = 0; k < n; k++) {
      this.path(pts, false);
      ctx.strokeStyle = rgba(color, alpha / n);
      ctx.lineWidth = width * this.S * (1 - k / (n + 0.6));
      ctx.stroke();
    }
    ctx.restore();
  }

  grain(poly: readonly P[], alpha = 0.2): void {
    if (this.line) return;
    const { ctx } = this;
    const [x0, y0, x1, y1] = bounds(poly.map((p) => this.T(p)));
    ctx.save();
    this.path(poly);
    ctx.clip();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = alpha;
    ctx.fillStyle = grainPattern(ctx, 13, this.st.scale);
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.restore();
  }

  ink(pts: readonly P[], seed: number, w = 0.85, o: { closed?: boolean; alpha?: number; color?: string } = {}): void {
    ink(this.ctx, pts.map((p) => this.T(p)), this.st, this.seed + seed, { w, wobble: 0.3, ...o });
  }

  /** En rund prick (öga, vaxdroppar). */
  dot(at: P, radius: number, color: string, alpha = 1): void {
    const c = this.T(at);
    this.ctx.beginPath();
    this.ctx.arc(c.x, c.y, Math.max(0.3, radius * this.S), 0, Math.PI * 2);
    this.ctx.fillStyle = rgba(color, alpha);
    this.ctx.fill();
  }
}

// ------------------------------------------------------------ fjädrar

/** En pennas form från foten a till spetsen b: smal fot, bredast nära den runda spetsen. */
export function quill(a: P, b: P, w: number, bend = 0, tipRound = 1): P[] {
  const d = unit(sub(b, a));
  const n = perp(d);
  const L = len(sub(b, a));
  const at = (t: number, side: number, k: number): P => {
    const c = add(a, add(mul(d, L * t), mul(n, bend * L * Math.sin(t * Math.PI))));
    return add(c, mul(n, side * w * k * 0.5));
  };
  const prof: Array<[number, number]> = [
    [0, 0.55],
    [0.25, 0.85],
    [0.6, 1],
    [0.82, 0.96],
    [0.93, 0.66 * tipRound + 0.14],
  ];
  const up = prof.map(([t, k]) => at(t, -1, k));
  const lo = prof.map(([t, k]) => at(t, 1, k)).reverse();
  return curve([...up, at(1, 0, 0), ...lo], true, 5);
}

export { add, sub, mul, unit, perp, len, mixP };
