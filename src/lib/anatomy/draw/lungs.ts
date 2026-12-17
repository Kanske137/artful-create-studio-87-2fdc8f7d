// Lungorna framifrån med luftvägsträdet: luftstrupen, huvudbronkerna,
// lob- och segmentbronkerna enligt anatomin och därifrån ett förgrenat träd
// som fyller lungan (som en projektion av en bronkografi eller en CT-segmentering).
//
// Enheter: ungefär millimeter. Patientens högra lunga till vänster på bilden.
import { rng } from "@/lib/kids/colors";
import { V, type P } from "@/lib/nature/draw/flowers";
import { inside } from "@/lib/nature/draw/creatures";

type Ctx = CanvasRenderingContext2D;

function bez(pts: Array<[number, number]>, n = 12): P[] {
  const out: P[] = [];
  for (let i = 0; i + 3 < pts.length; i += 3) {
    const [a, b, c, d] = [pts[i]!, pts[i + 1]!, pts[i + 2]!, pts[i + 3]!];
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const t = k / n;
      const u = 1 - t;
      out.push(V(u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]));
    }
  }
  return out;
}

/** Höger lunga (till vänster på bilden). */
export const RIGHT_LUNG: P[] = bez([
  [-38, -101],
  [-54, -99], [-71, -78], [-79, -50],
  [-87, -22], [-91, 20], [-87, 58],
  [-86, 66], [-84, 71], [-80, 71],
  [-66, 64], [-38, 52], [-15, 58],
  [-11, 40], [-9, 12], [-15, -6],
  [-19, -26], [-17, -58], [-23, -88],
  [-27, -97], [-33, -101], [-38, -101],
]);

/** Vänster lunga med hjärtinskärningen och lingulan. */
export const LEFT_LUNG: P[] = bez([
  [36, -101],
  [52, -99], [69, -78], [77, -50],
  [85, -22], [90, 20], [86, 60],
  [85, 68], [83, 73], [79, 73],
  [66, 68], [46, 60], [31, 63],
  [24, 57], [20, 46], [25, 37],
  [34, 25], [38, 6], [27, -5],
  [18, -15], [15, -50], [21, -88],
  [25, -97], [31, -101], [36, -101],
]);

/** Fissurerna (sneda och horisontella) som de syns framifrån. */
export const FISSURES: P[][] = [
  bez([[-88, -17], [-66, -14], [-42, -17], [-19, -16]]),
  bez([[-89, 9], [-74, 24], [-58, 40], [-42, 55]]),
  bez([[88, -6], [76, 12], [60, 36], [46, 60]]),
];

export interface Branch {
  a: P;
  b: P;
  /** Kontrollpunkt för en mjuk båge (fortsätter föräldragrenens riktning). */
  c?: P;
  w0: number;
  w1: number;
  gen: number;
}

/** Luftstrupen: från halsen ner till karina. */
export const TRACHEA: [P, P] = [V(1, -132), V(1, -54)];

interface Seg {
  /** Vägen från förgreningen ut till segmentets början. */
  path: Array<[number, number]>;
  w: number;
  lung: "R" | "L";
}

