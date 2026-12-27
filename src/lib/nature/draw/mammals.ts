// Räv, rådjur, älg, hare och ekorre i profil och kattugglan framifrån, målade med samma penna som fåglarna
// (plumage.ts): en enda kontur för huvud, kropp och de närmre benen, färgfält
// med pälskant och ljusa och mörka hår i ytan.
//
// Djuren är uppmätta i centimeter efter verkliga proportioner, med nosen i
// x = 0 åt vänster och marken i y = 0. Enheten är längden från nos till bak.
import { mix, rng } from "@/lib/kids/colors";
import { V, type P, type Style } from "./flowers";
import { Pen, add, curve, darkness, len, lerp, mixP, mul, perp, sub, unit, type Pt } from "./plumage";

const DARK = "#231B17";
const SHADE = "#6E5140";
const LIGHT = "#FFF6E6";

export interface AnimalOpts {
  x: number;
  y: number;
  /** Längden från nos till bak i px; höjden för ekorren och ugglan. */
  size: number;
  st: Style;
  seed?: number;
  flip?: boolean;
}

interface Outline {
  /** Från nosen över ryggen till bakdelen. */
  top: Pt[];
  /** Närmre bakbenet: ner längs baksidan, upp längs framsidan. */
  hind: Pt[];
  /** Från flanken fram till armbågen. */
  belly: Pt[];
  /** Närmre frambenet: ner längs baksidan, upp längs framsidan. */
  front: Pt[];
  /** Från bringan upp längs halsen till hakan. */
  chest: Pt[];
}

/** Pennan i djurets mått: cm in, hår som ligger bakåt på kroppen och nedåt på benen. */
class Coat extends Pen {
  constructor(ctx: CanvasRenderingContext2D, o: AnimalOpts, private length: number, private mid: number, private legs: [number, number]) {
    super(ctx, o.st, o.x, o.y, o.size, o.flip ? -1 : 1, o.seed ?? 1);
  }

  at(x: number, y: number): P {
    return V((x - this.mid) / this.length, y / this.length);
  }

  k(cm: number): number {
    return cm / this.length;
  }

  /** Mjuk kurva genom punkter i cm. */
  soft(pts: readonly Pt[], closed = true, n = 7): P[] {
    return curve(pts.map(([x, y]) => this.at(x, y)), closed, n);
  }

  /** Raka sidor (grova fält som klipps av kroppen). */
  box(x0: number, y0: number, x1: number, y1: number): P[] {
    return [this.at(x0, y0), this.at(x1, y0), this.at(x1, y1), this.at(x0, y1)];
  }

  /** Medan fn ritar följer håren linjen (svansen), inte kroppen. */
  along(lead: readonly P[], fn: () => void): void {
    this.lead = lead;
    fn();
    this.lead = null;
  }
  private lead: readonly P[] | null = null;

  override flow(p: P): P {
    if (this.lead) {
      let [best, at] = [Infinity, 0];
      this.lead.forEach((q, i) => {
        const d = len(sub(q, p));
        if (d < best) [best, at] = [d, i];
      });
      return unit(sub(this.lead[Math.min(this.lead.length - 1, at + 1)]!, this.lead[Math.max(0, at - 1)]!));
    }
    const d = super.flow(p);
    const [y0, y1] = this.legs;
    const t = Math.max(0, Math.min(1, (p.y * this.length - y0) / (y1 - y0)));
    return t === 0 ? d : unit(mixP(d, V(0.05, 1), t));
  }

  silhouette(o: Outline): P[] {
    const bottom = [...[...o.chest].reverse(), ...[...o.belly].reverse(), o.hind[0]!];
    this.setBody(this.soft(o.top, false), this.soft(bottom, false));
    return this.soft([...o.top, ...o.hind, ...o.belly, ...o.front, ...o.chest]);
  }

  /** Pälsens grundfärg med ljusa och mörka hår. I linjeteckning: skraffering. */
  fur(poly: readonly P[], color: string, seed: number, cm: number, o: { w?: number; tex?: number; density?: number } = {}): void {
    if (this.line) {
      this.knock(poly);
      this.clip(poly, () => this.hatch(poly, darkness(color) * 0.5, seed, this.k(cm)));
      return;
    }
    this.fill(poly, color);
    this.clip(poly, () => this.speckle(poly, color, seed, this.k(cm), o.tex ?? 0.8, 0.5, this.k(o.w ?? cm * 0.11), o.density ?? 1));
  }

  /** Hår som tonar in en färg nedåt (strumpor och hovar): tomt vid y0, fullt vid y1. */
  dip(poly: readonly P[], x0: number, x1: number, y0: number, y1: number, color: string, seed: number, alpha = 1): void {
    const c = this.line ? this.inkColor : this.col(color);
    const r = rng(this.seed * 37 + seed);
    this.clip(poly, () => {
      if (this.line) {
        if (darkness(color) < 0.6) return;
        this.path(this.box(x0, y1, x1, 6));
        this.ctx.fillStyle = c;
        this.ctx.fill();
      } else this.fill(this.box(x0, y1, x1, 6), color, alpha);
      const n = Math.round(((x1 - x0) / 0.5) * 9);
      for (let i = 0; i < n; i++) {
        const t = r();
        const y = lerp(y0, y1, t);
        if (r() > t * 1.25 + 0.12) continue;
        this.barb(this.at(lerp(x0, x1, r()), y), V(0.03, 1), this.k((y1 - y0) * (0.35 + r() * 0.5)), this.k(0.22 + r() * 0.16), c, alpha * (0.45 + t * 0.55));
      }
    });
  }

  /** Hårtofsar längs en kant, utåt och bakåt (bringa, buk, svans). */
  fringe(edge: readonly P[], color: string, seed: number, cm: number, out = 0.5, density = 1): void {
    const r = rng(this.seed * 19 + seed);
    const c = this.line ? this.inkColor : this.col(color);
    const step = this.k(cm * 0.2) / density;
    let carry = 0;
    for (let i = 0; i < edge.length - 1; i++) {
      const a = edge[i]!;
      const b = edge[i + 1]!;
      const L = len(sub(b, a));
      carry += L;
      while (carry > step) {
        carry -= step;
        const p = mixP(b, a, Math.min(1, carry / (L || 1)));
        const t = unit(sub(b, a));
        const n = perp(t);
        const d = unit(add(mul(this.flow(p), 1), mul(n, out)));
        const s = this.k(cm) * (0.6 + r() * 0.8);
        const w = this.k(cm) * (this.line ? 0.035 : 0.075);
        this.barb(add(p, mul(d, -s * 0.5)), d, s, w * (0.7 + r() * 0.6), this.line ? c : mix(c, r() < 0.5 ? LIGHT : DARK, r() * 0.18), 0.9, (r() - 0.5) * 0.3);
      }
    }
  }

  /** Hår i en färg som går in över nästa: börjar längs linjen a–b och följer pälsen. */
  comb(a: Pt, b: Pt, color: string, seed: number, cm: number, n: number): void {
    if (this.line) return;
    const r = rng(this.seed * 43 + seed);
    const c = this.col(color);
    for (let i = 0; i < n; i++) {
      const t = (i + r()) / n;
      const p = this.at(lerp(a[0], b[0], t), lerp(a[1], b[1], t));
      const d = this.flow(p);
      this.barb(add(p, mul(d, -this.k(cm * 0.5))), d, this.k(cm * (0.7 + r() * 0.9)), this.k(cm * 0.09), mix(c, r() < 0.5 ? LIGHT : DARK, r() * 0.16), 0.95, (r() - 0.5) * 0.24);
    }
  }

  /** Veck och muskler: en mjuk skugga med en tunn linje. */
  fold(pts: Pt[], cm: number, seed: number, alpha = 0.32, lineAlpha = 0.35): void {
    const c = this.soft(pts, false);
    this.shadeAlong(c, this.k(cm * 1.5), SHADE, alpha * 0.58);
    this.ink(c, seed, 0.5, { alpha: this.line ? lineAlpha * 1.6 : lineAlpha * 0.7 });
  }

  /** Rundad kropp: skugga under buken och dager längs ryggen. */
  volume(poly: readonly P[], shade: Array<[number, number, number, number]>, light: Array<[number, number, number, number]>): void {
    this.clip(poly, () => {
      for (const [x, y, r, a] of shade) this.glow(this.at(x, y), this.k(r), SHADE, a, "multiply", 0.6);
      for (const [x, y, r, a] of light) this.glow(this.at(x, y), this.k(r), LIGHT, a, "source-over", 0.45);
    });
  }

