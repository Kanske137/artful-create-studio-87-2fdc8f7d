// Handens skelett, höger hand sedd bakifrån (dorsalt, som en PA-röntgen med
// tummen till vänster), ritat i kod för den anatomiska planschen.
//
// Enheter: millimeter. Origo mitt på strålbenets ledyta, x mot lillfingret,
// y uppåt negativt (mot fingertopparna). Måtten är en vuxen hand (cirka 19 cm
// från handleden till långfingertoppen).
import { V, type P } from "@/lib/nature/draw/flowers";
import { spline } from "@/lib/nature/draw/creatures";

export type BoneKind = "radius" | "ulna" | "carpal" | "mc" | "mc1" | "p1" | "p2" | "p3" | "sesamoid";

export interface Bone {
  id: string;
  kind: BoneKind;
  /** Konturen (sluten, utjämnad). */
  pts: P[];
  /** Märghålan i de långa benen (för röntgen); kan sticka ut utanför benet. */
  canal?: P[];
  /** Benets axel bas → huvud (långa ben). */
  axis?: [P, P];
  /** Var etikettens linje fäster. */
  anchor: P;
  /** Ben som ligger över andra i bilden (ärtbenet, sesambenen, hamulus). */
  over?: boolean;
}

export interface HandModel {
  bones: Bone[];
  /** Mjukdelarna som en samling slutna konturer (fyll med nonzero). */
  soft: P[][];
  /** Där mjukdelarna är tjockast (mitten av fingrarna, handflatan, underarmen). */
  core: P[][];
  /** Ytterkanter i mm: [x0, y0, x1, y1]. */
  box: [number, number, number, number];
}

const add = (a: P, b: P) => V(a.x + b.x, a.y + b.y);
const mul = (a: P, k: number) => V(a.x * k, a.y * k);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Riktning längs ett ben som lutar vinkeln a (radianer, positiv mot lillfingret). */
const U = (a: number) => V(Math.sin(a), -Math.cos(a));
const N = (a: number) => V(Math.cos(a), Math.sin(a));

/** Lokala (s tvärs, t längs) → världen. */
function frame(B: P, a: number) {
  const u = U(a);
  const n = N(a);
  return (s: number, t: number) => V(B.x + u.x * t + n.x * s, B.y + u.y * t + n.y * s);
}

interface LongSpec {
  id: string;
  kind: "mc" | "mc1" | "p1" | "p2" | "p3";
  B: P;
  a: number;
  L: number;
  /** Halva bredden vid basen, skaftet och huvudet (tofsen på ytterleden). */
  w: [number, number, number];
}

/** Halva bredden längs benet som (s, t)-punkter på ena sidan, basen först. */
function sideProfile(kind: LongSpec["kind"], L: number, [wb, ws, wh]: LongSpec["w"]): Array<[number, number]> {
  switch (kind) {
    case "mc":
      return [[wb * 0.95, 0.8], [wb, 3], [lerp(wb, ws, 0.55), 0.16 * L], [ws * 1.02, 0.32 * L], [ws, 0.5 * L], [ws * 1.04, 0.66 * L], [lerp(ws, wh, 0.38), 0.78 * L], [wh, L - wh], [wh * 0.87, L - wh * 0.5], [wh * 0.5, L - wh * 0.13]];
    case "mc1":
      return [[wb * 0.92, 0.3], [wb, 2.6], [lerp(wb, ws, 0.6), 0.2 * L], [ws, 0.45 * L], [ws * 1.04, 0.62 * L], [lerp(ws, wh, 0.45), 0.76 * L], [wh, L - wh * 0.95], [wh * 0.85, L - wh * 0.42], [wh * 0.45, L - wh * 0.1]];
    case "p1":
      return [[wb * 0.92, 0.2], [wb, 1.9], [lerp(wb, ws, 0.6), 0.17 * L], [ws, 0.42 * L], [ws * 1.03, 0.62 * L], [lerp(ws, wh, 0.6), 0.8 * L], [wh, L - 2.6], [wh * 0.9, L - 0.75], [wh * 0.45, L - 0.1]];
    case "p2":
      return [[wb * 0.92, 0.2], [wb, 1.6], [lerp(wb, ws, 0.6), 0.2 * L], [ws, 0.48 * L], [ws * 1.04, 0.64 * L], [lerp(ws, wh, 0.65), 0.82 * L], [wh, L - 2.0], [wh * 0.88, L - 0.55], [wh * 0.42, L - 0.05]];
    case "p3":
      return [[wb * 0.92, 0.2], [wb, 1.4], [lerp(wb, ws, 0.55), 0.2 * L], [ws, 0.45 * L], [ws * 1.08, 0.62 * L], [wh, 0.82 * L], [wh * 0.85, 0.93 * L], [wh * 0.45, 0.99 * L]];
  }
}

