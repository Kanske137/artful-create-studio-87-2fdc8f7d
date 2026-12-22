// Hjärnan sedd från vänster sida (pannloben till vänster på bilden):
// storhjärnans lober, de stora fårorna (centralfåran, sylviska fåran),
// vindlingar ritade som ett flödesfält, lillhjärnan och hjärnstammen.
//
// Enheter: ungefär millimeter, origo mitt i storhjärnan, y nedåt.
import { rng } from "@/lib/kids/colors";
import { V, type P } from "@/lib/nature/draw/flowers";
import { spline, inside } from "@/lib/nature/draw/creatures";

type Ctx = CanvasRenderingContext2D;

const sp = (pts: Array<[number, number]>, n = 8, closed = true) => spline(pts.map(([x, y]) => V(x, y)), n, closed);

/** Storhjärnans kontur. */
export const CEREBRUM: P[] = sp([
  [-86, 2], [-84, -22], [-72, -44], [-50, -60], [-22, -67], [8, -67], [36, -61], [60, -48], [77, -30], [87, -8], [88, 12],
  [81, 28], [68, 38], [50, 43], [28, 45], [6, 47], [-14, 47], [-28, 44], [-38, 38], [-41, 28], [-46, 22], [-60, 21], [-74, 17], [-83, 11],
]);

/** Lillhjärnan (överkanten ligger dold under storhjärnan) och hjärnstammen med ponsens utbuktning framåt. */
export const CEREBELLUM: P[] = sp([[26, 50], [34, 42], [48, 38], [62, 34], [74, 30], [82, 30], [86, 40], [85, 53], [79, 65], [67, 73], [52, 76], [39, 73], [30, 66]]);
export const STEM: P[] = sp([[6, 40], [20, 40], [30, 48], [32, 62], [30, 74], [27, 86], [25, 100], [16, 100], [14, 88], [10, 79], [2, 72], [-3, 62], [-2, 50]]);
/** Lillhjärnsstjälkens fäste: vecken ligger i bågar runt den här punkten. */
const HILUM = V(28, 55);

/** De stora fårorna. */
export const SULCI: Record<string, P[]> = {
  lateral: sp([[-41, 24], [-28, 17], [-12, 11], [4, 6], [18, 1], [28, -6], [33, -14]], 8, false),
  central: sp([[10, -67], [6, -56], [8, -46], [2, -36], [3, -26], [-4, -16], [-8, -6], [-12, 4]], 8, false),
  precentral: sp([[-6, -66], [-10, -54], [-8, -44], [-14, -34], [-13, -24], [-20, -14], [-24, -4], [-26, 6]], 8, false),
  postcentral: sp([[24, -64], [21, -52], [23, -42], [18, -32], [19, -22], [13, -12], [10, -2]], 8, false),
  superiorFrontal: sp([[-12, -46], [-30, -46], [-48, -44], [-64, -38], [-74, -28]], 8, false),
  inferiorFrontal: sp([[-16, -24], [-34, -22], [-52, -18], [-68, -10], [-78, -2]], 8, false),
  intraparietal: sp([[20, -36], [34, -38], [48, -32], [58, -22], [68, -12]], 8, false),
  superiorTemporal: sp([[-36, 32], [-18, 26], [0, 22], [18, 17], [34, 10], [48, 2]], 8, false),
  inferiorTemporal: sp([[-30, 41], [-10, 38], [10, 35], [30, 32], [48, 28], [62, 22]], 8, false),
  parietoOccipital: sp([[60, -50], [63, -40], [66, -32]], 6, false),
  lunate: sp([[70, -18], [74, -4], [72, 10], [68, 24]], 6, false),
};

/** Loberna som polygoner (klipps mot storhjärnans kontur). */
export const LOBES: Record<"frontal" | "parietal" | "temporal" | "occipital", P[]> = {
  frontal: sp([[-120, -120], [12, -120], [10, -67], [6, -56], [8, -46], [2, -36], [3, -26], [-4, -16], [-8, -6], [-12, 8], [-28, 17], [-41, 24], [-46, 60], [-120, 60]], 3),
  parietal: sp([[12, -120], [62, -120], [62, -50], [64, -30], [64, -6], [48, 0], [33, -10], [28, -6], [18, 1], [4, 6], [-12, 8], [-8, -6], [-4, -16], [3, -26], [2, -36], [8, -46], [6, -56], [10, -67]], 3),
  temporal: sp([[-41, 24], [-28, 17], [-12, 8], [4, 6], [18, 1], [28, -6], [33, -10], [48, 0], [64, -6], [66, 20], [64, 60], [-46, 60]], 3),
  occipital: sp([[62, -120], [140, -120], [140, 80], [64, 60], [66, 20], [64, -6], [64, -30], [62, -50]], 3),
};