  /** Mandelformat öga med iris, pupill, dager och mörk kant. */
  eye(x: number, y: number, cm: number, iris: string, tilt = -0.25): void {
    const c = this.at(x, y);
    const rx = this.k(cm);
    const ry = rx * 0.8;
    const ring = (kx: number, ky: number): P[] =>
      Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2;
        const [u, v] = [Math.cos(a) * kx, Math.sin(a) * ky];
        return V(c.x + u * Math.cos(tilt) - v * Math.sin(tilt), c.y + u * Math.sin(tilt) + v * Math.cos(tilt));
      });
    const put = (pts: P[], color: string) => {
      this.path(pts);
      this.ctx.fillStyle = color;
      this.ctx.fill();
    };
    const dark = this.line ? this.inkColor : "#15100E";
    put(ring(rx * 1.28, ry * 1.25), dark);
    if (!this.line) put(ring(rx, ry), this.col(iris));
    else put(ring(rx * 0.98, ry * 0.95), this.st.paper);
    put(ring(rx * 0.6, ry * 0.72), dark);
    this.dot(V(c.x - rx * 0.3, c.y - ry * 0.36), rx * 0.26, "#FFFFFF", 0.95);
  }

  /** Mörk fläck som alltid är fylld (nos, hovkant). */
  spot(pts: Pt[], color: string, seed: number): P[] {
    const s = this.soft(pts);
    this.path(s);
    this.ctx.fillStyle = this.line ? this.inkColor : this.col(color);
    this.ctx.fill();
    this.ink(s, seed, 0.5, { closed: true, alpha: 0.7 });
    return s;
  }
}

const moved = (pts: readonly Pt[], dx: number, dy = 0): Pt[] => pts.map(([x, y]) => [x + dx, y + dy] as const);
/** Ett bortre ben: samma form som det närmre, förskjutet och stängt uppe i kroppen. */
const far = (leg: readonly Pt[], dx: number, up: number): Pt[] => [[leg[0]![0] + dx, up], ...moved(leg, dx), [leg[leg.length - 1]![0] + dx, up]];

// ------------------------------------------------------------ rödräv

/** Rödräv med svarta strumpor, vit bringa och yvig svans med vit spets. */
export function drawFox(ctx: CanvasRenderingContext2D, o: AnimalOpts): void {
  const p = new Coat(ctx, o, 67, 36, [-25, -15]);
  const RED = "#C8642C", BACK = "#9C4A22", PALE = "#E2A06A", WHITE = "#F5EFE4", BLACK = "#2A211D";
  const form: Outline = {
    top: [[0.2, -43.2], [0.7, -44.8], [2.4, -45.4], [5.4, -46.6], [7.8, -48.2], [9.6, -50.6], [11.6, -52.2], [14.8, -52.8], [18.6, -51.2], [22, -48.6], [26, -45.8], [30, -43.8], [34, -42.5], [40, -41.4], [46, -41.1], [52, -41.4], [57, -41.3], [61.5, -40], [65, -37.4], [66.7, -34]],
    hind: [[66.6, -30], [65.8, -26], [65.6, -22.4], [66.8, -19], [68.4, -16.2], [68, -13.8], [66.5, -11], [65.8, -7], [65.6, -3.6], [65.7, -1.3], [65, 0], [60.6, 0], [59.8, -1], [60.6, -2.6], [62.3, -4.2], [62.9, -7.4], [63.2, -11.4], [62.9, -14.8], [61, -17.8], [58.4, -20.4], [56.4, -23]],
    belly: [[54.2, -25.4], [50, -25.8], [44, -24.8], [38, -23.8], [33.8, -23.4]],
    front: [[31.4, -21.6], [30.5, -18.4], [30.1, -13], [29.8, -9], [29.4, -5], [29.3, -2], [28.8, -0.3], [28, 0], [24, 0], [23.2, -1], [23.9, -2.6], [25.7, -4.2], [26.2, -8], [26.3, -13], [25.7, -18.5], [24.4, -23]],
    chest: [[22, -27.4], [19.4, -32], [17.2, -36], [15, -39.2], [12.4, -41.2], [9, -41.8], [5.2, -42], [2.2, -42.2], [0.6, -42.5]],
  };
  const body = p.silhouette(form);

  // Svansen: ett band som är bredast i mitten, med vit spets.
  const spine = p.soft([[63, -36.5], [68, -33.6], [75, -27.6], [83, -21.4], [91, -16.6], [99, -14.4], [104, -14.6]], false, 9);
  const wide = (t: number) => p.k(5.5 + 9.5 * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.04)) ** 0.8) * (t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) : 1);
  const up: P[] = [], lo: P[] = [];
  spine.forEach((c, i) => {
    const d = unit(sub(spine[Math.min(spine.length - 1, i + 1)]!, spine[Math.max(0, i - 1)]!));
    const w = wide(i / (spine.length - 1)) / 2;
    up.push(add(c, mul(perp(d), -w)));
    lo.push(add(c, mul(perp(d), w)));
  });
  const tail = [...up, ...[...lo].reverse()];
  p.along(spine, () => {
    p.fur(tail, RED, 1, 4.6, { w: 0.36, tex: 0.95, density: 1.3 });
    p.clip(tail, () => {
      p.field([...up.slice(3, 46), ...spine.slice(3, 46).reverse()], BACK, 2, { soft: true, alpha: 0.4, len: p.k(4), w: p.k(0.34) });
      p.glow(p.at(84, -14), p.k(14), SHADE, 0.4, "multiply", 0.5, 0.6);
      const cut = Math.round(spine.length * 0.75);
      p.field([...up.slice(cut), ...lo.slice(cut).reverse()], WHITE, 3, { len: p.k(3), w: p.k(0.36), texture: 0.35 });
      const cm = (q: P): Pt => [q.x * 67 + 36, q.y * 67];
      p.comb(cm(up[cut]!), cm(lo[cut]!), mix(RED, BACK, 0.35), 4, 5.4, 70);
      p.glow(p.at(97, -9), p.k(9), SHADE, 0.22, "multiply", 0.5);
    });
    p.fringe(up.slice(4, -9), BACK, 5, 3.6, -0.22, 1.5);
    p.fringe(lo.slice(4, -9), RED, 7, 3.6, 0.22, 1.5);
  });
  p.ink(tail, 6, 0.7, { closed: true, alpha: 0.75 });

  // Bortre benen och bortre örat.
  const dim = mix(RED, "#3A221A", 0.34);
  const farFront: Pt[] = [[30, -28], [28, -22], [26.4, -17], [25.2, -12], [24.6, -8], [24.2, -5], [24.1, -2], [23.6, -0.3], [22.8, 0], [18.8, 0], [18, -1], [18.7, -2.6], [20.5, -4.2], [21, -8], [21.4, -12.5], [22, -18], [23.6, -25]];
  for (const [i, leg] of [farFront, far(form.hind, -7.4, -30)].entries()) {
    const l = p.soft(leg);
    p.fur(l, dim, 10 + i, 2.4);
    p.dip(l, i ? 48 : 12, i ? 66 : 28, i ? -17 : -21, i ? -10 : -13, BLACK, 12 + i);
    p.ink(l, 14 + i, 0.7, { closed: true });
  }
  const earBack = p.soft([[10.4, -51], [11.2, -57.6], [12.8, -62.2], [15, -58.6], [16, -52.6]], true, 5);
  p.fur(earBack, mix(BLACK, RED, 0.25), 16, 1.6);
  p.ink(earBack, 17, 0.75, { closed: true });

  // Kroppen.
  p.fur(body, RED, 20, 2.6, { w: 0.3 });
  p.clip(body, () => {
    p.field(p.soft([[14, -55], [22, -51], [32, -45], [46, -43], [62, -42], [67, -36], [58, -37], [46, -37.4], [34, -38], [24, -43], [16, -48]]), BACK, 21, { soft: true, alpha: 0.6, len: p.k(3), w: p.k(0.3) });
    p.field(p.soft([[33, -23], [44, -23.6], [55, -24.4], [56, -27.6], [45, -28.6], [35, -28]]), PALE, 22, { soft: true, alpha: 0.55, len: p.k(2.6), w: p.k(0.3) });
  });
  p.volume(body, [[44, -23, 15, 0.4], [27, -24, 6, 0.35], [59, -21, 6, 0.3], [20, -34, 6, 0.12]], [[44, -40, 20, 0.15], [61, -34, 9, 0.12], [27, -37, 9, 0.1]]);
  p.clip(body, () => {
    // Vita kinder, strupe och bringa.
    p.field(p.soft([[-0.5, -43.6], [4, -44], [8, -44.6], [11.4, -45.6], [14, -45], [16, -42], [19.4, -36.4], [22.4, -31], [24, -26], [22, -24], [17, -33], [13, -38.6], [8, -40.6], [0, -41.4]]), WHITE, 24, { len: p.k(2.2), w: p.k(0.26), texture: 0.4 });
  });
  p.dip(body, 21, 33, -21, -12.5, BLACK, 26);
  p.dip(body, 58, 70, -16.5, -9, BLACK, 27);
  p.fold([[31.5, -40], [33.6, -34], [32.4, -27.6], [31.2, -22.6]], 2.6, 30, 0.3, 0.28);
  p.fold([[61, -37.5], [55.6, -33], [54.8, -27.6], [57.2, -22]], 3, 31, 0.32, 0.3);
  p.fringe(p.soft([[14.6, -39.6], [17.2, -36], [19.4, -32], [22, -27.4], [24.2, -23.4]], false), WHITE, 32, 2.8, 0.3, 1.3);
  p.fringe(p.soft([[54, -25.4], [46, -25], [38, -23.8], [33, -23]], false), PALE, 33, 2.2, 0.28, 1.1);
  p.ink(body, 34, 0.85, { closed: true });

  // Kindens krage, nos, mun, öga och närmre örat.
  p.fringe(p.soft([[13.8, -50], [15.6, -46.6], [15, -42.8], [13.4, -40.6]], false), RED, 40, 2.4, -0.4, 0.9);
  const ear = p.soft([[12.4, -51.6], [14, -58], [16.6, -63.4], [19, -58.6], [19.8, -51]], true, 5);
  p.fur(ear, RED, 41, 1.8);
  p.clip(ear, () => {
    p.field(p.soft([[13.8, -51.6], [15.2, -57.4], [16.8, -60.4], [17.6, -56.6], [17.4, -51.4]]), "#EFDFC8", 42, { len: p.k(1.8), w: p.k(0.24), texture: 0.5 });
    p.field(p.soft([[14.4, -60.6], [16.6, -64.4], [19.6, -59], [20.6, -51.6], [18.8, -51.4], [17.8, -57.4], [16.6, -61]]), BLACK, 43, { len: p.k(1.4), w: p.k(0.22) });
  });
  p.ink(ear, 44, 0.8, { closed: true });
  p.clip(body, () => p.field(p.soft([[4.2, -45.2], [6.6, -46.6], [8.8, -48.4], [8.2, -47], [6, -45]]), BLACK, 45, { soft: true, alpha: 0.4, len: p.k(1), w: p.k(0.16) }));
  p.spot([[-0.5, -43.4], [0, -44.9], [1.5, -45.3], [2.2, -44.3], [1, -43]], BLACK, 46);
  p.ink(p.soft([[1, -42.9], [3.4, -42.7], [6.4, -43.2], [8.2, -43.2]], false), 47, 0.6, { alpha: 0.75 });
  p.eye(9.2, -48.4, 0.82, "#D29A34", -0.35);
  p.ink(p.soft([[8.2, -47.9], [6.8, -46.9]], false), 48, 0.8, { alpha: 0.8 });
  for (const [i, y] of [-43.6, -43.1, -42.7].entries()) p.ink(p.soft([[3.4, y], [1, y + 1.4 + i * 0.5], [-1.6 + i * 0.6, y + 2 + i]], false), 50 + i, 0.32, { alpha: 0.4 });
}