/** Basens ledyta och huvudets spets (mitten), som (s, t). */
function ends(kind: LongSpec["kind"], L: number, [wb]: LongSpec["w"]) {
  switch (kind) {
    case "mc":
      return { base: [[wb * 0.6, -0.5], [0, -0.7]] as Array<[number, number]>, tip: [0, L] as [number, number] };
    case "mc1":
      return { base: [[wb * 0.55, 0.7], [0, 1.3]] as Array<[number, number]>, tip: [0, L] as [number, number] };
    case "p1":
      return { base: [[wb * 0.55, 1.2], [0, 1.8]] as Array<[number, number]>, tip: [0, L - 0.7] as [number, number] };
    case "p2":
      return { base: [[wb * 0.5, 1.1], [0, 0.6]] as Array<[number, number]>, tip: [0, L - 0.6] as [number, number] };
    case "p3":
      return { base: [[wb * 0.5, 1.0], [0, 0.6]] as Array<[number, number]>, tip: [0, L] as [number, number] };
  }
}

function longBone(sp: LongSpec): Bone {
  const f = frame(sp.B, sp.a);
  const side = sideProfile(sp.kind, sp.L, sp.w);
  const e = ends(sp.kind, sp.L, sp.w);
  // Kontur moturs: basens mitt → höger sida upp → spetsen → vänster sida ner.
  const ctrl: Array<[number, number]> = [
    e.base[1]!,
    e.base[0]!,
    ...side,
    e.tip,
    ...side.slice().reverse().map(([s, t]) => [-s, t] as [number, number]),
    [-e.base[0]![0], e.base[0]![1]],
  ];
  const pts = spline(ctrl.map(([s, t]) => f(s, t)), 5, true);
  // Märghålan: en smalare form längs skaftet med rundade ändar.
  const hw = (t: number) => {
    // Linjär tolkning av konturens halva bredd.
    for (let i = 1; i < side.length; i++) {
      const [s0, t0] = side[i - 1]!;
      const [s1, t1] = side[i]!;
      if (t <= t1) return s0 + ((s1 - s0) * (t - t0)) / (t1 - t0 || 1);
    }
    return side[side.length - 1]![0];
  };
  // Märghålan = benet minus kortex. Kortex är tjockast mitt på skaftet och
  // tunnar ut mot benändarna, där märghålan går över i spongiöst ben.
  const cmax = sp.w[1] * (sp.kind === "p3" ? 0.36 : sp.kind === "mc1" ? 0.4 : 0.44);
  const ta = sp.kind === "p3" ? 0.22 : 0.13;
  const tb = sp.kind === "p3" ? 0.64 : 0.87;
  const cort = (u: number) => {
    const k = (u - ta) / (tb - ta);
    return k <= 0 || k >= 1 ? 0 : cmax * Math.pow(Math.sin(k * Math.PI), 0.55);
  };
  const M = 28;
  const R: P[] = [];
  const Lf: P[] = [];
  for (let i = 0; i <= M; i++) {
    const u = lerp(-0.1, 1.1, i / M);
    const h = u < 0 || u > 1 ? hw(Math.min(1, Math.max(0, u)) * sp.L) + 4 : hw(u * sp.L);
    const w = Math.max(0.3, h - cort(u));
    R.push(f(w, u * sp.L));
    Lf.push(f(-w, u * sp.L));
  }
  const canal = spline([...R, ...Lf.reverse()], 3, true);
  return {
    id: sp.id,
    kind: sp.kind,
    pts,
    canal,
    axis: [f(0, 0), f(0, sp.L)],
    anchor: f(0, sp.L * 0.5),
  };
}

/** Rundat polygonben (handlovsben, underarmens ändar). */
function poly(id: string, kind: BoneKind, ctrl: Array<[number, number]>, anchor?: [number, number], over = false, grow = 0): Bone {
  let cx = 0;
  let cy = 0;
  for (const [x, y] of ctrl) {
    cx += x;
    cy += y;
  }
  cx /= ctrl.length;
  cy /= ctrl.length;
  // Handlovsbenen ligger tätt: växa konturen en aning från mitten.
  if (!grow && kind === "carpal" && !over) grow = CARPAL_GROW;
  const grown = ctrl.map(([x, y]) => {
    const d = Math.hypot(x - cx, y - cy) || 1;
    return V(x + ((x - cx) / d) * grow, y + ((y - cy) / d) * grow);
  });
  const pts = spline(grown, 6, true);
  cx *= ctrl.length;
  cy *= ctrl.length;
  return { id, kind, pts, anchor: anchor ? V(anchor[0], anchor[1]) : V(cx / ctrl.length, cy / ctrl.length), over };
}

