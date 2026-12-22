// Örebros landmärken ritade i egen stil efter proportionerna hos de verkliga
// byggnaderna (byggnader får fritt avbildas, 2 kap. 24 § URL).
// Alla mått i meter, origo på marken mitt under byggnaden.
import { type Pen, type P, V, winShape } from "./kit";

/** Vattentornet Svampen (1958, Sune Lindström och Poul Kyhl vid VBB).
 *
 * Tornet är byggt som en 3D-modell och ritas i perspektiv från en kameraplats,
 * så som det ser ut på fotografier. Modellen är uppmätt, inte gissad: profilen
 * och kamerorna passades samtidigt mot silhuetterna i två foton tagna från olika
 * avstånd och höjder (Bergkällebacken 2022 och ett teleobjektivfoto 2014,
 * Wikimedia Commons) och kontrollerades sedan mot hattens vecklinjer och
 * kantbandets hörn, som hamnar på 2 px när. Skalan sätts av hattens diameter,
 * 46 m (Structurae). Resultat:
 * - skaftet är 10,6 m brett och rakt upp till cirka 33 m,
 * - därefter en tät avrundning och en rak kon, 33,7° från horisontalen,
 * - kantbandet sitter mellan 46,1 och 47,1 m,
 * - hatt och skaft är veckade i 32 ytor (16 veck) som går obrutna från marken
 *   ut till kanten, och kantbandet är en 32-hörning.
 * Ovanpå hatten: en smal paviljong med fönsterband och kupol, cirka 58 m, och
 * antennmasten. Från marken nära tornet döljs paviljongen av hattens kant, precis
 * som på fotona; den syns först på några hundra meters avstånd. */
export const SVAMPEN = {
  R: 23.0, // hattens radie till hörnen (diameter 46 m)
  RS: 5.29, // skaftets radie till räfflornas kanter
  SLOPE: 1.499, // undersidans lutning dr/dz
  ZC: 34.25, // där konens förlängning möter skaftet
  W: 1.04, // avrundningens bredd mellan skaft och kon
  Z1: 46.07, // kantbandets underkant
  Z2: 47.06, // kantbandets överkant
  N: 32, // ytor runt om (16 veck)
  PHASE: 10.13, // hörnens vinkel i grader
  PAV_R: 2.6, // paviljongen mitt på taket; syns bara på längre håll och dess nedre del är dold på alla foton
  ROOF: 55.6, // trummans underkant
  DRUM: 56.9, // trummans överkant, fönsterbandet
  DRUM_R: 2.3,
  TOP: 58, // högsta punkt utan antenn
  MAST: 76.5, // antennens topp
};

export interface PlaceView {
  /** Avstånd längs marken från kameran till tornets mittaxel (m). */
  dist: number;
  /** Kamerans höjd över marken vid tornets fot (m). */
  eye: number;
  /** Kamerans lutning uppåt (radianer). */
  pitch: number;
  /** Var runt tornet vi står (grader). Flyttar bara vecklinjerna. */
  turn: number;
}

/** Som på de flesta fotona: från parken, ungefär 100 m bort, i ögonhöjd. */
export const SVAMPEN_VIEW: PlaceView = { dist: 100, eye: 1.7, pitch: 0.12, turn: 0 };

const softplus = (t: number) => Math.max(t, 0) + Math.log1p(Math.exp(-Math.abs(t)));
const logistic = (t: number) => 0.5 * (1 + Math.tanh(0.5 * t));
const RIM_W = 0.12;

/** Radien till vecklinjerna (hörnen) på höjden z. */
export function svampenRadius(z: number) {
  const { R, RS, SLOPE, ZC, W } = SVAMPEN;
  const cone = RS + SLOPE * W * softplus((z - ZC) / W);
  return R - RIM_W * softplus((R - cone) / RIM_W);
}

function svampenSlope(z: number) {
  const { R, RS, SLOPE, ZC, W } = SVAMPEN;
  const cone = RS + SLOPE * W * softplus((z - ZC) / W);
  return logistic((R - cone) / RIM_W) * SLOPE * logistic((z - ZC) / W);
}

type V3 = [number, number, number];

/** Perspektiv: kameran står på (-dist, 0, eye) och tittar mot axeln. Resultatet
 * är ritmeter: 1 enhet är ungefär 1 m vid tornets mitt, foten på y = 0. */
