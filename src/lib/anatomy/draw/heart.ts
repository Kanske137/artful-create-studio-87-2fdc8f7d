// Hjärtat framifrån (facies sternocostalis) ritat i kod: kamrar och förmak,
// de stora kärlen med avskurna ändar, kranskärlen i fettet i fårorna.
//
// Enheter: ungefär millimeter. x åt höger på bilden (patientens vänster),
// y nedåt. Origo mitt i hjärtat; hjärtspetsen nere till höger.
import { rng } from "@/lib/kids/colors";
import { V, type P } from "@/lib/nature/draw/flowers";
import { spline } from "@/lib/nature/draw/creatures";

type Ctx = CanvasRenderingContext2D;

export type HeartMode = "color" | "line" | "vintage";

export interface HeartOpts {
  S: number;
  ox: number;
  oy: number;
  mode?: HeartMode;
  ink?: string;
  /** Papperets färg (linjestilen fyller formerna med den). */
  paper?: string;
  seed?: number;
}

interface Pal {
  muscle: [string, string, string];
  atrium: [string, string, string];
  artery: [string, string, string];
  vein: [string, string, string];
  fat: [string, string, string];
  cord: string;
  line: string;
}

const COLOR: Pal = {
  muscle: ["#6A1C19", "#A9372D", "#D9735C"],
  atrium: ["#5E1E24", "#953A3E", "#C9716C"],
  artery: ["#741C1A", "#C23B32", "#EE8E78"],
  vein: ["#1F2F57", "#3E5E9C", "#8BA6D8"],
  fat: ["#A97B25", "#DDB24C", "#F4DD95"],
  cord: "#D9CBB8",
  line: "#3A1C16",
};

const VINTAGE: Pal = {
  muscle: ["#6B3F2C", "#A66A4B", "#D4A47E"],
  atrium: ["#5E3A33", "#956457", "#C59C88"],
  artery: ["#70382A", "#B0684D", "#DCA184"],
  vein: ["#3D4250", "#6B7183", "#A4A8B3"],
  fat: ["#9C7A3E", "#C9A666", "#E6D2A0"],
  cord: "#D8C8B0",
  line: "#3B2A1E",
};

// ------------------------------------------------------------ geometri

