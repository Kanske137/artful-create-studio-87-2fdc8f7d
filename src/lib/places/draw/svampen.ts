// Vattentornet Svampen i Örebro (1958, Sune Lindström och Poul Kyhl vid AB
// Vattenbyggnadsbyrån), byggt som en 3D-modell och ritat i perspektiv från en
// kameraplats, så som det ser ut på fotografier.
//
// Modellen är uppmätt, inte gissad: profilen och kamerorna passades samtidigt
// mot silhuetterna i två foton tagna från olika avstånd och höjder
// (Bergkällebacken 2022 och ett teleobjektivfoto 2014, Wikimedia Commons) och
// kontrollerades sedan mot hattens vecklinjer och kantbandets hörn, som hamnar
// på 2 px när. Skalan sätts av hattens diameter, 46 m (Structurae). Resultat:
// - skaftet är 10,6 m brett och rakt upp till cirka 33 m,
// - därefter en tät avrundning och en rak kon, 33,7° från horisontalen,
// - kantbandet sitter mellan 46,1 och 47,1 m,
// - hatt och skaft är veckade i 32 ytor (16 veck) som går obrutna från marken
//   ut till kanten, och kantbandet är en 32-hörning.
// Taket och paviljongen är avlästa i teleobjektivfotot. Från marken nära tornet
// döljs de av hattens kant, precis som på fotona; de syns på längre håll och
// rakt från sidan. Mätskripten: grenen shop-scripts, mappen platser/svampen.
// Alla mått i meter, origo på marken mitt under tornet.
import { type P, type Pen, V } from "./kit";
import { face, mix, type V3 } from "./persp";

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
  /** Taket och paviljongen, [radie, höjd]. */
  ROOF: [
    [23.0, 47.06],
    [11.0, 50.8],
    [11.0, 51.2],
    [9.0, 52.15],
    [7.2, 52.9],
    [5.6, 53.65],
    [4.4, 54.2],
    [3.5, 54.65],
    [2.9, 55.0],
    [2.5, 55.4],
    [2.2, 55.85],
    [2.05, 56.25],
    [1.95, 56.5],
    [1.85, 56.75],
    [1.6, 56.9],
    [0.5, 57.05],
  ] as [number, number][],
  WIN: [55.8, 56.35], // fönsterbandet runt paviljongen, 20 fönster
  RAIL: [17.8, 48.68, 50.19], // räcket: radie, fot och topp
  TOP: 57.05, // högsta punkt utan antenn (officiellt 58 m)
  MAST: 76.5, // antennens topp
};

