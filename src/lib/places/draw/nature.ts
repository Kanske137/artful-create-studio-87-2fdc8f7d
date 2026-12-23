// Omgivningen runt landmärkena: himmel, träd, vatten och mark i de fyra
// utseendena. Allt ritas i tavlans egna pixlar (900 på kortsidan) och är
// deterministiskt, så att förhandsvisning och tryckfil blir lika.
import type { Ctx, P, PlaceMode } from "./kit";
import { mix } from "./persp";

/** Ytan: (0, 0)–(w, h) är tavlans framsida, ox/oy/ow/oh även utfall och canvasens kant. */
export interface Stage {
  ctx: Ctx;
  w: number;
  h: number;
  ox: number;
  oy: number;
  ow: number;
  oh: number;
  r: () => number;
  /** Skärmpixlar per tavelpixel. */
  px: number;
  detail: boolean;
}

const gauss = (r: () => number) => (r() + r() + r() + r() - 2) * 0.86;
export const trace = (c: Ctx, pts: P[], close = true) => {
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  if (close) c.closePath();
};
/** Ellips som polygon, med valfri ojämnhet. */
export const oval = (x: number, y: number, rx: number, ry: number, n = 14, r?: () => number, rough = 0): P[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = r ? 1 + (r() - 0.5) * rough : 1;
    return { x: x + Math.cos(a) * rx * k, y: y + Math.sin(a) * ry * k };
  });

// ------------------------------------------------------------ akvarell

interface W extends P {
  /** Hur mycket kanten efter punkten flyter: vissa kanter blir skarpa, andra mjuka. */
  v: number;
}

/** Delar varje kant på mitten och flyttar mitten slumpvis, mest där kanten flyter. */
function deform(pts: W[], r: () => number, k: number): W[] {
  const out: W[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = 0.35 + r() * 0.3;
    const g = gauss(r) * k * a.v;
    out.push(a, { x: a.x + dx * t - dy * g, y: a.y + dy * t + dx * g, v: a.v * (0.75 + r() * 0.5) });
  }
  return out;
}

export interface WashOpts {
  layers?: number;
  /** Hur täckande färgen är i mitten (0–1). */
  strength?: number;
  /** Hur ojämn kanten är. */
  rough?: number;
  /** Hur mjukt lagren glider isär (0 = skarp kant). */
  soft?: number;
}