function makeCamera(v: PlaceView, cx: number) {
  const cp = Math.cos(v.pitch);
  const sn = Math.sin(v.pitch);
  const raw = (q: V3) => {
    const vx = q[0] + v.dist;
    const vy = q[1];
    const vz = q[2] - v.eye;
    const zc = cp * vx + sn * vz;
    return [-vy / zc, (-sn * vx + cp * vz) / zc];
  };
  const K = v.dist;
  const b0 = raw([-SVAMPEN.RS, 0, 0])[1];
  const pt = (q: V3): P => {
    const [a, b] = raw(q);
    return V(cx + a * K, (b - b0) * K);
  };
  const eye: V3 = [-v.dist, 0, v.eye];
  return { pt, eye };
}

/** Konturen av en rotationskropp med profilen r(z), r'(z) mellan z0 och z1. */
function revolveOutline(
  cam: ReturnType<typeof makeCamera>,
  r: (z: number) => number,
  dr: (z: number) => number,
  zs: number[],
  ringN = 96,
): P[] {
  const D = -cam.eye[0];
  const hc = cam.eye[2];
  const left: P[] = [];
  const right: P[] = [];
  for (const z of zs) {
    const rr = r(z);
    const ct = (dr(z) * (z - hc) - rr) / D;
    if (Math.abs(ct) > 1) continue;
    const th = Math.acos(ct);
    left.push(cam.pt([rr * Math.cos(th), rr * Math.sin(th), z]));
    right.push(cam.pt([rr * Math.cos(th), -rr * Math.sin(th), z]));
  }
  const ring = (z: number, upper: boolean) => {
    const pts: P[] = [];
    for (let k = 0; k < ringN; k++) {
      const a = (2 * Math.PI * k) / ringN;
      pts.push(cam.pt([r(z) * Math.cos(a), r(z) * Math.sin(a), z]));
    }
    let il = 0;
    let ir = 0;
    pts.forEach((q, i) => {
      if (q.x < pts[il].x) il = i;
      if (q.x > pts[ir].x) ir = i;
    });
    const chain = (from: number, to: number, dir: number) => {
      const out: P[] = [];
      for (let i = from; ; i = (i + dir + ringN) % ringN) {
        out.push(pts[i]);
        if (i === to) break;
      }
      return out;
    };
    const a = chain(il, ir, 1);
    const b = chain(il, ir, -1);
    const mean = (c: P[]) => c.reduce((s, q) => s + q.y, 0) / c.length;
    return (mean(a) > mean(b)) === upper ? a : b;
  };
  // vänster sida är den med mindre x
  const L = left[0] && right[0] && left[0].x > right[0].x ? right : left;
  const R = L === left ? right : left;
  const top = ring(zs[zs.length - 1], true);
  const bottom = ring(zs[0], false);
  return [...L, ...top, ...R.reverse(), ...bottom.reverse()];
}