export interface TowerView {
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
export const SVAMPEN_VIEW: TowerView = { dist: 100, eye: 1.7, pitch: 0.12, turn: 0 };
/** Rakt från sidan, som en fasadritning. */
export const SVAMPEN_ELEVATION: TowerView = { dist: 20000, eye: 24, pitch: 0, turn: 0 };

const softplus = (t: number) => Math.max(t, 0) + Math.log1p(Math.exp(-Math.abs(t)));
const logistic = (t: number) => 0.5 * (1 + Math.tanh(0.5 * t));
const RIM_W = 0.12;
const cone = (z: number) => SVAMPEN.RS + SVAMPEN.SLOPE * SVAMPEN.W * softplus((z - SVAMPEN.ZC) / SVAMPEN.W);

/** Radien till vecklinjerna (hörnen) på höjden z. */
export function svampenRadius(z: number) {
  return SVAMPEN.R - RIM_W * softplus((SVAMPEN.R - cone(z)) / RIM_W);
}
function svampenSlope(z: number) {
  return logistic((SVAMPEN.R - cone(z)) / RIM_W) * SVAMPEN.SLOPE * logistic((z - SVAMPEN.ZC) / SVAMPEN.W);
}

/** Perspektiv: kameran står på (-dist, 0, eye) och tittar mot axeln. Resultatet
 * är ritmeter: 1 enhet är 1 m vid tornets mitt, foten på y = 0. */
function makeCamera(v: TowerView, cx: number) {
  const cp = Math.cos(v.pitch);
  const sn = Math.sin(v.pitch);
  const raw = (q: V3) => {
    const vx = q[0] + v.dist;
    const vz = q[2] - v.eye;
    const zc = cp * vx + sn * vz;
    return [-q[1] / zc, (-sn * vx + cp * vz) / zc] as const;
  };
  const b0 = raw([-SVAMPEN.RS, 0, 0])[1];
  const pt = (q: V3): P => {
    const [a, b] = raw(q);
    return V(cx + a * v.dist, (b - b0) * v.dist);
  };
  return { pt, eye: [-v.dist, 0, v.eye] as V3 };
}
type Cam = ReturnType<typeof makeCamera>;

/** Konturen av en rotationskropp med profilen r(z), r'(z) genom höjderna zs. */
function outlineOf(cam: Cam, r: (z: number) => number, dr: (z: number) => number, zs: number[], n = 96): P[] {
  const D = -cam.eye[0];
  const left: P[] = [];
  const right: P[] = [];
  for (const z of zs) {
    const rr = r(z);
    const ct = (dr(z) * (z - cam.eye[2]) - rr) / D;
    if (Math.abs(ct) > 1) continue;
    const th = Math.acos(ct);
    left.push(cam.pt([rr * Math.cos(th), rr * Math.sin(th), z]));
    right.push(cam.pt([rr * Math.cos(th), -rr * Math.sin(th), z]));
  }
  if (!left.length) return [];
  // Övre och nedre ringen: den del som syns ytterst.
  const ring = (z: number, upper: boolean) => {
    const pts = Array.from({ length: n }, (_, k) => cam.pt([r(z) * Math.cos((2 * Math.PI * k) / n), r(z) * Math.sin((2 * Math.PI * k) / n), z]));
    let a = 0;
    let b = 0;
    pts.forEach((q, i) => {
      if (q.x < pts[a]!.x) a = i;
      if (q.x > pts[b]!.x) b = i;
    });
    const chain = (dir: number) => {
      const out: P[] = [];
      for (let i = a; ; i = (i + dir + n) % n) {
        out.push(pts[i]!);
        if (i === b) break;
      }
      return out;
    };
    const mean = (c: P[]) => c.reduce((s, q) => s + q.y, 0) / c.length;
    const [c1, c2] = [chain(1), chain(-1)];
    return mean(c1) > mean(c2) === upper ? c1 : c2;
  };
  return [...left, ...ring(zs[zs.length - 1]!, true), ...right.reverse(), ...ring(zs[0]!, false).reverse()];
}

/** Höjderna där ytorna delas: tätt i avrundningen, glest där formen är rak. */
const STEPS = [0, 29.5, 30.8, 31.7, 32.4, 33, 33.6, 34.2, 34.8, 35.4, 36, 36.8, 37.8, 39.4, 41.5, 43.8, 45.5, 45.95, 46.07, 47.06];

export function drawSvampen(p: Pen, cx = 0, view: Partial<TowerView> = {}) {
  const S = SVAMPEN;
  const v: TowerView = { ...SVAMPEN_VIEW, ...view };
  const cam = makeCamera(v, cx);
  const L = p.look;
  const c = p.ctx;
  const night = L.mode === "night";
  const line = L.mode === "line";
  const retro = L.mode === "retro";
  const wash = L.mode === "wash";
  const mast = retro ? L.ink : night ? "#8FA6C8" : undefined;
  const thin = L.lw * 0.6;

  // 1. Antennmasten, taket och paviljongen ligger bakom hattens kant och ritas först.
  const mw = retro ? 2.6 : Math.max(1.2, L.lw * 1.2);
  p.line([cam.pt([0, 0, S.TOP]), cam.pt([0, 0, S.MAST])], { lw: mw, alpha: night ? 0.75 : 0.95, color: mast });
  for (const [z, w] of [
    [S.MAST - 4.5, 1.6],
    [S.MAST - 2.2, 1.1],
  ] as const)
    p.line([cam.pt([0, -w, z]), cam.pt([0, w, z])], { lw: mw * 0.7, alpha: night ? 0.65 : 0.9, color: mast });
  const prof = S.ROOF;
  const seg = (z: number) => {
    let i = 1;
    while (i < prof.length - 1 && z > prof[i]![1]) i++;
    return i;
  };
  const roofR = (z: number) => {
    const [r0, z0] = prof[seg(z) - 1]!;
    const [r1, z1] = prof[seg(z)]!;
    return r0 + (r1 - r0) * Math.min(1, Math.max(0, (z - z0) / (z1 - z0)));
  };
  const roofDr = (z: number) => {
    const [r0, z0] = prof[seg(z) - 1]!;
    const [r1, z1] = prof[seg(z)]!;
    return (r1 - r0) / (z1 - z0);
  };
  const rzs: number[] = [];
  for (let z = S.Z2; z < S.TOP; z += 0.12) rzs.push(z);
  rzs.push(S.TOP);
  const roof = outlineOf(cam, roofR, roofDr, rzs);
  // Taket syns bara om det sticker upp över kantbandet.
  const rimTop = cam.pt([-S.R, 0, S.Z2]).y;
  if (roof.length && Math.max(...roof.map((q) => q.y)) > rimTop + 0.2) {
    face(p, roof, line ? L.paper : mix(L.concrete, "#FFFFFF", night ? 0.1 : 0.35), { lw: L.lw * 0.8 });
    const gap = outlineOf(cam, () => prof[1]![0], () => 0, [prof[1]![1], prof[2]![1]]);
    if (gap.length) face(p, gap, line ? mix(L.paper, L.ink, 0.35) : mix(L.concreteDark, "#202428", 0.4), { stroke: false });
    for (let k = 0; k < 20; k++) {
      const a = (2 * Math.PI * (k + 0.5)) / 20;
      if (Math.cos(a) > -0.2) continue;
      const at = (d: number, z: number) => cam.pt([(roofR(z) + 0.02) * Math.cos(a + d), (roofR(z) + 0.02) * Math.sin(a + d), z]);
      face(p, [at(-0.066, S.WIN[0]!), at(0.066, S.WIN[0]!), at(0.066, S.WIN[1]!), at(-0.066, S.WIN[1]!)], line ? mix(L.paper, L.ink, 0.6) : L.glass, { stroke: false });
    }
    if (p.detail) {
      const [rr, z0, z1] = S.RAIL as [number, number, number];
      const top: P[] = [];
      for (let k = 0; k < 36; k++) {
        const a = (2 * Math.PI * (k + 0.5)) / 36;
        if (Math.cos(a) > 0.02) continue;
        const foot = cam.pt([rr * Math.cos(a), rr * Math.sin(a), z0]);
        const head = cam.pt([rr * Math.cos(a), rr * Math.sin(a), z1]);
        top.push(head);
        p.line([foot, head], { lw: 0.5, alpha: 0.7, color: mast });
      }
      p.line(top, { lw: 0.5, alpha: 0.7, color: mast });
    }
  }

  // 2. Kroppen: ytorna längst bort först. Vartannat fält ligger i skugga som på fotona.
  const zs: number[] = [];
  for (let z = 0; z < 30; z += 6) zs.push(z);
  for (let z = 30; z < S.ZC + 4; z += 0.25) zs.push(z);
  for (let z = S.ZC + 4; z < S.Z1 - 0.6; z += 0.8) zs.push(z);
  for (let z = S.Z1 - 0.6; z < S.Z2; z += 0.06) zs.push(z);
  zs.push(S.Z2);
  const outline = outlineOf(cam, svampenRadius, svampenSlope, zs, 4 * S.N);
  const step = (2 * Math.PI) / S.N;
  const a0 = ((S.PHASE + v.turn) * Math.PI) / 180;
  // Undersidan ligger i skugga; övergången från skaftet är mjuk genom avrundningen.
  const under = (z: number) => Math.min(1, Math.max(0, (z - (S.ZC - 2.5)) / 4));
  const tone = (k: number, z: number) => {
    const u = under(z);
    const dark = k % 2 === 1;
    if (z > S.Z1) return line ? L.paper : night ? mix(L.concrete, "#9FB3CF", 0.32) : mix(L.concrete, "#FFFFFF", retro ? 0.35 : 0.4);
    if (line) return dark ? mix(L.paper, L.ink, 0.1 + 0.12 * u) : mix(L.paper, L.ink, 0.03 * u);
    if (night) return dark ? mix(L.concreteDark, "#9FB3CF", 0.12 + 0.16 * u) : mix(L.concrete, "#9FB3CF", 0.26 + 0.24 * u);
    if (retro) return dark ? mix(L.concreteDark, L.ink, 0.1 * u) : mix(L.concrete, L.concreteDark, 0.18 * u);
    return dark ? mix(L.concrete, L.concreteDark, 0.62 + 0.42 * u) : mix(L.concrete, L.concreteDark, 0.05 + 0.26 * u);
  };
  const cells: { d: number; pts: P[]; fill: string }[] = [];
  const folds: P[][] = [];
  for (let k = 0; k < S.N; k++) {
    const ka = a0 + k * step;
    const kb = ka + step;
    const am = ka + step / 2;
    let fold: P[] = [];
    for (let j = 0; j < STEPS.length - 1; j++) {
      const z0 = STEPS[j]!;
      const z1 = STEPS[j + 1]!;
      const zm = (z0 + z1) / 2;
      const rm = svampenRadius(zm) * Math.cos(step / 2);
      const pm: V3 = [rm * Math.cos(am), rm * Math.sin(am), zm];
      const to: V3 = [cam.eye[0] - pm[0], cam.eye[1] - pm[1], cam.eye[2] - pm[2]];
      if (Math.cos(am) * to[0] + Math.sin(am) * to[1] - svampenSlope(zm) * to[2] <= 0) {
        if (fold.length > 1) folds.push(fold);
        fold = [];
        continue;
      }
      const at = (a: number, z: number) => cam.pt([svampenRadius(z) * Math.cos(a), svampenRadius(z) * Math.sin(a), z]);
      cells.push({ d: Math.hypot(...to), pts: [at(ka, z0), at(kb, z0), at(kb, z1), at(ka, z1)], fill: tone(k, zm) });
      if (!fold.length) fold.push(at(ka, z0));
      fold.push(at(ka, z1));
    }
    if (fold.length > 1) folds.push(fold);
  }
  cells.sort((x, y) => y.d - x.d);
  c.save();
  p.path(outline);
  c.fillStyle = tone(0, 10);
  c.fill();
  c.clip();
  c.lineJoin = "round";
  for (const q of cells) {
    p.path(q.pts);
    c.fillStyle = q.fill;
    c.fill();
    c.strokeStyle = q.fill;
    c.lineWidth = 0.7;
    c.stroke();
  }
  if (!retro) for (const f of folds) p.line(f, { lw: line ? 0.6 : 0.45, alpha: line ? 0.6 : night ? 0.3 : 0.4 });
  // Ljuset kommer från vänster: hela tornet mörknar mjukt åt höger.
  if (!line) {
    const g = c.createLinearGradient(p.X(cx - S.R), 0, p.X(cx + S.R), 0);
    const rgb = night ? "4,8,18" : retro ? "35,64,63" : "58,66,78";
    for (const [t, a] of [
      [0, 0.1],
      [0.18, 0],
      [0.45, 0],
      [0.75, 0.16],
      [1, 0.34],
    ] as const)
      g.addColorStop(t, `rgba(${rgb},${retro ? a * 0.7 : a})`);
    c.fillStyle = g;
    c.fillRect(p.X(cx - S.R - 2), p.Y(80), (2 * S.R + 4) * p.S, 80 * p.S);
    // Skaftet är smalt, så det får en egen rundning.
    const zt = cam.pt([-S.RS, 0, S.ZC - 1.5]).y;
    const s = c.createLinearGradient(p.X(cx - S.RS), 0, p.X(cx + S.RS), 0);
    s.addColorStop(0, `rgba(${rgb},0.12)`);
    s.addColorStop(0.3, `rgba(${rgb},0)`);
    s.addColorStop(0.62, `rgba(${rgb},0.06)`);
    s.addColorStop(1, `rgba(${rgb},${retro ? 0.26 : 0.36})`);
    c.fillStyle = s;
    // Rundningen tonar ut där skaftet vidgas till hatten.
    const fadeH = 9;
    c.fillRect(p.X(cx - S.RS - 1), p.Y(zt - fadeH), (2 * S.RS + 2) * p.S, (zt - fadeH + 1) * p.S);
    for (let i = 0; i < 18; i++) {
      c.globalAlpha = 1 - (i + 0.5) / 18;
      c.fillRect(p.X(cx - S.RS - 1), p.Y(zt - fadeH + ((i + 1) * fadeH) / 18), (2 * S.RS + 2) * p.S, (fadeH / 18) * p.S + 0.02);
    }
    c.globalAlpha = 1;
    if (night) {
      // Strålkastare vid foten lyser upp undersidan.
      const y = p.Y(cam.pt([-S.RS, 0, 37]).y);
      const u = c.createRadialGradient(p.X(cx), y, 0, p.X(cx), y, 25 * p.S);
      u.addColorStop(0, "rgba(214,226,246,0.42)");
      u.addColorStop(0.45, "rgba(180,200,232,0.2)");
      u.addColorStop(1, "rgba(150,175,215,0)");
      c.fillStyle = u;
      c.fillRect(p.X(cx - 25), y - 25 * p.S, 50 * p.S, 50 * p.S);
    }
  }
  // Streckad skugga på högra sidan i linjeteckningen.
  if (line && p.detail) {
    for (let x = 1.2; x < S.RS; x += 0.42 - 0.05 * x) p.line([V(cx + x, 0), V(cx + x, cam.pt([-S.RS, 0, S.ZC - 1.6 - p.r() * 11]).y)], { lw: 0.45, alpha: 0.12 + 0.07 * x });
  }
  // Kantbandets underkant, bara på den synliga närsidan.
  const ring: P[] = [];
  for (let k = 0; k <= 4 * S.N; k++) {
    const a = a0 + (k * step) / 4;
    if (Math.cos(a) < -Math.min(0.98, S.R / v.dist)) ring.push(cam.pt([S.R * Math.cos(a), S.R * Math.sin(a), S.Z1]));
  }
  if (ring.length > 1 && !retro) p.line(ring.sort((m, n) => m.x - n.x), { lw: 0.6, alpha: line ? 0.75 : 0.45 });
  c.restore();

  // 3. Entrén vid foten: ett tunt skärmtak och dörren mitt fram.
  const front = (a: number, r: number, z: number) => cam.pt([-r * Math.cos(a), r * Math.sin(a), z]);
  const canopy: P[] = [];
  for (let a = -0.95; a <= 0.951; a += 0.1) canopy.push(front(a, S.RS + 0.9, 3.75));
  for (let a = 0.95; a >= -0.951; a -= 0.1) canopy.push(front(a, S.RS + 0.9, 3.5));
  face(p, canopy, line ? L.paper : mix(L.concrete, L.concreteDark, 0.3), { lw: L.lw * 0.7 });
  const door = [front(-0.17, S.RS + 0.05, 0), front(0.02, S.RS + 0.05, 0), front(0.02, S.RS + 0.05, 2.5), front(-0.17, S.RS + 0.05, 2.5)];
  if (night) {
    c.save();
    c.shadowColor = L.light!;
    c.shadowBlur = 5 * p.glow;
    face(p, door, L.light!, { stroke: false, alpha: 0.9 });
    c.restore();
  } else face(p, door, line ? mix(L.paper, L.ink, 0.45) : L.glass, { lw: thin });

  // 4. Tuschkonturen sist.
  if (L.lw > 0) face(p, outline, "rgba(0,0,0,0)", { lw: wash ? L.lw : L.lw * 1.05 });
}
