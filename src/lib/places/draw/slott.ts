// Örebro slott från väster, sett över Svartån.
//
// Uppmätt 3D-modell, inte gissad: två fotografier från olika platser (Liberaler
// Humanist, Wikimedia Commons, 2018) matchades mot varandra i 2 886 punkter.
// Fasaden, de båda tornen och kamerorna passades samtidigt; punkterna stämmer på
// ungefär en halv pixel och fasadens linjer på 3 cm. Avståndet mellan tornen,
// 54,9 m, kommer från OpenStreetMap och sätter skalan. Fönster, trappgavel,
// takkupor och tornens profiler är avlästa i den uträtade fasaden och i tornens
// utrullade murar. Höjder i meter över Svartåns yta.
import type { Look, P, Pen } from "./kit";
import { Camera3, Round, convex, face, mix, pigment, type CameraPlace, type V3 } from "./persp";

/** Nollnivån: vattenytan låg 5,4 m under kameran. */
const W0 = 5.4;
const h = (z: number) => z + W0;

/** Från andra sidan ån, strax över vattnet, som på fotot från väster. */
export const SLOTT_VIEW: CameraPlace = { x: -5.5, y: 70, eye: 5.6, yaw: 23.5, ref: 74 };

export const SLOTT = {
  /** Takfot, nock (4,5 m innanför fasaden) och nockens början vid valmen. */
  eaves: h(22.2),
  ridge: h(29.71),
  ridgeY: -4.48,
  ridgeX0: 9.55,
  hipX: 2.84,
  /** Fönsteraxlar i västra längan. */
  cols: [11.0, 17.42, 21.17, 27.83, 32.54],
  /** Fönsterrader: underkant, överkant, bredd, axlar. */
  rows: [
    { z0: h(17.92), z1: h(19.96), w: 1.21, cols: [0, 1, 2, 3, 4] },
    { z0: h(12.75), z1: h(15.38), w: 1.38, cols: [0, 1, 2, 3, 4] },
    { z0: h(6.71), z1: h(9.58), w: 1.38, cols: [0, 1, 2, 3, 4] },
    { z0: h(1.88), z1: h(3.88), w: 1.21, cols: [1, 4] },
  ],
  /** Rundbågiga parfönster: x, underkant, överkant. */
  twins: [
    [36.5, h(19.13), h(20.37), 1.28],
    [36.5, h(14.87), h(16.4), 1.28],
    [36.5, h(10.54), h(12.1), 1.28],
    [36.5, h(5.42), h(6.96), 1.28],
    [45.06, h(23.1), h(24.87), 1.46],
    [44.96, h(17.9), h(19.83), 1.46],
    [44.44, h(12.75), h(15.0), 1.46],
    [44.48, h(6.7), h(9.0), 1.46],
  ] as [number, number, number, number][],
  /** Trappgaveln: halva bredden och höjden för varje steg, uppifrån. */
  gableX: 45.15,
  steps: [
    [0.8, h(31.9)],
    [2.03, h(30.35)],
    [3.36, h(28.85)],
    [4.62, h(27.3)],
    [5.93, h(25.75)],
  ] as [number, number][],
  dormers: [10.9, 19.35, 27.86, 35.62],
  /** Skorstenar: murens hörn, triangulerade i båda bilderna. y = fronten mot väster. */
  chimneys: [
    { x0: 8.0, x1: 9.75, y: -4.35, foot: h(27.4), top: h(29.06), kind: "copper" },
    { x0: 15.17, x1: 16.12, y: -4.43, foot: h(29.6), top: h(30.66), kind: "brown" },
    { x0: 24.03, x1: 25.0, y: -4.05, foot: h(29.18), top: h(30.7), kind: "west" },
    { x0: 33.49, x1: 34.33, y: -4.34, foot: h(29.55), top: h(30.7), kind: "copper" },
    { x0: 40.64, x1: 41.87, y: -4.42, foot: h(29.62), top: h(30.63), kind: "copper" },
  ] as { x0: number; x1: number; y: number; foot: number; top: number; kind: "copper" | "brown" | "west" }[],
  /** Lagningen i tegel på fasaden. */
  patch: { x0: 12.35, x1: 16.5, z0: h(9.6), z1: h(15.2) },
  nv: { x: -0.1, y: 3.85 },
  sv: { x: 54.9, y: 3.82 },
};

interface Pal {
  stone: string;
  rubble: string;
  trim: string;
  frame: string;
  slate: string;
  band: string;
  copper: string;
  copperDark: string;
  brick: string;
  glass: string;
  hedge: string;
  quay: string;
  grass: string;
  water: string;
  dark: string;
  gold: string;
  door: string;
}

function palette(L: Look): Pal {
  const k = (t: number) => mix(L.paper, L.ink, t);
  if (L.mode === "line")
    return { stone: L.paper, rubble: k(0.03), trim: L.paper, frame: L.paper, slate: k(0.3), band: k(0.08), copper: k(0.12), copperDark: k(0.22), brick: k(0.14), glass: k(0.62), hedge: k(0.12), quay: k(0.05), grass: k(0.06), water: L.paper, dark: k(0.6), gold: L.paper, door: k(0.3) };
  if (L.mode === "night")
    return { stone: "#2C3854", rubble: "#26314B", trim: "#36456A", frame: "#3A4766", slate: "#111A2E", band: "#1D2942", copper: "#1E4049", copperDark: "#152C36", brick: "#2E2A3C", glass: "#070C16", hedge: "#101E26", quay: "#1B2640", grass: "#13242A", water: "#0E1A30", dark: "#060A13", gold: "#C9A45A", door: "#3A2C2A" };
  if (L.mode === "retro")
    return { stone: "#EBCFA4", rubble: "#DDB98A", trim: "#F6E3BF", frame: "#C98F5F", slate: "#34505A", band: "#5F7A80", copper: "#6BAE98", copperDark: "#3F7A6C", brick: "#C9553C", glass: "#23403F", hedge: "#3F7A62", quay: "#C2A888", grass: "#6FA07A", water: "#8FC1C4", dark: "#23403F", gold: "#E8B04A", door: "#B8573F" };
  return { stone: "#DCC8A3", rubble: "#C7B08D", trim: "#EADCBE", frame: "#A5835F", slate: "#525963", band: "#8E8274", copper: "#86BBA3", copperDark: "#4F7F70", brick: "#B26C50", glass: "#46525E", hedge: "#8A9C5F", quay: "#B5A78E", grass: "#94B061", water: "#A9C6D2", dark: "#3B3A38", gold: "#D2A544", door: "#B9743C" };
}

type Map2 = (u: number, v: number) => P;
const rad = (g: number) => (g * Math.PI) / 180;