function oval(id: string, kind: BoneKind, c: P, rx: number, ry: number, rot = 0, over = true): Bone {
  const ctrl: Array<[number, number]> = [];
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2;
    const x = Math.cos(t) * rx;
    const y = Math.sin(t) * ry;
    ctrl.push([c.x + x * Math.cos(rot) - y * Math.sin(rot), c.y + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return poly(id, kind, ctrl, [c.x, c.y], over);
}

interface Ray {
  n: number;
  base: P;
  a: number[];
  L: number[];
  w: Array<[number, number, number]>;
}

/** Strålarna: mellanhandsben och falanger (tummen saknar mellanled). */
const RAYS: Ray[] = [
  { n: 1, base: V(-33.5, -40.5), a: [-0.64, -0.5, -0.42], L: [45, 31.5, 23], w: [[7.4, 4.6, 7.0], [7.2, 4.5, 6.2], [6.0, 3.3, 5.0]] },
  { n: 2, base: V(-17.2, -38.2), a: [-0.11, -0.13, -0.12, -0.11], L: [67, 40, 23, 17.5], w: [[7.0, 4.3, 7.0], [7.4, 4.3, 5.8], [6.0, 3.8, 4.8], [4.8, 2.6, 3.8]] },
  { n: 3, base: V(-3.6, -38.6), a: [0, -0.01, -0.01, -0.01], L: [64.5, 45, 28, 19], w: [[6.8, 4.3, 7.3], [8.0, 4.5, 6.0], [6.5, 4.0, 5.0], [5.0, 2.6, 4.0]] },
  { n: 4, base: V(9.4, -37.6), a: [0.075, 0.1, 0.1, 0.1], L: [58, 42, 27, 19], w: [[5.6, 3.6, 6.5], [7.5, 4.3, 5.8], [6.2, 3.9, 4.9], [4.8, 2.5, 3.8]] },
  { n: 5, base: V(19.4, -35.2), a: [0.2, 0.24, 0.25, 0.25], L: [53, 33, 19.5, 17], w: [[5.2, 3.8, 6.2], [6.5, 3.8, 5.0], [5.2, 3.3, 4.2], [4.2, 2.3, 3.3]] },
];

/** Hur mycket handlovsbenens konturer växer (mm) för att ledspalterna ska bli smala. */
const CARPAL_GROW = 0.45;

/** Avståndet mellan ledytorna (ledspalten) i mm. */
const GAP = [2.4, 1.9, 1.7];

export interface HandOpts {
  /** Ålder i år (vuxen om utelämnad). Barnets hand ritas med rätt benålder. */
  age?: number;
  /** Flickor mognar tidigare och vuxna kvinnor har en mindre hand. */
  female?: boolean;
}

export function handModel(o: HandOpts = {}): HandModel {
  const bones: Bone[] = [];

  // Underarmen, avskuren en bit upp: strålbenet och armbågsbenet.
  bones.push(
    poly("radius", "radius", [
      [-30.5, -12.6], [-27.5, -10.2], [-23, -7.6], [-18, -5.6], [-13.5, -4.8], [-10.8, -4.9], [-7, -3.6], [-3, -2.8], [0.5, -2.4], [2.8, -1.8],
      [3.2, 1.5], [2.6, 6], [1.8, 11], [0.6, 17], [-1.2, 26], [-2.8, 40], [-3.6, 58],
      [-20.2, 58], [-20.6, 44], [-21.6, 31], [-24.2, 19], [-28.4, 9], [-31.2, 2], [-32, -4], [-31.9, -9],
    ], [-12, 22]),
  );
  bones[bones.length - 1]!.axis = [V(-12, 58), V(-14, -6)];
  bones[bones.length - 1]!.canal = spline([V(-40, -25), V(-34, 4), V(-23.6, 18), V(-19.2, 30), V(-17.6, 45), V(-17.4, 80), V(-6, 80), V(-6, 45), V(-4.4, 30), V(-0.3, 18), V(8, 4), V(8, -25)], 5, true);
  bones.push(
    poly("ulna", "ulna", [
      [4.8, -0.4], [8, -1.6], [12, -1.9], [15.2, -1.4], [17.2, -2.6], [19, -6.6], [20.4, -8.4], [21.6, -6.2], [22, -1.6],
      [21.4, 5], [19.8, 12], [18.4, 22], [17.8, 36], [17.6, 58],
      [8.6, 58], [8.6, 36], [8.2, 22], [6.8, 14], [4.8, 8.5], [4.2, 3.5],
    ], [13, 24]),
  );
  bones[bones.length - 1]!.axis = [V(13, 58), V(13, 0)];
  bones[bones.length - 1]!.canal = spline([V(0, -25), V(2, 6), V(5.9, 12), V(9.8, 22), V(10.8, 36), V(10.9, 80), V(15.5, 80), V(15.6, 36), V(16.8, 22), V(19, 12), V(24, 6), V(26, -25)], 5, true);

  // Handlovsbenen, proximala raden.
  bones.push(
    poly("scaphoid", "carpal", [
      [-11.6, -9.6], [-12.6, -7.2], [-16, -6.8], [-20.2, -8.4], [-23.8, -10.2], [-26.4, -12.6], [-28.2, -15.6], [-29.6, -18.2], [-30.2, -21.2],
      [-28.2, -24.6], [-24.6, -25.6], [-21.2, -23.6], [-18.8, -20.2], [-15.6, -17.2], [-13.1, -14.1], [-11.6, -11.6],
    ], [-21, -14]),
  );
  bones.push(
    poly("lunate", "carpal", [
      [-8.6, -7.6], [-6, -4.8], [-2, -4.1], [2, -4.6], [4.6, -6.7], [5.6, -10.2], [5.0, -13.6], [3, -15.3], [0, -13.8], [-3.5, -14.7], [-7.2, -15.2], [-9.4, -11.4],
    ], [-2, -9.5]),
  );
  bones.push(
    poly("triquetrum", "carpal", [
      [7.9, -11.6], [8.4, -8.3], [11, -6.4], [15, -6.0], [18.6, -7.6], [20.6, -10.6], [20.6, -14.6], [18.6, -18.4], [16, -21.0], [12, -18.3], [8.6, -15.3],
    ], [14, -13]),
  );
  bones.push(oval("pisiform", "carpal", V(16.8, -12.8), 4.6, 5.4, 0.35));

  // Distala raden.
  bones.push(
    poly("trapezium", "carpal", [
      [-24.1, -29.2], [-27, -27.4], [-31, -26.2], [-34.6, -27.6], [-37.2, -30.6], [-38.1, -34.2], [-36.2, -37.8], [-32.6, -39.2], [-28.6, -38.6], [-25.6, -36.2], [-23.9, -32.6],
    ], [-31, -32.5]),
  );
  bones.push(
    poly("trapezoid", "carpal", [
      [-21.6, -26.7], [-18.6, -25.4], [-15.1, -25.6], [-13.3, -27.6], [-13.1, -31.6], [-13.6, -35.1], [-16.6, -36.9], [-20.6, -36.4], [-22.3, -34.1], [-22.4, -30.1],
    ], [-17.8, -31]),
  );
  bones.push(
    poly("capitate", "carpal", [
      [-9.8, -19.6], [-8.1, -17.2], [-4.6, -16.4], [-1.1, -16.9], [1.4, -18.6], [2.5, -21.8], [2.8, -26.1], [3.5, -30.1], [3.5, -34.6],
      [1, -36.4], [-3, -36.7], [-6.6, -36.3], [-9.1, -35.1], [-10.6, -31.6], [-11.1, -27.1], [-11.6, -23.6], [-11.1, -21.1],
    ], [-4, -27]),
  );
  bones.push(
    poly("hamate", "carpal", [
      [4.9, -21.6], [5.1, -18.6], [6.6, -17.3], [9.6, -19.6], [13.6, -22.6], [17.6, -25.6], [19.6, -29.1], [19.1, -33.1], [15.1, -34.6], [11.1, -35.1], [7.6, -35.6], [5.1, -35.1], [4.9, -31.1], [4.8, -26.1],
    ], [11, -29.5]),
  );
  // Hamulus (krokbenets hake) syns rakt framifrån som en ring.
  bones.push(oval("hamulus", "carpal", V(14.6, -28.6), 3.3, 4.3, 0.2));

  // Strålarna.
  for (const r of RAYS) {
    let B = r.base;
    r.L.forEach((L, i) => {
      const a = r.a[i]!;
      const kind: LongSpec["kind"] = i === 0 ? (r.n === 1 ? "mc1" : "mc") : r.n === 1 ? (i === 1 ? "p1" : "p3") : (["p1", "p2", "p3"] as const)[i - 1]!;
      const id = i === 0 ? `mc${r.n}` : r.n === 1 ? (i === 1 ? "pp1" : "dp1") : `${["pp", "mp", "dp"][i - 1]}${r.n}`;
      const bone = longBone({ id, kind, B, a, L, w: r.w[i]! });
      bones.push(bone);
      if (r.n === 1 && i === 0) {
        // Två sesamben vid tummens grundled.
        const f = frame(B, a);
        bones.push(oval("sesamoid-r", "sesamoid", f(-3.6, L - 4.2), 2.6, 3.0, a));
        bones.push(oval("sesamoid-u", "sesamoid", f(3.2, L - 4.8), 2.3, 2.8, a));
      }
      // Nästa ben börjar efter ledspalten; basens mitt ligger en bit in.
      const next = r.a[i + 1];
      if (next === undefined) return;
      const tip = i === 0 || kind === "mc1" ? L : L - (kind === "p1" ? 0.7 : 0.6);
      const nk: LongSpec["kind"] = r.n === 1 ? (i === 0 ? "p1" : "p3") : (["p1", "p2", "p3"] as const)[i]!;
      const recess = nk === "p1" ? 1.8 : 0.6;
      const g = GAP[Math.min(i, 2)]!;
      B = add(frame(B, a)(0, tip), mul(U(next), g - recess));
    });
  }

  const { soft, core } = handSoft(bones);
  const age = o.age ?? 30;
  const k = handSize(age, !!o.female);
  const grown = age >= 18 ? bones : childBones(bones, maturity(age, !!o.female));
  // Barn har relativt kraftigare mjukdelar (knubbiga fingrar).
  const plump = 1 + 0.18 * Math.max(0, Math.min(1, (14 - age) / 12));
  const sc = (p: P) => V(p.x * k, p.y * k);
  const scBone = (b: Bone): Bone => ({
    ...b,
    pts: b.pts.map(sc),
    canal: b.canal?.map(sc),
    axis: b.axis ? [sc(b.axis[0]), sc(b.axis[1])] : undefined,
    anchor: sc(b.anchor),
  });
  return {
    bones: grown.map(scBone),
    soft: soft.map((poly) => fatten(poly, plump).map(sc)),
    core: core.map((poly) => poly.map(sc)),
    box: [-104 * k, -212 * k, 52 * k, 58 * k],
  };
}

/** Handens längd i förhållande till en vuxen mans (cirka 19 cm). */
export function handSize(age: number, female: boolean): number {
  const T: Array<[number, number]> = [[0, 0.31], [1, 0.44], [2, 0.5], [3, 0.54], [4, 0.57], [5, 0.61], [6, 0.66], [7, 0.69], [8, 0.72], [9, 0.76], [10, 0.79], [11, 0.83], [12, 0.87], [13, 0.91], [14, 0.95], [16, 0.98], [18, 1]];
  let v = 1;
  for (let i = 1; i < T.length; i++) {
    const [a0, v0] = T[i - 1]!;
    const [a1, v1] = T[i]!;
    if (age <= a1) {
      v = v0 + ((v1 - v0) * (Math.max(a0, age) - a0)) / (a1 - a0);
      break;
    }
  }
  // Flickor är lika stora som pojkar till cirka elva års ålder, sedan slutar handen växa tidigare.
  if (female) v *= 1 - 0.09 * Math.max(0, Math.min(1, (age - 10) / 6));
  return v;
}

/** Benålder i "pojkår": flickor når varje stadium tidigare. */
function maturity(age: number, female: boolean): number {
  return female ? age / 0.87 : age;
}

/** Bred ut mjukdelarna en aning från konturens mitt. */
function fatten(poly: P[], f: number): P[] {
  if (f === 1) return poly;
  let cx = 0;
  let cy = 0;
  for (const p of poly) {
    cx += p.x;
    cy += p.y;
  }
  cx /= poly.length;
  cy /= poly.length;
  // Bara på tvären: fingrarna blir tjockare, inte längre.
  const d = poly.reduce((a, p) => a + Math.abs(p.x - cx), 0) / poly.length;
  return poly.map((p) => V(p.x + (p.x - cx) * (f - 1) * Math.min(1, 6 / Math.max(6, d)), p.y));
}

// ------------------------------------------------------------ benålder
//
// När benkärnorna syns på röntgen och när tillväxtzonerna sluts (pojkar, år;
// ungefär enligt Greulich & Pyle). Före en kärna syns finns bara brosk där,
// som inte syns på röntgen.

const CARPAL_APPEAR: Record<string, number> = {
  capitate: 0.2,
  hamate: 0.35,
  triquetrum: 2.5,
  lunate: 3.6,
  trapezium: 5,
  trapezoid: 5.6,
  scaphoid: 5.6,
  pisiform: 10,
  hamulus: 11.5,
  "sesamoid-r": 12.6,
  "sesamoid-u": 13,
};

interface Epi {
  /** "base" = närmast handloven, "head" = mot fingertopparna. */
  end: "base" | "head";
  /** Epifysens del av benets längd. */
  zone: number;
  appear: number;
  fuse: number;
}

function epiFor(id: string): Epi | null {
  if (/^mc[2-5]$/.test(id)) return { end: "head", zone: 0.17, appear: 2.2, fuse: 16 };
  if (id === "mc1") return { end: "base", zone: 0.13, appear: 2.6, fuse: 15.5 };
  if (id === "pp1") return { end: "base", zone: 0.1, appear: 2.2, fuse: 15.5 };
  if (id === "dp1") return { end: "base", zone: 0.16, appear: 1.9, fuse: 14.5 };
  if (/^pp/.test(id)) return { end: "base", zone: 0.09, appear: 1.6, fuse: 16 };
  if (/^mp/.test(id)) return { end: "base", zone: 0.12, appear: 2.6, fuse: 15.5 };
  if (/^dp/.test(id)) return { end: "base", zone: 0.16, appear: 2.6, fuse: 14.5 };
  return null;
}

/** Behåll delen av konturen där n·p ≥ c (Sutherland–Hodgman mot ett halvplan). */
function clipHalf(pts: P[], n: P, c: number): P[] {
  const out: P[] = [];
  const inside = (p: P) => n.x * p.x + n.y * p.y >= c;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    const ia = inside(a);
    const ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) {
      const da = n.x * a.x + n.y * a.y - c;
      const db = n.x * b.x + n.y * b.y - c;
      const t = da / (da - db);
      out.push(V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t));
    }
  }
  return out;
}