/** Huvud-, lob- och segmentbronker (patientens höger = vänster på bilden). */
const AIRWAYS: Seg[] = [
  // Huvudbronkerna.
  { path: [[1, -54], [-8, -47], [-16, -42]], w: 13, lung: "R" },
  { path: [[1, -54], [12, -45], [25, -36]], w: 11.5, lung: "L" },
  // Höger överlob: B1–B3.
  { path: [[-16, -42], [-25, -50], [-31, -55]], w: 8.5, lung: "R" },
  { path: [[-31, -55], [-34, -66], [-37, -76]], w: 5.6, lung: "R" },
  { path: [[-31, -55], [-42, -60], [-51, -64]], w: 5.4, lung: "R" },
  { path: [[-31, -55], [-42, -52], [-52, -46]], w: 5.4, lung: "R" },
  // Intermediärbronken, mellanloben (B4, B5) och underloben (B6–B10).
  { path: [[-16, -42], [-19, -34], [-21, -25]], w: 9, lung: "R" },
  { path: [[-21, -25], [-28, -21], [-34, -17]], w: 6.2, lung: "R" },
  { path: [[-34, -17], [-45, -13], [-56, -8]], w: 4.6, lung: "R" },
  { path: [[-34, -17], [-37, -6], [-38, 5]], w: 4.6, lung: "R" },
  { path: [[-21, -25], [-23, -15], [-25, -6]], w: 7.6, lung: "R" },
  { path: [[-25, -14], [-36, -22], [-48, -26]], w: 5, lung: "R" },
  { path: [[-25, -6], [-24, 6], [-23, 18]], w: 4.6, lung: "R" },
  { path: [[-25, -6], [-33, 6], [-40, 18]], w: 4.8, lung: "R" },
  { path: [[-25, -6], [-40, 2], [-55, 10]], w: 4.8, lung: "R" },
  { path: [[-25, -6], [-31, 12], [-34, 28]], w: 4.8, lung: "R" },
  // Vänster överlob: B1+2, B3 och lingulan (B4, B5).
  { path: [[25, -36], [30, -42], [34, -46]], w: 8, lung: "L" },
  { path: [[34, -46], [36, -58], [38, -70]], w: 5.4, lung: "L" },
  { path: [[34, -46], [45, -50], [55, -52]], w: 5.2, lung: "L" },
  { path: [[25, -36], [32, -31], [38, -27]], w: 6.4, lung: "L" },
  { path: [[38, -27], [48, -22], [58, -17]], w: 4.4, lung: "L" },
  { path: [[38, -27], [40, -15], [40, -3]], w: 4.4, lung: "L" },
  // Vänster underlob: B6 och basalsegmenten.
  { path: [[25, -36], [28, -27], [30, -18]], w: 7.6, lung: "L" },
  { path: [[30, -24], [41, -28], [52, -32]], w: 5, lung: "L" },
  { path: [[30, -18], [33, -4], [36, 9]], w: 4.8, lung: "L" },
  { path: [[30, -18], [42, -6], [54, 4]], w: 4.8, lung: "L" },
  { path: [[30, -18], [38, 2], [44, 20]], w: 4.8, lung: "L" },
];

/** Segmentens ändar: varifrån trädet förgrenar sig vidare (index i AIRWAYS). */
const SEGMENT_ENDS = [3, 4, 5, 8, 9, 11, 12, 13, 14, 15, 17, 18, 20, 21, 23, 24, 25, 26];

export interface LungModel {
  right: P[];
  left: P[];
  fissures: P[][];
  trachea: [P, P];
  /** Stora luftvägar (ritas som rör med kontur). */
  big: Branch[];
  /** Samma stora luftvägar som sammanhängande banor: [punkter, bredd]. */
  pipes: Array<[P[], number]>;
  /** Det förgrenade trädet ut i lungan. */
  fine: Branch[];
}

export function lungModel(seed = 5): LungModel {
  const r = rng(seed);
  const big: Branch[] = [];
  for (const s of AIRWAYS) {
    for (let i = 1; i < s.path.length; i++) {
      const [ax, ay] = s.path[i - 1]!;
      const [bx, by] = s.path[i]!;
      big.push({ a: V(ax, ay), b: V(bx, by), w0: s.w, w1: s.w * 0.94, gen: 1 });
    }
  }
  const fine = branchTree(r);
  const pipes: Array<[P[], number]> = [[[TRACHEA[0], TRACHEA[1]], 17], ...AIRWAYS.map((s) => [s.path.map(([x, y]) => V(x, y)), s.w] as [P[], number])];
  return { right: RIGHT_LUNG, left: LEFT_LUNG, fissures: FISSURES, trachea: TRACHEA, big, fine, pipes };
}