const rect = (m: Map2, u0: number, u1: number, v0: number, v1: number) => [m(u0, v0), m(u1, v0), m(u1, v1), m(u0, v1)];
const archPts = (m: Map2, u0: number, u1: number, v0: number, v1: number, rise = (u1 - u0) / 2): P[] => {
  const out = [m(u0, v0), m(u1, v0), m(u1, v1 - rise)];
  const c = (u0 + u1) / 2;
  const a = (u1 - u0) / 2;
  for (let i = 1; i < 12; i++) out.push(m(c + a * Math.cos((i / 12) * Math.PI), v1 - rise + rise * Math.sin((i / 12) * Math.PI)));
  out.push(m(u0, v1 - rise));
  return out;
};
const disc = (m: Map2, u: number, v: number, r: number, n = 20) => Array.from({ length: n }, (_, i) => m(u + r * Math.cos((i / n) * Math.PI * 2), v + r * Math.sin((i / n) * Math.PI * 2)));

/** Kameran för en kameraplats: vattenlinjen vid kajen på y = 0 och slottet centrerat på cx. */
export function slottCamera(v: CameraPlace, cx = 0) {
  const S = SLOTT;
  const c = new Camera3(v);
  const y0 = -c.pt([S.nv.x - 2, S.nv.y + 11.4, 0]).y;
  const mid = (c.pt([S.nv.x - 11.4, S.nv.y, 0]).x + c.pt([S.sv.x + 9.7, S.sv.y, 0]).x) / 2;
  return new Camera3(v, cx - mid, y0);
}

