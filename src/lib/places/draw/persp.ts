// Perspektivverktyg för platser: uppmätta 3D-modeller (meter) ritas från en
// kameraplats, så att byggnaden ser ut som på fotografier. Lodräta linjer hålls
// lodräta, som i en arkitekturteckning.
import { V, type Look, type P, type Pen } from "./kit";

/** x åt höger längs fasaden, y mot betraktaren, z uppåt. */
export type V3 = [number, number, number];

export interface CameraPlace {
  x: number;
  y: number;
  /** Ögonhöjd. */
  eye: number;
  /** Blickriktning i grader åt höger räknat från vinkelrätt mot fasaden. */
  yaw: number;
  /** Avstånd (m) där 1 m i verkligheten blir 1 ritmeter. */
  ref: number;
}

export class Camera3 {
  private s: number;
  private c: number;
  constructor(
    public v: CameraPlace,
    private cx = 0,
    private y0 = 0,
  ) {
    const a = (v.yaw * Math.PI) / 180;
    this.s = Math.sin(a);
    this.c = Math.cos(a);
  }
  depth(q: V3) {
    return (q[0] - this.v.x) * this.s - (q[1] - this.v.y) * this.c;
  }
  pt(q: V3): P {
    const dx = q[0] - this.v.x;
    const dy = q[1] - this.v.y;
    const d = dx * this.s - dy * this.c;
    return V(this.cx + ((dx * this.c + dy * this.s) / d) * this.v.ref, this.y0 + ((q[2] - this.v.eye) / d) * this.v.ref);
  }
  /** Horisonten: ögonhöjd på oändligt avstånd. */
  get horizon() {
    return this.y0;
  }
  pts(q: V3[]) {
    return q.map((k) => this.pt(k));
  }
}

const TAU = Math.PI * 2;
const rad = (g: number) => (g * Math.PI) / 180;

/** Rotationskropp (eller månghörning) kring en lodrät axel. Profilen är [radie, höjd] nedifrån och upp. */
export class Round {
  constructor(
    public cam: Camera3,
    public ax: number,
    public ay: number,
    /** Antal hörn, 0 = rund. Radien i profilen är då avståndet till hörnen. */
    public sides = 0,
    /** Hörnens läge i grader. */
    public phase = 0,
  ) {}
  /** Riktningen från axeln mot kameran. */
  get toward() {
    return Math.atan2(this.cam.v.x - this.ax, this.cam.v.y - this.ay);
  }
  get dist() {
    return Math.hypot(this.cam.v.x - this.ax, this.cam.v.y - this.ay);
  }
  private k(a: number) {
    if (!this.sides) return 1;
    const st = TAU / this.sides;
    const d = (((a - rad(this.phase)) % st) + st) % st;
    return Math.cos(st / 2) / Math.cos(d - st / 2);
  }
  at(a: number, r: number, z: number): V3 {
    const q = r * this.k(a);
    return [this.ax + q * Math.sin(a), this.ay + q * Math.cos(a), z];
  }
  p(a: number, r: number, z: number) {
    return this.cam.pt(this.at(a, r, z));
  }
  /** Halva synliga vinkeln för ett koniskt band. 0 = osynligt. */
  half(r0: number, z0: number, r1: number, z1: number) {
    const s = z1 === z0 ? 0 : (r1 - r0) / (z1 - z0);
    const c = ((r0 + r1) / 2 - s * ((z0 + z1) / 2 - this.cam.v.eye)) / this.dist;
    return c >= 1 ? 0 : c <= -1 ? Math.PI : Math.acos(c);
  }
  private angles(h: number, n: number) {
    const t = this.toward;
    const out: number[] = [];
    for (let i = 0; i <= n; i++) out.push(t - h + (2 * h * i) / n);
    if (this.sides) {
      const st = TAU / this.sides;
      const p0 = rad(this.phase);
      for (let i = Math.ceil((t - h - p0) / st); p0 + i * st < t + h; i++) out.push(p0 + i * st);
      out.sort((a, b) => a - b);
    }
    return out;
  }
  /** Bandet mellan två höjder: synliga delen som polygon. Kameran ser vänster kant vid större vinkel. */
  band(r0: number, z0: number, r1: number, z1: number, n = 28): P[] {
    const h = this.half(r0, z0, r1, z1);
    if (h <= 0.01) return [];
    const a = this.angles(h, n);
    return [...a.map((q) => this.p(q, r0, z0)), ...a.reverse().map((q) => this.p(q, r1, z1))];
  }
  ring(r: number, z: number, h = Math.PI / 2, n = 40): P[] {
    return this.angles(h, n).map((q) => this.p(q, r, z));
  }
  /** Ruta på ytan mellan två vinklar (grader) och två höjder. */
  patch(a0: number, a1: number, z0: number, z1: number, r: number, n = 4): P[] {
    const out: P[] = [];
    for (let i = 0; i <= n; i++) out.push(this.p(rad(a0 + ((a1 - a0) * i) / n), r, z0));
    for (let i = n; i >= 0; i--) out.push(this.p(rad(a0 + ((a1 - a0) * i) / n), r, z1));
    return out;
  }
  /** Ytterkanterna för en profil [radie, höjd] nedifrån och upp: hela formen som polygon. */
  hull(prof: [number, number][]): { left: P[]; right: P[]; all: P[] } {
    const left: P[] = [];
    const right: P[] = [];
    for (const [r, z] of prof) {
      let a: P | null = null;
      let b: P | null = null;
      for (let g = 0; g < 360; g += 2) {
        const q = this.p(rad(g), r, z);
        if (!a || q.x < a.x) a = q;
        if (!b || q.x > b.x) b = q;
      }
      left.push(a!);
      right.push(b!);
    }
    // Underifrån syns den närmaste delen av översta ringen högre än ytterkanterna.
    const [rt, zt] = prof[prof.length - 1];
    const near = this.ring(rt, zt, Math.PI / 2, 16).sort((m, n) => m.x - n.x);
    return { left, right, all: [...left, ...near, ...[...right].reverse()] };
  }
  /** Är vinkeln (grader) på den synliga sidan, med marginal? */
  sees(a: number, margin = 6) {
    let d = rad(a) - this.toward;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    return Math.abs(d) < Math.PI / 2 - Math.asin(Math.min(0.99, 9 / this.dist)) - rad(margin);
  }
}