// ------------------------------------------------------------ rådjur

/** Rådjursbock med huvudet högt, korta horn och ljus bakspegel. */
export function drawRoeDeer(ctx: CanvasRenderingContext2D, o: AnimalOpts): void {
  const p = new Coat(ctx, o, 105, 56, [-50, -32]);
  const RED = "#B5683A", BACK = "#8C4A28", PALE = "#DDB48C", WHITE = "#F4ECDD", GREY = "#8C7765", HOOF = "#2A211D", HORN = "#8A7052";
  const form: Outline = {
    top: [[0.2, -101.2], [0.9, -103.2], [4, -104.8], [8.5, -107], [12.2, -109.7], [15, -112.2], [18, -113.4], [21.5, -112], [24, -108], [27, -102.5], [30.6, -96], [34.8, -89], [39.6, -82], [44.8, -76.4], [50, -72.8], [56, -71], [64, -70.6], [73, -71.2], [82, -72.6], [90, -73.4], [97, -72], [102, -67.8], [104.6, -61.4]],
    hind: [[104.6, -55], [102.6, -48.6], [100.7, -42.6], [101.6, -37], [104.4, -32.6], [103.9, -29.4], [102, -25.8], [100.8, -19], [100, -10.5], [100.3, -6.2], [101, -3], [100.4, 0], [95.7, 0], [96, -2.2], [97, -4.8], [97, -10], [97.4, -19], [97.5, -26.4], [96.7, -31.4], [94.2, -37], [90.4, -42.6], [86.2, -47.4]],
    belly: [[82.6, -50.4], [76, -49.4], [67, -46.2], [58, -43.8], [52.8, -43]],
    front: [[49.6, -40.2], [48.3, -35], [47.3, -28], [46.9, -22.4], [46.1, -19], [45.6, -11], [45.7, -6.2], [46.4, -3], [45.8, 0], [41.1, 0], [41.4, -2.2], [42.4, -4.8], [42.6, -10.5], [42.7, -18.6], [42.2, -22.8], [42.4, -28], [41.6, -35], [39.8, -42]],
    chest: [[36, -49], [32, -56], [28.8, -63.6], [26, -71.6], [23, -80.6], [20.4, -89], [18, -95.2], [15, -98], [10, -99], [5, -99.7], [1.5, -100]],
  };
  const body = p.silhouette(form);
  const hooves = (poly: P[], x: number) => p.dip(poly, x - 4, x + 5, -5.4, -3.6, HOOF, 5);

  // Bortre benen, örat och hornet.
  const dim = mix(RED, "#3A261C", 0.34);
  const farFront: Pt[] = [[48, -50], [45, -40], [42.6, -33], [41.2, -27], [40.6, -21.6], [39.8, -18], [39, -10.5], [39.1, -6.2], [39.8, -3], [39.2, 0], [34.5, 0], [34.8, -2.2], [35.8, -4.8], [36, -10.5], [36.3, -18.4], [36, -22.4], [36.6, -28], [37, -36], [37.6, -46]];
  for (const [i, leg] of [farFront, far(form.hind, -8.6, -54)].entries()) {
    const l = p.soft(leg);
    p.fur(l, dim, 10 + i, 3, { w: 0.3 });
    hooves(l, i ? 89.5 : 37);
    p.ink(l, 14 + i, 0.7, { closed: true });
  }
  const horn = (dx: number, dy: number, color: string, seed: number) => {
    const beam = (pts: Pt[], w0: number, w1: number): P[] => {
      const c = p.soft(moved(pts, dx, dy), false, 6);
      const l: P[] = [], r: P[] = [];
      c.forEach((q, i) => {
        const d = unit(sub(c[Math.min(c.length - 1, i + 1)]!, c[Math.max(0, i - 1)]!));
        const w = p.k(lerp(w0, w1, i / (c.length - 1)));
        l.push(add(q, mul(perp(d), -w)));
        r.push(add(q, mul(perp(d), w)));
      });
      return [...l, ...r.reverse()];
    };
    const parts = [beam([[17.6, -126.6], [14.6, -128.6], [12.6, -132.4]], 1.05, 0.14), beam([[18.4, -130.6], [20.6, -132.4], [22.6, -135.6]], 0.95, 0.14), beam([[17, -112.6], [16.4, -119], [17.4, -126], [18.6, -132], [18, -138]], 1.85, 0.18)];
    parts.forEach((q, i) => {
      if (p.line) p.knock(q);
      else p.fur(q, color, seed + i, 1.6, { w: 0.2 });
      p.ink(q, seed + 4 + i, 0.7, { closed: true });
    });
    const r = rng(seed);
    for (let i = 0; i < 16; i++) p.dot(p.at(16.6 + dx + (r() - 0.5) * 2, -113.4 + dy - r() * 8), p.k(0.26), p.line ? p.inkColor : "#5B4836", 0.8);
  };
  horn(2.6, 0.6, mix(HORN, "#3A2C20", 0.3), 20);
  const earBack = p.soft([[15.4, -112], [10.4, -117.6], [6.2, -123.4], [8.4, -124.6], [13.6, -121.4], [18.2, -114.4]], true, 6);
  p.fur(earBack, mix(RED, "#3A261C", 0.4), 27, 2);
  p.ink(earBack, 28, 0.7, { closed: true });

  // Kroppen.
  p.fur(body, RED, 30, 3, { w: 0.32 });
  p.clip(body, () => {
    p.field(p.soft([[22, -114], [30, -98], [40, -82], [52, -74], [70, -72.6], [90, -75], [102, -70], [92, -68], [70, -65.4], [52, -66], [38, -76], [28, -92], [19, -108]]), BACK, 31, { soft: true, alpha: 0.55, len: p.k(3.4), w: p.k(0.32) });
    p.field(p.soft([[48, -42], [60, -43], [76, -48.6], [84, -50.6], [84, -54], [70, -52], [54, -49.6]]), PALE, 32, { soft: true, alpha: 0.6, len: p.k(3), w: p.k(0.32) });
    p.field(p.soft([[0, -104], [6, -107], [11.6, -110], [13, -105.4], [10, -100], [2, -99.6]]), GREY, 33, { soft: true, alpha: 0.6, len: p.k(1.6), w: p.k(0.22) });
  });
  p.volume(body, [[66, -44, 24, 0.36], [45, -46, 10, 0.3], [92, -44, 9, 0.28], [27, -78, 9, 0.16], [98, -20, 5, 0.18], [44, -18, 5, 0.18]], [[66, -68, 26, 0.16], [94, -62, 12, 0.12], [40, -66, 12, 0.12]]);
  p.clip(body, () => {
    p.field(p.soft([[100.6, -70], [106, -64], [107, -53], [102.6, -49.4], [100, -53], [99, -61]]), WHITE, 35, { len: p.k(2.4), w: p.k(0.3), texture: 0.35 });
    p.comb([100.8, -69.6], [98.8, -60], mix(RED, BACK, 0.2), 38, 2.6, 34);
    p.comb([98.8, -60], [102.4, -50], RED, 39, 2.6, 34);
    p.field(p.soft([[1.4, -101], [4.6, -101.2], [8, -100.4], [7, -98.6], [1, -99]]), WHITE, 36, { len: p.k(1.2), w: p.k(0.2), texture: 0.3 });
    p.field(p.soft([[17, -97], [20.4, -93.6], [22.6, -88], [20.6, -87.4], [17.6, -92.6]]), "#E9D3B6", 37, { soft: true, alpha: 0.75, len: p.k(1.8), w: p.k(0.24) });
  });
  hooves(body, 43.4);
  hooves(body, 98);
  p.fold([[46, -70], [49.6, -60], [48.6, -50.6], [49, -41.6]], 3.4, 40, 0.28, 0.26);
  p.fold([[97.6, -70], [90, -62], [86, -54.6], [87.4, -46.6]], 3.8, 41, 0.3, 0.28);
  p.fold([[19.6, -106.4], [20, -101.6], [17.4, -97]], 1.8, 42, 0.26, 0.22);
  p.ink(body, 43, 0.85, { closed: true });

  // Närmre örat, hornet, ögat och nosen.
  const ear = p.soft([[19.4, -111.6], [22.6, -118], [28.4, -123.6], [32.6, -124.6], [32, -119.6], [28.2, -112.4], [23, -107.8]], true, 6);
  p.fur(ear, RED, 50, 2.2);
  p.clip(ear, () => p.field(p.soft([[21, -112], [24.4, -117.6], [29.6, -122], [29.4, -117.6], [25.4, -111]]), "#EBD9C2", 51, { len: p.k(2.4), w: p.k(0.26), texture: 0.6 }));
  p.ink(ear, 52, 0.8, { closed: true });
  horn(0, 0, HORN, 60);
  p.eye(12.2, -106.6, 1.15, "#3B2719", -0.3);
  p.ink(p.soft([[10.4, -107.6], [12.4, -108.6], [14.4, -107.6]], false), 70, 0.55, { alpha: 0.5 });
  p.spot([[-0.3, -101], [0.3, -103.2], [2.4, -104.2], [3.6, -103], [2.6, -101.4], [1, -100.6]], HOOF, 71);
  p.ink(p.soft([[1.6, -100.4], [4.4, -100.6], [7.2, -101.4]], false), 72, 0.55, { alpha: 0.7 });
}