/**
 * Det förgrenade trädet från varje segmentbronk: tudelning med en större och
 * en mindre gren, mjuka bågar och avsmalnande bredd, inom lungans kontur.
 */
function branchTree(r: () => number, depth = 9): Branch[] {
  const out: Branch[] = [];
  const inLung = (p: P, lung: P[]) => {
    if (!inside(lung, p.x, p.y)) return false;
    for (const [dx, dy] of [[2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]] as const) if (!inside(lung, p.x + dx, p.y + dy)) return false;
    return true;
  };
  const grow = (p: P, dir: number, len: number, w: number, gen: number, lung: P[]) => {
    if (gen > depth || len < 1.1) return;
    const major = r() < 0.5 ? -1 : 1;
    for (const side of [-1, 1]) {
      const isMajor = side === major;
      let ang = dir + side * ((isMajor ? 13 : 34) + (r() - 0.5) * 14) * (Math.PI / 180);
      let l = len * (isMajor ? 0.83 : 0.68) * (0.88 + r() * 0.24);
      let q = V(p.x + Math.cos(ang) * l, p.y + Math.sin(ang) * l);
      for (let k = 0; k < 5 && !inLung(q, lung); k++) {
        // Vik av mot lungans inre eller korta grenen.
        ang = dir + side * [6, 48, 0, 60, 24][k]! * (Math.PI / 180);
        l *= 0.75;
        q = V(p.x + Math.cos(ang) * l, p.y + Math.sin(ang) * l);
      }
      if (!inLung(q, lung)) continue;
      const wc = w * (isMajor ? 0.8 : 0.66);
      const c = V(p.x + Math.cos(dir) * l * 0.42, p.y + Math.sin(dir) * l * 0.42);
      out.push({ a: p, b: q, c, w0: w, w1: wc, gen });
      grow(q, ang, l, wc, gen + 1, lung);
    }
  };
  for (const i of SEGMENT_ENDS) {
    const s = AIRWAYS[i]!;
    const n = s.path.length;
    const [ax, ay] = s.path[n - 2]!;
    const [bx, by] = s.path[n - 1]!;
    const dir = Math.atan2(by - ay, bx - ax);
    const len = Math.hypot(bx - ax, by - ay) * 1.05;
    grow(V(bx, by), dir, len, s.w * 0.62, 1, s.lung === "R" ? RIGHT_LUNG : LEFT_LUNG);
  }
  return out;
}

/**
 * Trädet ut i lungan växer med "space colonization": slumpade mål i lungan
 * drar till sig närmaste gren tills lungan är fylld. Bredden räknas sedan
 * bakifrån från de tunnaste grenarna (rörmodellen).
 */