/** Konvext hölje: konturen av en rätlinjig kropp sedd från kameran. */
export function convex(pts: P[]): P[] {
  const q = [...pts].sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (list: P[]) => {
    const out: P[] = [];
    for (const k of list) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2], out[out.length - 1]];
        if ((b.x - a.x) * (k.y - a.y) - (b.y - a.y) * (k.x - a.x) > 0) break;
        out.pop();
      }
      out.push(k);
    }
    return out.slice(0, -1);
  };
  return [...half(q), ...half([...q].reverse())];
}

const hex = (c: string): number[] => {
  if (c[0] !== "#") return (c.match(/[\d.]+/g) ?? ["0", "0", "0"]).slice(0, 3).map(Number);
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const mix = (a: string, b: string, t: number) => {
  const x = hex(a);
  const y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`;
};

/** Fyll en polygon med en egen färg och dra konturen i lägets tusch. */
export function face(p: Pen, pts: P[], fill: string, o: { lw?: number; stroke?: boolean; alpha?: number } = {}) {
  if (pts.length < 3) return;
  const c = p.ctx;
  const L = p.look;
  c.save();
  c.lineJoin = "round";
  p.path(pts);
  c.globalAlpha = o.alpha ?? 1;
  c.fillStyle = fill;
  c.fill();
  c.globalAlpha = 1;
  if (o.stroke !== false && L.lw > 0) {
    p.path(pts);
    c.strokeStyle = L.ink;
    c.globalAlpha = L.mode === "night" ? 0.5 : L.mode === "wash" ? 0.8 : 1;
    c.lineWidth = o.lw ?? L.lw;
    c.stroke();
  }
  c.restore();
}

/** Akvarellens ojämna pigment: några lätta, förskjutna lager innanför formen. */
export function pigment(p: Pen, pts: P[], color: string, k = 1) {
  if (p.look.mode !== "wash" || pts.length < 3) return;
  const c = p.ctx;
  c.save();
  p.path(pts);
  c.clip();
  const xs = pts.map((q) => q.x);
  const ys = pts.map((q) => q.y);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const n = Math.max(3, Math.round(((x1 - x0) * (y1 - y0)) / 26));
  for (let i = 0; i < Math.min(60, n); i++) {
    const x = x0 + p.r() * (x1 - x0);
    const y = y0 + p.r() * (y1 - y0);
    const r = (0.8 + p.r() * 2.6) * p.S;
    const g = c.createRadialGradient(p.X(x), p.Y(y), 0, p.X(x), p.Y(y), r);
    const m = mix(color, color, 0).slice(4, -1);
    g.addColorStop(0, `rgba(${m},1)`);
    g.addColorStop(1, `rgba(${m},0)`);
    c.globalAlpha = 0.09 * k;
    c.fillStyle = g;
    c.fillRect(p.X(x) - r, p.Y(y) - r, 2 * r, 2 * r);
  }
  c.restore();
}

export const isNight = (L: Look) => L.mode === "night";