// ------------------------------------------------------------ älg

/** Älgtjur med puckel, hängande mule, klocka och skovelhorn. */
export function drawMoose(ctx: CanvasRenderingContext2D, o: AnimalOpts): void {
  const p = new Coat(ctx, o, 230, 122, [-104, -74]);
  const COAT = "#54402F", BACK = "#3A2A1F", LEG = "#B3A189", MUZZLE = "#7A6652", HOOF = "#241C18", HORN = "#C9B287";
  const form: Outline = {
    top: [[0.4, -141], [1.4, -149], [6, -154.6], [14, -158.6], [24, -163.2], [35, -169.2], [45, -175.4], [53, -179.8], [60, -182], [68, -181], [77, -181], [88, -185.6], [100, -193], [112, -197.4], [124, -196], [138, -189.6], [154, -183], [172, -178.6], [190, -176], [206, -173], [219, -166.8], [227, -157.6], [230, -146]],
    hind: [[229, -133], [225, -119], [221.6, -106], [224, -95], [230.4, -86], [229, -79], [224.6, -69], [222.4, -50], [221, -28], [221.6, -17], [223.6, -8], [223, 0], [208.6, 0], [209.4, -6], [212.6, -13], [213.4, -28], [214.2, -50], [214.6, -70], [212.4, -83], [206, -95], [197.4, -106]],
    belly: [[189.4, -113], [174, -110.4], [152, -103.6], [132, -99], [119, -97.4]],
    front: [[111.4, -91], [108.6, -78], [107, -63], [106.6, -53], [104.4, -45], [103, -26], [103.6, -16], [105.8, -8], [105.2, 0], [90.6, 0], [91.4, -6], [94.6, -13], [95.4, -27], [95.6, -45], [94.2, -54], [94.8, -63], [93.4, -78], [90.4, -94]],
    chest: [[84, -106], [77, -119], [71, -131], [66.4, -141], [61, -149], [52, -151], [40, -146], [28, -140.4], [17, -136], [8, -133.6], [3, -135]],
  };
  const body = p.silhouette(form);
  const lower = (poly: P[], x0: number, x1: number, seed: number) => {
    if (!p.line) p.dip(poly, x0, x1, -100, -74, LEG, seed, 0.92);
    p.dip(poly, x0, x1, -13, -9.4, HOOF, seed + 1);
  };

  // Bortre benen.
  const dim = mix(COAT, "#1E1612", 0.3);
  const farFront: Pt[] = [[108, -112], [103, -92], [98.4, -78], [95.6, -63], [95, -52.6], [92.6, -44.6], [90.6, -26], [91, -16], [93.2, -8], [92.6, 0], [78, 0], [78.8, -6], [82, -13], [82.8, -27], [83.6, -45], [82.6, -54], [84, -63], [85, -78], [86, -100]];
  for (const [i, leg] of [farFront, far(form.hind, -18, -124)].entries()) {
    const l = p.soft(leg);
    p.fur(l, dim, 10 + i, 6, { w: 0.6 });
    lower(l, i ? 186 : 76, i ? 214 : 106, 12 + i * 2);
    p.clip(l, () => p.fill(p.box(60, -130, 230, 0), "#2A1F19", 0.18));
    p.ink(l, 16 + i, 0.75, { closed: true });
  }

  // Skovelhornen: en bred skovel bakåt och taggar längs framkanten.
  const palm = (dx: number, dy: number, color: string, seed: number) => {
    const k: Pt[] = [[57, -180], [54, -187], [48.6, -193], [40, -196.4], [31.6, -199.6], [27.4, -205.6], [33, -205], [38.6, -203.8], [35, -210], [33.4, -218.6], [39, -214.8], [44.6, -211.4], [43.4, -219.6], [45, -229], [50, -222.6], [54.4, -217.4], [56, -226], [60, -236], [63.4, -227], [66.4, -220.4], [70.4, -229], [76.4, -237.4], [77.6, -228], [79, -220.4], [85.4, -226.6], [92.6, -231], [91.4, -222], [89.6, -213.4], [95.6, -215], [101.4, -214], [97, -206], [88, -198], [77, -191.4], [68, -186], [63.4, -180.6]];
    const s = curve(moved(k, dx, dy).map(([x, y]) => p.at(x, y)), true, 5);
    p.along(p.soft(moved([[60, -181], [62, -200], [66, -232]], dx, dy), false), () => {
      p.fur(s, color, seed, 9, { w: 0.8, tex: 0.7 });
      p.clip(s, () => {
        p.glow(p.at(74 + dx, -200 + dy), p.k(26), SHADE, 0.32, "multiply", 0.7);
        p.glow(p.at(54 + dx, -212 + dy), p.k(20), LIGHT, 0.28, "source-over", 0.7);
      });
    });
    p.ink(s, seed + 1, 0.8, { closed: true });
    p.fold(moved([[60, -186], [59, -196], [55, -206], [50, -213]], dx, dy), 3, seed + 2, 0.2, 0.25);
    p.fold(moved([[62, -188], [66, -200], [68, -212]], dx, dy), 3, seed + 3, 0.2, 0.25);
    p.fold(moved([[65, -188], [75, -198], [82, -208]], dx, dy), 3, seed + 4, 0.2, 0.25);
  };
  palm(9, 3, mix(HORN, "#4A3A28", 0.36), 20);
  const earBack = p.soft([[64, -181], [70, -190], [79, -196.6], [82, -194], [78, -186], [71, -179]], true, 6);
  p.fur(earBack, mix(COAT, "#1E1612", 0.35), 26, 4);
  p.ink(earBack, 27, 0.7, { closed: true });

  // Klockan under strupen.
  const bell = p.soft([[50, -151], [53, -141], [56, -129], [58.6, -119.6], [61.6, -128], [64.6, -139], [67, -147]], true, 6);
  p.along(p.soft([[58, -152], [58.6, -118]], false), () => {
    p.fur(bell, BACK, 28, 7, { w: 0.6 });
    p.fringe(p.soft([[53, -141], [56, -129], [58.6, -119.6], [61.6, -128], [64.6, -139]], false), BACK, 29, 6, 0.1, 1.2);
  });
  p.ink(bell, 30, 0.75, { closed: true });

  // Kroppen.
  p.fur(body, COAT, 31, 7.5, { w: 0.62 });
  p.clip(body, () => {
    p.field(p.soft([[62, -184], [80, -183], [100, -195], [114, -200], [134, -193], [160, -183], [190, -178], [180, -168], [150, -170], [120, -176], [96, -170], [78, -168]]), BACK, 32, { soft: true, alpha: 0.6, len: p.k(8), w: p.k(0.6) });
    p.field(p.soft([[-2, -142], [2, -152], [12, -158], [20, -156], [22, -146], [14, -136], [2, -133]]), MUZZLE, 33, { soft: true, alpha: 0.6, len: p.k(3), w: p.k(0.4) });
  });
  p.volume(body, [[150, -102, 46, 0.42], [100, -108, 18, 0.3], [210, -104, 18, 0.3], [70, -140, 18, 0.22]], [[150, -176, 52, 0.12], [212, -150, 26, 0.1], [108, -180, 24, 0.12], [30, -160, 14, 0.12]]);
  lower(body, 88, 114, 36);
  lower(body, 200, 234, 38);
  p.fold([[104, -186], [111, -160], [108, -128], [111, -96]], 8, 40, 0.2, 0.26);
  p.fold([[214, -166], [198, -146], [193, -124], [200, -108]], 9, 41, 0.22, 0.28);
  p.fold([[62, -176], [64, -164], [60, -152]], 4, 42, 0.3, 0.24);
  p.fringe(p.soft([[62, -147], [70, -132], [77, -119], [84, -106], [91, -93]], false), BACK, 43, 7, 0.3, 1.1);
  p.fringe(p.soft([[188, -113], [160, -106], [132, -99], [116, -96]], false), BACK, 44, 5, 0.22, 1.1);
  p.ink(body, 45, 0.9, { closed: true });

  // Närmre örat, hornet, ögat och mulen.
  palm(0, 0, HORN, 50);
  const ear = p.soft([[61, -178], [68, -186], [78, -191.4], [86, -192], [83, -184], [75, -176.6], [66, -173.6]], true, 6);
  p.fur(ear, COAT, 60, 4);
  p.clip(ear, () => p.field(p.soft([[65, -178], [72, -184], [80, -188], [77, -182], [69, -176]]), "#A08D78", 61, { len: p.k(4), w: p.k(0.5), texture: 0.6 }));
  p.ink(ear, 62, 0.8, { closed: true });
  p.eye(45, -167, 1.7, "#3A281C", -0.35);
  p.ink(p.soft([[41.6, -169.4], [45, -170.6], [48.6, -168.6]], false), 63, 0.6, { alpha: 0.55 });
  p.spot([[3.4, -147.6], [5.4, -150], [8, -149.6], [6.8, -146.8]], HOOF, 64);
  p.ink(p.soft([[2, -139.4], [7, -138.6], [13, -140.4], [18, -143.4]], false), 65, 0.6, { alpha: 0.7 });
}