export function drawSlott(p: Pen, cx = 0, view: Partial<CameraPlace> = {}, o: { base?: boolean; bare?: boolean } = {}) {
  const S = SLOTT;
  const L = p.look;
  const C = palette(L);
  const v = { ...SLOTT_VIEW, ...view };
  const K = slottCamera(v, cx);
  const fac: Map2 = (u, z) => K.pt([u, 0, z]);
  const line = L.mode === "line";
  const night = L.mode === "night";
  const retro = L.mode === "retro";
  const lit = () => night && p.r() < 0.6;
  const thin = L.lw * 0.55;
  const ctx = p.ctx;

  /** Fönsterglas, tänt på natten. */
  const glass = (pts: P[], on = lit()) => {
    if (on) {
      ctx.save();
      ctx.shadowColor = L.light!;
      ctx.shadowBlur = 5 * p.glow;
      face(p, pts, L.light!, { stroke: false, alpha: 0.92 });
      ctx.restore();
    } else face(p, pts, C.glass, { lw: thin, stroke: !retro });
  };
  const bars = (m: Map2, u0: number, u1: number, v0: number, v1: number, nu: number, nv: number) => {
    if (!p.detail) return;
    const col = line ? L.paper : retro ? C.frame : night ? "#1A2338" : mix(C.trim, C.glass, 0.35);
    for (let i = 1; i < nu; i++) p.line([m(u0 + ((u1 - u0) * i) / nu, v0), m(u0 + ((u1 - u0) * i) / nu, v1)], { color: col, lw: 0.5, alpha: 0.75 });
    for (let i = 1; i < nv; i++) p.line([m(u0, v0 + ((v1 - v0) * i) / nv), m(u1, v0 + ((v1 - v0) * i) / nv)], { color: col, lw: 0.5, alpha: 0.75 });
  };
  /** Korsfönster i stenram. */
  const cross = (m: Map2, u: number, v0: number, v1: number, w: number) => {
    const f = 0.13;
    face(p, rect(m, u - w / 2 - f, u + w / 2 + f, v0 - f, v1 + f), C.frame, { lw: thin });
    face(p, rect(m, u - w / 2 - f - 0.1, u + w / 2 + f + 0.1, v0 - f - 0.14, v0 - f), C.frame, { lw: thin });
    const on = lit();
    const g = 0.09;
    const vm = v0 + (v1 - v0) * 0.52;
    for (const [a, b] of [
      [u - w / 2, u - g],
      [u + g, u + w / 2],
    ])
      for (const [c, d] of [
        [v0, vm - g * 0.8],
        [vm + g * 0.8, v1],
      ]) {
        glass(rect(m, a, b, c, d), on);
        bars(m, a, b, c, d, 2, 3);
      }
  };
  /** Rundbågigt parfönster. */
  const twin = (m: Map2, u: number, v0: number, v1: number, w: number) => {
    const f = 0.1;
    const on = lit();
    for (const s of [-1, 1]) {
      const c = u + (s * w) / 4 + s * 0.05;
      const a = w * 0.19;
      face(p, archPts(m, c - a - f, c + a + f, v0 - f, v1 + f), C.frame, { lw: thin });
      glass(archPts(m, c - a, c + a, v0, v1), on);
    }
    face(p, rect(m, u - w / 2 - 0.12, u + w / 2 + 0.12, v0 - 0.26, v0 - 0.1), C.frame, { lw: thin });
  };
  /** Murade stenar: små ytor och fogar. */
  const stones = (m: Map2, u0: number, u1: number, v0: number, v1: number, density: number, base: string, big = 1) => {
    if (retro || !p.detail) return;
    const n = Math.round((u1 - u0) * (v1 - v0) * density * (line ? 0.9 : 2.1));
    ctx.save();
    for (let i = 0; i < n; i++) {
      const u = u0 + p.r() * (u1 - u0);
      const z = v0 + p.r() * (v1 - v0);
      const w = (0.28 + p.r() * 0.62) * big;
      const t = (0.13 + p.r() * 0.17) * big;
      const q = [m(u, z), m(u + w, z + 0.03), m(u + w * (0.94 + p.r() * 0.08), z + t), m(u + 0.04, z + t * 0.95)];
      if (line) {
        p.line(p.r() < 0.35 ? [...q, q[0]] : [q[0], q[1]], { lw: 0.45, alpha: 0.2 + p.r() * 0.22 });
      } else {
        const d = p.r();
        p.path(q);
        ctx.fillStyle = d < 0.55 ? mix(base, C.dark, 0.1 + p.r() * 0.22) : mix(base, "#FFFFFF", night ? 0.05 : 0.18 + p.r() * 0.2);
        ctx.globalAlpha = night ? 0.35 : 0.42;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  };
  /** Skiffer: vågräta skift. */
  const courses = (rows: P[][], alpha = 0.3) => {
    if (retro || !p.detail) return;
    for (const r of rows) p.line(r, { lw: 0.45, alpha: night ? alpha * 0.6 : alpha });
  };

  // ---------- Taket på västra längan ----------
  const eY = 0.45;
  const roofAt = (x: number, t: number): V3 => [x, eY + (S.ridgeY - eY) * t, S.eaves + (S.ridge - S.eaves) * t];
  const hipAt = (t: number) => S.hipX + (S.ridgeX0 - S.hipX) * t;
  const chimney = (c: (typeof S.chimneys)[number]) => {
    const { x0, x1, y: y1, foot, top } = c;
    const y2 = y1 - 0.92;
    const north = mix(C.brick, C.dark, 0.2);
    face(p, K.pts([[x0, y2, foot + 0.7], [x0, y1, foot], [x0, y1, top], [x0, y2, top]]), north, { lw: thin });
    face(p, K.pts([[x0, y1, foot], [x1, y1, foot], [x1, y1, top], [x0, y1, top]]), C.brick, { lw: thin });
    if (!retro)
      for (let i = 1; i < 6; i++) {
        const z = foot + ((top - foot) * i) / 6;
        p.line(K.pts([[x0, y1, z], [x1, y1, z]]), { lw: 0.4, alpha: 0.35 });
        if (z > foot + 0.6) p.line(K.pts([[x0, y2, z], [x0, y1, z]]), { lw: 0.4, alpha: 0.35 });
      }
    // Huven: utkragat plåttak och en tunna med öppning åt norr (den mellersta åt väster).
    const e = c.kind === "copper" ? 0.22 : 0.08;
    const metal = c.kind === "copper" ? C.copper : c.kind === "brown" ? mix(C.brick, C.dark, 0.5) : mix(C.slate, C.stone, line ? 0.4 : 0.25);
    const dim = mix(metal, C.dark, 0.35);
    const ze = top + 0.04;
    const zb = top + 0.36;
    const zr = top + 0.76;
    const ym = (y1 + y2) / 2;
    face(p, K.pts([[x0 - e, y2 - e, ze], [x0 - e, y1 + e, ze], [x1 + e, y1 + e, ze], [x1 + e, y1 + e, ze - 0.07], [x0 - e, y1 + e, ze - 0.07], [x0 - e, y2 - e, ze - 0.07]]), dim, { lw: thin });
    const arc = (f: (u: number) => [number, number], w: number) => Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * Math.PI;
      const [x, y] = f(w * Math.cos(a));
      return K.pt([x, y, zb + (zr - zb) * Math.sin(a)]);
    });
    if (c.kind === "west") {
      const xm = (x0 + x1) / 2;
      const near = arc((u) => [xm + u, y1 + 0.04], 0.33);
      const far = arc((u) => [xm + u, y2], 0.33);
      face(p, convex([...near, ...far, ...K.pts([[x0, y2, ze], [x0, y1, ze], [x1, y1, ze]])]), metal, { lw: thin });
      face(p, near, C.dark, { lw: thin });
      return;
    }
    const near = arc((u) => [x0 + 0.12, ym + u], 0.33);
    const far = arc((u) => [x1 - 0.12, ym + u], 0.33);
    face(p, convex([...near, ...far]), mix(metal, C.dark, 0.2), { lw: thin });
    face(p, near, C.dark, { lw: thin });
    face(p, K.pts([[x0 - e, y2 - e, ze], [x0 - e, y1 + e, ze], [x0 + 0.12, ym + 0.33, zb], [x0 + 0.12, ym - 0.33, zb]]), mix(metal, C.dark, 0.18), { lw: thin });
    face(p, K.pts([[x0 - e, y1 + e, ze], [x1 + e, y1 + e, ze], [x1 - 0.12, ym + 0.33, zb], [x0 + 0.12, ym + 0.33, zb]]), metal, { lw: thin });
  };
  chimney(S.chimneys[0]);
  const roof = K.pts([roofAt(S.hipX, 0), roofAt(39.6, 0), roofAt(39.6, 0.35), roofAt(44.6, 1), roofAt(S.ridgeX0, 1)]);
  face(p, roof, C.slate);
  pigment(p, roof, C.dark, 1.2);
  ctx.save();
  p.path(roof);
  ctx.clip();
  const slant = (t: number, x1 = 44.6) => K.pts([roofAt(hipAt(t), t), roofAt(x1, t)]);
  courses(Array.from({ length: 26 }, (_, i) => slant((i + 1) / 27)), 0.28);
  // Mönstrade bandet: två ljusa rader och ett sicksackfält.
  {
    for (const t of [0.735, 0.885]) {
      const q = [...K.pts([roofAt(hipAt(t), t - 0.011), roofAt(44.6, t - 0.011)]), ...K.pts([roofAt(44.6, t + 0.011), roofAt(hipAt(t), t + 0.011)])];
      face(p, q, C.band, { stroke: false });
    }
    const zig: P[] = [];
    for (let x = hipAt(0.81), i = 0; x < 44.6; x += 0.62, i++) zig.push(K.pt(roofAt(x, i % 2 ? 0.845 : 0.775)));
    p.line(zig, { lw: 1.3, alpha: 0.75, color: C.band });
  }
  ctx.restore();
  for (const c of S.chimneys.slice(1)) chimney(c);
  // Takkupor med koppar.
  for (const x of S.dormers) {
    const a = x - 0.76;
    const b = x + 0.76;
    const zb = h(23.36);
    const ze = h(25.12);
    const zt = h(26.64);
    const back = (z: number) => eY + ((S.ridgeY - eY) * (z - S.eaves)) / (S.ridge - S.eaves);
    // Vänstra sidan och takfallet mot kameran.
    face(p, K.pts([[a, 0, zb], [a, 0, ze], [a, back(ze), ze], [a, back(zb), zb]]), mix(C.slate, C.dark, 0.35), { lw: thin });
    face(p, K.pts([[a - 0.12, 0.08, ze - 0.06], [x, 0.08, zt], [x, back(zt), zt], [a - 0.12, back(ze), ze - 0.06]]), mix(C.slate, C.dark, 0.12), { lw: thin });
    face(p, K.pts([[a, 0, zb], [b, 0, zb], [b, 0, ze], [a, 0, ze]]), C.copper, { lw: thin });
    glass(K.pts([[x - 0.42, 0.02, zb + 0.22], [x + 0.42, 0.02, zb + 0.22], [x + 0.42, 0.02, ze - 0.12], [x - 0.42, 0.02, ze - 0.12]]));
    bars((u, z) => K.pt([u, 0.02, z]), x - 0.42, x + 0.42, zb + 0.22, ze - 0.12, 4, 2);
    face(p, K.pts([[a - 0.14, 0.1, ze - 0.05], [b + 0.14, 0.1, ze - 0.05], [x, 0.1, zt + 0.04]]), C.copper, { lw: thin });
    p.line(K.pts([[a + 0.12, 0.1, ze + 0.1], [b - 0.12, 0.1, ze + 0.1], [x, 0.1, zt - 0.32], [a + 0.12, 0.1, ze + 0.1]]), { lw: thin, alpha: 0.7, color: retro ? C.copperDark : undefined });
    p.line(disc((u, z) => K.pt([u, 0.1, z]), x, ze + 0.52, 0.17), { lw: thin, alpha: 0.7, close: true, color: retro ? C.copperDark : undefined });
  }

  // ---------- Västra längans fasad ----------
  const ground = h(-1.75);
  const wall = rect(fac, 1, 39.5, ground, h(21.95));
  face(p, wall, C.stone);
  pigment(p, wall, C.frame, 1);
  stones(fac, 8.5, 39.2, ground, h(21.4), 0.62, C.stone);
  // Lagningen i tegel vid andra och tredje våningen.
  if (!retro && p.detail) {
    const q = S.patch;
    const step = 0.28;
    const rows = Math.round((q.z1 - q.z0) / step);
    for (let i = 0; i < rows; i++) {
      const z = q.z0 + i * step;
      const a = q.x0 + p.r() * 0.3;
      const b = q.x1 - p.r() * 0.45;
      if (!line) face(p, rect(fac, a, b, z - 0.01, z + step), mix(C.stone, C.brick, night ? 0.16 : 0.15), { stroke: false });
      for (let u = a + (i % 2 ? 0.25 : 0); u < b - 0.4; u += 0.5) {
        if (line) {
          if (p.r() < 0.72) p.line([fac(u, z), fac(u + 0.42, z)], { lw: 0.45, alpha: 0.34 });
          continue;
        }
        if (p.r() < 0.45) continue;
        p.path(rect(fac, u, u + 0.44, z + 0.04, z + step - 0.04));
        ctx.fillStyle = p.r() < 0.5 ? mix(C.stone, C.brick, 0.42) : mix(C.stone, C.brick, 0.06);
        ctx.globalAlpha = night ? 0.25 : 0.4;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }
  // Taklist med tandsnitt och hängränna.
  const corn: Map2 = (u, z) => K.pt([u, 0.3, z]);
  face(p, rect(corn, 1, 39.5, h(21.55), h(22.0)), C.trim, { lw: thin });
  for (let x = 2.2; x < 39.2; x += 0.86) face(p, rect(corn, x, x + 0.36, h(21.34), h(21.57)), C.trim, { lw: 0.5 });
  face(p, rect((u, z) => K.pt([u, 0.5, z]), 1, 39.75, h(21.98), h(22.24)), mix(C.brick, C.dark, 0.5), { lw: thin });
  for (const r of S.rows) for (const i of r.cols) cross(fac, S.cols[i], r.z0, r.z1, r.w);
  p.line([fac(30.2, h(21.5)), fac(30.2, ground)], { lw: L.lw * 1.1, alpha: 0.75, color: retro ? C.frame : line ? undefined : mix(C.brick, C.dark, 0.45) });
  // Dörren ut mot terrassen.
  face(p, archPts(fac, 27.0, 28.6, ground, h(0.12), 0.45), C.trim, { lw: thin });
  face(p, archPts(fac, 27.17, 28.43, ground, h(-0.06), 0.38), C.door, { lw: thin });

  // ---------- Södra längans trappgavel ----------
  const gx = S.gableX;
  const th = 0.9;
  // Trappstegens djup åt vänster syns härifrån.
  for (let i = S.steps.length - 1; i >= 0; i--) {
    const [w, z] = S.steps[i];
    const z0 = i < S.steps.length - 1 ? S.steps[i + 1][1] : S.eaves;
    face(p, K.pts([[gx - w, 0, z0], [gx - w, 0, z], [gx - w, -th, z], [gx - w, -th, z0]]), mix(C.rubble, C.dark, 0.22), { lw: thin });
  }
  const g: P[] = [fac(39.35, ground), fac(gx + S.steps[4][0], ground), fac(gx + S.steps[4][0], S.eaves)];
  for (let i = 4; i >= 0; i--) {
    g.push(fac(gx + S.steps[i][0], S.steps[i][1]));
    if (i) g.push(fac(gx + S.steps[i - 1][0], S.steps[i][1]));
  }
  for (let i = 0; i <= 4; i++) {
    g.push(fac(gx - S.steps[i][0], S.steps[i][1]));
    if (i < 4) g.push(fac(gx - S.steps[i + 1][0], S.steps[i + 1][1]).x < fac(gx - S.steps[i][0], 0).x ? fac(gx - S.steps[i][0], S.steps[i + 1][1]) : fac(gx - S.steps[i + 1][0], S.steps[i + 1][1]));
  }
  g.push(fac(39.35, S.eaves));
  face(p, g, C.rubble);
  pigment(p, g, C.dark, 0.8);
  ctx.save();
  p.path(g);
  ctx.clip();
  stones(fac, 39.3, 51, ground, h(31.8), 0.95, C.rubble, 1.15);
  ctx.restore();
  // Täckstenar på stegen.
  for (let i = 0; i < S.steps.length; i++) {
    const [w, z] = S.steps[i];
    const inner = i ? S.steps[i - 1][0] : 0;
    const cap: Map2 = (u, q) => K.pt([u, 0.12, q]);
    if (i === 0) face(p, rect(cap, gx - w - 0.12, gx + w + 0.12, z - 0.02, z + 0.18), C.trim, { lw: thin });
    else {
      face(p, rect(cap, gx - w - 0.12, gx - inner, z - 0.02, z + 0.16), C.trim, { lw: thin });
      face(p, rect(cap, gx + inner, gx + w + 0.12, z - 0.02, z + 0.16), C.trim, { lw: thin });
    }
  }
  for (const [x, a, b, w] of S.twins) twin(fac, x, a, b, w);
  face(p, disc(fac, 45.1, h(27.56), 0.72), C.frame, { lw: thin });
  glass(disc(fac, 45.1, h(27.56), 0.5));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    p.line([fac(45.1 + 0.5 * Math.cos(a), h(27.56) + 0.5 * Math.sin(a)), fac(45.1 - 0.5 * Math.cos(a), h(27.56) - 0.5 * Math.sin(a))], { lw: 0.5, alpha: 0.7, color: line ? L.paper : retro ? C.frame : C.frame });
  }
  cross(fac, 43.52, h(1.66), h(3.08), 1.0);
  // Indraget mellan gaveln och sydvästra tornet.
  face(p, K.pts([[46.4, 0, ground], [47.6, -1.2, ground], [47.6, -1.2, h(14.9)], [46.4, 0, h(14.9)]]), mix(C.rubble, C.dark, 0.45), { lw: thin });

  // ---------- Tornen ----------
  /** Murband med skuggning runt formen. */
  const drum = (R: Round, r0: number, z0: number, r1: number, z1: number, col: string, q: { stroke?: boolean; shade?: number; lw?: number } = {}) => {
    const hh = R.half(r0, z0, r1, z1);
    if (hh <= 0.01) return;
    const t = R.toward;
    const k = q.shade ?? 1;
    const outline = R.band(r0, z0, r1, z1);
    face(p, outline, col, { stroke: false });
    if (!R.sides && !line) {
      const [ra, za] = r0 > r1 ? [r0, z0] : [r1, z1];
      const xa = R.p(t - hh, ra, za).x;
      const xb = R.p(t + hh, ra, za).x;
      const gr = ctx.createLinearGradient(p.X(xa), 0, p.X(xb), 0);
      const c = night ? "5,9,18" : retro ? "35,64,63" : "74,56,42";
      for (let i = 0; i <= 14; i++) {
        const f = i / 14;
        const x = R.p(t - hh + 2 * hh * f, ra, za).x;
        const d = retro ? (f > 0.62 ? 0.15 : 0) : Math.max(0, f - 0.4) ** 1.3 * 0.72 + Math.max(0, 0.12 - f) * 0.9;
        gr.addColorStop(Math.min(1, Math.max(0, (x - xa) / (xb - xa))), `rgba(${c},${Math.min(0.6, d * k).toFixed(3)})`);
      }
      ctx.save();
      p.path(outline);
      ctx.fillStyle = gr;
      ctx.fill();
      ctx.restore();
    } else if (R.sides && !line) {
      const st = (Math.PI * 2) / R.sides;
      const p0 = rad(R.phase);
      for (let i = Math.ceil((t - hh - p0) / st) - 1; p0 + i * st < t + hh; i++) {
        const a = Math.max(t - hh, p0 + i * st);
        const b = Math.min(t + hh, p0 + (i + 1) * st);
        if (b - a < 0.01) continue;
        const s = ((a + b) / 2 - t + hh) / (2 * hh);
        const d = retro ? (i % 2 ? 0.1 : 0) + Math.max(0, s - 0.6) * 0.4 : Math.max(0, s - 0.35) * 0.6;
        face(p, [R.p(a + 1e-4, r0, z0), R.p(b - 1e-4, r0, z0), R.p(b - 1e-4, r1, z1), R.p(a + 1e-4, r1, z1)], night ? "#050912" : retro ? C.dark : "#2E2A26", { stroke: false, alpha: Math.min(0.6, d * k) });
      }
    }
    if (line) {
      // Streckad skugga på högra sidan.
      const m = Math.round(hh * 18);
      for (let i = 0; i < m; i++) {
        const s = i / m;
        if (s < 0.56) continue;
        const a = t - hh + 2 * hh * s;
        p.line([R.p(a, r0, z0), R.p(a, r1, z1)], { lw: 0.5, alpha: (0.1 + (s - 0.56) * 0.75) * k });
      }
    }
    if (q.stroke !== false && L.lw > 0) face(p, outline, "rgba(0,0,0,0)", { lw: q.lw });
  };
  const onRound = (R: Round, a: number, r: number): Map2 => (u, z) => R.p(rad(a) + u / r, r + 0.02, z);
  const eachVisible = (R: Round, list: number[], f: (a: number) => void, margin = 4) => list.filter((a) => R.sees(a, margin)).forEach(f);
  const stoneRound = (R: Round, r: number, z0: number, z1: number, density: number, base: string) => {
    const t = R.toward;
    stones((u, z) => R.p(t + u / r, r, z), -r * 1.32, r * 1.32, z0, z1, density, base);
  };
  const rod = (x: number, y: number, z0: number, z1: number, col: string, w = L.lw) => p.line(K.pts([[x, y, z0], [x, y, z1]]), { color: retro || !line ? col : undefined, lw: w, alpha: 0.95 });
  const ball = (x: number, y: number, z: number, r: number, col: string) => face(p, disc((u, q) => { const b = K.pt([x, y, z]); const s = v.ref / K.depth([x, y, z]); return { x: b.x + u * s, y: b.y + q * s }; }, 0, 0, r, 16), col, { lw: thin });

  // Sydvästra tornet, uppifrån och ned.
  {
    const R = new Round(K, S.sv.x, S.sv.y);
    const X = S.sv.x;
    const Y = S.sv.y;
    const iron = night ? "#7E8FB4" : C.dark;
    rod(X, Y, h(34.6), h(40.5), iron, Math.max(0.7, L.lw * 0.9));
    ball(X, Y, h(39.5), 0.1, C.gold);
    ball(X, Y, h(37.97), 0.17, C.gold);
    // Smidesspiran.
    for (const s of [-1, -0.4, 0.4, 1]) {
      const pts: P[] = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const w = 0.3 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.8;
        const b = K.pt([X, Y, h(34.6 + t * 2.95)]);
        pts.push({ x: b.x + (s * w * v.ref) / K.depth([X, Y, 40]), y: b.y });
      }
      p.line(pts, { lw: Math.max(0.6, thin * 1.5), alpha: 0.95, color: retro || !line ? iron : undefined });
    }
    drum(R, 0.22, h(34.1), 0.12, h(34.65), C.copper, { lw: thin });
    drum(R, 0.52, h(32.75), 0.22, h(34.15), C.slate, { lw: thin });
    drum(R, 0.84, h(32.25), 0.5, h(32.8), C.slate, { lw: thin });
    drum(R, 0.62, h(31.35), 0.7, h(32.28), C.copper, { lw: thin });
    // Lanterninen: tiohörning med koppar i vinklarna.
    const T = new Round(K, 54.88, 3.76, 10, 24.5);
    const lan: [number, number][] = [
      [2.62, 27.95],
      [2.42, 28.5],
      [2.33, 29.0],
      [2.22, 29.5],
      [2.03, 30.0],
      [1.68, 30.5],
      [1.1, 31.05],
      [0.66, 31.4],
    ];
    face(p, T.hull(lan.map(([r, z]) => [r, h(z)])).all, C.slate, { stroke: false });
    for (let i = lan.length - 1; i > 0; i--) drum(T, lan[i - 1][0], h(lan[i - 1][1]), lan[i][0], h(lan[i][1]), C.slate, { stroke: false });
    for (let k = 0; k < 10; k++) {
      const a = 24.5 + k * 36;
      if (!T.sees(a, -4)) continue;
      p.line(lan.map(([r, z]) => T.p(rad(a), r, h(z))), { lw: L.lw * 1.3, alpha: 0.95, color: line ? undefined : C.copper });
    }
    contour(T.hull(lan.map(([r, z]) => [r, h(z)])));
    // Taklisten med ljus kopparkant, mörka fyllningar med ärgad fönsterbleck och en låg sockel.
    const bronze = mix(C.copperDark, C.dark, 0.45);
    drum(T, 2.6, h(27.78), 2.64, h(27.97), C.copper, { lw: thin });
    drum(T, 2.38, h(27.38), 2.6, h(27.8), bronze, { lw: thin });
    drum(T, 2.36, h(26.18), 2.36, h(27.4), mix(C.copperDark, C.dark, 0.3), { lw: thin });
    for (let k = 0; k < 10; k++) {
      const a = 24.5 + k * 36;
      const q = (u: number, z: number) => T.p(rad(a + u), 2.37, h(z));
      if (T.sees(a + 7, -2) && T.sees(a + 29, -2)) {
        face(p, [q(6, 26.22), q(30, 26.22), q(30, 26.5), q(6, 26.5)], C.copper, { stroke: false });
        p.line([q(7, 26.56), q(29, 26.56), q(29, 27.2), q(7, 27.2)], { lw: 0.5, alpha: 0.6, close: true, color: line ? undefined : C.copper });
      }
      if (T.sees(a, 0)) p.line([q(0, 26.18), q(0, 27.4)], { lw: thin, alpha: 0.8, color: line ? undefined : mix(C.copper, C.dark, 0.25) });
    }
    drum(T, 2.52, h(26.08), 2.42, h(26.22), C.copper, { lw: thin });
    drum(T, 2.6, h(25.4), 2.5, h(26.1), mix(C.slate, C.dark, 0.3), { lw: thin });
    // Kupolen.
    const dome: [number, number][] = [
      [7.18, 18.85],
      [6.8, 19.5],
      [6.55, 20.1],
      [6.4, 20.6],
      [6.2, 21.3],
      [5.98, 22.0],
      [5.55, 22.9],
      [5.1, 23.5],
      [4.62, 24.0],
      [3.9, 24.5],
      [3.1, 25.0],
      [2.4, 25.45],
    ];
    const hullR = R.hull(dome.map(([r, z]) => [r, h(z)]));
    face(p, hullR.all, C.slate, { stroke: false });
    ctx.save();
    p.path(hullR.all);
    ctx.clip();
    for (let i = dome.length - 1; i > 0; i--) drum(R, dome[i - 1][0], h(dome[i - 1][1]), dome[i][0], h(dome[i][1]), C.slate, { stroke: false, shade: 0.8 });
    courses(
      dome.slice(1, -1).flatMap(([r, z], i) => {
        const [r2, z2] = dome[i + 2];
        return [0, 0.5].map((t) => {
          const rr = r + (r2 - r) * t;
          const zz = h(z + (z2 - z) * t);
          return R.ring(rr, zz, Math.max(0.2, R.half(r, h(z), r2, h(z2)) - 0.02));
        });
      }),
      0.24,
    );
    ctx.restore();
    contour(hullR);
    drum(R, 7.12, h(18.5), 7.32, h(18.85), C.copper, { lw: thin });
    drum(R, 7.0, h(16.95), 7.0, h(18.55), C.stone, { lw: L.lw * 0.8 });
    stoneRound(R, 7.0, h(17), h(18.5), 0.7, C.stone);
    eachVisible(R, [-97, -62.3, -27.8, 7.3, 42], (a) => pair(onRound(R, a, 7), h(17.08), h(18.08), 1.62), 0);
    drum(R, 9.7, h(15.1), 7.0, h(16.98), C.slate, { shade: 0.7 });
    drum(R, 9.72, h(14.86), 9.74, h(15.12), mix(C.brick, C.dark, 0.55), { lw: thin });
    drum(R, 9.3, h(14.35), 9.62, h(14.88), C.trim, { lw: thin });
    drum(R, 9.2, h(11.15), 9.27, h(14.38), C.stone, { lw: L.lw * 0.8 });
    stoneRound(R, 9.2, h(11.6), h(14.2), 0.7, C.stone);
    eachVisible(R, [-111, -92.4, -73.8, -55.3, -36.7, -18, 0.6, 19.3, 38], (a) => pair(onRound(R, a, 9.24), h(13.32), h(14.28), 1.5), 3);
    // Muren under konsolerna.
    const rw = (z: number) => 9.05 - 0.0212 * z;
    drum(R, rw(-5.2), h(-5.2), rw(10.4), h(10.4), C.stone);
    pigment(p, R.band(rw(-5.2), h(-5.2), rw(10.4), h(10.4)), C.frame, 0.9);
    stoneRound(R, 9.0, h(-5), h(9.8), 0.62, C.stone);
    // Konsolfrisen: 64 små bågar runt tornet.
    drum(R, 8.95, h(10.35), 9.2, h(11.3), C.trim, { lw: thin });
    for (let k = 0; k < 64; k++) {
      const a = 2.8 + k * 5.625;
      if (!R.sees(a, 1)) continue;
      const m = onRound(R, a, 9.12);
      face(p, archPts(m, -0.27, 0.27, h(9.95), h(11.08)), mix(C.stone, C.dark, line ? 0.25 : 0.34), { lw: 0.5 });
      const q = onRound(R, a + 2.81, 9.16);
      face(p, [q(-0.1, h(9.85)), q(0.1, h(9.85)), q(0.17, h(10.6)), q(-0.17, h(10.6))], C.trim, { lw: 0.5 });
    }
    eachVisible(R, [-61.5, -9], (a) => cross(onRound(R, a, 8.88), 0, h(6.55), h(8.96), 1.38));
    // Igenmurade skottgluggar med små fönster.
    niche(R, -4.7, 9.0, h(1.25), h(3.25), 2.6, -0.85);
    niche(R, -32.6, 9.06, h(-2.1), h(-0.1), 2.3, -0.6);
    niche(R, 20, 9.06, h(-2.1), h(-0.1), 2.3, 9);
    {
      const m = onRound(R, -99.5, 9.0);
      if (R.sees(-99.5, 2)) {
        face(p, archPts(m, -0.62, 0.62, h(1.3), h(3.7), 0.4), C.frame, { lw: thin });
        glass(archPts(m, -0.48, 0.48, h(1.42), h(3.55), 0.34));
      }
    }
  }

  // ---------- Terrassen med mur och häck ----------
  if (o.base !== false) {
    const ty = 10.74;
    const wallT = K.pts([[8, ty, -0.2], [48.5, ty, -0.2], [48.5, ty, h(-3.12)], [8, ty, h(-3.12)]]);
    const hedge = (x0: number, x1: number, z0: number, z1: number, y: number) => {
      const top: P[] = [];
      const n = Math.round((x1 - x0) * 2.2);
      for (let i = 0; i <= n; i++) top.push(K.pt([x0 + ((x1 - x0) * i) / n, y, z1 + (p.r() - 0.5) * 0.22]));
      const pts = [...top, K.pt([x1, y, z0]), K.pt([x0, y, z0])];
      face(p, pts, C.hedge, { lw: thin });
      if (!retro && p.detail) {
        ctx.save();
        p.path(pts);
        ctx.clip();
        const m = Math.round((x1 - x0) * (z1 - z0) * 5);
        for (let i = 0; i < m; i++) {
          const q = K.pt([x0 + p.r() * (x1 - x0), y, z0 + p.r() * (z1 - z0)]);
          const s = 0.1 + p.r() * 0.2;
          if (line) p.line([{ x: q.x - s, y: q.y }, { x: q.x, y: q.y + s * 0.8 }, { x: q.x + s, y: q.y }], { lw: 0.45, alpha: 0.45 });
          else {
            ctx.beginPath();
            ctx.arc(p.X(q.x), p.Y(q.y), s * p.S, 0, 7);
            ctx.fillStyle = p.r() < 0.5 ? mix(C.hedge, C.dark, 0.25 + p.r() * 0.25) : mix(C.hedge, night ? C.stone : "#F2EFC8", 0.3);
            ctx.globalAlpha = 0.45;
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
        ctx.restore();
      }
    };
    face(p, K.pts([[4, 0, ground], [50, 0, ground], [50, ty, h(-3.1)], [4, ty, h(-3.1)]]), mix(C.grass, C.quay, 0.35), { stroke: false });
    if (!o.bare) {
    hedge(22.3, 30.9, h(-3.1), h(-1.95), 9.0);
    hedge(7.6, 22.6, h(-3.1), h(0.85), 8.5);
    hedge(30.6, 51.2, h(-3.1), h(0.9), 8.5);
    }
    face(p, wallT, C.quay);
    pigment(p, wallT, C.dark, 0.8);
    stones((u, z) => K.pt([u, ty, z]), 9, 48, 0.1, h(-3.3), 1.1, C.quay, 1.3);
    // Gräs och vass i vattenbrynet, från kajen runt sydvästra tornet.
    const shore = (t: number): V3 => {
      if (t < 1) return [10.4 + 38 * t, ty + 0.75, 0];
      const a = -0.75 + (t - 1) * 2.1;
      return [S.sv.x + 10.6 * Math.sin(a), S.sv.y + 10.6 * Math.cos(a), 0];
    };
    const n = 420;
    const bank: P[] = [];
    for (let i = 0; i <= 60; i++) bank.push(K.pt(shore((i / 60) * 2)));
    const top: P[] = [];
    for (let i = 60; i >= 0; i--) {
      const q = shore((i / 60) * 2);
      top.push(K.pt([q[0], q[1] - 0.7, 0.42 + p.r() * 0.18]));
    }
    face(p, [...bank, ...top], mix(C.grass, C.dark, night ? 0 : 0.12), { stroke: false });
    if (!retro && p.detail)
      for (let i = 0; i < n; i++) {
        const q = shore(p.r() * 1.72);
        const e = K.pt([q[0], q[1] - 0.2, 0]);
        const f = K.pt([q[0] + (p.r() - 0.5) * 0.5, q[1] - 0.2, 0.35 + p.r() * 0.75]);
        p.line([e, f], { lw: 0.7, alpha: 0.7, color: line ? undefined : p.r() < 0.5 ? C.grass : mix(C.grass, C.dark, 0.3) });
      }
  }

  // Nordvästra tornet.
  {
    const R = new Round(K, S.nv.x, S.nv.y);
    const X = -0.3;
    const Y = 4.1;
    const D = new Round(K, -0.2, 3.95, 12, 16.2);
    rod(X, Y, h(29.2), h(34.5), line ? C.dark : night ? "#5F9A92" : C.copper, Math.max(0.8, L.lw * 1.1));
    ball(X, Y, h(34.0), 0.11, C.gold);
    ball(X, Y, h(31.19), 0.2, C.gold);
    // Vindflöjeln.
    {
      const q = K.pt([X, Y, h(32.95)]);
      const s = v.ref / K.depth([X, Y, 38]);
      face(p, [{ x: q.x + 0.2 * s, y: q.y + 0.28 * s }, { x: q.x - 0.1 * s, y: q.y + 0.1 * s }, { x: q.x - 0.42 * s, y: q.y }, { x: q.x - 0.28 * s, y: q.y - 0.1 * s }, { x: q.x - 0.38 * s, y: q.y - 0.24 * s }, { x: q.x - 0.02 * s, y: q.y - 0.12 * s }, { x: q.x + 0.16 * s, y: q.y - 0.02 * s }], C.copper, { lw: thin });
    }
    const Q = new Round(K, X, Y);
    drum(Q, 0.2, h(28.8), 0.04, h(29.35), C.dark, { lw: thin });
    drum(Q, 0.23, h(28.58), 0.22, h(28.82), C.copperDark, { lw: thin });
    // Kopparhuven i en mjuk båge, avläst i båda fotografierna.
    const cap: [number, number][] = [
      [0.6, 26.72],
      [0.54, 26.86],
      [0.47, 27.03],
      [0.39, 27.24],
      [0.3, 27.52],
      [0.24, 27.8],
      [0.2, 28.1],
      [0.17, 28.35],
      [0.16, 28.6],
    ];
    const hullC = Q.hull(cap.map(([r, z]) => [r, h(z)]));
    face(p, hullC.all, C.copper, { stroke: false });
    for (let i = cap.length - 1; i > 0; i--) drum(Q, cap[i - 1][0], h(cap[i - 1][1]), cap[i][0], h(cap[i][1]), C.copper, { stroke: false, shade: 0.8 });
    contour(hullC);
    p.line([Q.p(Q.toward - 0.35, 0.56, h(26.86)), Q.p(Q.toward - 0.3, 0.24, h(27.8)), Q.p(Q.toward - 0.3, 0.17, h(28.55))], { lw: 0.5, alpha: 0.5, color: retro ? C.copperDark : undefined });
    const dome: [number, number][] = [
      [7.12, 18.95],
      [6.72, 19.7],
      [6.42, 20.4],
      [6.17, 21.0],
      [5.92, 21.7],
      [5.7, 22.2],
      [5.4, 22.8],
      [4.9, 23.4],
      [4.32, 24.0],
      [3.65, 24.6],
      [2.78, 25.2],
      [1.87, 25.8],
      [1.1, 26.35],
      [0.6, 26.9],
    ];
    const hullD = D.hull(dome.map(([r, z]) => [r, h(z)]));
    face(p, hullD.all, C.slate, { stroke: false });
    ctx.save();
    p.path(hullD.all);
    ctx.clip();
    for (let i = dome.length - 1; i > 0; i--) drum(D, dome[i - 1][0], h(dome[i - 1][1]), dome[i][0], h(dome[i][1]), C.slate, { stroke: false, shade: 0.75 });
    const half = (i: number) => Math.max(0.2, D.half(dome[i][0], h(dome[i][1]), dome[i + 1][0], h(dome[i + 1][1])) - 0.01);
    courses(
      dome.slice(0, -2).flatMap(([r, z], i) =>
        [0.25, 0.75].map((t) => {
          const [r2, z2] = dome[i + 1];
          return D.ring(r + (r2 - r) * t, h(z + (z2 - z) * t), half(i));
        }),
      ),
      0.24,
    );
    const rAt = (z: number) => {
      for (let i = 1; i < dome.length; i++) if (z <= dome[i][1]) return dome[i - 1][0] + ((dome[i][0] - dome[i - 1][0]) * (z - dome[i - 1][1])) / (dome[i][1] - dome[i - 1][1]);
      return 0.6;
    };
    // Det ljusa bandet med runda skiffer.
    for (const z of [21.05, 22.0]) {
      const a = D.ring(rAt(z), h(z), 1.42);
      const b = D.ring(rAt(z + 0.13), h(z + 0.13), 1.42);
      face(p, [...a, ...b.reverse()], C.band, { stroke: false });
    }
    for (let a = -180; a < 180; a += 5) if (D.sees(a, 0)) face(p, disc((u, z) => D.p(rad(a) + u / 6, rAt(21.55) + 0.01, z), 0, h(21.58), 0.2, 10), C.band, { stroke: false });
    for (let k = 0; k < 12; k++) {
      const a = 16.2 + k * 30;
      if (!D.sees(a, -6)) continue;
      p.line(dome.map(([r, z]) => D.p(rad(a), r + 0.01, h(z))), { lw: L.lw * 0.8, alpha: 0.7, color: retro ? C.copperDark : line ? undefined : mix(C.copperDark, C.dark, 0.3) });
    }
    ctx.restore();
    contour(hullD);
    // Koppartrumman: tolv sidor med två fönster i varje.
    drum(D, 6.86, h(18.45), 7.2, h(18.95), C.copper, { lw: thin });
    drum(D, 6.82, h(17.12), 6.84, h(18.5), C.copperDark, { lw: thin });
    for (let k = 0; k < 12; k++) {
      const c = 1.2 + k * 30;
      for (const s of [-6.4, 6.4]) {
        const a = c + s;
        if (!D.sees(a, 0)) continue;
        const q = [D.p(rad(a - 5.1), 6.86, h(17.5)), D.p(rad(a + 5.1), 6.86, h(17.5)), D.p(rad(a + 5.1), 6.86, h(18.28)), D.p(rad(a - 5.1), 6.86, h(18.28))];
        const on = lit();
        glass(q, on);
        const at = (u: number, z: number) => ({ x: q[0].x + (q[1].x - q[0].x) * u + ((q[3].x - q[0].x) * (1 - u) + (q[2].x - q[1].x) * u) * z, y: q[0].y + (q[1].y - q[0].y) * u + ((q[3].y - q[0].y) * (1 - u) + (q[2].y - q[1].y) * u) * z });
        bars(at, 0, 1, 0, 1, 4, 3);
        p.line([...q, q[0]], { lw: thin * 1.3, alpha: 0.9, color: line ? undefined : mix(C.brick, C.frame, 0.5) });
      }
      const e = 16.2 + k * 30;
      if (D.sees(e, 0)) p.line([D.p(rad(e), 6.84, h(17.12)), D.p(rad(e), 6.86, h(18.5))], { lw: thin * 1.4, alpha: 0.9, color: line ? undefined : C.copper });
    }
    drum(R, 9.76, h(15.12), 6.85, h(17.16), C.slate, { shade: 0.7 });
    courses([0.3, 0.6, 0.85].map((t) => R.ring(9.76 - 2.91 * t, h(15.12 + 2.04 * t), Math.max(0.2, R.half(9.76, h(15.12), 6.85, h(17.16)) - 0.02))), 0.3);
    drum(R, 9.78, h(14.86), 9.8, h(15.14), mix(C.brick, C.dark, 0.5), { lw: thin });
    drum(R, 9.42, h(14.42), 9.7, h(14.9), C.trim, { lw: thin });
    // Murlivet: övre delen något indragen.
    drum(R, 9.27, h(5.95), 9.29, h(14.45), C.stone);
    drum(R, 9.49, h(-3.7), 9.4, h(6.0), C.stone, { stroke: false });
    p.line(R.ring(9.4, h(6.0), 1.42), { lw: 0.6, alpha: 0.3 });
    for (const e of [-1, 1]) p.line([R.p(R.toward + e * R.half(9.49, h(-3.7), 9.4, h(6)), 9.49, h(-3.7)), R.p(R.toward + e * R.half(9.49, h(-3.7), 9.4, h(6)), 9.4, h(6.0))], { lw: L.lw, alpha: night ? 0.5 : L.mode === "wash" ? 0.8 : 1 });
    p.line(R.ring(9.49, h(-3.6), 1.42), { lw: thin, alpha: 0.6 });
    pigment(p, R.band(9.49, h(-3.7), 9.29, h(14.4)), C.frame, 0.9);
    stoneRound(R, 9.45, h(-3.5), h(14), 0.62, C.stone);
    for (let a = -180; a < 180; a += 3.75) {
      if (!R.sees(a, 0)) continue;
      const m = onRound(R, a, 9.5);
      face(p, rect(m, -0.16, 0.16, h(14.18), h(14.45)), C.trim, { lw: 0.5 });
    }
    eachVisible(R, [-87, -58.2, -29.3, -0.2, 28.2, 56.3, 85], (a) => {
      const m = onRound(R, a, 9.29);
      face(p, rect(m, -0.58, 0.58, h(11.92), h(13.72)), C.frame, { lw: thin });
      face(p, rect(m, -0.7, 0.7, h(11.8), h(11.94)), C.frame, { lw: thin });
      glass(rect(m, -0.43, 0.43, h(12.1), h(13.58)));
      bars(m, -0.43, 0.43, h(12.1), h(13.58), 3, 5);
    });
    eachVisible(R, [-104, -51.8, 0], (a) => cross(onRound(R, a, 9.3), 0, h(6.67), h(8.9), 1.22));
    // Runda gluggar och de stora skottgluggarna.
    eachVisible(R, [-66.5, -42, -9, 9, 44.7], (a) => {
      const m = onRound(R, a, 9.42);
      face(p, disc(m, 0, h(3.3), 0.52), mix(C.stone, C.dark, line ? 0.1 : 0.14), { lw: thin });
      face(p, disc(m, 0.05, h(3.28), 0.17, 12), C.dark, { lw: 0.5 });
    });
    eachVisible(
      R,
      [-81, -26, 29.8],
      (a) => {
        const m = onRound(R, a, 9.46);
        face(p, archPts(m, -1.98, 1.98, h(-1.32), h(0.62), 1.25), C.trim, { lw: thin });
        face(p, archPts(m, -1.78, 1.78, h(-1.25), h(0.42), 1.1), mix(C.stone, C.dark, line ? 0.12 : 0.17), { lw: thin });
        face(p, [m(-1.95, h(-1.32)), m(1.95, h(-1.32)), m(1.5, h(-0.62)), m(-1.5, h(-0.62))], mix(C.quay, C.trim, 0.4), { lw: thin });
        face(p, rect(m, 0.02, 0.36, h(-0.42), h(-0.18)), C.dark, { lw: 0.5 });
      },
      -4,
    );
    if (o.base !== false) {
      drum(R, 11.4, -0.25, 11.4, h(-3.6), C.quay, { shade: 0.9 });
      const t = R.toward;
      stones((u, z) => R.p(t + u / 11.4, 11.4, z), -15, 15, 0, h(-3.8), 1.0, C.quay, 1.2);
      // Kajens överkant syns som en smal remsa.
      const a1 = R.ring(11.4, h(-3.6), 1.45);
      const a2 = R.ring(9.5, h(-3.55), 1.45);
      face(p, [...a1, ...a2.reverse()], mix(C.grass, C.quay, 0.6), { lw: thin });
    }
  }

  function pair(m: Map2, z0: number, z1: number, w: number) {
    const on = lit();
    face(p, rect(m, -w / 2 - 0.12, w / 2 + 0.12, z0 - 0.12, z1 + 0.12), C.trim, { lw: thin });
    for (const s of [-1, 1]) {
      const a = s < 0 ? -w / 2 : 0.13;
      const b = s < 0 ? -0.13 : w / 2;
      glass(rect(m, a, b, z0, z1), on);
      bars(m, a, b, z0, z1, 2, 3);
    }
  }
  function niche(R: Round, a: number, r: number, z0: number, z1: number, w: number, win: number) {
    if (!R.sees(a, 2)) return;
    const m = onRound(R, a, r);
    face(p, archPts(m, -w / 2, w / 2, z0, z1, 0.75), mix(C.trim, C.stone, 0.4), { lw: thin });
    if (win < 5) {
      face(p, rect(m, win - 0.42, win + 0.42, z0 + 0.25, z0 + 1.3), C.frame, { lw: thin });
      glass(rect(m, win - 0.3, win + 0.3, z0 + 0.37, z0 + 1.18));
    }
  }
  /** Kupolens ytterkontur mot himlen. */
  function contour(q: { left: P[]; right: P[] }) {
    if (L.lw <= 0) return;
    for (const e of [q.left, q.right]) p.line(e, { lw: L.lw, alpha: night ? 0.5 : L.mode === "wash" ? 0.8 : 1 });
  }
}