const hex = (c: string) => {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: string, b: string, t: number) => {
  const x = hex(a);
  const y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`;
};

export function drawSvampen(p: Pen, cx = 0, view: Partial<PlaceView> = {}) {
  const S = SVAMPEN;
  const v: PlaceView = { ...SVAMPEN_VIEW, ...view };
  const cam = makeCamera(v, cx);
  const L = p.look;
  const c = p.ctx;
  const night = L.mode === "night";
  const mc = L.mode === "retro" ? L.ink : undefined;

  // 1. Antennmasten och paviljongen ligger bakom hatten och ritas först.
  p.line([cam.pt([0, 0, S.TOP]), cam.pt([0, 0, S.MAST])], { lw: 1.1, alpha: night ? 0.6 : 0.9, color: mc });
  for (const [z, w] of [
    [S.MAST - 4.5, 1.6],
    [S.MAST - 2.2, 1.1],
  ] as const)
    p.line([cam.pt([0, -w, z]), cam.pt([0, w, z])], { lw: 0.8, alpha: night ? 0.55 : 0.85, color: mc });
  const pav = [
    [S.PAV_R, S.Z2],
    [S.PAV_R, S.ROOF],
    [S.DRUM_R, S.ROOF],
    [S.DRUM_R, S.DRUM],
    [1.2, S.TOP],
  ];
  const pr = (z: number) => {
    for (let i = 1; i < pav.length; i++) if (z <= pav[i][1]) {
      const [r0, z0] = pav[i - 1];
      const [r1, z1] = pav[i];
      return z1 === z0 ? r1 : r0 + ((r1 - r0) * (z - z0)) / (z1 - z0);
    }
    return 1.2;
  };
  const pdr = (z: number) => {
    for (let i = 1; i < pav.length; i++) if (z < pav[i][1]) {
      const [r0, z0] = pav[i - 1];
      const [r1, z1] = pav[i];
      return z1 === z0 ? 0 : (r1 - r0) / (z1 - z0);
    }
    return 0;
  };
  const pzs: number[] = [];
  for (let z = S.Z2; z <= S.TOP + 1e-6; z += 0.1) pzs.push(z);
  p.shape(revolveOutline(cam, pr, pdr, pzs), "concrete", { lw: L.lw * 0.8 });
  for (let k = 0; k < 18; k++) {
    const a = (2 * Math.PI * (k + 0.5)) / 18;
    if (Math.cos(a) > -0.25) continue;
    const r = S.DRUM_R + 0.02;
    const q = [cam.pt([r * Math.cos(a - 0.07), r * Math.sin(a - 0.07), S.ROOF + 0.35]), cam.pt([r * Math.cos(a + 0.07), r * Math.sin(a + 0.07), S.ROOF + 0.35]), cam.pt([r * Math.cos(a + 0.07), r * Math.sin(a + 0.07), S.DRUM - 0.3]), cam.pt([r * Math.cos(a - 0.07), r * Math.sin(a - 0.07), S.DRUM - 0.3])];
    p.shape(q, "glass", { stroke: false });
  }

  // 2. Kroppen: konturen först (materialets grund och tusch).
  const zs: number[] = [];
  for (let z = 0; z < 30; z += 1.5) zs.push(z);
  for (let z = 30; z < S.ZC + 4; z += 0.2) zs.push(z);
  for (let z = S.ZC + 4; z < S.Z1 - 0.6; z += 0.5) zs.push(z);
  for (let z = S.Z1 - 0.6; z < S.Z2; z += 0.05) zs.push(z);
  zs.push(S.Z2);
  const outline = revolveOutline(cam, svampenRadius, svampenSlope, zs, 4 * S.N);
  p.shape(outline, "concrete", { stroke: false });

  // 3. Ytorna, längst bort först. Vartannat fält ligger i skugga som på fotona.
  const N = S.N;
  const step = (2 * Math.PI) / N;
  const a0 = ((S.PHASE + v.turn) * Math.PI) / 180;
  const base = L.mats.concrete;
  const dark = L.mats.concreteDark;
  const ink = L.ink;
  // Undersidan ligger i skugga; övergången från skaftet är mjuk genom avrundningen.
  const underK = (z: number) => Math.min(1, Math.max(0, (z - (S.ZC - 2.5)) / 4));
  const tone = (k: number, z: number) => {
    const u = underK(z);
    const fascia = z >= S.Z1 - 1e-6;
    if (L.mode === "line") return k % 2 ? mix(L.paper, ink, 0.08 + 0.1 * u) : mix(L.paper, ink, 0.03 * u);
    if (night) return fascia ? mix(base, "#FFFFFF", 0.12) : k % 2 ? mix(dark, "#9FB3CF", 0.12 + 0.2 * u) : mix(base, "#9FB3CF", 0.22 + 0.28 * u);
    if (fascia) return mix(base, "#FFFFFF", 0.25);
    if (L.mode === "retro") return k % 2 ? dark : base;
    return k % 2 ? mix(base, dark, 0.45 + 0.6 * u) : mix(base, dark, 0.06 + 0.32 * u);
  };
  const lineCol = L.mode === "retro" ? null : mix(L.mode === "line" ? L.paper : base, ink, L.mode === "line" ? 0.55 : night ? 0.35 : 0.4);
  const quads: { d: number; pts: P[]; fill: string; edges: [P, P][] }[] = [];
  const all = [...zs];
  for (let k = 0; k < N; k++) {
    const ka = a0 + k * step;
    const kb = ka + step;
    const am = ka + step / 2;
    for (let j = 0; j < all.length - 1; j++) {
      const z0 = all[j];
      const z1 = all[j + 1];
      const r0 = svampenRadius(z0);
      const r1 = svampenRadius(z1);
      const zm = (z0 + z1) / 2;
      const rm = svampenRadius(zm) * Math.cos(step / 2);
      const n: V3 = [Math.cos(am), Math.sin(am), -svampenSlope(zm)];
      const pm: V3 = [rm * Math.cos(am), rm * Math.sin(am), zm];
      const to: V3 = [cam.eye[0] - pm[0], cam.eye[1] - pm[1], cam.eye[2] - pm[2]];
      if (n[0] * to[0] + n[1] * to[1] + n[2] * to[2] <= 0) continue;
      const q00 = cam.pt([r0 * Math.cos(ka), r0 * Math.sin(ka), z0]);
      const q01 = cam.pt([r0 * Math.cos(kb), r0 * Math.sin(kb), z0]);
      const q11 = cam.pt([r1 * Math.cos(kb), r1 * Math.sin(kb), z1]);
      const q10 = cam.pt([r1 * Math.cos(ka), r1 * Math.sin(ka), z1]);
      quads.push({
        d: Math.hypot(to[0], to[1], to[2]),
        pts: [q00, q01, q11, q10],
        fill: tone(k, zm),
        edges: [
          [q00, q10],
          [q01, q11],
        ],
      });
    }
  }
  quads.sort((x, y) => y.d - x.d);
  c.save();
  p.path(outline);
  c.clip();
  c.lineJoin = "round";
  for (const q of quads) {
    p.path(q.pts);
    c.fillStyle = q.fill;
    c.fill();
    c.strokeStyle = q.fill;
    c.lineWidth = 0.7;
    c.stroke();
    if (lineCol) {
      c.strokeStyle = lineCol;
      c.lineWidth = L.mode === "line" ? 0.55 : 0.45;
      for (const [e0, e1] of q.edges) {
        c.beginPath();
        c.moveTo(p.X(e0.x), p.Y(e0.y));
        c.lineTo(p.X(e1.x), p.Y(e1.y));
        c.stroke();
      }
    }
  }
  // Kantbandets underkant som en tunn skuggrand, bara på den synliga närsidan.
  if (lineCol) {
    const ring: P[] = [];
    for (let k = 0; k <= 4 * N; k++) {
      const a = a0 + (k * step) / 4;
      if (Math.cos(a) < -Math.min(0.98, S.R / v.dist)) ring.push(cam.pt([S.R * Math.cos(a), S.R * Math.sin(a), S.Z1]));
    }
    if (ring.length > 1) p.line(ring, { lw: 0.6, alpha: L.mode === "line" ? 0.7 : 0.45 });
  }
  // Akvarell: några lätta, ojämna lager ovanpå för pappersstruktur.
  if (L.mode === "wash") {
    c.fillStyle = mix(base, dark, 0.5);
    for (let k = 1; k <= 3; k++) {
      c.globalAlpha = 0.06;
      p.path(outline.map((q, i) => V(q.x + (Math.sin(i * 1.7 + k * 3.1) + (p.r() - 0.5)) * 0.18 * k, q.y + (Math.cos(i * 2.3 + k) + (p.r() - 0.5)) * 0.18 * k)));
      c.fill();
    }
    c.globalAlpha = 1;
  }
  c.restore();
  if (L.mode !== "line") p.shade(outline, cx + 2, cx + 26, { strength: 0.45 });

  // 4. Entrén vid foten: ett tunt skärmtak och dörren mitt fram.
  const front = (a: number, r: number, z: number) => cam.pt([-r * Math.cos(a), r * Math.sin(a), z]);
  const canopy: P[] = [];
  for (let a = -0.95; a <= 0.951; a += 0.05) canopy.push(front(a, S.RS + 0.9, 3.75));
  for (let a = 0.95; a >= -0.951; a -= 0.05) canopy.push(front(a, S.RS + 0.9, 3.5));
  p.shape(canopy, "concrete", { lw: L.lw * 0.7 });
  const door = [front(-0.17, S.RS + 0.05, 0), front(0.02, S.RS + 0.05, 0), front(0.02, S.RS + 0.05, 2.5), front(-0.17, S.RS + 0.05, 2.5)];
  p.shape(door, "glass", { lw: L.lw * 0.6 });

  // 5. Tuschkonturen sist.
  if (L.lw > 0) {
    p.path(outline);
    c.save();
    c.strokeStyle = L.ink;
    c.globalAlpha = night ? 0.55 : L.mode === "wash" ? 0.85 : 1;
    c.lineWidth = L.lw;
    c.lineJoin = "round";
    c.stroke();
    c.restore();
  }
}

/** Örebro slott: långa slottslängan med branta skiffertak, takkupor och en
 * renässansgavel, flankerad av två runda hörntorn med kupoltak och lanternin. */
export function drawSlottet(p: Pen, cx = 0) {
  const L = p.look;
  // Kajmuren längs vattnet.
  const plinth = [V(cx - 37, -1.2), V(cx + 38, -1.2), V(cx + 38, 1.6), V(cx - 37, 1.6)];
  p.shape(plinth, "stone");
  p.masonry(plinth, cx - 37, cx + 38, -1.2, 1.6, 1.2);
  // Längan.
  const wall = [V(cx - 17, 1.6), V(cx + 20, 1.6), V(cx + 20, 19), V(cx - 17, 19)];
  const roof = [V(cx - 17.8, 19), V(cx + 13, 19), V(cx + 13, 27.5), V(cx - 12.5, 27.5)];
  for (const x of [-9.5, 0.5, 9]) p.shape([V(cx + x - 0.7, 26), V(cx + x + 0.7, 26), V(cx + x + 0.7, 29.4), V(cx + x - 0.7, 29.4)], "stone");
  p.shape(roof, "slate");
  // Skifferraderna.
  for (let y = 19.9; y < 27.4; y += 0.85) {
    const t = (y - 19) / 8.5;
    p.line([V(cx - 17.8 + 5.3 * t, y), V(cx + 13, y)], { lw: 0.4, alpha: L.mode === "night" ? 0.12 : 0.22 });
  }
  // Takkupor.
  for (const dx of [-10, -4.5, 1, 6.5]) {
    const d = [V(cx + dx - 1.3, 19.6), V(cx + dx + 1.3, 19.6), V(cx + dx + 1.3, 22.6), V(cx + dx, 24.2), V(cx + dx - 1.3, 22.6)];
    p.shape(d, "copper");
    p.window(cx + dx, 20.2, 1.2, 1.8, "rect");
  }
  p.shape(wall, "stone");
  p.masonry(wall, cx - 17, cx + 20, 1.6, 19, 0.9);
  // Renässansgaveln i längans högra ände, med trappsteg och små spiror.
  const gx0 = cx + 12.2;
  const gx1 = cx + 20;
  const steps = [19, 21.6, 24.2, 26.8, 29.2];
  const gable: P[] = [V(gx0, 1.6), V(gx1, 1.6), V(gx1, steps[0]!)];
  const w = gx1 - gx0;
  steps.forEach((y, i) => {
    const inset = (i * w) / 2 / steps.length;
    if (i) gable.push(V(gx1 - inset, steps[i - 1]!), V(gx1 - inset, y));
  });
  gable.push(V(gx0 + w / 2 + 0.7, 30.6), V(gx0 + w / 2 - 0.7, 30.6));
  [...steps].reverse().forEach((y, i) => {
    const j = steps.length - 1 - i;
    const inset = (j * w) / 2 / steps.length;
    if (j) gable.push(V(gx0 + inset, y), V(gx0 + inset, steps[j - 1]!));
  });
  gable.push(V(gx0, steps[0]!));
  p.shape(gable, "stone");
  p.masonry(gable, gx0, gx1, 1.6, 30.6, 0.9);
  for (let i = 1; i < steps.length; i++) {
    const inset = (i * w) / 2 / steps.length;
    for (const x of [gx0 + inset, gx1 - inset]) p.line([V(x, steps[i]!), V(x, steps[i]! + 1.6)], { lw: 0.9 });
  }
  p.line([V(gx0 + w / 2, 30.6), V(gx0 + w / 2, 33)], { lw: 0.9 });
  // Fönster i längan och gaveln.
  for (const y of [3.2, 7.3, 11.4, 15.5]) {
    for (let x = cx - 14; x <= cx + 9.5; x += 3.4) p.window(x, y, 1.4, 2.3, "rect");
    for (const x of [gx0 + 2.2, gx1 - 2.2]) p.window(x, y, 1.3, 2.2, "rect");
  }
  p.window(gx0 + w / 2, 19.8, 1.3, 2.2, "arch");
  p.window(gx0 + w / 2, 23.4, 1.0, 1.7, "arch");
  p.shade(wall, cx + 4, cx + 20, { strength: 0.45 });
  // Tornen framför längan.
  tower(p, cx - 24, 9.6, 21, 1);
  tower(p, cx + 27.5, 8.2, 19.5, 0.88);
  if (L.mode === "night") p.window(cx - 24, 1.8, 1.8, 3.2, "arch", true);
}

function tower(p: Pen, x: number, r: number, h: number, k: number) {
  const L = p.look;
  // Murarna lutar lite inåt uppåt (slagning).
  const body = [V(x - r - 0.5, 1.6), V(x + r + 0.5, 1.6), V(x + r, h), V(x - r, h)];
  p.shape(body, "stone");
  p.masonry(body, x - r, x + r, 1.6, h, 1.1);
  // Fönster i tre våningar, glesare mot kanterna (rundningen).
  const rows = [5.5, 10.5, 15.2].map((y) => y * (h / 21));
  rows.forEach((y, i) => {
    for (const a of i === 1 ? [-0.75, 0, 0.75] : [-0.45, 0.45]) {
      const xx = x + Math.sin(a) * r * 0.92;
      p.window(xx, y, 1.5 * Math.cos(a) * k, 2.4 * k, "rect");
    }
  });
  // Krönet med en rad små vindsfönster.
  const corn = [V(x - r - 0.4, h - 1.6), V(x + r + 0.4, h - 1.6), V(x + r + 0.4, h), V(x - r - 0.4, h)];
  p.shape(corn, "stone");
  // Kragstenar under krönet.
  for (let a = -1.35; a <= 1.36; a += 0.15) {
    const xx = x + Math.sin(a) * (r + 0.1);
    const w = 0.32 * Math.cos(a) + 0.08;
    p.shape([V(xx - w, h - 2.3), V(xx + w, h - 2.3), V(xx + w, h - 1.6), V(xx - w, h - 1.6)], "stone", { lw: 0.45 });
  }
  for (let a = -1.2; a <= 1.21; a += 0.4) p.window(x + Math.sin(a) * r * 0.95, h - 1.25, 0.7 * Math.cos(a) + 0.15, 0.9, "rect");
  p.shade([...body, ...corn], x + r * 0.2, x + r + 0.4, { strength: 0.85 });
  // Kupoltaket: svängd profil upp till lanterninen.
  const R = r + 0.5;
  const domeH = 8.5 * k;
  const dome: P[] = [];
  const n = 24;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const rr = 2.1 * k + (R - 2.1 * k) * Math.cos((t * Math.PI) / 2) ** 0.75;
    dome.push(V(x + rr, h + t * domeH));
  }
  const domeL = dome.map((q) => V(2 * x - q.x, q.y)).reverse();
  const domePts = [...dome, ...domeL];
  p.shape(domePts, "slate");
  // Takets plåtfalsar.
  for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) p.line(dome.map((q) => V(x + (q.x - x) * Math.sin(a), q.y)), { lw: 0.45, alpha: L.mode === "night" ? 0.25 : 0.4 });
  p.shade(domePts, x + 0.3 * r, x + R, { strength: 0.8 });
  // Lanterninen med en liten lökkupol och spira.
  const lw = 2.1 * k;
  const ly = h + domeH;
  const lant = [V(x - lw, ly), V(x + lw, ly), V(x + lw, ly + 2.8 * k), V(x - lw, ly + 2.8 * k)];
  p.shape(lant, "slate");
  p.window(x - lw * 0.45, ly + 0.5 * k, 0.6 * k, 1.6 * k, "arch");
  p.window(x + lw * 0.45, ly + 0.5 * k, 0.6 * k, 1.6 * k, "arch");
  const oy = ly + 2.8 * k;
  const onion: P[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const rr = lw * 1.05 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - t * 0.35) + 0.12;
    onion.push(V(x + rr, oy + t * 3 * k));
  }
  p.shape([...onion, ...onion.map((q) => V(2 * x - q.x, q.y)).reverse()], "slate");
  p.line([V(x, oy + 3 * k), V(x, oy + 6.5 * k)], { lw: 0.9, alpha: 0.9 });
  p.line([V(x - 0.6, oy + 5.2 * k), V(x + 0.6, oy + 5.2 * k)], { lw: 0.7, alpha: 0.8 });
}

/** S:t Nicolai kyrka, södra fasaden mot Stortorget (tornet i väster till vänster).
 * Efter fotot "Sankt Nicolai kyrka May 2014" och Länsstyrelsens beskrivning:
 * tornets nedre del av gråsten, övre delen av rött tegel med kalkstenshörn,
 * parade spetsbågiga ljudöppningar, gavlar med urtavlor och fyra hörnfialer
 * runt en åttkantig spira av kalksten (1800-talets restaurering). Långhuset av
 * kalksten med sidoskepp, kopparklädda tak, vapenhuset vid tornet och
 * korsarmens stora gavel med spetsbågefönster och rosfönster. */
export function drawNicolai(p: Pen, cx = 0) {
  const L = p.look;
  const T = (x: number) => cx + x - 29.5;
  const lit = L.mode === "night";
  // Långhusets tak (koppar) och sidoskeppets pulpettak.
  const nave = [V(T(10), 14.3), V(T(58.6), 14.3), V(T(58.6), 25), V(T(10), 25)];
  p.shape(nave, "copper");
  for (let x = 11.5; x < 58.4; x += 1.5) p.line([V(T(x), 14.4), V(T(x), 24.9)], { lw: 0.35, alpha: lit ? 0.12 : 0.22 });
  const aisleRoof = [V(T(10), 9), V(T(58.8), 9), V(T(58.8), 14.5), V(T(10), 14.5)];
  p.shape(aisleRoof, "copper");
  for (let x = 11; x < 58.6; x += 1.2) p.line([V(T(x), 9.1), V(T(x), 14.4)], { lw: 0.35, alpha: lit ? 0.12 : 0.22 });
  p.shade([...nave], T(40), T(58.6), { strength: 0.35 });
  // Sidoskeppets mur med strävpelare och spetsbågefönster.
  const wall = [V(T(10), 0), V(T(58.8), 0), V(T(58.8), 9), V(T(10), 9)];
  p.shape(wall, "limestone");
  p.masonry(wall, T(10), T(58.8), 0, 9, 0.8);
  for (const x of [21.5, 26, 46.5, 50.5, 54.6]) p.window(T(x), 1.8, 2.0, 5.6, "pointed", lit ? true : undefined);
  for (const x of [19.6, 23.8, 28.2, 44.8, 48.5, 52.5, 56.6]) {
    p.shape([V(T(x - 0.4), 0), V(T(x + 0.4), 0), V(T(x + 0.4), 7.6), V(T(x), 8.6), V(T(x - 0.4), 7.6)], "limestone");
  }
  // Östra hörnet med fial.
  p.shape([V(T(58.2), 0), V(T(59.4), 0), V(T(59.4), 22.5), V(T(58.2), 22.5)], "limestone");
  p.shape([V(T(58.2), 22.5), V(T(59.4), 22.5), V(T(58.8), 27)], "limestone");
  // Vapenhuset vid tornet.
  const porch = [V(T(12.4), 0), V(T(18.6), 0), V(T(18.6), 6.6), V(T(15.5), 10.6), V(T(12.4), 6.6)];
  p.shape(porch, "limestone");
  p.masonry(porch, T(12.4), T(18.6), 0, 10.6, 0.8);
  p.line([V(T(12.2), 6.5), V(T(15.5), 10.9), V(T(18.8), 6.5)], { lw: 1, alpha: 0.9 });
  p.window(T(15.5), 0, 2.3, 4.4, "pointed", lit ? true : undefined);
  for (const x of [12.1, 18.9]) {
    p.shape([V(T(x - 0.35), 0), V(T(x + 0.35), 0), V(T(x + 0.35), 7.2), V(T(x), 10.2), V(T(x - 0.35), 7.2)], "limestone");
  }
  // Korsarmens gavel med strävpelare och fialer.
  const g0 = 30;
  const g1 = 43;
  const gm = (g0 + g1) / 2;
  const gable = [V(T(g0), 0), V(T(g1), 0), V(T(g1), 14.5), V(T(gm), 25.5), V(T(g0), 14.5)];
  p.shape(gable, "limestone");
  p.masonry(gable, T(g0), T(g1), 0, 25.5, 0.8);
  p.line([V(T(g0 - 0.3), 14.3), V(T(gm), 25.9), V(T(g1 + 0.3), 14.3)], { lw: 1.1, alpha: 0.9 });
  p.window(T(gm), 2.8, 5.2, 9, "pointed", lit ? true : undefined);
  if (!lit) {
    for (const dx of [-0.87, 0.87]) p.line([V(T(gm + dx), 2.8), V(T(gm + dx), 9.6)], { lw: 0.6 });
    p.line([V(T(gm - 2.6), 6.4), V(T(gm + 2.6), 6.4)], { lw: 0.5, alpha: 0.6 });
  }
  p.window(T(gm), 18.8, 2.8, 2.8, "round", lit ? true : undefined);
  if (!lit) p.window(T(gm), 18.8, 1.1, 1.1, "round");
  for (const x of [g0 - 0.2, g1 + 0.2]) {
    p.shape([V(T(x - 0.8), 0), V(T(x + 0.8), 0), V(T(x + 0.8), 23.5), V(T(x - 0.8), 23.5)], "limestone");
    p.shape([V(T(x - 0.8), 23.5), V(T(x + 0.8), 23.5), V(T(x), 28.6)], "limestone");
    p.line([V(T(x - 0.8), 14.2), V(T(x + 0.8), 14.2)], { lw: 0.5, alpha: 0.6 });
  }
  p.shade(gable, T(gm + 1), T(g1 + 1), { strength: 0.45 });
  // Tornet: gråsten nertill, rött tegel med kalkstenshörn upptill.
  const TB = 35;
  const base = [V(T(0), 0), V(T(10), 0), V(T(10), 14.5), V(T(0), 14.5)];
  const brick = [V(T(0), 14.5), V(T(10), 14.5), V(T(10), TB), V(T(0), TB)];
  p.shape(base, "limestone");
  p.masonry(base, T(0), T(10), 0, 14.5, 1);
  p.shape(brick, "brick");
  if (L.mode === "line") for (let y = 15.1; y < TB; y += 0.6) p.line([V(T(0.7), y), V(T(9.3), y)], { lw: 0.3, alpha: 0.2 });
  for (const x of [0, 9.4]) {
    const q = [V(T(x), 14.5), V(T(x + 0.6), 14.5), V(T(x + 0.6), TB), V(T(x), TB)];
    p.shape(q, "limestone", { lw: 0.5 });
  }
  p.line([V(T(-0.2), 14.5), V(T(10.2), 14.5)], { lw: 1.1, alpha: 0.9 });
  p.line([V(T(-0.2), TB), V(T(10.2), TB)], { lw: 1.1, alpha: 0.9 });
  p.window(T(5), 6, 1.6, 4.4, "pointed", lit ? false : undefined);
  p.window(T(5), 17, 1.4, 3.4, "pointed", lit ? false : undefined);
  for (const x of [3.3, 6.7]) p.window(T(x), 23.8, 1.5, 7, "pointed", false);
  p.line([V(T(2.1), 31.4), V(T(5), 32.4), V(T(7.9), 31.4)], { lw: 0.7, alpha: 0.8 });
  p.window(T(5), 32.9, 1.3, 1.3, "round", lit ? false : undefined);
  p.shade([...base, ...brick], T(6), T(10.2), { strength: 0.7 });
  // Spiran av kalksten, åttkantig, med små takkupor.
  const top = 57.5;
  const spire = [V(T(1.2), TB), V(T(8.8), TB), V(T(5.12), top), V(T(4.88), top)];
  p.shape(spire, "stoneDark");
  for (const dx of [-1.55, 1.55]) p.line([V(T(5 + dx), TB), V(T(5), top)], { lw: 0.55, alpha: lit ? 0.3 : 0.5 });
  if (L.mode === "line") for (let y = TB + 1; y < top - 1; y += 1.1) {
    const w = 3.8 * (1 - (y - TB) / (top - TB));
    p.line([V(T(5 - w), y), V(T(5 + w), y)], { lw: 0.3, alpha: 0.18 });
  }
  p.shade(spire, T(5), T(8.8), { strength: 0.8 });
  for (const [x, s] of [
    [5, 1],
    [3.1, 0.7],
    [6.9, 0.7],
  ] as const) {
    const y = 43;
    p.shape([V(T(x - 0.55 * s), y), V(T(x + 0.55 * s), y), V(T(x + 0.55 * s), y + 1.3), V(T(x), y + 2.3), V(T(x - 0.55 * s), y + 1.3)], "stoneDark");
  }
  // Gaveln med urtavlan och hörnfialerna runt spirans fot.
  const wim = [V(T(1.4), TB), V(T(8.6), TB), V(T(5), TB + 5)];
  p.shape(wim, "limestone");
  p.window(T(5), TB + 1.6, 2.3, 2.3, "round", lit ? true : undefined);
  if (!lit) {
    const ccx = T(5);
    p.line([V(ccx, TB + 1.6), V(ccx, TB + 2.3)], { lw: 0.7, alpha: 0.9 });
    p.line([V(ccx, TB + 1.6), V(ccx + 0.5, TB + 1.6)], { lw: 0.7, alpha: 0.9 });
  }
  for (const x of [0.5, 9.5]) {
    p.shape([V(T(x - 0.6), TB), V(T(x + 0.6), TB), V(T(x + 0.6), TB + 2.4), V(T(x), TB + 7.2), V(T(x - 0.6), TB + 2.4)], "limestone");
  }
  // Korset.
  const mc = L.mode === "retro" ? L.ink : undefined;
  p.line([V(T(5), top), V(T(5), top + 2.8)], { lw: 1, alpha: 0.95, color: mc });
  p.line([V(T(4.2), top + 1.9), V(T(5.8), top + 1.9)], { lw: 0.9, alpha: 0.95, color: mc });
}

export const LANDMARKS = {
  svampen: { draw: drawSvampen, w: 45, h: 71.4, name: "Svampen", year: 1958 },
  slottet: { draw: drawSlottet, w: 76, h: 42, name: "Örebro slott", year: 1627 },
  nicolai: { draw: drawNicolai, w: 60, h: 60.3, name: "S:t Nicolai kyrka", year: 1300 },
} as const;

export { winShape };