/** Akvarellfläck: många tunna lager med olika kant ovanpå varandra, som när färg torkar på papper. */
export function blob(st: Stage, pts: P[], color: string, o: WashOpts = {}) {
  const c = st.ctx;
  const r = st.r;
  const rough = o.rough ?? 0.24;
  const soft = o.soft ?? 0.05;
  const strength = o.strength ?? 0.6;
  // Varje lager täcker minst 5 %: tunnare lager avrundas i dukens åtta bitar och färgen drar iväg.
  const most = Math.max(3, Math.floor(Math.log(1 - strength) / Math.log(0.95)));
  const n = Math.min(most, st.detail ? (o.layers ?? 24) : Math.max(4, Math.round((o.layers ?? 24) / 5)));
  const alpha = 1 - Math.pow(1 - strength, 1 / n);
  const cx = pts.reduce((t, q) => t + q.x, 0) / pts.length;
  const cy = pts.reduce((t, q) => t + q.y, 0) / pts.length;
  let base: W[] = pts.map((q) => ({ ...q, v: 0.35 + r() * 1.3 }));
  for (let i = 0; i < (pts.length > 40 ? 1 : 2); i++) base = deform(base, r, rough);
  c.save();
  c.fillStyle = color;
  c.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const k = 1 + soft * (1 - (2 * i) / n) + (r() - 0.5) * soft;
    let q: W[] = base.map((e) => ({ x: cx + (e.x - cx) * k, y: cy + (e.y - cy) * k, v: e.v }));
    for (let m = 0; m < (st.detail ? 3 : 1); m++) q = deform(q, r, rough * 0.9);
    trace(c, q);
    c.fill();
  }
  // Pigmentet samlas i kanten när vattnet torkar, och korn blir kvar i papperets gropar.
  if (st.detail) {
    const xs = base.map((q) => q.x);
    const ys = base.map((q) => q.y);
    const [ax, bx, ay, by] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const area = (bx - ax) * (by - ay);
    if (area < 60000) {
      c.strokeStyle = mix(color, "#20262C", 0.3);
      c.lineWidth = 1;
      c.globalAlpha = 0.13 * strength;
      trace(c, deform(deform(base, r, rough * 0.7), r, rough * 0.7));
      c.stroke();
    }
    if (area > 9000) {
      trace(c, base);
      c.clip();
      const m = Math.min(260, Math.round(area / 1500));
      for (let i = 0; i < m; i++) {
        const x = ax + r() * (bx - ax);
        const y = ay + r() * (by - ay);
        const s = 3 + r() * r() * 34;
        const light = r() < 0.55;
        const g = c.createRadialGradient(x, y, 0, x, y, s);
        const rgb = mix(color, light ? "#FFFFFF" : "#2C3A44", light ? 0.6 : 0.25).slice(4, -1);
        g.addColorStop(0, `rgba(${rgb},${light ? 0.16 : 0.09})`);
        g.addColorStop(0.7, `rgba(${rgb},${light ? 0.1 : 0.05})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        c.globalAlpha = 1;
        c.fillStyle = g;
        c.fillRect(x - s, y - s, 2 * s, 2 * s);
      }
    }
  }
  c.restore();
}

// ------------------------------------------------------------ träd

export interface TreeTones {
  light: string;
  mid: string;
  dark: string;
  trunk: string;
  ink: string;
}

/** Ett lövträd med foten i (x, y) och höjden h. */
export function tree(st: Stage, x: number, y: number, h: number, mode: PlaceMode, t: TreeTones, wide = 1) {
  const c = st.ctx;
  const r = st.r;
  const rw = h * 0.36 * wide;
  const cy = y - h * 0.58;
  const rh = h * 0.44;
  c.save();
  if (mode === "wash") {
    c.globalAlpha = 0.55;
    c.strokeStyle = t.trunk;
    c.lineWidth = Math.max(1, h * 0.035);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + h * 0.01, y - h * 0.2, x - h * 0.01, y - h * 0.45);
    c.stroke();
    c.globalAlpha = 1;
    blob(st, oval(x, cy, rw, rh, 12, r, 0.35), t.mid, { layers: 9, strength: 0.62, rough: 0.34 });
    const n = st.detail ? 9 : 4;
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * 0.72;
      const s = h * (0.07 + r() * 0.1);
      const px = x + Math.cos(a) * rw * d;
      const py = cy + Math.sin(a) * rh * d;
      const lit = (px - x) / rw + (py - cy) / rh < 0.1;
      blob(st, oval(px, py, s, s * 0.8, 8, r, 0.4), lit ? t.light : t.dark, { layers: 5, strength: 0.42, rough: 0.4 });
    }
  } else if (mode === "retro") {
    c.fillStyle = t.trunk;
    c.fillRect(x - h * 0.022, y - h * 0.4, h * 0.044, h * 0.4);
    const lumps = Array.from({ length: 7 }, (_, i) => {
      const a = -Math.PI / 2 + ((i - 3) / 3) * 2.2;
      return { x: x + Math.cos(a) * rw * 0.56, y: cy + Math.sin(a) * rh * 0.52, r: rw * (0.46 + r() * 0.12) };
    });
    for (const [col, dx, k] of [
      [t.mid, 0, 1],
      [t.light, -rw * 0.12, 0.8],
    ] as const) {
      c.fillStyle = col;
      c.beginPath();
      for (const q of lumps) {
        if (k < 1 && q.x > x + rw * 0.1) continue;
        c.moveTo(q.x + dx + q.r * k, q.y - (1 - k) * rh * 0.3);
        c.arc(q.x + dx, q.y - (1 - k) * rh * 0.3, q.r * k, 0, Math.PI * 2);
      }
      c.ellipse(x + dx, cy, rw * 0.72 * k, rh * 0.8 * k, 0, 0, Math.PI * 2);
      c.fill();
    }
  } else if (mode === "night") {
    c.fillStyle = t.dark;
    c.fillRect(x - h * 0.02, y - h * 0.4, h * 0.04, h * 0.4);
    c.beginPath();
    c.ellipse(x, cy, rw * 0.9, rh * 0.92, 0, 0, Math.PI * 2);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + r() * 0.2;
      const q = h * (0.05 + r() * 0.06);
      const ex = x + Math.cos(a) * rw * 0.88;
      const ey = cy + Math.sin(a) * rh * 0.9;
      c.moveTo(ex + q, ey);
      c.arc(ex, ey, q, 0, Math.PI * 2);
    }
    c.fill();
    // Månljus på vänstra sidan.
    c.fillStyle = t.light;
    c.globalAlpha = 0.3;
    for (let i = 0; i < (st.detail ? 26 : 0); i++) {
      const a = Math.PI * (0.7 + r() * 0.75);
      const d = 0.5 + r() * 0.42;
      c.beginPath();
      c.arc(x + Math.cos(a) * rw * d, cy + Math.sin(a) * rh * d, h * (0.012 + r() * 0.018), 0, 7);
      c.fill();
    }
  } else {
    // Linje: krona av små bågar, några inre krumelurer och ett par streck på skuggsidan.
    c.strokeStyle = t.ink;
    c.lineCap = "round";
    c.lineJoin = "round";
    const lw = Math.max(0.7, h * 0.009);
    c.lineWidth = lw;
    c.globalAlpha = 0.85;
    c.beginPath();
    c.moveTo(x - h * 0.018, y);
    c.lineTo(x - h * 0.012, y - h * 0.24);
    c.moveTo(x + h * 0.022, y);
    c.lineTo(x + h * 0.014, y - h * 0.24);
    c.stroke();
    // Kronan byggs av fem till sju klumpar, de bakre först, var och en med lövkant.
    const lumps = [
      [0, -0.55, 0.62],
      [-0.58, -0.18, 0.56],
      [0.56, -0.22, 0.58],
      [-0.68, 0.36, 0.46],
      [0.7, 0.32, 0.48],
      [-0.12, 0.12, 0.66],
      [0.22, 0.5, 0.5],
    ] as const;
    c.fillStyle = t.mid;
    for (const [lx, ly, k] of lumps) {
      const ex = x + (lx + (r() - 0.5) * 0.16) * rw * 0.62;
      const ey = cy + (ly + (r() - 0.5) * 0.14) * rh * 0.62;
      const er = Math.min(rw, rh) * k * (0.95 + r() * 0.2);
      const m = 11 + Math.floor(r() * 4);
      const a0 = r() * 6;
      const pts = Array.from({ length: m }, (_, i) => {
        const a = a0 + (i / m) * Math.PI * 2;
        const q = er * (0.93 + r() * 0.14);
        return { x: ex + Math.cos(a) * q * 1.08, y: ey + Math.sin(a) * q * 0.94 };
      });
      c.beginPath();
      c.moveTo(pts[0]!.x, pts[0]!.y);
      for (let i = 1; i <= m; i++) {
        const a = pts[i - 1]!;
        const b = pts[i % m]!;
        const mx = (a.x + b.x) / 2 - ex;
        const my = (a.y + b.y) / 2 - ey;
        const l = Math.hypot(mx, my) || 1;
        c.quadraticCurveTo(ex + mx * (1 + (er * 0.3) / l), ey + my * (1 + (er * 0.3) / l), b.x, b.y);
      }
      c.globalAlpha = 1;
      c.fill();
      c.globalAlpha = 0.8;
      c.lineWidth = lw;
      c.stroke();
      if (!st.detail) continue;
      // Skuggsidan: korta snedstreck innanför kanten nere till höger.
      c.lineWidth = lw * 0.6;
      c.globalAlpha = 0.34;
      c.beginPath();
      for (let i = 0; i < 9; i++) {
        const a = 0.15 + (i / 8) * 1.25;
        const d = er * (0.86 - r() * 0.06);
        const q = er * (0.14 + r() * 0.16);
        const px = ex + Math.cos(a) * d;
        const py = ey + Math.sin(a) * d * 0.88;
        c.moveTo(px, py);
        c.lineTo(px - q * 0.75, py - q * 0.55);
      }
      c.stroke();
    }
  }
  c.restore();
}

export const TREES: Record<PlaceMode, TreeTones> = {
  line: { light: "#F7F3EC", mid: "#F7F3EC", dark: "#2B2723", trunk: "#2B2723", ink: "#2B2723" },
  wash: { light: "#B9C486", mid: "#8FA66A", dark: "#5C7A52", trunk: "#6B5A48", ink: "#3A332C" },
  night: { light: "#3C5674", mid: "#101E2C", dark: "#0A1522", trunk: "#08111C", ink: "#8FA6C8" },
  retro: { light: "#5E9C7C", mid: "#33705E", dark: "#24564A", trunk: "#24403C", ink: "#23403F" },
};

// ------------------------------------------------------------ himmel

/** Natthimmel: från mörkt upptill till blåare vid horisonten, stjärnor och måne. */
export function nightSky(st: Stage, horizon: number, moon: { x: number; y: number; r: number } | null, avoid?: (x: number, y: number) => boolean) {
  const c = st.ctx;
  const g = c.createLinearGradient(0, st.oy, 0, horizon);
  g.addColorStop(0, "#070F20");
  g.addColorStop(0.55, "#122444");
  g.addColorStop(0.88, "#29466E");
  g.addColorStop(1, "#3E5F86");
  c.save();
  c.fillStyle = g;
  c.fillRect(st.ox, st.oy, st.ow, horizon - st.oy + 1);
  const n = Math.round((st.ow * (horizon - st.oy)) / 2300);
  for (let i = 0; i < n; i++) {
    const x = st.ox + st.r() * st.ow;
    const y = st.oy + Math.pow(st.r(), 1.35) * (horizon - st.oy) * 0.94;
    const k = st.r();
    const s = 0.5 + k * k * 1.5;
    const a = 0.3 + st.r() * 0.65;
    if (avoid?.(x, y)) continue;
    if (moon && Math.hypot(x - moon.x, y - moon.y) < moon.r * 2.2) continue;
    c.globalAlpha = a * Math.min(1, (horizon - y) / (horizon * 0.25));
    c.fillStyle = k > 0.8 ? "#FFF1CF" : "#E6EEFA";
    c.beginPath();
    c.arc(x, y, s, 0, 7);
    c.fill();
    if (k > 0.965 && st.detail) {
      c.lineWidth = 0.6;
      c.strokeStyle = "#E6EEFA";
      c.globalAlpha *= 0.6;
      c.beginPath();
      c.moveTo(x - s * 4, y);
      c.lineTo(x + s * 4, y);
      c.moveTo(x, y - s * 4);
      c.lineTo(x, y + s * 4);
      c.stroke();
    }
  }
  if (moon) {
    const m = c.createRadialGradient(moon.x, moon.y, moon.r * 0.9, moon.x, moon.y, moon.r * 4.6);
    m.addColorStop(0, "rgba(255,240,205,0.34)");
    m.addColorStop(0.16, "rgba(255,240,205,0.17)");
    m.addColorStop(0.36, "rgba(255,240,205,0.075)");
    m.addColorStop(0.62, "rgba(255,240,205,0.025)");
    m.addColorStop(1, "rgba(255,240,205,0)");
    c.globalAlpha = 1;
    c.fillStyle = m;
    c.fillRect(moon.x - moon.r * 5, moon.y - moon.r * 5, moon.r * 10, moon.r * 10);
    c.fillStyle = "#F8EBCB";
    c.beginPath();
    c.arc(moon.x, moon.y, moon.r, 0, 7);
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = "#D9C7A0";
    for (const [dx, dy, s, a] of [
      [-0.35, -0.2, 0.3, 0.5],
      [0.2, -0.45, 0.2, 0.4],
      [0.05, 0.25, 0.34, 0.4],
      [0.5, 0.15, 0.16, 0.45],
      [-0.5, 0.4, 0.14, 0.4],
    ] as const) {
      c.globalAlpha = a;
      c.beginPath();
      c.arc(moon.x + dx * moon.r, moon.y + dy * moon.r, s * moon.r, 0, 7);
      c.fill();
    }
    c.restore();
  }
  c.restore();
}

/** Solstrålar från (x, y), i två toner, som på gamla resaffischer. */
export function rays(st: Stage, x: number, y: number, bottom: number, a: string, b: string, n = 28) {
  const c = st.ctx;
  c.save();
  c.beginPath();
  c.rect(st.ox, st.oy, st.ow, bottom - st.oy);
  c.clip();
  c.fillStyle = a;
  c.fillRect(st.ox, st.oy, st.ow, bottom - st.oy);
  c.fillStyle = b;
  const R = Math.hypot(st.ow, st.oh) * 1.2;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2 + 0.06;
    const d = Math.PI / n / 1.02;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(t) * R, y + Math.sin(t) * R);
    c.lineTo(x + Math.cos(t + d) * R, y + Math.sin(t + d) * R);
    c.closePath();
    c.fill();
  }
  c.restore();
}

/** Platt moln med rak undersida. */
export function flatCloud(st: Stage, x: number, y: number, w: number, color: string) {
  const c = st.ctx;
  c.save();
  c.fillStyle = color;
  c.beginPath();
  const h = w * 0.2;
  for (const [dx, k] of [
    [-0.34, 0.62],
    [-0.12, 1],
    [0.12, 0.82],
    [0.34, 0.5],
  ] as const) {
    c.moveTo(x + dx * w + h * k, y);
    c.arc(x + dx * w, y, h * k, Math.PI, 0);
  }
  c.moveTo(x - w * 0.5, y);
  c.rect(x - w * 0.5, y - 0.5, w, h * 0.16);
  c.fill();
  c.restore();
}

/** Polygonen med ojämn kant, för klippning av speglingen. */
export function ragged(st: Stage, pts: P[], rough = 0.12, times = 3): P[] {
  let q: W[] = pts.map((e) => ({ ...e, v: 0.5 + st.r() }));
  for (let i = 0; i < times; i++) q = deform(q, st.r, rough);
  return q;
}

/** Akvarellhimmel: ljusblå fläckar med vita luckor och en varm ton vid horisonten. */
export function washSky(st: Stage, x0: number, x1: number, y0: number, y1: number, blue = "#A6CCE2", warm = "#F4D2AE") {
  const w = x1 - x0;
  const h = y1 - y0;
  const r = st.r;
  const cx = (x0 + x1) / 2;
  const deep = mix(blue, "#4F8DB8", 0.5);
  blob(st, oval(cx, y1 - h * 0.1, w * 0.42, h * 0.16, 12, r, 0.3), warm, { strength: 0.55, rough: 0.28, soft: 0.22, layers: 30 });
  blob(st, oval(cx - w * 0.02, y0 + h * 0.42, w * 0.43, h * 0.38, 13, r, 0.3), blue, { strength: 0.46, rough: 0.27, soft: 0.16, layers: 38 });
  blob(st, oval(x0 + w * 0.26, y0 + h * 0.24, w * 0.2, h * 0.14, 10, r, 0.4), deep, { strength: 0.34, rough: 0.3, soft: 0.3 });
  blob(st, oval(x0 + w * 0.74, y0 + h * 0.36, w * 0.19, h * 0.13, 10, r, 0.4), deep, { strength: 0.32, rough: 0.3, soft: 0.3 });
  blob(st, oval(x0 + w * 0.45, y0 + h * 0.62, w * 0.24, h * 0.08, 10, r, 0.4), mix(blue, "#FFFFFF", 0.2), { strength: 0.4, rough: 0.3, soft: 0.3 });
}

// ------------------------------------------------------------ vatten

/** Vågiga band under vattenlinjen; speglingen syns bara i banden. */
export function ripple(st: Stage, x0: number, x1: number, y0: number, y1: number, o: { first?: number; gap?: number; grow?: number; amp?: number } = {}) {
  const c = st.ctx;
  c.beginPath();
  let y = y0;
  let k = 0;
  const step = st.detail ? 9 : 24;
  while (y < y1) {
    const t = (y - y0) / Math.max(1, y1 - y0);
    const band = (o.first ?? 5) * (1 + t * (o.grow ?? 0.6));
    const gap = (o.gap ?? 1.2) * (1 + t * 3.2);
    const amp = (o.amp ?? 1.1) * (0.6 + t * 1.6);
    const ph = k * 1.93;
    const len = 34 + ((k * 37) % 23);
    const at = (x: number, base: number) => base + Math.sin(x / len + ph) * amp + Math.sin(x / (len * 0.37) + ph * 2.1) * amp * 0.4;
    c.moveTo(x0, at(x0, y));
    for (let x = x0 + step; x < x1; x += step) c.lineTo(x, at(x, y));
    c.lineTo(x1, at(x1, y));
    c.lineTo(x1, at(x1, y + band));
    for (let x = x1 - step; x > x0; x -= step) c.lineTo(x, at(x, y + band));
    c.lineTo(x0, at(x0, y + band));
    c.closePath();
    y += band + gap;
    k++;
  }
}

/** Korta vågstreck, tätare nära stranden och längre ut mot betraktaren. */
export function waves(st: Stage, x0: number, x1: number, y0: number, y1: number, color: string, o: { n?: number; alpha?: number; lw?: number } = {}) {
  const c = st.ctx;
  const n = Math.round((o.n ?? 90) * (st.detail ? 1 : 0.4));
  c.save();
  c.strokeStyle = color;
  c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const t = Math.pow(st.r(), 1.25);
    const y = y0 + t * (y1 - y0);
    const l = 8 + t * 46 * (0.4 + st.r());
    const x = x0 + st.r() * (x1 - x0 - l);
    c.lineWidth = (o.lw ?? 0.9) * (0.7 + t * 0.9);
    c.globalAlpha = (o.alpha ?? 0.5) * (0.45 + st.r() * 0.55);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + l * 0.25, y - 1.2 - t * 1.4, x + l * 0.5, y);
    c.quadraticCurveTo(x + l * 0.75, y + 1.2 + t * 1.4, x + l, y);
    c.stroke();
  }
  c.restore();
}