export function colonize(r: () => number): Branch[] {
  const DI = 16;
  const DK = 3.2;
  const STEP = 1.9;
  type Node = { p: P; parent: number; dir: P; root: number; kids: number[]; w: number };
  const nodes: Node[] = [];
  // Rötter: segmentbronkernas ändar.
  SEGMENT_ENDS.forEach((i, k) => {
    const s = AIRWAYS[i]!;
    const n = s.path.length;
    const [ax, ay] = s.path[n - 2]!;
    const [bx, by] = s.path[n - 1]!;
    const l = Math.hypot(bx - ax, by - ay) || 1;
    nodes.push({ p: V(bx, by), parent: -1, dir: V((bx - ax) / l, (by - ay) / l), root: k, kids: [], w: 0 });
  });
  // Mål: jämnt utspridda i lungorna, inte nära hilum och de stora luftvägarna.
  const targets: P[] = [];
  const nearBig = (p: P) => {
    for (const s of AIRWAYS) {
      for (let i = 1; i < s.path.length; i++) {
        const [ax, ay] = s.path[i - 1]!;
        const [bx, by] = s.path[i]!;
        const dx = bx - ax;
        const dy = by - ay;
        const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy)));
        if (Math.hypot(p.x - (ax + dx * t), p.y - (ay + dy * t)) < s.w * 0.9 + 2) return true;
      }
    }
    return false;
  };
  for (const lung of [RIGHT_LUNG, LEFT_LUNG]) {
    for (let y = -100; y <= 74; y += 2.9) {
      for (let x = -92; x <= 92; x += 2.9) {
        const p = V(x + (r() - 0.5) * 2.6, y + (r() - 0.5) * 2.6);
        if (!inside(lung, p.x, p.y)) continue;
        // Marginal mot pleuran.
        let ok = true;
        for (const [dx, dy] of [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]] as const) if (!inside(lung, p.x + dx, p.y + dy)) ok = false;
        if (ok && !nearBig(p)) targets.push(p);
      }
    }
  }
  let alive = targets.map(() => true);
  const cell = DI;
  for (let iter = 0; iter < 140; iter++) {
    // Rutnät över noderna för snabb närmaste-sökning.
    const grid = new Map<string, number[]>();
    nodes.forEach((n, i) => {
      const key = `${Math.floor(n.p.x / cell)},${Math.floor(n.p.y / cell)}`;
      (grid.get(key) ?? grid.set(key, []).get(key)!).push(i);
    });
    const pull = new Map<number, P>();
    targets.forEach((t, ti) => {
      if (!alive[ti]) return;
      const gx = Math.floor(t.x / cell);
      const gy = Math.floor(t.y / cell);
      let best = -1;
      let bd = DI;
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++)
          for (const ni of grid.get(`${gx + dx},${gy + dy}`) ?? []) {
            const d = Math.hypot(nodes[ni]!.p.x - t.x, nodes[ni]!.p.y - t.y);
            if (d < bd) {
              bd = d;
              best = ni;
            }
          }
      if (best < 0) return;
      const n = nodes[best]!;
      const v = pull.get(best) ?? V(0, 0);
      pull.set(best, V(v.x + (t.x - n.p.x) / bd, v.y + (t.y - n.p.y) / bd));
    });
    if (!pull.size) break;
    const added: number[] = [];
    for (const [ni, v] of pull) {
      const n = nodes[ni]!;
      // Lite tröghet: grenen fortsätter gärna åt samma håll.
      let dx = v.x / (Math.hypot(v.x, v.y) || 1) + n.dir.x * 0.5;
      let dy = v.y / (Math.hypot(v.x, v.y) || 1) + n.dir.y * 0.5;
      const l = Math.hypot(dx, dy) || 1;
      dx /= l;
      dy /= l;
      const q = V(n.p.x + dx * STEP, n.p.y + dy * STEP);
      const lung = n.p.x < 0 ? RIGHT_LUNG : LEFT_LUNG;
      if (!inside(lung, q.x, q.y)) continue;
      nodes.push({ p: q, parent: ni, dir: V(dx, dy), root: n.root, kids: [], w: 0 });
      n.kids.push(nodes.length - 1);
      added.push(nodes.length - 1);
    }
    if (!added.length) break;
    // Mål som nåtts försvinner.
    alive = alive.map((a, ti) => a && !added.some((ni) => Math.hypot(nodes[ni]!.p.x - targets[ti]!.x, nodes[ni]!.p.y - targets[ti]!.y) < DK));
  }
  // Rörmodellen: bredden växer bakåt från de tunnaste grenarna.
  const LEAF = 0.3;
  const E = 2.3;
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i]!;
    n.w = n.kids.length ? Math.pow(n.kids.reduce((a, k) => a + Math.pow(nodes[k]!.w, E), 0), 1 / E) : LEAF;
  }
  const out: Branch[] = [];
  for (const n of nodes) {
    if (n.parent < 0) continue;
    const pa = nodes[n.parent]!;
    // Generation ungefär från bredden (för genomskinligheten).
    out.push({ a: pa.p, b: n.p, w0: pa.w, w1: n.w, gen: Math.max(1, Math.round(8 - Math.log2(n.w / LEAF + 1) * 1.6)) });
  }
  return out;
}