function centroid(pts: P[]): P {
  let x = 0;
  let y = 0;
  for (const p of pts) {
    x += p.x;
    y += p.y;
  }
  return V(x / pts.length, y / pts.length);
}

/** Skala en kontur kring sin mitt, olika mycket längs och tvärs en riktning. */
function shrink(pts: P[], u: P, along: number, across: number, toward?: P): P[] {
  const c = toward ?? centroid(pts);
  const n = V(-u.y, u.x);
  return pts.map((p) => {
    const d = V(p.x - c.x, p.y - c.y);
    const a = d.x * u.x + d.y * u.y;
    const b = d.x * n.x + d.y * n.y;
    return V(c.x + u.x * a * along + n.x * b * across, c.y + u.y * a * along + n.y * b * across);
  });
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Gör om en vuxen hand till ett barns: benkärnor, epifyser och tillväxtzoner. */
function childBones(bones: Bone[], m: number): Bone[] {
  const out: Bone[] = [];
  for (const b of bones) {
    // Handlovsben och sesamben: syns från en viss ålder, växer från en rund kärna.
    if (b.id in CARPAL_APPEAR) {
      const ap = CARPAL_APPEAR[b.id]!;
      if (m < ap) continue;
      const g = clamp01((m - ap) / Math.max(1.5, 13 - ap));
      const sc = 0.28 + 0.72 * Math.pow(g, 0.75);
      const c = centroid(b.pts);
      // Små kärnor är runda: blanda konturen mot en cirkel med samma storlek.
      const rad = Math.sqrt(Math.abs(polyArea(b.pts)) / Math.PI);
      const round = (1 - g) * 0.8;
      const pts = b.pts.map((p) => {
        const d = V(p.x - c.x, p.y - c.y);
        const l = Math.hypot(d.x, d.y) || 1;
        const q = V(c.x + (d.x / l) * rad, c.y + (d.y / l) * rad);
        return V(c.x + (lerp(p.x, q.x, round) - c.x) * sc, c.y + (lerp(p.y, q.y, round) - c.y) * sc);
      });
      out.push({ ...b, pts });
      continue;
    }
    // Underarmen: distala epifysen i strålbenet och armbågsbenet.
    if (b.kind === "radius" || b.kind === "ulna") {
      const isR = b.kind === "radius";
      const split = isR ? 3.6 : 4.2;
      const [ap, fu] = isR ? [1.0, 17.5] : [6.6, 17];
      const gap = 2.2 * clamp01((fu - m) / 1.5);
      if (gap <= 0.05) {
        out.push(b);
        continue;
      }
      const shaft = clipHalf(b.pts, V(0, 1), split + gap / 2 + (m < ap ? 0.6 : 0));
      out.push({ ...b, pts: shaft });
      if (m >= ap) {
        const g = clamp01((m - ap) / Math.max(2, fu - 3 - ap));
        const epi = clipHalf(b.pts, V(0, -1), -(split - gap / 2));
        // Kärnan börjar som en liten oval mitt över metafysen och växer till
        // den vuxna kilformen (tjockast mot strålbenets yttersida).
        const top = clipHalf(b.pts, V(0, 1), split + gap / 2);
        const xs = top.filter((p) => p.y < split + gap / 2 + 0.6).map((p) => p.x);
        const mx0 = Math.min(...xs);
        const mx1 = Math.max(...xs);
        const wMeta = mx1 - mx0;
        const cxE = (mx0 + mx1) / 2 + (isR ? -0.08 : 0.05) * wMeta;
        const rx = wMeta * 0.5 * (0.3 + 0.62 * Math.pow(g, 0.8));
        const ry = Math.max(1.1, rx * (0.28 + 0.12 * g));
        const cyE = split - gap / 2 - ry - 0.4;
        const young: P[] = [];
        for (let i = 0; i < 36; i++) {
          const t = (i / 36) * Math.PI * 2;
          young.push(V(cxE + Math.cos(t) * rx, cyE + Math.sin(t) * ry * (Math.sin(t) > 0 ? 0.75 : 1)));
        }
        const pts = blendShapes(young, epi, Math.pow(g, 1.6), V(cxE, cyE));
        out.push({ ...b, id: `${b.id}-epi`, kind: "carpal", canal: undefined, pts, anchor: V(cxE, cyE) });
      }
      continue;
    }
    const e = b.axis ? epiFor(b.id) : null;
    if (!e) {
      out.push(b);
      continue;
    }
    const [B, Hd] = b.axis!;
    const L = Math.hypot(Hd.x - B.x, Hd.y - B.y);
    const u = V((Hd.x - B.x) / L, (Hd.y - B.y) / L);
    const gap = 1.5 * clamp01((e.fuse - m) / 1.2);
    if (gap <= 0.05) {
      out.push(b);
      continue;
    }
    const tc = e.end === "base" ? e.zone * L : (1 - e.zone) * L;
    const c0 = u.x * B.x + u.y * B.y + tc;
    // Skaftet (diafys + metafys) slutar vid tillväxtzonen.
    const shaftPts = e.end === "base" ? clipHalf(b.pts, u, c0 + gap / 2) : clipHalf(b.pts, V(-u.x, -u.y), -(c0 - gap / 2));
    // Små barn: skaftets fria ände (utan epifys) är också mindre utformad.
    out.push({ ...b, pts: shaftPts });
    if (m < e.appear) continue;
    const g = clamp01((m - e.appear) / Math.max(2, e.fuse - 2.5 - e.appear));
    const epiPts = e.end === "base" ? clipHalf(b.pts, V(-u.x, -u.y), -(c0 - gap / 2)) : clipHalf(b.pts, u, c0 + gap / 2);
    // Epifysen växer från en liten kärna mitt i brosket till full bredd.
    const at = V(B.x + u.x * (e.end === "base" ? tc - gap : tc + gap), B.y + u.y * (e.end === "base" ? tc - gap : tc + gap));
    const pts = shrink(epiPts, u, 0.5 + 0.5 * Math.pow(g, 0.6), 0.32 + 0.68 * Math.pow(g, 0.85), V(centroid(epiPts).x * 0.5 + at.x * 0.5, centroid(epiPts).y * 0.5 + at.y * 0.5));
    out.push({ id: `${b.id}-epi`, kind: "carpal", pts, anchor: centroid(pts) });
  }
  return out;
}

/** Blanda två stjärnformade konturer (sett från c) genom att jämföra avståndet i varje riktning. */
function blendShapes(a: P[], b: P[], t: number, c: P): P[] {
  const N = 72;
  const radial = (pts: P[], ang: number) => {
    // Längsta skärningen längs strålen från c i vinkeln ang.
    const d = V(Math.cos(ang), Math.sin(ang));
    let best = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]!;
      const q = pts[(i + 1) % pts.length]!;
      const ex = q.x - p.x;
      const ey = q.y - p.y;
      const den = d.x * ey - d.y * ex;
      if (Math.abs(den) < 1e-9) continue;
      const wx = p.x - c.x;
      const wy = p.y - c.y;
      const s = (wx * ey - wy * ex) / den;
      const u = (wx * d.y - wy * d.x) / den;
      if (s > 0 && u >= 0 && u <= 1) best = Math.max(best, s);
    }
    return best;
  };
  const out: P[] = [];
  for (let i = 0; i < N; i++) {
    const ang = (i / N) * Math.PI * 2;
    const r = lerp(radial(a, ang), radial(b, ang), t);
    out.push(V(c.x + Math.cos(ang) * r, c.y + Math.sin(ang) * r));
  }
  return out;
}