// ------------------------------------------------------------ fälthare

/** Fälthare som sitter vaksam med långa svartspetsade öron. */
export function drawHare(ctx: CanvasRenderingContext2D, o: AnimalOpts): void {
  const p = new Coat(ctx, o, 55, 29, [-9, -5]);
  const FUR = "#B08657", BACK = "#7A5836", PALE = "#EADCC4", BLACK = "#2A221E", RUST = "#C08A56";
  const form: Outline = {
    top: [[0.2, -31], [0.7, -32.6], [2.8, -34.3], [5.6, -36.2], [8.8, -38], [12.4, -38.9], [15.8, -38], [18.4, -35.4], [20.6, -32.8], [23.6, -31.4], [28, -31.6], [33, -32.6], [39.5, -32.4], [45.5, -29.6], [50.4, -24.4], [53.6, -17.6], [54.9, -11]],
    hind: [[54.3, -5.6], [52.8, -2], [50.4, -0.1], [44, 0], [37, 0], [30.4, -0.1], [28.8, -1.2], [30.2, -2.6], [34.6, -3.4], [37, -5], [35.4, -7.8], [32.6, -10.4]],
    belly: [[28.4, -11.4], [24.8, -11.2]],
    front: [[22.7, -9.4], [21.8, -5], [21.5, -1.5], [20.8, 0], [15.8, 0], [14.8, -0.9], [15.6, -2.2], [17.2, -3.6], [17.4, -8], [16.6, -13]],
    chest: [[14.4, -17.4], [12.4, -21.8], [10.8, -25.4], [8.2, -28], [5.2, -29.1], [2.4, -29.6], [0.8, -30]],
  };
  const body = p.silhouette(form);

  // Svansen, bortre örat och bortre frambenet.
  const tail = p.soft([[53, -9.4], [56.6, -11], [59, -8.4], [58, -5], [54.2, -4.6]], true, 6);
  p.fur(tail, "#F4EEE2", 1, 1.8);
  p.clip(tail, () => p.field(p.soft([[52, -10], [56.4, -12], [60, -9.4], [58.4, -7.8], [55, -8.2]]), BLACK, 2, { len: p.k(1.6), w: p.k(0.22) }));
  p.ink(tail, 3, 0.75, { closed: true });
  const dim = mix(FUR, "#33241A", 0.32);
  const farLeg = p.soft([[24, -15], [21, -9], [19.4, -4.6], [19, -1.5], [18.2, 0], [13.2, 0], [12.2, -0.9], [13, -2.2], [14.8, -3.6], [15.4, -8], [16, -15]]);
  p.fur(farLeg, dim, 4, 1.7);
  p.ink(farLeg, 5, 0.7, { closed: true });
  const longEar = (pts: Pt[], color: string, seed: number, inner: Pt[] | null) => {
    const e = p.soft(pts, true, 6);
    p.along([p.at(...pts[0]!), p.at(...pts[Math.floor(pts.length / 2)]!)], () => {
      p.fur(e, color, seed, 2.2, { w: 0.24 });
      p.clip(e, () => {
        if (inner) p.field(p.soft(inner, true, 6), "#E6C9A6", seed + 1, { len: p.k(2.2), w: p.k(0.24), texture: 0.6 });
        const [tx, ty] = pts[Math.floor(pts.length / 2)]!;
        p.field(p.soft([[tx - 4, ty + 4.6], [tx + 0.6, ty + 3.6], [tx + 4, ty + 4.6], [tx + 4, ty - 2], [tx - 4, ty - 2]]), BLACK, seed + 2, { len: p.k(1.8), w: p.k(0.26) });
      });
    });
    p.ink(e, seed + 3, 0.8, { closed: true });
  };
  longEar([[10.8, -38.4], [10.6, -45.4], [11.8, -52.4], [14.6, -58.6], [16.4, -54], [16.2, -46], [14.6, -38.6]], mix(FUR, "#33241A", 0.26), 6, null);

  // Kroppen.
  p.fur(body, FUR, 20, 2.3, { w: 0.26, tex: 1, density: 1.25 });
  p.clip(body, () => {
    p.field(p.soft([[14, -39.4], [22, -33.6], [30, -33], [40, -34], [50, -26], [55, -14], [49, -19], [40, -25], [28, -27], [19, -32]]), BACK, 21, { soft: true, alpha: 0.5, len: p.k(2.4), w: p.k(0.26) });
    p.field(p.soft([[11, -26.4], [16, -26], [22, -20], [24, -14], [18, -13], [14, -18]]), RUST, 22, { soft: true, alpha: 0.55, len: p.k(2), w: p.k(0.24) });
    p.speckle(body, BACK, 23, p.k(1.7), 0.8, 0.26, p.k(0.17), 0.4);
  });
  p.volume(body, [[30, -10, 9, 0.4], [44, -2, 13, 0.3], [16, -15, 5, 0.2]], [[36, -28, 13, 0.16], [45, -17, 8, 0.14], [9, -35, 5, 0.12]]);
  p.clip(body, () => {
    p.field(p.soft([[1, -30.2], [5, -30], [9, -28.8], [11.6, -25.8], [10, -25.4], [5, -28.4], [1, -29.2]]), PALE, 24, { len: p.k(1.4), w: p.k(0.2), texture: 0.35 });
    p.field(p.soft([[25, -12.2], [28.8, -12.8], [32.4, -12], [31.6, -10.6], [25.4, -10.8]]), PALE, 25, { soft: true, alpha: 0.6, len: p.k(1.6), w: p.k(0.2) });
  });
  p.fold([[36.2, -7.8], [33, -12.6], [33.4, -19], [38, -23.8], [45, -24.4]], 2.2, 30, 0.34, 0.42);
  p.fold([[36, -4.2], [42, -4.6], [48, -6.6]], 1.6, 31, 0.26, 0.4);
  p.fold([[21.6, -24.6], [24.2, -19.4], [23.6, -13.6], [22.6, -9]], 1.8, 32, 0.26, 0.26);
  p.fringe(p.soft([[10.8, -25.4], [12.6, -21.8], [14.6, -17.4], [16.8, -13]], false), PALE, 33, 2, 0.3, 1.2);
  p.ink(body, 34, 0.85, { closed: true });

  // Närmre örat, ögat, nosen och morrhåren.
  longEar([[13.2, -38.2], [14.2, -45], [16.8, -51.6], [21.6, -57.4], [22.4, -52.4], [20.4, -44.6], [17.2, -37.2]], FUR, 40, [[14.4, -39], [15.6, -45], [18, -50.6], [20, -52.8], [19, -45.6], [16.4, -38.6]]);
  if (!p.line) p.clip(body, () => p.field(p.soft([[5.6, -33.9], [8, -35.4], [10.8, -34.8], [11.2, -32.4], [8.6, -31.2], [6, -32.2]]), PALE, 44, { soft: true, alpha: 0.6, len: p.k(1), w: p.k(0.16) }));
  p.eye(8.4, -33.4, 1.15, "#D39A36", -0.2);
  p.spot([[0, -30.9], [0.5, -32.4], [1.5, -32.3], [1.5, -31.2], [0.8, -30.6]], "#6B4A3C", 45);
  p.ink(p.soft([[1, -30.6], [2, -30.3], [3.6, -30.6]], false), 46, 0.55, { alpha: 0.7 });
  for (const [i, a] of [-0.34, -0.1, 0.12, 0.34].entries()) p.ink(p.soft([[2.4, -31.2], [-0.4, -31.2 + a * 4], [-3.6, -30.8 + a * 11]], false), 50 + i, 0.32, { alpha: 0.42 });
}