export type LungMode = "line" | "blueprint" | "color";

export interface LungOpts {
  /** Papperets färg (rörens insida i linjestilen). */
  paper?: string;
  S: number;
  ox: number;
  oy: number;
  mode?: LungMode;
  ink?: string;
  /** Lungvävnadens färg i färgläget. */
  tissue?: string;
}

const paperOf = (o: LungOpts) => o.paper ?? "#FFFFFF";

export function drawLungs(ctx: Ctx, m: LungModel, o: LungOpts): void {
  const { S, ox, oy } = o;
  const mode = o.mode ?? "line";
  const ink = o.ink ?? (mode === "blueprint" ? "#F2F6FA" : "#2B2E33");
  const X = (p: P) => ox + p.x * S;
  const Y = (p: P) => oy + p.y * S;
  const poly = (pts: P[], close = true) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p))));
    if (close) ctx.closePath();
  };
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Lungorna.
  for (const lung of [m.right, m.left]) {
    poly(lung);
    if (mode === "color") {
      const g = ctx.createRadialGradient(X(V(0, -30)), Y(V(0, -30)), 10 * S, X(V(0, -10)), Y(V(0, -10)), 110 * S);
      g.addColorStop(0, "#F3C9C0");
      g.addColorStop(1, "#D98F87");
      ctx.fillStyle = g;
      ctx.fill();
    } else if (mode === "blueprint") {
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fill();
    }
    ctx.strokeStyle = ink;
    ctx.globalAlpha = mode === "color" ? 0.55 : 0.85;
    ctx.lineWidth = Math.max(0.8, 0.5 * S);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Fissurerna, streckade.
  ctx.setLineDash([2.2 * S, 1.6 * S]);
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = Math.max(0.6, 0.3 * S);
  for (const f of m.fissures) {
    poly(f, false);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  const air = mode === "color" ? "#FFF8F0" : ink;
  // Det fina trädet: tunnare och ljusare längre ut.
  ctx.strokeStyle = air;
  for (const b of [...m.fine].sort((p, q) => p.w1 - q.w1)) {
    ctx.beginPath();
    ctx.moveTo(X(b.a), Y(b.a));
    if (b.c) ctx.quadraticCurveTo(X(b.c), Y(b.c), X(b.b), Y(b.b));
    else ctx.lineTo(X(b.b), Y(b.b));
    ctx.globalAlpha = Math.min(1, 0.5 + b.w1 * 0.45);
    ctx.lineWidth = Math.max(0.4, ((b.w0 + b.w1) / 2) * S * 0.8);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // De stora luftvägarna: hela, i samma färg som trädet.
  for (const [pts, w] of m.pipes) {
    poly(pts, false);
    ctx.strokeStyle = air;
    ctx.lineWidth = w * S;
    ctx.stroke();
  }
  // Broskringar i luftstrupen, i papperets färg.
  ctx.strokeStyle = mode === "color" ? "#E9CFC2" : mode === "blueprint" ? "#1F4E7A" : paperOf(o);
  ctx.lineWidth = Math.max(0.6, 0.7 * S);
  ctx.globalAlpha = 0.9;
  const [ta, tb] = m.trachea;
  for (let y = ta.y + 5; y < tb.y - 6; y += 4.4) {
    ctx.beginPath();
    ctx.moveTo(X(V(ta.x - 6.4, y)), Y(V(0, y)));
    ctx.quadraticCurveTo(X(V(ta.x, y)), Y(V(0, y + 1.8)), X(V(ta.x + 6.4, y)), Y(V(0, y)));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export const LUNG_BOX: [number, number, number, number] = [-92, -134, 92, 75];