function polyArea(pts: P[]): number {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j]!.x * pts[i]!.y - pts[i]!.x * pts[j]!.y;
  return a / 2;
}

/** Mjukdelarna: fingrarna som kapslar runt benen, handflatan och handleden. */
function handSoft(bones: Bone[]): { soft: P[][]; core: P[][] } {
  const out: P[][] = [];
  const core: P[][] = [];
  const byId = new Map(bones.map((b) => [b.id, b]));
  const ax = (id: string) => byId.get(id)!.axis!;
  // Fingrarna: från mellanhandsbenets huvud till fingertoppen.
  const fingers: Array<[string[], number, number]> = [
    [["mc1", "pp1", "dp1"], 12.5, 9.6],
    [["mc2", "pp2", "mp2", "dp2"], 9.8, 8.4],
    [["mc3", "pp3", "mp3", "dp3"], 10.2, 8.8],
    [["mc4", "pp4", "mp4", "dp4"], 9.8, 8.4],
    [["mc5", "pp5", "mp5", "dp5"], 8.8, 7.4],
  ];
  for (const [ids, w0, w1] of fingers) {
    const [b0, h0] = ax(ids[0]!);
    const start = V(lerp(b0.x, h0.x, ids[0] === "mc1" ? 0.25 : 0.75), lerp(b0.y, h0.y, ids[0] === "mc1" ? 0.25 : 0.75));
    const pts = [start, ...ids.map((id) => ax(id)[1])];
    out.push(ccw(capsule(pts, w0, w1, 3.6)));
    core.push(ccw(capsule(pts, w0 * 0.45, w1 * 0.4, 0)));
  }
  // Handflatan med tumvecket (konkavt) och vävnaden mellan fingrarna.
  const at = (id: string, t: number, off: number) => {
    const [b, h] = ax(id);
    const d = V(h.x - b.x, h.y - b.y);
    const l = Math.hypot(d.x, d.y) || 1;
    const nn = V(-d.y / l, d.x / l);
    return V(lerp(b.x, h.x, t) + nn.x * off, lerp(b.y, h.y, t) + nn.y * off);
  };
  const web = (a: string, b: string, pa: string, pb: string, depth: number) => {
    const ha = ax(a)[1];
    const hb = ax(b)[1];
    const ua = ax(pa);
    const ub = ax(pb);
    const dx = ua[1].x - ua[0].x + ub[1].x - ub[0].x;
    const dy = ua[1].y - ua[0].y + ub[1].y - ub[0].y;
    const l = Math.hypot(dx, dy) || 1;
    return V((ha.x + hb.x) / 2 + (dx / l) * depth, (ha.y + hb.y) / 2 + (dy / l) * depth);
  };
  out.push(
    ccw(
      spline(
        [
          V(28.5, 14),
          V(29.5, -4),
          at("mc5", 0.12, 10.5),
          at("mc5", 0.5, 11.2),
          at("mc5", 0.9, 9.2),
          web("mc4", "mc5", "pp4", "pp5", 15),
          web("mc3", "mc4", "pp3", "pp4", 16),
          web("mc2", "mc3", "pp2", "pp3", 15),
          at("mc2", 0.9, -9.3),
          at("mc2", 0.62, -10.6),
          at("mc2", 0.34, -13.5),
          at("mc1", 0.86, 8.6),
          at("mc1", 0.62, -12.5),
          at("mc1", 0.25, -15.5),
          V(-41, -8),
          V(-40.5, 14),
          V(-39.8, 30),
          V(-32, 42),
          V(20, 42),
          V(27.4, 30),
        ],
        6,
        true,
      ),
    ),
  );
  // Underarmen ner till kanten.
  out.push(ccw(spline([V(-30, -24), V(-40, -6), V(-40.8, 14), V(-39.5, 40), V(-38.8, 70), V(27.4, 70), V(27.8, 40), V(28.8, 14), V(29.2, -6), V(20, -24)], 6, true)));
  // Handflatans och underarmens tjocka mitt.
  const mid: P[] = [];
  for (const b of bones) if (b.kind === "carpal" || b.kind === "mc") mid.push(...b.pts);
  core.push(ccw(convexHull(mid)));
  core.push(ccw([V(-30, -4), V(18, -4), V(17, 70), V(-30, 70)]));
  return { soft: out, core };
}