// ------------------------------------------------------------ ekorre

/** Ekorre som sitter upprätt med en hasselnöt och svansen längs ryggen. Enheten är höjden. */
export function drawSquirrel(ctx: CanvasRenderingContext2D, o: AnimalOpts): void {
  const p = new Coat(ctx, o, 100, 0, [900, 901]);
  const RED = "#B4562B", BACK = "#7F3819", PALE = "#F5EDDF", NUT = "#A9733F";

  // Svansen: från sätet upp längs ryggen, med ett krulligt slut.
  const spine = p.soft([[13, -7], [27, -10], [38, -24], [41, -44], [36, -64], [29, -80], [21, -92], [11, -97], [3, -93]], false, 9);
  const wide = (t: number) => p.k(8 + 17 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.06)) ** 0.75) * (t > 0.9 ? Math.sqrt(Math.max(0, 1 - ((t - 0.9) / 0.1) ** 2)) : 1);
  const left: P[] = [], right: P[] = [];
  spine.forEach((c, i) => {
    const d = unit(sub(spine[Math.min(spine.length - 1, i + 1)]!, spine[Math.max(0, i - 1)]!));
    const w = wide(i / (spine.length - 1)) / 2;
    left.push(add(c, mul(perp(d), -w)));
    right.push(add(c, mul(perp(d), w)));
  });
  const tail = [...left, ...[...right].reverse()];
  p.along(spine, () => {
    p.fur(tail, RED, 1, 6.5, { w: 0.5, tex: 1, density: 1.4 });
    p.clip(tail, () => {
      p.field([...left.slice(2, -8), ...spine.slice(2, -8).reverse()], mix(RED, LIGHT, 0.2), 2, { soft: true, alpha: 0.4, len: p.k(6), w: p.k(0.5) });
      p.field([...right.slice(2, -6), ...spine.slice(2, -6).reverse()], BACK, 3, { soft: true, alpha: 0.4, len: p.k(6), w: p.k(0.5) });
    });
    p.shadeAlong(spine.slice(3, -6), p.k(5), SHADE, 0.3);
    p.fringe(left.slice(6), RED, 4, 5, -0.3, 1.5);
    p.fringe(right.slice(4), BACK, 5, 5, 0.3, 1.5);
  });
  p.ink(tail, 6, 0.7, { closed: true, alpha: 0.7 });

  // Bakfoten, bortre örat och kroppen med huvudet.
  const foot = p.soft([[15, -7], [11, -0.6], [-4, 0], [-16.6, 0], [-20.6, -1.2], [-18.4, -3.6], [-9, -5], [0, -7.4]], true, 6);
  p.fur(foot, mix(RED, BACK, 0.3), 10, 3, { w: 0.34 });
  p.ink(foot, 11, 0.8, { closed: true });
  const tuft = (x: number, y: number, seed: number) => {
    const r = rng(seed);
    for (let i = 0; i < 22; i++) {
      const a = -Math.PI / 2 + 0.14 + (r() - 0.5) * 0.62;
      p.barb(p.at(x + (r() - 0.5) * 2, y + r() * 2.4), V(Math.cos(a), Math.sin(a)), p.k(6 + r() * 4), p.k(0.2), p.line ? p.inkColor : mix(p.col(BACK), DARK, r() * 0.4), 0.9, (r() - 0.5) * 0.3);
    }
  };
  tuft(-14.6, -97, 71);
  const earBack = p.soft([[-18, -87], [-16.6, -94.6], [-14.4, -99], [-12.4, -94], [-11.4, -87]], true, 5);
  p.fur(earBack, mix(RED, "#33170C", 0.4), 12, 2.4);
  p.ink(earBack, 13, 0.7, { closed: true });

  const top: Pt[] = [[-31.8, -75.4], [-31, -77.6], [-28.2, -80.8], [-24.6, -84.4], [-20, -87.4], [-14.8, -88.6], [-9.6, -87.2], [-5.6, -83.6], [-3.4, -78.6], [-1.6, -73.6], [1.6, -69.2], [7, -64.4], [12.8, -57.2], [17.6, -48], [21, -37], [22.2, -26], [21, -15], [17, -6]];
  const seat: Pt[] = [[10, -2], [0, -1.4], [-8, -2]];
  const chest: Pt[] = [[-13.4, -5.6], [-16.6, -12], [-18.8, -21], [-20.2, -31], [-20.6, -41], [-20, -50], [-19, -58], [-18.8, -63.4], [-20.6, -67.4], [-24.4, -70], [-28.6, -71.8], [-31, -73.4]];
  const body = p.soft([...top, ...seat, ...chest]);
  p.setBody(p.soft(top, false), p.soft([...chest].reverse(), false));
  p.fur(body, RED, 20, 4, { w: 0.4 });
  p.clip(body, () => p.field(p.soft([[-14, -90], [-4, -82], [3, -70], [15, -56], [22, -36], [23, -12], [17, -22], [13, -42], [4, -58], [-5, -70]]), BACK, 21, { soft: true, alpha: 0.45, len: p.k(4), w: p.k(0.36) }));
  p.volume(body, [[2, -8, 20, 0.34], [-6, -62, 8, 0.2]], [[8, -44, 13, 0.14], [-16, -82, 7, 0.14]]);
  p.clip(body, () => p.field(p.soft([[-31, -73.6], [-26, -73.4], [-20.4, -71.4], [-14.6, -66], [-12, -56], [-11, -42], [-10, -26], [-9, -12], [-10, -3], [-15, -4], [-22, -22], [-23, -44], [-21, -60], [-22, -67], [-28, -71]]), PALE, 22, { len: p.k(3.4), w: p.k(0.34), texture: 0.35 }));
  p.fold([[19, -36], [9, -36], [0.4, -28.6], [-1.6, -17.6], [2.6, -7]], 4, 30, 0.34, 0.6);
  p.fringe(p.soft([[-18.8, -62], [-20.2, -50], [-20.6, -40], [-20, -30], [-18.4, -20]], false), PALE, 31, 3, 0.26, 1.2);
  p.ink(body, 32, 0.85, { closed: true });

  // Närmre örat med tofs, ögat och nosen.
  tuft(-8.4, -98.6, 81);
  const ear = p.soft([[-13.6, -86.6], [-11.6, -95], [-8.6, -100.4], [-6.4, -95], [-6, -85]], true, 5);
  p.fur(ear, RED, 40, 2.6);
  p.clip(ear, () => p.field(p.soft([[-12, -87.4], [-10.4, -94], [-8.8, -97], [-8, -93], [-8.2, -87]]), "#E3B794", 41, { len: p.k(2.4), w: p.k(0.3), texture: 0.6 }));
  p.ink(ear, 42, 0.8, { closed: true });
  if (!p.line) p.clip(body, () => p.field(p.soft([[-24, -81], [-20.6, -83.6], [-16.6, -82], [-16.4, -78], [-20, -75.6], [-23.6, -77.4]]), PALE, 43, { soft: true, alpha: 0.5, len: p.k(1.6), w: p.k(0.26) }));
  p.eye(-20.4, -79.8, 2.5, "#2A1A12", -0.1);
  p.spot([[-32, -75.2], [-31.4, -77.2], [-29.8, -77], [-29.8, -75.2], [-31, -74.4]], "#4A2C22", 44);
  p.ink(p.soft([[-30.8, -73.8], [-28.8, -73], [-26.4, -73.6]], false), 45, 0.55, { alpha: 0.65 });
  for (const [i, a] of [-0.3, 0, 0.3].entries()) p.ink(p.soft([[-28.6, -75.4], [-33.4, -75 + a * 6], [-38.6, -73.6 + a * 16]], false), 50 + i, 0.32, { alpha: 0.4 });

  // Nöten och armarna.
  const nut = p.soft([[-34, -69], [-31.4, -72.4], [-27.6, -71], [-27, -67], [-29.6, -64.2], [-33, -65.4]], true, 6);
  p.along([p.at(-31, -72), p.at(-30, -64)], () => p.fur(nut, NUT, 60, 2.4, { w: 0.3, tex: 0.5 }));
  p.clip(nut, () => p.glow(p.at(-32, -70), p.k(3), LIGHT, 0.5, "source-over"));
  p.ink(nut, 61, 0.8, { closed: true });
  const arm = p.soft([[-7, -58], [-3.4, -51], [-7.6, -45.6], [-14, -48.6], [-20.4, -55], [-26.6, -61.4], [-30.4, -64], [-31.4, -66.6], [-29, -68], [-25.4, -66.4], [-19.6, -61.6], [-13.6, -58.6]], true, 6);
  p.along([p.at(-4, -52), p.at(-30, -66)], () => {
    p.fur(arm, RED, 62, 3, { w: 0.34 });
    p.clip(arm, () => p.glow(p.at(-14, -48), p.k(10), SHADE, 0.35, "multiply", 0.5, 0.7));
  });
  p.ink(arm, 63, 0.8, { closed: true });
  for (let i = 0; i < 3; i++) p.ink(p.soft([[-29.6 + i * 1.1, -67.4 + i * 1.2], [-31.4 + i * 0.8, -68.4 + i * 1.5]], false), 64 + i, 0.6, { alpha: 0.75 });
}