/** Kubiska bezier-segment: [start, c1, c2, slut, c1, c2, slut, …] → punkter. */
function bez(pts: Array<[number, number]>, n = 14): P[] {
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

/** Hjärtats yttre kontur (förmak, kamrar), utan de stora kärlen. */
export const BODY: P[] = bez([
  [-36, -36],
  [-47, -29], [-53, -8], [-51, 9],
  [-49, 25], [-45, 36], [-34, 42],
  [-14, 56], [14, 65], [35, 70],
  [46, 74], [56, 67], [59, 54],
  [65, 37], [65, 11], [57, -8],
  [53, -18], [48, -24], [42, -27],
  [36, -30], [24, -31], [14, -33],
  [6, -35], [0, -33], [-6, -32],
  [-16, -35], [-26, -40], [-36, -36],
]);

/** Höger förmak: mellan högerkanten och den högra atrioventrikulära fåran. */
const RA: P[] = bez([
  [-36, -36],
  [-47, -29], [-53, -8], [-51, 9],
  [-49, 25], [-45, 36], [-34, 42],
  [-30, 30], [-24, 10], [-20, -8],
  [-17, -20], [-18, -30], [-24, -36],
  [-28, -38], [-32, -38], [-36, -36],
]);

/** Fårornas mittlinjer. */
const AV_GROOVE: P[] = bez([[-14, -27], [-17, -12], [-23, 12], [-32, 41]]);
const IV_GROOVE: P[] = bez([[29, -24], [22, -2], [24, 34], [39, 67]]);

/** Hjärtöra: kontrollpunkter runt örat, veckad fri kant mellan index a och b. */
function ear(ctrl: Array<[number, number]>, a: number, b: number, waves: number, amp: number): P[] {
  const pts = spline(ctrl.map(([x, y]) => V(x, y)), 8, true);
  const n = pts.length;
  const i0 = a * 8;
  const i1 = b * 8;
  return pts.map((p, i) => {
    if (i < i0 || i > i1) return p;
    const t = (i - i0) / (i1 - i0);
    const q = pts[(i + 1) % n]!;
    const o = pts[(i - 1 + n) % n]!;
    const dx = q.x - o.x;
    const dy = q.y - o.y;
    const l = Math.hypot(dx, dy) || 1;
    // Utåt (konturen går medurs på skärmen).
    const w = Math.abs(Math.sin(t * Math.PI * waves)) * amp * Math.sin(t * Math.PI) ** 0.5;
    return V(p.x - (dy / l) * w, p.y + (dx / l) * w);
  });
}
export const R_EAR = ear([[-32, -36], [-29, -42], [-22, -45], [-14, -45], [-6, -43], [1, -40.5], [5, -38.6], [4, -36.4], [-1, -35], [-7, -33], [-13, -31], [-19, -30.5], [-26, -32]], 1, 7, 7, 0.9);
export const L_EAR = ear([[35, -24], [36.5, -30], [39, -35.5], [42, -39.5], [45, -41.5], [47.5, -40], [51, -34], [54, -28], [54.5, -23], [51, -20], [45, -19.5], [40, -21]], 2, 9, 5, 0.9);

/** En slinga med veckad kant (hjärtöra). */
function auricle(base0: P, base1: P, tip: P, bulge: number, wrinkles: number, seed: number): P[] {
  const r = rng(seed);
  const pts: P[] = [];
  const N = 46;
  const mid = V((base0.x + base1.x) / 2, (base0.y + base1.y) / 2);
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    // Kvadratisk bezier bas0 → spets → bas1 med utbuktning.
    const c0 = V(lerp(base0.x, tip.x, 0.55) - (tip.y - mid.y) * bulge * 0.02, lerp(base0.y, tip.y, 0.55) + (tip.x - mid.x) * bulge * 0.02);
    const c1 = V(lerp(base1.x, tip.x, 0.55) + (tip.y - mid.y) * bulge * 0.02, lerp(base1.y, tip.y, 0.55) - (tip.x - mid.x) * bulge * 0.02);
    const p = t < 0.5 ? qb(base0, c0, tip, t * 2) : qb(tip, c1, base1, (t - 0.5) * 2);
    // Veckad kant.
    const w = Math.sin(t * Math.PI * wrinkles) * 0.9 * Math.sin(t * Math.PI) + (r() - 0.5) * 0.3;
    const d = t < 0.5 ? V(tip.x - base0.x, tip.y - base0.y) : V(base1.x - tip.x, base1.y - tip.y);
    const l = Math.hypot(d.x, d.y) || 1;
    pts.push(V(p.x - (d.y / l) * w, p.y + (d.x / l) * w));
  }
  return pts;
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function centroidOf(pts: P[]): P {
  let x = 0;
  let y = 0;
  for (const p of pts) {
    x += p.x;
    y += p.y;
  }
  return V(x / pts.length, y / pts.length);
}
function qb(a: P, b: P, c: P, t: number): P {
  const u = 1 - t;
  return V(u * u * a.x + 2 * u * t * b.x + t * t * c.x, u * u * a.y + 2 * u * t * b.y + t * t * c.y);
}

interface Tube {
  id: string;
  /** Mittlinje (kontrollpunkter, utjämnas). */
  c: Array<[number, number]>;
  /** Bredd i början och slutet. */
  w: [number, number];
  kind: "artery" | "vein" | "cord";
  /** Avskuren ände: början och/eller slutet. */
  cut?: [boolean, boolean];
}

/** De stora kärlen i ritordning (bakifrån och fram). */
const VESSELS: Tube[] = [
  // Höger lungartär går bakom aortan och övre hålvenen.
  { id: "rpa", c: [[30, -62], [12, -66], [-12, -68], [-36, -66], [-46, -63]], w: [13, 12], kind: "vein", cut: [false, true] },
  // Övre hålvenen.
  { id: "svc", c: [[-29, -104], [-31, -84], [-32, -62], [-33, -44], [-32, -32]], w: [17, 19], kind: "vein", cut: [true, false] },
  // Nedre hålvenen, en stump under höger förmak.
  { id: "ivc", c: [[-35, 34], [-35, 42], [-34, 51]], w: [19, 18], kind: "vein", cut: [false, true] },
  // Aortabågens grenar.
  { id: "bct", c: [[1, -80], [-3, -92], [-7, -104], [-9, -118]], w: [13, 11], kind: "artery", cut: [false, true] },
  { id: "lcca", c: [[14, -83], [14, -96], [14, -108], [15, -121]], w: [8.5, 8], kind: "artery", cut: [false, true] },
  { id: "lsa", c: [[26, -80], [29, -92], [33, -104], [37, -117]], w: [9.5, 9], kind: "artery", cut: [false, true] },
  // Uppåtgående aorta och aortabågen.
  { id: "aorta", c: [[2, -28], [-3, -46], [-4, -64], [3, -78], [17, -83], [31, -78], [40, -68], [44, -60]], w: [26, 22], kind: "artery", cut: [false, false] },
  // Ductus-ligamentet mellan lungartären och aortabågen.
  { id: "lig", c: [[36, -66], [37, -70], [38, -75]], w: [2.6, 2.2], kind: "cord" },
  // Lungartärstammen ur höger kammares utflöde, som fortsätter i vänster lungartär.
  { id: "pt", c: [[15, -24], [16, -38], [21, -51], [30, -60], [43, -66], [57, -66], [68, -60]], w: [25, 12.5], kind: "vein", cut: [false, true] },
];

function tubeOutline(t: Tube): { center: P[]; left: P[]; right: P[]; poly: P[] } {
  const center = spline(t.c.map(([x, y]) => V(x, y)), 10, false);
  const n = center.length;
  const left: P[] = [];
  const right: P[] = [];
  for (let i = 0; i < n; i++) {
    const a = center[Math.max(0, i - 1)]!;
    const b = center[Math.min(n - 1, i + 1)]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    const w = lerp(t.w[0], t.w[1], i / (n - 1)) / 2;
    left.push(V(center[i]!.x - (dy / l) * w, center[i]!.y + (dx / l) * w));
    right.push(V(center[i]!.x + (dy / l) * w, center[i]!.y - (dx / l) * w));
  }
  return { center, left, right, poly: [...left, ...right.slice().reverse()] };
}

// ------------------------------------------------------------ ritning

export function drawHeart(ctx: Ctx, o: HeartOpts): void {
  const mode = o.mode ?? "color";
  const pal = mode === "vintage" ? VINTAGE : COLOR;
  const lineOnly = mode === "line";
  const ink = o.ink ?? pal.line;
  const paper = o.paper ?? "#FFFFFF";
  const { S, ox, oy } = o;
  const r = rng(o.seed ?? 11);
  const X = (p: P) => ox + p.x * S;
  const Y = (p: P) => oy + p.y * S;
  const path = (pts: P[], close = true) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p))));
    if (close) ctx.closePath();
  };
  const stroke = (w: number, color = ink, a = 1) => {
    ctx.globalAlpha = a;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(0.5, w * S);
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const tubes = VESSELS.map((t) => ({ t, o: tubeOutline(t) }));
  const behind = new Set(["rpa", "svc", "ivc", "bct", "lcca", "lsa", "aorta"]);

  const drawTube = (t: Tube, g: ReturnType<typeof tubeOutline>) => {
    const pal3 = t.kind === "artery" ? pal.artery : t.kind === "vein" ? pal.vein : [pal.cord, pal.cord, "#FFFFFF"];
    path(g.poly);
    ctx.fillStyle = lineOnly ? paper : pal3[1];
    ctx.fill();
    if (!lineOnly) {
      // Rundning: mörk kant på skuggsidan, ljus strimma mot ljuset (uppe till vänster).
      ctx.save();
      path(g.poly);
      ctx.clip();
      const lightSide = (pts: P[]) => {
        let s = 0;
        for (const p of pts) s += -p.x * 0.6 - p.y * 0.8;
        return s;
      };
      const shadow = lightSide(g.left) > lightSide(g.right) ? g.right : g.left;
      const light = shadow === g.left ? g.right : g.left;
      path(shadow, false);
      stroke(Math.max(t.w[0], t.w[1]) * 0.55, pal3[0], 0.55);
      const hi = light.map((p, i) => V(lerp(p.x, g.center[i]!.x, 0.45), lerp(p.y, g.center[i]!.y, 0.45)));
      path(hi, false);
      stroke(Math.max(t.w[0], t.w[1]) * 0.16, pal3[2], 0.55);
      ctx.restore();
    }
    // Konturen (i färgläget kärlets egen mörka ton).
    const edge = lineOnly ? ink : pal3[0];
    path(g.left, false);
    stroke(lineOnly ? 0.42 : 0.5, edge, lineOnly ? 0.95 : 0.85);
    path(g.right, false);
    stroke(lineOnly ? 0.42 : 0.5, edge, lineOnly ? 0.95 : 0.85);
    // Avskurna ändar: en oval med kärlväggen och lumen.
    const ends: Array<[boolean, number]> = [
      [!!t.cut?.[0], 0],
      [!!t.cut?.[1], g.center.length - 1],
    ];
    for (const [cut, i] of ends) {
      if (!cut) continue;
      const c = g.center[i]!;
      const a = g.left[i]!;
      const b = g.right[i]!;
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const rx = Math.hypot(b.x - a.x, b.y - a.y) / 2;
      const ry = rx * 0.42;
      ctx.beginPath();
      ctx.ellipse(X(c), Y(c), rx * S, ry * S, ang, 0, Math.PI * 2);
      ctx.fillStyle = lineOnly ? paper : pal3[2];
      ctx.fill();
      stroke(0.38, lineOnly ? ink : pal3[0], lineOnly ? 0.95 : 0.85);
      ctx.beginPath();
      ctx.ellipse(X(c), Y(c), rx * 0.72 * S, ry * 0.62 * S, ang, 0, Math.PI * 2);
      if (!lineOnly) {
        ctx.fillStyle = pal3[0];
        ctx.fill();
      } else stroke(0.3, ink, 0.7);
    }
  };

  // 1. Kärlen bakom hjärtat.
  for (const { t, o: g } of tubes) if (behind.has(t.id)) drawTube(t, g);

  // 2. Hjärtats muskel.
  path(BODY);
  if (!lineOnly) {
    const gr = ctx.createRadialGradient(X(V(-6, -6)), Y(V(-6, -6)), 4 * S, X(V(10, 14)), Y(V(10, 14)), 78 * S);
    gr.addColorStop(0, pal.muscle[2]);
    gr.addColorStop(0.45, pal.muscle[1]);
    gr.addColorStop(1, pal.muscle[0]);
    ctx.fillStyle = gr;
    ctx.fill();
    // Höger förmak, mörkare och blåaktigare.
    path(RA);
    const ga = ctx.createRadialGradient(X(V(-36, -14)), Y(V(-36, -14)), 2 * S, X(V(-30, 4)), Y(V(-30, 4)), 44 * S);
    ga.addColorStop(0, pal.atrium[2]);
    ga.addColorStop(0.5, pal.atrium[1]);
    ga.addColorStop(1, pal.atrium[0]);
    ctx.fillStyle = ga;
    ctx.fill();
    // Muskelns fibrer: fina bågar som följer kammarnas form.
    ctx.save();
    path(BODY);
    ctx.clip();
    ctx.strokeStyle = pal.muscle[0];
    for (let i = 0; i < 90; i++) {
      const t0 = r();
      const cx0 = lerp(-30, 60, t0);
      const cy0 = lerp(-26, 66, r());
      const len = 8 + r() * 16;
      const a0 = -0.6 + r() * 0.5;
      ctx.globalAlpha = 0.08 + r() * 0.08;
      ctx.lineWidth = Math.max(0.5, 0.35 * S);
      ctx.beginPath();
      ctx.moveTo(X(V(cx0, cy0)), Y(V(cx0, cy0)));
      ctx.quadraticCurveTo(X(V(cx0 + Math.cos(a0) * len * 0.5, cy0 + Math.sin(a0) * len * 0.5 + 2)), Y(V(cx0 + Math.cos(a0) * len * 0.5, cy0 + Math.sin(a0) * len * 0.5 + 2)), X(V(cx0 + Math.cos(a0) * len, cy0 + Math.sin(a0) * len)), Y(V(cx0 + Math.cos(a0) * len, cy0 + Math.sin(a0) * len)));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Mörkare mot vänstra kanten (vänster kammare vänder sig bakåt).
    const gl = ctx.createLinearGradient(X(V(40, 0)), 0, X(V(66, 0)), 0);
    gl.addColorStop(0, "rgba(40,8,8,0)");
    gl.addColorStop(1, "rgba(40,8,8,0.45)");
    ctx.fillStyle = gl;
    ctx.fillRect(X(V(40, -40)), Y(V(40, -40)), 30 * S, 120 * S);
    ctx.restore();
  } else {
    ctx.fillStyle = paper;
    ctx.fill();
  }
  path(BODY);
  stroke(lineOnly ? 0.55 : 0.5, lineOnly ? ink : pal.muscle[0], lineOnly ? 1 : 0.9);
  path(RA);
  stroke(0.3, lineOnly ? ink : pal.atrium[0], lineOnly ? 0.55 : 0.5);

  // 3. Hjärtöronen.
  for (const pts of [R_EAR, L_EAR]) {
    path(pts);
    if (!lineOnly) {
      const c = centroidOf(pts);
      const gg = ctx.createRadialGradient(X(V(c.x - 3, c.y - 3)), Y(V(c.x - 3, c.y - 3)), 1, X(c), Y(c), 14 * S);
      gg.addColorStop(0, pal.atrium[2]);
      gg.addColorStop(0.6, pal.atrium[1]);
      gg.addColorStop(1, pal.atrium[0]);
      ctx.fillStyle = gg;
      ctx.fill();
    } else {
      ctx.fillStyle = paper;
      ctx.fill();
    }
    stroke(0.4, lineOnly ? ink : pal.atrium[0], lineOnly ? 1 : 0.85);
  }

  // 4. Fett i fårorna med kranskärlen.
  const fatBand = (center: P[], w: number) => {
    const n = center.length;
    const left: P[] = [];
    const right: P[] = [];
    for (let i = 0; i < n; i++) {
      const a = center[Math.max(0, i - 1)]!;
      const b = center[Math.min(n - 1, i + 1)]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const l = Math.hypot(dx, dy) || 1;
      const k = 1 - i / (n - 1);
      const base = w * (0.45 + 0.75 * Math.pow(k, 0.8));
      const wl = (base + Math.sin(i * 0.9 + 1) * 1.4 + (r() - 0.5) * 1.6) / 2;
      const wr = (base + Math.sin(i * 0.7 + 3) * 1.4 + (r() - 0.5) * 1.6) / 2;
      left.push(V(center[i]!.x - (dy / l) * wl, center[i]!.y + (dx / l) * wl));
      right.push(V(center[i]!.x + (dy / l) * wr, center[i]!.y - (dx / l) * wr));
    }
    const poly = spline([...left, ...right.reverse()], 2, true);
    path(poly);
    if (lineOnly) {
      ctx.fillStyle = paper;
      ctx.fill();
    } else {
      ctx.fillStyle = pal.fat[1];
      ctx.fill();
      // Fettets knöliga yta.
      ctx.save();
      path(poly);
      ctx.clip();
      for (let i = 0; i < center.length; i += 2) {
        const c = center[i]!;
        const rr = (1.6 + r() * 2.2) * S;
        const gx = X(V(c.x + (r() - 0.5) * w * 0.6, 0));
        const gy = Y(V(0, c.y + (r() - 0.5) * 3));
        const g = ctx.createRadialGradient(gx - rr * 0.3, gy - rr * 0.3, 0, gx, gy, rr);
        g.addColorStop(0, pal.fat[2]);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(gx - rr, gy - rr, rr * 2, rr * 2);
      }
      ctx.restore();
    }
    stroke(0.28, lineOnly ? ink : pal.fat[0], lineOnly ? 0.6 : 0.6);
  };
  const vesselLine = (pts: P[], w0: number, w1: number, pal3: readonly [string, string, string]) => {
    // Avsmalnande kärl: fyra sammanhängande bitar med minskande bredd.
    const parts = 4;
    const n = pts.length;
    const chunk = (k: number) => pts.slice(Math.floor((k * (n - 1)) / parts), Math.floor(((k + 1) * (n - 1)) / parts) + 1);
    const layer = (dw: number, color: string, a: number, shift = 0) => {
      for (let k = 0; k < parts; k++) {
        const c = chunk(k);
        const w = lerp(w0, w1, (k + 0.5) / parts);
        ctx.beginPath();
        c.forEach((p, i) => {
          const q = V(p.x - shift * w, p.y - shift * w);
          if (i) ctx.lineTo(X(q), Y(q));
          else ctx.moveTo(X(q), Y(q));
        });
        stroke(Math.max(0.2, w * dw), color, a);
      }
    };
    if (lineOnly) {
      layer(0.32, ink, 0.9);
      return;
    }
    layer(1.0, pal3[0], 0.8);
    layer(0.74, pal3[1], 1);
    layer(0.25, pal3[2], 0.75, 0.15);
  };
  const offset = (pts: P[], d: number) =>
    pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)]!;
      const b = pts[Math.min(pts.length - 1, i + 1)]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const l = Math.hypot(dx, dy) || 1;
      return V(p.x - (dy / l) * d, p.y + (dx / l) * d);
    });
  fatBand(AV_GROOVE, 8.5);
  fatBand(IV_GROOVE, 8);
  // Höger kranskärl och en liten ven bredvid.
  vesselLine(offset(AV_GROOVE, 0.6), 3.2, 2.2, pal.artery);
  vesselLine(offset(AV_GROOVE, -2.6).slice(6), 1.4, 1.0, pal.vein);
  // Främre nedåtgående grenen (LAD) och stora hjärtvenen.
  vesselLine(offset(IV_GROOVE, 0.8), 2.8, 1.4, pal.artery);
  vesselLine(offset(IV_GROOVE, -2.4), 2.0, 1.1, pal.vein);
  // Grenar ut över kamrarna.
  const branch = (c: Array<[number, number]>, w0: number, w1: number, pal3: readonly [string, string, string]) => vesselLine(spline(c.map(([x, y]) => V(x, y)), 8, false), w0, w1, pal3);
  branch([[24, -4], [33, 4], [42, 13], [51, 18]], 1.8, 0.7, pal.artery);
  branch([[25, 16], [34, 27], [44, 38], [52, 44]], 1.6, 0.6, pal.artery);
  branch([[26, -16], [36, -14], [46, -12], [55, -6]], 1.3, 0.5, pal.artery);
  branch([[-21, 2], [-12, 8], [-3, 12], [7, 14]], 1.4, 0.5, pal.artery);
  branch([[-27, 26], [-16, 34], [-4, 40], [8, 44]], 1.4, 0.5, pal.artery);
  branch([[-31, 40], [-16, 50], [2, 57], [18, 62]], 1.7, 0.6, pal.artery);
  branch([[-28, 30], [-20, 41], [-10, 49]], 1.1, 0.5, pal.vein);
  branch([[30, 12], [40, 22], [50, 30]], 1.0, 0.5, pal.vein);

  // 5. Kärlen framför: lungartärstammen och vänster lungartär.
  for (const { t, o: g } of tubes) {
    if (behind.has(t.id)) continue;
    drawTube(t, g);
    if (t.id === "pt" && !lineOnly) {
      // Utflödet ur höger kammare: muskeln övergår i kärlväggen.
      ctx.save();
      path(g.poly);
      ctx.clip();
      const gb = ctx.createLinearGradient(0, Y(V(0, -24)), 0, Y(V(0, -33)));
      gb.addColorStop(0, pal.muscle[1]);
      gb.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gb;
      ctx.fillRect(X(V(0, -34)), Y(V(0, -34)), 34 * S, 12 * S);
      ctx.restore();
    }
  }

  // 6. Glans: en fuktig yta.
  if (!lineOnly) {
    for (const [x, y, rr, a] of [
      [-2, -10, 9, 0.28],
      [14, 6, 5, 0.2],
      [-38, -16, 6, 0.18],
      [8, -60, 5, 0.3],
      [20, -46, 4, 0.25],
    ] as const) {
      const g = ctx.createRadialGradient(X(V(x, y)), Y(V(x, y)), 0, X(V(x, y)), Y(V(x, y)), rr * S);
      g.addColorStop(0, `rgba(255,245,235,${a})`);
      g.addColorStop(1, "rgba(255,245,235,0)");
      ctx.fillStyle = g;
      ctx.fillRect(X(V(x - rr, y - rr)), Y(V(x - rr, y - rr)), rr * 2 * S, rr * 2 * S);
    }
  }
  ctx.restore();
}

/** Platser för etiketter (mm). */
export const HEART_ANCHORS: Record<string, P> = {
  aorta: V(17, -82),
  aortaAsc: V(-4, -54),
  bct: V(-6, -104),
  lcca: V(14, -108),
  lsa: V(33, -104),
  svc: V(-31, -84),
  ivc: V(-33, 54),
  ra: V(-38, 4),
  rAur: V(-8, -36),
  lAur: V(46, -30),
  rv: V(4, 22),
  lv: V(50, 30),
  apex: V(44, 68),
  pt: V(20, -48),
  lpa: V(58, -65),
  rpa: V(-42, -64),
  lad: V(27, 24),
  rca: V(-24, 12),
};

/** Hjärtats ytterkanter i mm: [x0, y0, x1, y1]. */
export const HEART_BOX: [number, number, number, number] = [-56, -122, 70, 76];