function area(pts: P[]): number {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j]!.x * pts[i]!.y - pts[i]!.x * pts[j]!.y;
  return a / 2;
}
/** Samma varvriktning på alla mjukdelskonturer så att nonzero ger unionen. */
function ccw(pts: P[]): P[] {
  return area(pts) < 0 ? pts : pts.slice().reverse();
}

function convexHull(pts: P[]): P[] {
  const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: P, a: P, b: P) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: P[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: P[] = [];
  for (const q of p.slice().reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, q) <= 0) upper.pop();
    upper.push(q);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/** Utvidga en konvex kontur med d (rundade hörn). */
function expand(hull: P[], d: number): P[] {
  const out: P[] = [];
  const n = hull.length;
  const s = area(hull) < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const a = hull[(i + n - 1) % n]!;
    const b = hull[i]!;
    const c = hull[(i + 1) % n]!;
    const n1 = V(s * (b.y - a.y), -s * (b.x - a.x));
    const n2 = V(s * (c.y - b.y), -s * (c.x - b.x));
    const a1 = Math.atan2(n1.y, n1.x);
    let a2 = Math.atan2(n2.y, n2.x);
    while (a2 - a1 > Math.PI) a2 -= 2 * Math.PI;
    while (a1 - a2 > Math.PI) a2 += 2 * Math.PI;
    const k = Math.max(1, Math.ceil(Math.abs(a2 - a1) / 0.25));
    for (let j = 0; j <= k; j++) {
      const t = lerp(a1, a2, j / k);
      out.push(V(b.x + Math.cos(t) * d, b.y + Math.sin(t) * d));
    }
  }
  return out;
}