export type BrainMode = "color" | "line" | "vintage";

interface Pal {
  lobes: Record<keyof typeof LOBES, string>;
  base: string;
  dark: string;
  light: string;
  cerebellum: string;
  stem: string;
  line: string;
}

const COLOR: Pal = {
  lobes: { frontal: "#7FA7D1", parietal: "#F0C861", temporal: "#8DC08F", occipital: "#E59A8C" },
  base: "#F3D5C9",
  dark: "#8C5A50",
  light: "#FFF6F0",
  cerebellum: "#B99BCF",
  stem: "#C9B8A6",
  line: "#5A3A33",
};
const NATURAL: Pal = {
  lobes: { frontal: "#EBC3B7", parietal: "#E8BDB0", temporal: "#E5B7A9", occipital: "#E8BDB0" },
  base: "#ECC5B9",
  dark: "#9A6458",
  light: "#FFF2EC",
  cerebellum: "#DDB1A4",
  stem: "#D9B7A6",
  line: "#5E3A33",
};

export interface BrainOpts {
  S: number;
  ox: number;
  oy: number;
  mode?: BrainMode;
  /** Färglägg loberna (annars naturlig hjärnfärg). */
  lobes?: boolean;
  ink?: string;
  paper?: string;
  seed?: number;
}

export function drawBrain(ctx: Ctx, o: BrainOpts): void {
  const { S, ox, oy } = o;
  const mode = o.mode ?? "color";
  const line = mode !== "color";
  const pal = o.lobes ? COLOR : NATURAL;
  const ink = o.ink ?? (mode === "vintage" ? "#3B2A1E" : line ? "#2B2620" : pal.line);
  const paper = o.paper ?? "#FFFFFF";
  const r = rng(o.seed ?? 8);
  const X = (p: P) => ox + p.x * S;
  const Y = (p: P) => oy + p.y * S;
  const path = (pts: P[], close = true) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p))));
    if (close) ctx.closePath();
  };
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Hjärnstam och lillhjärna bakom storhjärnan.
  const blob = (shape: P[], fill: string) => {
    path(shape);
    if (!line) {
      const c = shape.reduce((a, p) => V(a.x + p.x / shape.length, a.y + p.y / shape.length), V(0, 0));
      const g = ctx.createRadialGradient(X(V(c.x - 6, c.y - 6)), Y(V(c.x - 6, c.y - 6)), 2, X(c), Y(c), 30 * S);
      g.addColorStop(0, pal.light);
      g.addColorStop(0.5, fill);
      g.addColorStop(1, pal.dark);
      ctx.fillStyle = g;
    } else ctx.fillStyle = paper;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(0.8, 0.45 * S);
    ctx.stroke();
  };
  blob(STEM, pal.stem);
  // Ponsens tvärgående fibrer.
  ctx.save();
  path(STEM);
  ctx.clip();
  ctx.strokeStyle = ink;
  ctx.globalAlpha = line ? 0.4 : 0.25;
  for (let y = 48; y < 72; y += 2.2) {
    ctx.beginPath();
    ctx.moveTo(X(V(-6, y)), Y(V(-6, y)));
    ctx.quadraticCurveTo(X(V(12, y + 2.5)), Y(V(12, y + 2.5)), X(V(30, y)), Y(V(30, y)));
    ctx.lineWidth = Math.max(0.5, 0.15 * S);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  blob(CEREBELLUM, pal.cerebellum);
  // Lillhjärnans veck: täta bågar som följer kanten, samlade kring stjälkens fäste.
  ctx.save();
  path(CEREBELLUM);
  ctx.clip();
  const FOLIA = 30;
  const rf = rng((o.seed ?? 8) + 101);
  for (let i = 1; i < FOLIA; i++) {
    const f = 1 - i / FOLIA;
    const ph = rf() * 6.28;
    const pts = CEREBELLUM.map((p, k) => {
      const wob = 0.35 * Math.sin(k * 0.9 + ph);
      return V(HILUM.x + (p.x - HILUM.x) * f + wob, HILUM.y + (p.y - HILUM.y) * f + wob * 0.6);
    });
    if (!line) {
      // Fåra (mörk) med en ljus kant ovanför, som på storhjärnans vindlingar.
      ctx.beginPath();
      pts.forEach((p, k) => (k ? ctx.lineTo(X(V(p.x + 0.25, p.y + 0.35)), Y(V(p.x + 0.25, p.y + 0.35))) : ctx.moveTo(X(V(p.x + 0.25, p.y + 0.35)), Y(V(p.x + 0.25, p.y + 0.35)))));
      ctx.closePath();
      ctx.strokeStyle = "rgba(70,30,40,0.22)";
      ctx.lineWidth = Math.max(0.8, 0.9 * S);
      ctx.stroke();
      ctx.beginPath();
      pts.forEach((p, k) => (k ? ctx.lineTo(X(V(p.x - 0.5, p.y - 0.6)), Y(V(p.x - 0.5, p.y - 0.6))) : ctx.moveTo(X(V(p.x - 0.5, p.y - 0.6)), Y(V(p.x - 0.5, p.y - 0.6)))));
      ctx.closePath();
      ctx.strokeStyle = "rgba(255,250,248,0.2)";
      ctx.lineWidth = Math.max(0.5, 0.35 * S);
      ctx.stroke();
    }
    path(pts);
    ctx.strokeStyle = ink;
    ctx.globalAlpha = line ? 0.6 : i % 6 === 0 ? 0.75 : 0.5;
    ctx.lineWidth = Math.max(0.5, (i % 6 === 0 ? 0.3 : 0.2) * S);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  path(CEREBELLUM);
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(0.8, 0.45 * S);
  ctx.stroke();
  // Storhjärnan: lobernas färger, klippta till konturen.
  path(CEREBRUM);
  if (!line) {
    ctx.fillStyle = pal.base;
    ctx.fill();
    ctx.save();
    path(CEREBRUM);
    ctx.clip();
    for (const [k, poly] of Object.entries(LOBES)) {
      path(poly);
      ctx.fillStyle = pal.lobes[k as keyof typeof LOBES];
      ctx.fill();
    }
    // Rundning: ljus upptill till vänster, mörkare mot kanterna.
    const g = ctx.createRadialGradient(X(V(-20, -30)), Y(V(-20, -30)), 10 * S, X(V(0, -5)), Y(V(0, -5)), 100 * S);
    g.addColorStop(0, "rgba(255,255,255,0.28)");
    g.addColorStop(0.6, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(60,20,20,0.32)");
    ctx.fillStyle = g;
    ctx.fillRect(X(V(-100, -80)), Y(V(-100, -80)), 200 * S, 140 * S);
    ctx.restore();
  } else {
    ctx.fillStyle = paper;
    ctx.fill();
  }

  // Vindlingarna: jämnt utspridda, slingrande fåror (strömlinjer i ett
  // brusigt flödesfält) inom varje lob, så att ytan blir en labyrint av vindlingar.
  const waves = Array.from({ length: 6 }, () => ({ kx: (r() - 0.5) * 0.16, ky: (r() - 0.5) * 0.16, p: r() * Math.PI * 2, a: 0.35 + r() * 0.35 }));
  const noise = (p: P) => waves.reduce((acc, w) => acc + w.a * Math.sin(p.x * w.kx + p.y * w.ky + w.p), 0);
  const dirOf = (p: P): number => {
    // Kring centralfåran går vindlingarna lodrätt, annars längs hjärnan.
    const nearCentral = Math.exp(-Math.pow((p.x + p.y * 0.22 - 2) / 16, 2));
    const temporal = p.y > 14 - p.x * 0.18 ? 1 : 0;
    const base = temporal ? -0.18 : 0.05;
    const wild = p.x > 30 ? 2.6 : 2.0;
    return base * (1 - nearCentral) + nearCentral * 1.8 + wild * noise(p);
  };
  ctx.save();
  path(CEREBRUM);
  ctx.clip();
  const lobeOf = (p: P) => Object.values(LOBES).find((poly) => inside(poly, p.x, p.y));
  const DSEP = 5.3;
  const DTEST = 2.5;
  const STEP = 0.8;
  const cell = DSEP;
  const grid = new Map<string, P[]>();
  const key = (x: number, y: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  const near = (p: P, d: number) => {
    const gx = Math.floor(p.x / cell);
    const gy = Math.floor(p.y / cell);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const q of grid.get(`${gx + i},${gy + j}`) ?? []) if ((q.x - p.x) ** 2 + (q.y - p.y) ** 2 < d * d) return true;
    return false;
  };
  // Håll avstånd även till de stora fårorna.
  for (const pts of Object.values(SULCI)) for (const q of pts) (grid.get(key(q.x, q.y)) ?? grid.set(key(q.x, q.y), []).get(key(q.x, q.y))!).push(q);
  const seeds: P[] = [];
  for (let y = -66; y < 48; y += DSEP * 0.7) for (let x = -86; x < 90; x += DSEP * 0.7) seeds.push(V(x + (r() - 0.5) * 3, y + (r() - 0.5) * 3));
  for (let i = seeds.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [seeds[i], seeds[j]] = [seeds[j]!, seeds[i]!];
  }
  const lines: P[][] = [];
  for (const sd of seeds) {
    if (!inside(CEREBRUM, sd.x, sd.y) || near(sd, DSEP)) continue;
    const lobe = lobeOf(sd);
    if (!lobe) continue;
    const halves: P[][] = [];
    for (const sgn of [1, -1]) {
      const pts: P[] = [];
      let p = sd;
      for (let k = 0; k < 70; k++) {
        const a = dirOf(p) + (sgn < 0 ? Math.PI : 0);
        const q = V(p.x + Math.cos(a) * STEP, p.y + Math.sin(a) * STEP);
        if (!inside(lobe, q.x, q.y) || !inside(CEREBRUM, q.x, q.y) || near(q, DTEST)) break;
        pts.push(q);
        p = q;
      }
      halves.push(pts);
    }
    const line = [...halves[1]!.reverse(), sd, ...halves[0]!];
    if (line.length * STEP < 5) continue;
    lines.push(line);
    for (const q of line) (grid.get(key(q.x, q.y)) ?? grid.set(key(q.x, q.y), []).get(key(q.x, q.y))!).push(q);
  }
  // Korta sidogrenar ut från fårorna, som på en riktig hjärna.
  for (const ln of lines.slice()) {
    if (ln.length < 14) continue;
    const count = Math.floor(ln.length / 18);
    for (let c = 0; c < count; c++) {
      const i = 4 + Math.floor(r() * (ln.length - 8));
      const a = ln[i - 1]!;
      const b = ln[i + 1]!;
      const ang = Math.atan2(b.y - a.y, b.x - a.x) + (r() < 0.5 ? 1 : -1) * (1.1 + r() * 0.5);
      const br: P[] = [ln[i]!];
      let p = ln[i]!;
      for (let k = 0; k < 4 + r() * 3; k++) {
        const q = V(p.x + Math.cos(ang) * STEP, p.y + Math.sin(ang) * STEP);
        if (k > 1 && near(q, DTEST * 0.8)) break;
        if (!inside(CEREBRUM, q.x, q.y)) break;
        br.push(q);
        p = q;
      }
      if (br.length > 2) lines.push(br);
    }
  }
  const ribbon = (pts: P[], w: number, dx = 0, dy = 0) => {
    // Avsmalnande band längs linjen.
    const n = pts.length;
    const left: P[] = [];
    const right: P[] = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)]!;
      const b = pts[Math.min(n - 1, i + 1)]!;
      const ux = b.x - a.x;
      const uy = b.y - a.y;
      const l = Math.hypot(ux, uy) || 1;
      const ww = (w / 2) * Math.pow(Math.sin(((i + 0.5) / n) * Math.PI), 0.45);
      left.push(V(pts[i]!.x - (uy / l) * ww + dx, pts[i]!.y + (ux / l) * ww + dy));
      right.push(V(pts[i]!.x + (uy / l) * ww + dx, pts[i]!.y - (ux / l) * ww + dy));
    }
    path([...left, ...right.reverse()]);
  };
  for (const ln of lines) {
    const pts = spline(ln.filter((_, i) => i % 2 === 0 || i === ln.length - 1), 2, false);
    if (!line) {
      ribbon(pts, 2.2, 0.35, 0.45);
      ctx.fillStyle = "rgba(96,44,40,0.26)";
      ctx.fill();
      ribbon(pts, 1.0, -0.9, -1.0);
      ctx.fillStyle = "rgba(255,250,245,0.22)";
      ctx.fill();
    }
    ribbon(pts, line ? 0.55 : 0.6);
    ctx.fillStyle = ink;
    ctx.globalAlpha = line ? 0.85 : 0.75;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // De stora fårorna, tydligare.
  for (const [k, pts] of Object.entries(SULCI)) {
    const big = k === "lateral" || k === "central";
    if (!line) {
      path(pts, false);
      ctx.strokeStyle = "rgba(80,30,28,0.35)";
      ctx.lineWidth = (big ? 2.2 : 1.5) * S;
      ctx.stroke();
    }
    path(pts, false);
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(0.8, (big ? 0.6 : 0.42) * S);
    ctx.stroke();
  }
  ctx.restore();
  path(CEREBRUM);
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1, 0.55 * S);
  ctx.stroke();
  ctx.restore();
}

/** Platser för etiketter (mm). */
export const BRAIN_ANCHORS: Record<string, P> = {
  frontal: V(-52, -28),
  parietal: V(36, -44),
  temporal: V(8, 30),
  occipital: V(78, 8),
  cerebellum: V(58, 62),
  stem: V(20, 84),
  central: V(3, -30),
  lateral: V(4, 7),
  precentral: V(-8, -50),
  postcentral: V(20, -48),
};

export const BRAIN_BOX: [number, number, number, number] = [-88, -69, 90, 100];