// ------------------------------------------------------------ kattuggla

/** Uggelns fjädrar: nedåt på kroppen, i strålar runt ögonen på ansiktsskivan. */
class Owl extends Pen {
  rays: P | null = null;
  override flow(p: P): P {
    return this.rays ? unit(sub(p, this.rays)) : unit(V(p.x * 0.35, 1));
  }
}

/** Kattuggla framifrån på en kvist. o.y är kvisten, size är höjden från fötterna till hjässan. */
export function drawOwl(ctx: CanvasRenderingContext2D, o: AnimalOpts): void {
  const p = new Owl(ctx, o.st, o.x, o.y, o.size, o.flip ? -1 : 1, o.seed ?? 1);
  const BUFF = "#D3AE82", BROWN = "#8C5A33", DEEP = "#4E301C", FACE = "#D9C2A2", PALE = "#F6EEDF", BEAK = "#D9C06E";
  const s = (pts: Pt[], closed = true, n = 7) => curve(pts.map(([x, y]) => V(x, y)), closed, n);
  const both = (pts: Pt[]): Pt[] => [...pts, ...[...pts].reverse().map(([x, y]) => [-x, y] as const)];
  const mirror = (pts: Pt[], m: number): Pt[] => pts.map(([x, y]) => [x * m, y] as const);

  // Stjärten under kvisten, tvärbandad.
  for (const [i, x] of [-0.05, 0.05, 0].entries()) {
    const f = s([[x - 0.042, -0.06], [x - 0.046, 0.08], [x - 0.02, 0.132], [x + 0.02, 0.132], [x + 0.046, 0.08], [x + 0.042, -0.06]]);
    p.field(f, BROWN, 1 + i, { len: 0.03, w: 0.0035 });
    p.clip(f, () => {
      for (let k = 0; k < 4; k++) p.ink(s([[x - 0.06, 0.012 + k * 0.032], [x, 0.022 + k * 0.032], [x + 0.06, 0.012 + k * 0.032]], false), 10 + k, 1.6, { color: p.line ? undefined : p.col(DEEP), alpha: 0.6 });
    });
    p.ink(f, 4 + i, 0.7, { closed: true });
  }

  // Bröst och buk: ljus dräkt med mörka spolstreck och tvärband.
  const body = s(both([[0, -0.79], [0.17, -0.75], [0.27, -0.62], [0.305, -0.45], [0.29, -0.27], [0.22, -0.1], [0.1, -0.02], [0.02, -0.005]]));
  p.body = body;
  if (p.line) p.knock(body);
  p.field(body, BUFF, 20, { len: 0.04, w: 0.004, texture: 0.7 });
  p.clip(body, () => {
    p.field(s([[-0.09, -0.62], [0.09, -0.62], [0.12, -0.35], [0.06, -0.08], [-0.06, -0.08], [-0.12, -0.35]]), PALE, 21, { soft: true, alpha: 0.65, len: 0.04, w: 0.004 });
    const r = rng(o.seed ?? 1);
    const ink = p.line ? p.inkColor : p.col(DEEP);
    for (let row = 0; row < 9; row++) {
      const y = -0.6 + row * 0.064;
      const n = 8 - (row % 2);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.066 + (r() - 0.5) * 0.02;
        const yy = y + (r() - 0.5) * 0.022;
        const d = unit(V(x * 0.4, 1));
        p.barb(V(x, yy), d, 0.054 + r() * 0.022, 0.005, ink, 0.78);
        for (const [k, side] of [[0.16, -1], [0.22, 1], [0.44, -1], [0.5, 1], [0.7, -1], [0.76, 1]] as const) {
          if (r() < 0.22) continue;
          const at = add(V(x, yy), mul(d, 0.056 * k));
          p.barb(at, unit(V(side, 0.16 + r() * 0.3)), 0.014 + r() * 0.014, 0.0019, ink, 0.46, (r() - 0.5) * 0.4);
        }
      }
    }
    p.glow(V(0, 0.02), 0.36, SHADE, 0.4, "multiply", 0.7);
  });
  p.ink(body, 23, 0.8, { closed: true });

  // Vingarna: täckfjädrar i rader, bandade pennor och en rad vita fläckar.
  for (const m of [-1, 1]) {
    const wing = s(mirror([[0.17, -0.7], [0.27, -0.66], [0.335, -0.52], [0.352, -0.35], [0.325, -0.17], [0.255, -0.03], [0.225, -0.05], [0.235, -0.2], [0.23, -0.38], [0.2, -0.55]], m));
    if (p.line) p.knock(wing);
    p.field(wing, BROWN, 30 + m, { len: 0.045, w: 0.0045, texture: 0.9 });
    p.clip(wing, () => {
      const dark = p.line ? p.inkColor : p.col(DEEP);
      for (let row = 0; row < 9; row++) for (let i = 0; i < 4; i++) {
        const c = V(m * (0.215 + i * 0.044 + (row % 2) * 0.02), -0.63 + row * 0.066);
        const f = [V(c.x - 0.026, c.y - 0.03), V(c.x - 0.027, c.y + 0.012), V(c.x, c.y + 0.036), V(c.x + 0.027, c.y + 0.012), V(c.x + 0.026, c.y - 0.03)];
        const u = curve(f, false, 5);
        if (!p.line) p.fill(u, mix(BROWN, row % 2 ? DEEP : BUFF, 0.22), 0.7);
        p.ink(u, 40 + row * 5 + i, 0.55, { alpha: 0.55 });
        p.barb(V(c.x, c.y - 0.022), V(0, 1), 0.046, 0.0042, dark, 0.65);
      }
      p.shadeAlong(s(mirror([[0.19, -0.6], [0.225, -0.4], [0.235, -0.2], [0.225, -0.04]], m), false), 0.05, SHADE, 0.4);
      p.glow(V(m * 0.31, -0.52), 0.13, LIGHT, 0.2, "source-over", 1.4);
    });
    // Skulderfjädrarna: ljusa droppar med mörk spets.
    for (let k = 0; k < 6; k++) {
      const c = V(m * (0.232 + Math.sin(k / 1.9) * 0.02), -0.612 + k * 0.064);
      const f = curve([V(c.x, c.y - 0.026), V(c.x + 0.013, c.y - 0.006), V(c.x + 0.012, c.y + 0.014), V(c.x, c.y + 0.024), V(c.x - 0.012, c.y + 0.014), V(c.x - 0.013, c.y - 0.006)], true, 5);
      if (p.line) p.knock(f);
      else p.fill(f, PALE, 0.94);
      p.clip(f, () => p.barb(V(c.x, c.y + 0.008), V(0, 1), 0.02, 0.0036, p.line ? p.inkColor : p.col(DEEP), 0.7));
      p.ink(f, 90 + k, 0.45, { closed: true, alpha: 0.5 });
    }
    p.ink(wing, 37 + m, 0.85, { closed: true });
  }

  // Huvudet: strimmig hjässa och två ansiktsskivor med strålar.
  const head = s(both([[0, -1], [0.1, -0.982], [0.188, -0.924], [0.244, -0.835], [0.248, -0.735], [0.196, -0.645], [0.1, -0.598], [0.02, -0.59]]));
  if (p.line) p.knock(head);
  p.field(head, BROWN, 50, { len: 0.035, w: 0.004, texture: 0.9 });
  p.clip(head, () => {
    const r = rng((o.seed ?? 1) + 5);
    const ink = p.line ? p.inkColor : p.col(DEEP);
    for (let i = 0; i < 70; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.7;
      const k = 0.18 + r() * 0.06;
      const c = V(Math.cos(a) * k * 1.05, -0.8 + Math.sin(a) * k);
      p.barb(c, unit(V(c.x * 0.6, 0.35 + Math.abs(c.x))), 0.03, 0.005, i % 3 ? ink : p.line ? ink : p.col(BUFF), 0.6);
    }
    p.field(s([[-0.026, -1.01], [0.026, -1.01], [0.018, -0.9], [0, -0.85], [-0.018, -0.9]]), DEEP, 51, { soft: true, alpha: 0.6, len: 0.03, w: 0.004 });
  });
  p.ink(head, 52, 0.85, { closed: true });
  for (const m of [-1, 1]) {
    const disc = s(mirror([[0.006, -0.86], [0.05, -0.905], [0.12, -0.915], [0.185, -0.875], [0.212, -0.79], [0.19, -0.7], [0.125, -0.64], [0.05, -0.632], [0.008, -0.66]], m));
    const eye = V(m * 0.092, -0.782);
    p.rays = eye;
    if (p.line) p.knock(disc);
    p.field(disc, FACE, 60 + m, { len: 0.03, w: 0.0032, texture: 0.8 });
    p.clip(disc, () => {
      const r = rng((o.seed ?? 1) + 11 + m);
      for (let i = 0; i < 90; i++) {
        const a = r() * Math.PI * 2;
        const k = 0.05 + r() * 0.05;
        p.barb(V(eye.x + Math.cos(a) * k, eye.y + Math.sin(a) * k), V(Math.cos(a), Math.sin(a)), 0.03 + r() * 0.02, 0.0018, p.line ? p.inkColor : p.col(BROWN), p.line ? 0.5 : 0.42);
      }
      p.glow(eye, 0.075, "#7A5236", 0.55);
      p.field(s(mirror([[0.002, -0.87], [0.034, -0.86], [0.05, -0.8], [0.028, -0.73], [0.03, -0.67], [0.002, -0.66]], m)), PALE, 64 + m, { soft: true, alpha: 0.85, len: 0.02, w: 0.003 });
    });
    p.rays = null;
    p.ink(disc, 62 + m, 0.95, { closed: true, color: p.line ? undefined : p.col(DEEP) });
    // Ögat är nästan svart med en brun kant.
    p.dot(eye, 0.049, p.line ? p.inkColor : p.col("#5B3A26"));
    p.dot(eye, 0.042, p.line ? p.inkColor : "#120D0B");
    p.dot(V(eye.x - 0.015, eye.y - 0.016), 0.0115, p.line ? p.st.paper : "#FFFFFF", 0.95);
    p.dot(V(eye.x + 0.014, eye.y + 0.015), 0.005, "#FFFFFF", p.line ? 0 : 0.4);
  }
  const beak = s([[-0.02, -0.745], [0, -0.757], [0.02, -0.745], [0.018, -0.7], [0.004, -0.662], [-0.004, -0.662], [-0.018, -0.7]]);
  if (p.line) p.knock(beak);
  p.fill(beak, BEAK);
  p.clip(beak, () => p.glow(V(0.012, -0.69), 0.03, "#8A6A2C", 0.6));
  p.ink(beak, 70, 0.8, { closed: true });
  for (let i = 0; i < 14; i++) p.barb(V((i - 6.5) * 0.0045, -0.742), unit(V((i - 6.5) * 0.12, 1)), 0.022, 0.0016, p.line ? p.inkColor : p.col(PALE), 0.7);

  // Fötterna: fjäderklädda tår med mörka klor runt kvisten.
  for (const m of [-1, 1]) for (let k = 0; k < 3; k++) {
    const x = m * (0.045 + k * 0.034);
    const toe = s([[x - 0.017, -0.05], [x - 0.018, 0.004], [x, 0.019], [x + 0.018, 0.004], [x + 0.017, -0.05]]);
    if (p.line) p.knock(toe);
    p.field(toe, PALE, 80 + k, { len: 0.02, w: 0.0028, texture: 0.6 });
    p.ink(toe, 84 + k, 0.65, { closed: true });
    const claw = s([[x - 0.0065, 0.013], [x + 0.0065, 0.013], [x + 0.003, 0.034], [x - 0.002, 0.043]]);
    p.path(claw);
    p.ctx.fillStyle = p.line ? p.inkColor : p.col(DARK);
    p.ctx.fill();
  }
}