/** En rundad kapsel längs en bruten linje, bredden smalnar mot spetsen. */
function capsule(axis: P[], w0: number, w1: number, tipExt: number): P[] {
  const pts = spline(axis, 6, false);
  const n = pts.length;
  const left: P[] = [];
  const right: P[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(n - 1, i + 1)]!;
    const d = V(b.x - a.x, b.y - a.y);
    const l = Math.hypot(d.x, d.y) || 1;
    const nn = V(-d.y / l, d.x / l);
    const w = lerp(w0, w1, i / (n - 1));
    left.push(add(pts[i]!, mul(nn, w)));
    right.push(add(pts[i]!, mul(nn, -w)));
  }
  // Rund spets.
  const last = pts[n - 1]!;
  const prev = pts[n - 2]!;
  const d = V(last.x - prev.x, last.y - prev.y);
  const l = Math.hypot(d.x, d.y) || 1;
  const u = V(d.x / l, d.y / l);
  const nn = V(-u.y, u.x);
  const cap: P[] = [];
  for (let i = 1; i < 12; i++) {
    const t = (i / 12) * Math.PI;
    cap.push(add(last, add(mul(nn, Math.cos(t) * w1), mul(u, Math.sin(t) * (w1 + tipExt) * 0.9))));
  }
  return [...left, ...cap, ...right.slice().reverse()];
}
