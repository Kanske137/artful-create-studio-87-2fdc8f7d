// Födelsetavlan: den parametriska bebisen som SVG.
//
// Koordinatsystem för en figur: hjässan på y = 0, lägsta hälen på y = 1000
// (figuren normaliseras efteråt så att det gäller exakt), x centrerat på 0.
// En enhet = födelselängden / 1000. Samma SVG används i editorn och i
// tryckfilen, så det kunden ser är det som trycks.
//
// Portat från ritverktyget (baby.py, projektdokumentet
// fodelsetavla-ritverktyg.md). Ändrade tal ger en annan figur än skisserna.
import {
  add,
  angleOf,
  arcAcross,
  circle,
  dot,
  ellipse,
  ellipsePts,
  fmt,
  line,
  mix,
  mul,
  norm,
  perp,
  qline,
  rot,
  smooth,
  spline,
  sub,
  tube,
  type Knots,
  type Pt,
} from "./geometry";
import { isLineArt, lineArtDrawing, type LineArtStyle, type LineInkKey, type WashKey } from "./line-art";

// ---------------------------------------------------------------- färger

export const SKIN = {
  // fyllnad, tonad linje/skugga, rodnad
  s1: ["#FCE6D8", "#E9BFA6", "#F3A195"],
  s2: ["#F5D0B3", "#DDAA88", "#EE9580"],
  s3: ["#E6B48C", "#C98F66", "#DC7F69"],
  s4: ["#C98E62", "#A86E45", "#C26550"],
  s5: ["#9A6443", "#7C4C2F", "#A9533F"],
  s6: ["#6A432D", "#523221", "#8E4535"],
} as const;
export type SkinKey = keyof typeof SKIN;

export const HAIR = {
  ljusblond: "#E9C98A",
  blond: "#D1A35C",
  rod: "#C7703A",
  ljusbrun: "#93633F",
  brun: "#5C3A25",
  svart: "#2B211C",
} as const;
export type HairColorKey = keyof typeof HAIR;

export const CLOTH = {
  vit: "#FBF7F1",
  salvia: "#AFC0A5",
  dimbla: "#A3B9CB",
  rosa: "#E8BDB8",
  senap: "#E2B85E",
  lera: "#CB8F6E",
  marin: "#3A4C64",
  gra: "#C9C6C1",
} as const;
export type ClothKey = keyof typeof CLOTH;

export const INK = "#2F2A26";
const FEATURE = "#3B2A22";
const MOUTH = "#B9665A";

export type HairKind = "ingen" | "dun" | "lock" | "tofs" | "kalufs" | "lockigt";
export type Outfit = "bloja" | "body" | "pyjamas" | "lindad";
export type PoseKey = "sover" | "gosar" | "stracker" | "handihand";
export type PatternKey = "rand" | "prick" | "stjarna" | "sjukhus";
/** De tecknade figurerna (mjuk, tecknad, linje, siluett) och linjestilarna,
 *  som ritas av line-art.ts. */
type CartoonStyle = "mjuk" | "tecknad" | "linje" | "siluett";
export type FigureStyle = CartoonStyle | LineArtStyle;
export type HatKind = "pom" | "bear" | "knot";

export interface FigureOptions {
  pose?: PoseKey;
  outfit?: Outfit;
  skin?: SkinKey;
  hair?: HairKind;
  hairCol?: HairColorKey;
  eyes?: "closed" | "open";
  mouth?: "smile" | "o";
  pacifier?: boolean;
  pacifierCol?: ClothKey;
  hat?: HatKind | null;
  hatCol?: ClothKey;
  bow?: boolean;
  bowCol?: ClothKey;
  cloth?: ClothKey;
  pattern?: PatternKey | null;
  patternCol?: ClothKey | null;
  patternRot?: number;
  /** Huvudets vridning (−1 vänster … 1 höger) och lutning i grader. */
  turn?: number;
  tilt?: number;
  facing?: "left" | "right";
  /** Siluett: figurens färg. */
  solid?: string;
  /** Linje: tillbehör (mössa, napp) i färg i stället för bakgrundsfärg. */
  accentInLine?: boolean;
  /** Linjestilarna: vart barnet är vänt, linjens färg och akvarellens färg. */
  dir?: "left" | "right";
  ink?: LineInkKey;
  wash?: WashKey;
  /** Akvarellens färg i stilen, när kunden inte valt en egen. */
  ownWash?: WashKey;
}

const cloth = (k: ClothKey | undefined, fallback: ClothKey): string => CLOTH[k ?? fallback] ?? CLOTH[fallback];

// ---------------------------------------------------------------- delar

type ShapePart = { t: "shape"; paths: string[]; role: string; pattern: string | null; lw: number; col?: string };
type StrokePart = { t: "stroke"; d: string; role: string; w: number; op: number };
type FillPart = { t: "fill"; d: string; role: string; op: number };
type GroupPart = { t: "group"; parts: Part[]; transform: string | null };
type Part = ShapePart | StrokePart | FillPart | GroupPart;

const shape = (paths: string[], role: string, pattern: string | null = null, col?: string, lw = 1): ShapePart => ({
  t: "shape",
  paths,
  role,
  pattern,
  lw,
  ...(col ? { col } : {}),
});
const stroke = (d: string, role: string, w = 5, op = 1): StrokePart => ({ t: "stroke", d, role, w, op });
const decor = (d: string, role: string, op = 1): FillPart => ({ t: "fill", d, role, op });
const group = (parts: Part[], transform: string | null = null): GroupPart => ({ t: "group", parts, transform });

// ---------------------------------------------------------------- händer och fötter

/** Löst knuten bebisnäve sedd från handflatans sida. Bebisen ligger på rygg
 *  med handryggen mot underlaget, så man ser in i handen: fingrarna är böjda
 *  in mot handflatan med topparna mot handleden, tummen ligger över
 *  pekfingret och ett veck markerar handflatan. d = handled→fingrar,
 *  inner = ±1 tummens sida (i perp(d)). */
function fist(wrist: Pt, dIn: Pt, inner: number, track: Pt[], r = 34): [string[], Part[]] {
  const d = norm(dIn);
  const n = perp(d);
  const ang = angleOf(d);
  const C = add(wrist, mul(d, r * 0.55));
  // u längs d (mot fingrarna), v mot tummens sida, båda i r
  const P = (u: number, v: number): Pt => add(C, add(mul(d, u * r), mul(n, v * r * inner)));
  track.push(...ellipsePts(C, r + 10, r + 10, 0, 12));
  // handflatan och de böjda fingrarnas rundade ytterkant
  const base = [ellipse(C, r * 0.95, r * 1.0, ang, 36)];
  for (const [u, v] of [
    [0.48, -0.62],
    [0.6, -0.2],
    [0.56, 0.24],
  ] as const) {
    base.push(circle(P(u, v), r * 0.38, 20));
  }
  // tummen: en rund valk på tumsidan med toppen in mot pekfingret
  base.push(tube([P(-0.5, 0.74), P(0.16, 0.66)], [[0, r * 0.38], [1, r * 0.3]]));
  const parts: Part[] = [];
  // fingertopparna vilar i handflatan: små bågar mot handleden, med naglarna…
  const U0 = 0.34;
  for (const v of [-0.62, -0.2, 0.22]) {
    parts.push(stroke(qline(P(U0, v - 0.21), P(U0 - 0.36, v), P(U0, v + 0.21)), "crease", 2.6, 0.7));
    parts.push(stroke(qline(P(U0 - 0.06, v - 0.08), P(U0 - 0.17, v), P(U0 - 0.06, v + 0.08)), "crease", 1.8, 0.35));
  }
  // …och fingrarna skiljs åt upp mot ytterkanten
  for (const v of [-0.41, 0.01]) parts.push(stroke(line(P(U0, v), P(0.74, v)), "crease", 2.4, 0.55));
  // tummen ligger längs pekfingret med toppen mot fingertopparna
  parts.push(stroke(smooth([P(-0.7, 0.5), P(-0.25, 0.4), P(0.12, 0.42), P(0.3, 0.6), P(0.2, 0.84)], false), "crease", 2.6, 0.65));
  // veck i handflatan under fingertopparna
  parts.push(stroke(qline(P(-0.1, -0.66), P(-0.4, -0.32), P(-0.36, 0.1)), "crease", 2.2, 0.4));
  return [base, parts];
}

const OPEN_HAND_R = 29;

/** Avslappnad öppen bebishand med handflatan upp. */
function openHand(wrist: Pt, dIn: Pt, inner: number, track: Pt[], r = OPEN_HAND_R): [string[], Part[]] {
  const d = norm(dIn);
  const n = perp(d);
  const side = mul(n, inner);
  const ang = angleOf(d);
  const pc = add(wrist, mul(d, r * 0.95));
  const paths = [tube([wrist, pc], [[0, r * 0.86], [1, r * 0.98]]), ellipse(pc, r * 1.08, r * 1.0, ang, 32)];
  track.push(...ellipsePts(pc, r + 40, r + 40, 0, 12));
  for (const [a, L] of [
    [-38, 28],
    [-13, 35],
    [12, 34],
    [35, 28],
  ] as const) {
    const dirv = rot(d, -a * inner);
    const base = add(pc, mul(dirv, r * 0.55));
    const tip = add(base, mul(dirv, L));
    paths.push(tube([base, tip], [[0, 10], [1, 8.4]]));
  }
  const tdir = norm(add(mul(side, 0.85), mul(d, 0.55)));
  const tb = add(pc, mul(side, r * 0.55));
  paths.push(tube([tb, add(tb, mul(tdir, 22))], [[0, 11.5], [1, 9.6]]));
  const parts: Part[] = [
    stroke(qline(add(pc, mul(side, -r * 0.45)), add(pc, mul(d, -r * 0.05)), add(pc, mul(side, r * 0.3))), "crease", 3.0, 0.55),
  ];
  return [paths, parts];
}

/** Foten sedd uppifrån när bebisen ligger på rygg: underbenet vilar på
 *  utsidan, så foten syns i profil med tårna längs d och sulan mot `sole`
 *  (mot andra foten). Banorna slås ihop med benet till en form. */
function foot(ankle: Pt, dIn: Pt, soleIn: Pt, track: Pt[], footie = false, length = 118): [string[], Part[]] {
  const d = norm(dIn);
  const n = norm(soleIn);
  const k = length / 110;
  const P = (x: number, y: number): Pt => add(ankle, add(mul(d, x * k), mul(n, y * k)));
  const prof: Pt[] = [
    [-2, -22], [16, -25], [38, -26], [60, -24], [78, -19], [90, -12], [99, -3], [102, 7],
    [99, 16], [92, 22], [85, 26], [79, 26], [73, 30], [58, 34], [40, 35], [20, 36], [2, 36],
    [-14, 33], [-25, 25], [-30, 13], [-29, 1], [-24, -9], [-16, -16],
  ];
  const pts = prof.map(([x, y]) => P(x, y));
  track.push(...pts);
  const paths = [smooth(pts)];
  if (!footie) {
    // mjuka övergångar där smalbenet möter foten, så vristen inte får en knyck
    paths.push(circle(P(4, -9), 17 * k, 20));
    paths.push(circle(P(-12, 4), 18 * k, 20));
  } else {
    paths.push(circle(P(2, -6), 22 * k, 20));
  }
  const parts: Part[] = [];
  const role = footie ? "garmentline" : "crease";
  parts.push(stroke(qline(P(-6, -22), P(6, -15), P(10, -4)), role, 3.0, 0.6));
  if (!footie) {
    // stortån, och småtårna under den mot sulan
    parts.push(stroke(qline(P(83, -14), P(90, -2), P(90, 12)), "crease", 2.8, 0.6));
    parts.push(stroke(qline(P(90, 13), P(86, 19), P(81, 23)), "crease", 2.6, 0.5));
  } else {
    parts.push(stroke(qline(P(-12, 26), P(40, 30), P(96, 14)), "garmentline", 2.8, 0.45));
  }
  return [paths, parts];
}

// ---------------------------------------------------------------- huvud, ansikte, hår

export const HEAD_RX = 128;
export const HEAD_RY = 138;

function topPoint(hx: number, hy: number, angDeg: number, scale = 1, out = 0): Pt {
  const a = (angDeg * Math.PI) / 180;
  return [hx + (HEAD_RX * scale + out) * Math.sin(a), hy - (HEAD_RY * scale + out) * Math.cos(a)];
}

const range = (start: number, stopExcl: number, step: number): number[] => {
  const out: number[] = [];
  if (step > 0) for (let v = start; v < stopExcl; v += step) out.push(v);
  else for (let v = start; v > stopExcl; v += step) out.push(v);
  return out;
};

function hairParts(kind: HairKind, hx: number, hy: number, dx: number): Part[] {
  const p: Part[] = [];
  const sx = dx * 0.45;
  if (kind === "ingen") return p;
  if (kind === "dun") {
    [-52, -38, -25, -12, 1, 14, 27, 40, 52].forEach((a, i) => {
      const b = topPoint(hx + sx, hy, a, 0.985);
      const L = 13 + (i % 3) * 4;
      const dirv = norm(sub(b, [hx + sx, hy]));
      const tip = add(b, add(mul(dirv, L), mul(rot(dirv, i % 2 ? 90 : -90), 6)));
      const mid = add(b, add(mul(dirv, L * 0.55), mul(rot(dirv, i % 2 ? -90 : 90), 4)));
      p.push(stroke(qline(add(b, mul(dirv, -6)), mid, tip), "hairline", 3.8, 0.9));
    });
    return p;
  }
  if (kind === "lock") {
    const b = topPoint(hx + sx, hy, 4, 1.0, -6);
    const [x, y] = b;
    const d =
      `M${fmt(x)},${fmt(y)} C${fmt(x - 16)},${fmt(y - 34)} ${fmt(x + 26)},${fmt(y - 52)} ${fmt(x + 31)},${fmt(y - 24)} ` +
      `C${fmt(x + 34)},${fmt(y - 6)} ${fmt(x + 12)},${fmt(y - 3)} ${fmt(x + 9)},${fmt(y - 18)}`;
    p.push(stroke(d, "hairline", 8.0));
    const bb = topPoint(hx + sx, hy, -20, 0.99);
    const dirv = norm(sub(bb, [hx + sx, hy]));
    const L = 12;
    p.push(stroke(qline(add(bb, mul(dirv, -5)), add(bb, add(mul(dirv, L * 0.5), [2, 0])), add(bb, mul(dirv, L))), "hairline", 4.2));
    return p;
  }
  if (kind === "tofs") {
    const paths: string[] = [];
    for (const [a, L, w] of [
      [-22, 46, 15],
      [0, 58, 17],
      [22, 44, 15],
    ] as const) {
      const b = topPoint(hx + sx, hy, a * 0.6, 1.0, -10);
      const dirv = rot([0, -1], a);
      const tip = add(b, mul(dirv, L));
      const mid = add(b, mul(dirv, L * 0.45));
      const n = perp(dirv);
      paths.push(
        smooth([
          add(b, mul(n, w * 0.8)),
          add(mid, mul(n, w)),
          add(tip, mul(n, 1.5)),
          tip,
          add(tip, mul(n, -1.5)),
          add(mid, mul(n, -w)),
          add(b, mul(n, -w * 0.8)),
          add(b, mul(dirv, -8)),
        ]),
      );
    }
    p.push(shape(paths, "hair"));
    return p;
  }
  if (kind === "kalufs") {
    const pts: Pt[] = range(-104, 105, 8).map((a) => topPoint(hx, hy, a, 1.0, 5));
    const fr: Pt[] = [[118, 6], [98, -38], [74, -56], [52, -40], [27, -62], [-2, -48], [-30, -68], [-58, -50], [-84, -56], [-106, -30], [-120, 6]];
    for (const [x, y] of fr) pts.push([hx + x + sx * (1 - Math.abs(x) / 130), hy + y]);
    p.push(shape([smooth(pts)], "hair"));
    for (const [a, L] of [
      [-40, 34],
      [-8, 40],
      [26, 36],
      [54, 26],
    ] as const) {
      const b = topPoint(hx, hy, a, 0.82);
      p.push(stroke(qline(b, add(b, [6, 16]), add(b, [2, L])), "hairdetail", 3.6, 0.7));
    }
    return p;
  }
  if (kind === "lockigt") {
    const paths: string[] = [];
    const rows: [number, number, number[], number][] = [
      [1.0, -10, range(-96, 97, 16), 25],
      [0.8, 0, range(-72, 73, 18), 23],
      [0.62, 0, range(-45, 46, 22), 21],
    ];
    for (const [sc, out, angs, r] of rows) {
      for (const a of angs) paths.push(circle(topPoint(hx + sx * 0.6, hy, a, sc, out), r, 22));
    }
    // luggens lockar
    for (const x of [-78, -44, -8, 28, 62]) {
      paths.push(circle([hx + x + sx, hy - 66 - (x === -44 || x === 28 ? 8 : 0)], 21, 22));
    }
    p.push(shape(paths, "hair"));
    for (const [x, y] of [
      [-60, -100],
      [-15, -112],
      [35, -104],
      [78, -82],
      [-95, -60],
    ] as const) {
      const c: Pt = [hx + x + sx, hy + y];
      p.push(stroke(`M${fmt(c[0] - 4)},${fmt(c[1])} a9,9 0 1,1 9,9`, "hairdetail", 3.4, 0.55));
    }
    return p;
  }
  return p;
}

function hatParts(o: FigureOptions, hx: number, hy: number, dx: number): Part[] {
  const p: Part[] = [];
  const col = cloth(o.hatCol, "dimbla");
  const kind = o.hat ?? "pom";
  const sx = dx * 0.3;
  const dome: Pt[] = range(-100, 101, 8).map((a) => topPoint(hx + sx, hy, a, 1.0, 10));
  dome.push([hx + 134 + sx * 0.2, hy - 24], [hx + sx, hy - 34], [hx - 134 + sx * 0.2, hy - 24]);
  if (kind === "bear") {
    for (const s of [-1, 1]) {
      const ec = topPoint(hx + sx, hy, s * 44, 1.0, 6);
      p.push(shape([circle(ec, 31)], "hat", null, col));
      p.push(shape([circle(add(ec, [0, 4]), 17)], "hatinner", null, mix(col, "#000000", 0.12)));
    }
  }
  p.push(shape([smooth(dome)], "hat", null, col));
  // muddens nedre band
  const band: Pt[] = [
    [hx - 138 + sx * 0.2, hy - 20], [hx - 132, hy - 62], [hx - 70 + sx, hy - 96], [hx + sx, hy - 104],
    [hx + 70 + sx, hy - 96], [hx + 132, hy - 62], [hx + 138 + sx * 0.2, hy - 20], [hx + sx, hy - 32],
  ];
  p.push(shape([smooth(band)], "hat2", null, mix(col, "#000000", 0.08)));
  for (const x of range(-105, 106, 30)) {
    const topY = hy - 96 + (Math.abs(x) / 132) ** 2 * 44;
    const botY = hy - 34 + (Math.abs(x) / 132) ** 2 * 12;
    p.push(stroke(line([hx + x + sx, topY + 8], [hx + x + sx * 0.8, botY - 6]), "hatline", 3.4, 0.5));
  }
  if (kind === "pom") {
    const c = topPoint(hx + sx, hy, 0, 1.0, 26);
    const paths = [circle(c, 30)];
    for (const a of range(0, 360, 45)) paths.push(circle(add(c, rot([0, -26], a)), 12, 16));
    p.push(shape(paths, "hat3", null, mix(col, "#FFFFFF", 0.45)));
  }
  if (kind === "knot") {
    const c = topPoint(hx + sx, hy, 0, 1.0, 14);
    p.push(shape([tube([add(c, [-8, 6]), add(c, [4, -22]), add(c, [26, -26])], [[0, 15], [1, 12], [2, 9]])], "hat", null, col));
  }
  return p;
}

function bowParts(o: FigureOptions, hx: number, hy: number): Part[] {
  const col = cloth(o.bowCol, "rosa");
  const band: Pt[] = [
    ...range(-96, 97, 8).map((a) => topPoint(hx, hy, a, 1.0, 3)),
    ...range(96, -97, -8).map((a) => topPoint(hx, hy, a, 0.86, 0)),
  ];
  const bc = topPoint(hx, hy, 38, 0.93, 0);
  return [
    shape([smooth(band)], "acc", null, col),
    shape([ellipse(add(bc, rot([-24, 0], 28)), 27, 16, 28, 28), ellipse(add(bc, rot([24, 0], 28)), 27, 16, 28, 28)], "acc", null, col),
    shape([ellipse(bc, 11, 13, 28, 18)], "acc2", null, mix(col, "#000000", 0.12)),
  ];
}

interface HeadOpts {
  c: Pt;
  turn: number;
  tilt: number;
}

function headGroup(o: FigureOptions, h: HeadOpts, track: Pt[]): Part[] {
  const [hx, hy] = h.c;
  const { turn, tilt } = h;
  const rx = HEAD_RX;
  const ry = HEAD_RY;
  const dx = turn * 22;
  const parts: Part[] = [];
  // öronen, bakom huvudet
  const earSides: number[] = [];
  if (turn > -0.35) earSides.push(-1);
  if (turn < 0.35) earSides.push(1);
  for (const s of earSides) {
    const ec: Pt = [hx + s * (rx - 6) - dx * 0.35, hy + 24];
    parts.push(shape([ellipse(ec, 25, 29)], "skin"));
    parts.push(stroke(qline(add(ec, [s * 6, -14]), add(ec, [s * 15, 0]), add(ec, [s * 4, 14])), "crease", 3.2, 0.7));
  }
  const headPaths = [
    ellipse([hx, hy], rx, ry, 0, 48),
    circle([hx - 61 + dx * 0.4, hy + 54], 72),
    circle([hx + 61 + dx * 0.4, hy + 54], 72),
  ];
  track.push(...ellipsePts([hx, hy], rx, ry, 0, 24));
  parts.push(shape(headPaths, "skin"));

  const hat = o.hat ?? null;
  if (!hat) parts.push(...hairParts(o.hair ?? "dun", hx, hy, dx));

  // --- ansiktet
  const eyeY = hy + 28;
  for (const s of [-1, 1]) {
    const far = (s < 0 && turn > 0) || (s > 0 && turn < 0);
    const w = 23 * (far ? 1 - 0.28 * Math.abs(turn) : 1);
    const ex = hx + s * 50 + dx;
    if ((o.eyes ?? "closed") === "open") {
      parts.push(decor(ellipse([ex, eyeY - 2], 14 * (w / 23), 17, 0, 24), "feature"));
      parts.push(decor(circle([ex + 5, eyeY - 8], 5, 16), "highlight"));
    } else {
      parts.push(stroke(qline([ex - w, eyeY - 3], [ex, eyeY + 18], [ex + w, eyeY - 3]), "feature", 6.2));
      // två små fransar i ytterkanten
      const ox = ex + s * w * 0.78;
      [
        [s * 35, 9],
        [s * 62, 8],
      ].forEach(([ang, L], k) => {
        const base: Pt = [ox - s * k * 7, eyeY + 2 + k * 4];
        const tip = add(base, rot([0, L!], -ang!));
        parts.push(stroke(line(base, tip), "feature", 3.6));
      });
    }
    // svagt ögonbryn
    parts.push(stroke(qline([ex - 19, hy - 18], [ex, hy - 27], [ex + 19, hy - 18]), "brow", 4.2, 0.35));
  }
  for (const s of [-1, 1]) {
    parts.push(decor(ellipse([hx + s * 80 + dx * 0.6, hy + 70], 25, 16, 0, 24), "blush", 0.55));
  }
  const nx = hx + dx * 1.15;
  parts.push(decor(ellipse([nx, hy + 63], 12, 8, 0, 20), "nose", 0.75));
  parts.push(stroke(qline([nx - 10, hy + 62], [nx, hy + 71], [nx + 10, hy + 62]), "noseline", 3.6, 1));
  const mx = hx + dx * 1.2;
  if (o.pacifier) {
    const pc = cloth(o.pacifierCol, "salvia");
    parts.push(shape([ellipse([mx, hy + 97], 37, 23, 0, 32)], "acc", null, pc));
    parts.push(shape([circle([mx, hy + 97], 11, 20)], "acc2", null, mix(pc, "#FFFFFF", 0.55)));
  } else if ((o.mouth ?? "smile") === "o") {
    parts.push(decor(ellipse([mx, hy + 95], 8, 7, 0, 16), "mouthfill"));
  } else {
    parts.push(stroke(qline([mx - 14, hy + 91], [mx, hy + 101], [mx + 14, hy + 91]), "mouth", 4.8));
  }
  if (hat) parts.push(...hatParts(o, hx, hy, dx));
  if (o.bow && !hat) parts.push(...bowParts(o, hx, hy));
  const tr = tilt ? `rotate(${fmt(tilt)} ${fmt(hx)} ${fmt(hy)})` : null;
  return [group(parts, tr)];
}

// ---------------------------------------------------------------- poser

interface ArmPose {
  ctrl: Pt[];
  hand: "fist" | "open";
  front: boolean;
}
interface LegPose {
  ctrl: Pt[];
  footDir: Pt;
  sole: Pt;
}
interface Pose {
  head: { c: Pt; turn: number; tilt: number };
  arms: { L: ArmPose; R: ArmPose };
  legs: { L: LegPose; R: LegPose };
}

const ARM_K: Knots = [[0, 41], [0.45, 42], [1, 35], [1.45, 36.5], [2, 28.5]];
const LEG_K: Knots = [[0, 62], [0.42, 64], [1, 50], [1.4, 48], [1.85, 33], [2, 27]];

const mirrorPt = (p: Pt): Pt => [-p[0], p[1]];
const symArms = (left: ArmPose) => ({ L: left, R: { ...left, ctrl: left.ctrl.map(mirrorPt) } });
const symLegs = (left: LegPose) => ({
  L: left,
  R: { ctrl: left.ctrl.map(mirrorPt), footDir: mirrorPt(left.footDir), sole: mirrorPt(left.sole) },
});

const FROG_LEGS: LegPose = { ctrl: [[-58, 556], [-172, 704], [-104, 826]], footDir: [-0.22, 0.98], sole: [1, 0] };

export const POSES: Record<PoseKey, Pose> = {
  sover: {
    head: { c: [0, 140], turn: 0, tilt: 0 },
    arms: symArms({ ctrl: [[-92, 300], [-212, 246], [-186, 128]], hand: "fist", front: false }),
    legs: symLegs(FROG_LEGS),
  },
  gosar: {
    head: { c: [0, 140], turn: 0, tilt: 0 },
    arms: {
      L: { ctrl: [[-96, 302], [-152, 410], [-82, 392]], hand: "fist", front: true },
      R: { ctrl: [[96, 302], [156, 422], [86, 408]], hand: "fist", front: true },
    },
    legs: symLegs(FROG_LEGS),
  },
  stracker: {
    // "fäktarställningen", vänd mot betraktarens höger
    head: { c: [8, 140], turn: 0.85, tilt: 9 },
    arms: {
      L: { ctrl: [[-92, 300], [-212, 246], [-186, 128]], hand: "fist", front: false },
      R: { ctrl: [[94, 302], [192, 346], [274, 384]], hand: "open", front: false },
    },
    legs: {
      L: FROG_LEGS,
      R: { ctrl: [[58, 556], [100, 708], [92, 846]], footDir: [0.6, 0.8], sole: [-1, 0] },
    },
  },
  handihand: {
    // tvillingar: inre armen sträcks ut och ner, andra handen på bröstet
    head: { c: [6, 140], turn: 0.7, tilt: 6 },
    arms: {
      L: { ctrl: [[-96, 302], [-152, 410], [-82, 392]], hand: "fist", front: true },
      R: { ctrl: [[94, 304], [172, 392], [214, 478]], hand: "open", front: false },
    },
    legs: symLegs(FROG_LEGS),
  },
};

// ---------------------------------------------------------------- kroppen

const TORSO =
  "M-94,262 C-124,266 -132,300 -129,334 C-126,400 -133,458 -123,520 C-115,570 -78,606 0,608 " +
  "C78,606 115,570 123,520 C133,458 126,400 129,334 C132,300 124,266 94,262 " +
  "C50,250 -50,250 -94,262Z";

interface Built {
  parts: Part[];
  track: Pt[];
  headC: Pt;
  /** Den öppna handens mitt (handflatan) när en arm sträcks ut, annars null. */
  reach: Pt | null;
}

function build(o: FigureOptions): Built {
  const pose = POSES[o.pose ?? "sover"];
  const outfit = o.outfit ?? "body";
  const track: Pt[] = [];
  const head: HeadOpts = {
    c: pose.head.c,
    turn: o.turn ?? pose.head.turn,
    tilt: o.tilt ?? pose.head.tilt,
  };
  if (outfit === "lindad") return buildSwaddle(o, head, track);

  const armLayers: Record<"L" | "R", Part[]> = { L: [], R: [] };
  let reach: Pt | null = null;
  for (const side of ["L", "R"] as const) {
    const a = pose.arms[side];
    const ctrl = a.ctrl;
    const p: Part[] = [];
    const wrist = ctrl[ctrl.length - 1]!;
    const S = spline(ctrl);
    let dirv = norm(sub(wrist, S[S.length - 4]!.p));
    const inner = side === "L" ? 1 : -1;
    let hand: [string[], Part[]];
    if (a.hand === "fist") {
      if (!a.front) dirv = rot(dirv, wrist[0] < 0 ? 38 : -38);
      hand = fist(wrist, dirv, a.front ? -inner : inner, track);
    } else {
      hand = openHand(wrist, dirv, side === "R" ? -1 : 1, track);
      // handflatans mitt, samma punkt som openHand ritar handflatan kring
      const pc = add(wrist, mul(norm(dirv), OPEN_HAND_R * 0.95));
      if (!reach || Math.abs(pc[0]) > Math.abs(reach[0])) reach = pc;
    }
    p.push(shape([tube(ctrl, ARM_K, { track, smoothIter: 3 }), ...hand[0]], "skin"));
    if (outfit === "bloja") p.push(stroke(arcAcross(ctrl, ARM_K, 1.88, 0.62, -0.3), "crease", 3.2, 0.75));
    if (outfit === "body") {
      p.push(shape([tube(ctrl, ARM_K, { ua: 0, ub: 0.6, caps: [true, false], expand: 5, smoothIter: 3 })], "garment", "g"));
      p.push(stroke(arcAcross(ctrl, ARM_K, 0.53, 0.9, 0.12), "garmentline", 3.0, 0.45));
    }
    if (outfit === "pyjamas") {
      p.push(shape([tube(ctrl, ARM_K, { ua: 0, ub: 1.8, caps: [true, false], expand: 5, smoothIter: 3 })], "garment", "g"));
      p.push(stroke(arcAcross(ctrl, ARM_K, 1.72, 1.12, 0.1), "garmentline", 3.2, 0.55));
    } else {
      p.push(stroke(arcAcross(ctrl, ARM_K, 1.88, 0.62, -0.3), "crease", 3.2, 0.75));
    }
    p.push(...hand[1]);
    armLayers[side] = p;
  }

  const legLayers: Record<"L" | "R", Part[]> = { L: [], R: [] };
  for (const side of ["L", "R"] as const) {
    const l = pose.legs[side];
    const ctrl = l.ctrl;
    const fd = norm(l.footDir);
    const sole = norm(l.sole);
    // sulvektorn exakt vinkelrät mot tårnas riktning, på samma sida
    let cand = perp(fd);
    if (dot(cand, sole) < 0) cand = mul(cand, -1);
    const footie = outfit === "pyjamas";
    const [fpaths, fparts] = foot(ctrl[ctrl.length - 1]!, fd, cand, track, footie);
    let p: Part[];
    if (footie) {
      p = [shape([tube(ctrl, LEG_K, { track, smoothIter: 4 })], "skin")];
      p.push(shape([tube(ctrl, LEG_K, { ua: 0, ub: 2, caps: [true, true], expand: 5, smoothIter: 4 }), ...fpaths], "garment", "g"));
      p.push(...fparts);
    } else {
      p = [shape([tube(ctrl, LEG_K, { track, smoothIter: 4 }), ...fpaths], "skin")];
      p.push(stroke(arcAcross(ctrl, LEG_K, 0.55, 0.55, 0.25, 0.25), "crease", 3.2, 0.7));
      p.push(stroke(arcAcross(ctrl, LEG_K, 1.78, 0.62, 0.18), "crease", 3.0, 0.6));
      p.push(...fparts);
    }
    legLayers[side] = p;
  }

  const torso: Part[] = [shape([TORSO], "skin")];
  track.push([-130, 262], [130, 262], [0, 608]);
  const [hx, hy] = head.c;
  const chinShadow = decor(
    ellipse([hx, hy + HEAD_RY - 6], 84, 26, 0, 24),
    outfit === "body" || outfit === "pyjamas" ? "gshadow" : "shadow",
    0.45,
  );
  const garment: Part[] = [];
  if (outfit === "bloja") {
    torso.push(stroke("M-6,452 Q0,462 6,452", "crease", 3.4, 0.8));
    const diaper =
      "M-131,505 C-70,491 70,491 131,505 C139,535 141,566 129,590 C103,630 54,646 0,646 " +
      "C-54,646 -103,630 -129,590 C-141,566 -139,535 -131,505Z";
    garment.push(shape([diaper], "diaper"));
    garment.push(stroke("M-125,526 C-60,513 60,513 125,526", "garmentline", 3.0, 0.5));
    for (const s of [-1, 1]) garment.push(shape([ellipse([s * 106, 534], 15, 24, s * -12, 20)], "diaper2"));
  } else {
    garment.push(shape([TORSO], "garment", "g"));
    if (outfit === "body") {
      garment.push(stroke("M-58,574 C-30,588 30,588 58,574", "garmentline", 3.2, 0.55));
      for (const x of [-24, 0, 24]) garment.push(decor(circle([x, 588], 5.5, 12), "snap"));
      for (const s of [-1, 1]) {
        garment.push(stroke(qline([s * 70, 268], [s * 86, 292], [s * 112, 296]), "garmentline", 3.0, 0.5));
      }
    } else {
      for (const y of range(330, 580, 44)) garment.push(decor(circle([0, y], 5.5, 12), "snap"));
    }
  }

  // ---- i djupordning
  const parts: Part[] = [];
  for (const side of ["L", "R"] as const) if (!pose.arms[side].front) parts.push(...armLayers[side]);
  for (const side of ["L", "R"] as const) parts.push(...legLayers[side]);
  parts.push(...torso, ...garment);
  for (const side of ["L", "R"] as const) if (pose.arms[side].front) parts.push(...armLayers[side]);
  parts.push(chinShadow);
  parts.push(...headGroup(o, head, track));
  return { parts, track, headC: head.c, reach };
}

function buildSwaddle(o: FigureOptions, head: HeadOpts, track: Pt[]): Built {
  const [hx, hy] = head.c;
  const parts: Part[] = [];
  const hood = smooth(ellipsePts([hx, hy + 12], 170, 174, 0, 40));
  track.push(...ellipsePts([hx, hy + 12], 170, 174, 0, 16));
  const bodyPts: Pt[] = [
    [-150, 252], [-186, 360], [-192, 500], [-180, 650], [-152, 790], [-112, 905], [-60, 975], [0, 1000],
    [60, 975], [112, 905], [152, 790], [180, 650], [192, 500], [186, 360], [150, 252], [0, 214],
  ];
  track.push(...bodyPts);
  parts.push(shape([hood, smooth(bodyPts)], "garment", "g"));
  parts.push(
    shape(
      [smooth([[-184, 330], [-120, 296], [-14, 314], [86, 378], [162, 468], [191, 560], [180, 646], [128, 610], [24, 526], [-86, 456], [-176, 428]])],
      "garment",
      "g2",
    ),
  );
  parts.push(
    shape(
      [smooth([[-180, 612], [-80, 642], [58, 700], [150, 760], [156, 806], [122, 886], [62, 852], [-58, 782], [-160, 742]])],
      "garment",
      "g3",
    ),
  );
  parts.push(stroke("M-150,560 Q-60,600 40,640", "garmentline", 3.0, 0.35));
  parts.push(stroke("M-120,860 Q-40,900 30,960", "garmentline", 3.0, 0.35));
  parts.push(shape([smooth([[-124, 250], [-46, 300], [46, 300], [124, 250], [104, 318], [0, 348], [-104, 318]])], "fold"));
  parts.push(decor(ellipse([hx, hy + HEAD_RY - 4], 84, 22, 0, 24), "gshadow", 0.3));
  parts.push(...headGroup(o, head, track));
  return { parts, track, headC: head.c, reach: null };
}

// ---------------------------------------------------------------- stilar

function roleColors(o: FigureOptions, style: CartoonStyle, bg: string): Record<string, string> {
  const skin = SKIN[o.skin ?? "s2"];
  const hair = HAIR[o.hairCol ?? "brun"];
  const gcol = cloth(o.cloth, "salvia");
  const white = gcol === CLOTH.vit;
  const solid = o.solid ?? INK;
  const C: Record<string, string> = {
    skin: skin[0],
    skin_line: skin[1],
    hair,
    hair_line: mix(hair, "#000000", 0.25),
    garment: gcol,
    garment_line: mix(gcol, "#000000", 0.22),
    garment2: white ? "#EFE7DC" : mix(gcol, "#000000", 0.1),
    garment2_line: mix(gcol, "#000000", 0.28),
    fold: white ? "#F1EBE2" : mix(gcol, "#FFFFFF", 0.45),
    fold_line: mix(gcol, "#000000", 0.22),
    diaper: "#FBF8F3",
    diaper_line: "#D9CFC2",
    diaper2: "#E8DFD3",
    blush: skin[2],
    nose: skin[1],
    shadow: skin[1],
    gshadow: mix(gcol, "#000000", 0.18),
    crease: skin[1],
    feature: o.skin === "s5" || o.skin === "s6" ? "#1F1612" : FEATURE,
    brow: (o.hair ?? "dun") !== "ingen" ? hair : skin[1],
    mouth: MOUTH,
    mouthfill: MOUTH,
    noseline: skin[1],
    hairline: hair,
    hairdetail: mix(hair, "#000000", 0.25),
    highlight: "#FFFFFF",
    garmentline: mix(gcol, "#000000", 0.35),
    snap: white ? "#D8CDBE" : mix(gcol, "#FFFFFF", 0.5),
    hatline: mix(cloth(o.hatCol, "dimbla"), "#000000", 0.35),
  };
  if (style === "linje") {
    for (const k of Object.keys(C)) C[k] = INK;
    Object.assign(C, { skin: bg, hair: bg, garment: bg, garment2: bg, diaper: bg, diaper2: bg, highlight: bg, fold: bg });
  }
  if (style === "siluett") {
    for (const k of Object.keys(C)) C[k] = solid;
    Object.assign(C, {
      feature: bg, mouth: bg, mouthfill: bg, crease: bg, highlight: solid,
      garmentline: bg, hairdetail: bg, snap: bg, noseline: bg,
    });
  }
  return C;
}

function outlineFor(role: string, style: CartoonStyle, C: Record<string, string>, partCol?: string): string | null {
  if (style === "linje" || style === "tecknad") return INK;
  if (style === "siluett") return null;
  const base = role.split("_")[0]!;
  if (partCol) return mix(partCol, "#000000", 0.22);
  return C[`${base}_line`] ?? C.skin_line!;
}

const LINE_WIDTH: Record<CartoonStyle, number> = { mjuk: 2.4, tecknad: 3.4, linje: 3.2, siluett: 2.4 };
const ACCENT_ROLES = new Set(["acc", "acc2", "hat", "hat2", "hat3", "hatinner"]);

// ---------------------------------------------------------------- ritoperationer

/** Mönster på plagget: samma ruta i SVG (<pattern>) och canvas (CanvasPattern). */
export interface PatternSpec {
  kind: PatternKey;
  base: string;
  motif: string;
  /** Linjestil: sjukhusfiltens ränder i bläck mot bakgrunden. */
  linje: boolean;
  bg: string;
  rot: number;
}
export type PatternSlot = "g" | "g2" | "g3";
type Paint = string | { pattern: PatternSlot };

/** En färdigstilad ritoperation i figurens enheter. */
export type DrawOp =
  | { k: "shape"; paths: string[]; fill: Paint; outline: string | null; outlineW: number }
  | { k: "stroke"; d: string; color: string; w: number; op: number }
  | { k: "fill"; d: string; color: string; op: number }
  | { k: "group"; ops: DrawOp[]; rotate: { deg: number; cx: number; cy: number } | null };

function patternSpecs(o: FigureOptions, style: CartoonStyle, C: Record<string, string>, bg: string): Partial<Record<PatternSlot, PatternSpec>> {
  if (!o.pattern || style === "siluett") return {};
  const base = C.garment!;
  let motif = style !== "linje" ? mix(base, "#FFFFFF", 0.55) : INK;
  if (o.patternCol) motif = style !== "linje" ? CLOTH[o.patternCol] : INK;
  const rot0 = o.patternRot ?? 0;
  const mk = (extra: number): PatternSpec => ({ kind: o.pattern!, base, motif, linje: style === "linje", bg, rot: rot0 + extra });
  return { g: mk(0), g2: mk(-32), g3: mk(26) };
}

function resolve(parts: Part[], o: FigureOptions, style: CartoonStyle, bg: string, hasPattern: boolean): DrawOp[] {
  const C = roleColors(o, style, bg);
  const lw = LINE_WIDTH[style];
  const out: DrawOp[] = [];
  for (const p of parts) {
    if (p.t === "group") {
      const inner = resolve(p.parts, o, style, bg, hasPattern);
      const m = p.transform?.match(/^rotate\(([-\d.]+) ([-\d.]+) ([-\d.]+)\)$/);
      out.push({ k: "group", ops: inner, rotate: m ? { deg: +m[1]!, cx: +m[2]!, cy: +m[3]! } : null });
      continue;
    }
    if (p.t === "shape") {
      const { role, col } = p;
      let fill: Paint;
      if (style === "linje") fill = ACCENT_ROLES.has(role) && o.accentInLine ? col ?? bg : bg;
      else if (style === "siluett") fill = role === "acc2" || role === "hatinner" ? bg : C.skin!;
      else fill = col ?? C[role] ?? C.skin!;
      if (p.pattern && hasPattern) fill = { pattern: (p.pattern as PatternSlot) ?? "g" };
      const outline = style === "siluett" ? bg : outlineFor(role, style, C, col);
      out.push({ k: "shape", paths: p.paths, fill, outline, outlineW: lw * p.lw * 2 });
      continue;
    }
    if (p.t === "stroke") {
      const { role } = p;
      if (style === "linje" && role === "brow") continue;
      if (style === "siluett" && (role === "brow" || role === "hatline" || role === "garmentline" || role === "crease")) continue;
      let color = C[role] ?? INK;
      let op = p.op;
      if ((style === "linje" || style === "tecknad") && (role === "crease" || role === "noseline")) op = Math.min(1, op + 0.1);
      let w = p.w;
      if (style === "siluett" && role === "hairline") color = C.skin!;
      if (role === "hairline" && style === "linje") w *= 0.85;
      out.push({ k: "stroke", d: p.d, color, w, op });
      continue;
    }
    // fyllda detaljer utan kontur
    const { role } = p;
    const soft = role === "blush" || role === "shadow" || role === "gshadow" || role === "nose";
    if ((style === "linje" || style === "siluett") && soft) continue;
    if (style === "tecknad" && (role === "shadow" || role === "gshadow")) continue;
    out.push({ k: "fill", d: p.d, color: C[role] ?? INK, op: p.op });
  }
  return out;
}

export interface FigureDrawing {
  ops: DrawOp[];
  patterns: Partial<Record<PatternSlot, PatternSpec>>;
  /** Normalisering: x' = mirror·s·x, y' = s·(y − top) ger hjässa 0 och häl 1000. */
  s: number;
  top: number;
  mirror: boolean;
  /** Vänstra och högra ytterkanten efter normaliseringen. */
  minx: number;
  maxx: number;
  /** Hur högt hår, mössa eller huva når ovanför hjässan (normaliserade enheter). */
  headroom: number;
  /** Den utsträckta öppna handens mitt efter normaliseringen (speglad när
   *  figuren är vänd åt vänster), eller null. Används när två barn håller
   *  varandra i handen. */
  reach: Pt | null;
}

/** Hur högt det som sticker upp över hjässan når, i ritverktygets enheter. */
function headroomFor(o: FigureOptions): number {
  if (o.hat === "pom") return 70;
  if (o.outfit === "lindad") return 26;
  if (o.hat === "knot") return 46;
  if (o.hat === "bear") return 14;
  switch (o.hair ?? "dun") {
    case "tofs":
      return 50;
    case "lock":
      return 48;
    case "dun":
    case "lockigt":
      return 18;
    default:
      return 8;
  }
}

// Samma barn ritas många gånger (förhandsvisning, spärrkontroll, mockuper):
// spara de senaste figurerna så att varje tangenttryck inte bygger om dem.
const CACHE_MAX = 64;
const cache = new Map<string, FigureDrawing>();

/** En bebis som färdigstilade ritoperationer. `coarse` ger en enklare akvarell
 *  för små bilder (panelens poser). */
export function figureDrawing(o: FigureOptions, style: FigureStyle, bg: string, coarse = false): FigureDrawing {
  const key = JSON.stringify([o, style, bg.toLowerCase(), coarse]);
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const fig = isLineArt(style) ? lineArtDrawing(o, style, bg, coarse) : buildDrawing(o, style, bg);
  cache.set(key, fig);
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value!);
  return fig;
}

function buildDrawing(o: FigureOptions, style: CartoonStyle, bg: string): FigureDrawing {
  const { parts, track, headC, reach: rawReach } = build(o);
  const C = roleColors(o, style, bg);
  const patterns = patternSpecs(o, style, C, bg);
  const ops = resolve(parts, o, style, bg, Object.keys(patterns).length > 0);
  const top = headC[1] - HEAD_RY;
  const bot = Math.max(...track.map((p) => p[1]));
  const s = 1000 / (bot - top);
  const xs = track.map((p) => p[0]);
  const mirror = o.facing === "left";
  let minx = Math.min(...xs) * s;
  let maxx = Math.max(...xs) * s;
  if (mirror) [minx, maxx] = [-maxx, -minx];
  const reach: Pt | null = rawReach ? [(mirror ? -1 : 1) * rawReach[0] * s, (rawReach[1] - top) * s] : null;
  return { ops, patterns, s, top, mirror, minx, maxx, headroom: headroomFor(o) * s, reach };
}

// ---------------------------------------------------------------- SVG

function patternSvg(id: string, p: PatternSpec): string {
  const rr = fmt(p.rot);
  if (p.kind === "rand") {
    return (
      `<pattern id="${id}" patternUnits="userSpaceOnUse" width="40" height="40" patternTransform="rotate(${rr})">` +
      `<rect width="40" height="40" fill="${p.base}"/><rect y="24" width="40" height="11" fill="${p.motif}"/></pattern>`
    );
  }
  if (p.kind === "prick") {
    return (
      `<pattern id="${id}" patternUnits="userSpaceOnUse" width="44" height="44" patternTransform="rotate(${rr})">` +
      `<rect width="44" height="44" fill="${p.base}"/><circle cx="11" cy="11" r="6" fill="${p.motif}"/>` +
      `<circle cx="33" cy="33" r="6" fill="${p.motif}"/></pattern>`
    );
  }
  if (p.kind === "stjarna") {
    return (
      `<pattern id="${id}" patternUnits="userSpaceOnUse" width="64" height="64" patternTransform="rotate(${rr})">` +
      `<rect width="64" height="64" fill="${p.base}"/><path transform="translate(16 16)" d="${STAR}" fill="${p.motif}"/>` +
      `<path transform="translate(48 48) rotate(18)" d="${STAR}" fill="${p.motif}"/></pattern>`
    );
  }
  const stripes = p.linje
    ? [27, 40, 49, 62].map((y) => `<rect y="${y}" width="220" height="2.6" fill="${INK}"/>`).join("")
    : `<rect y="24" width="220" height="8" fill="#E9A7A9"/><rect y="38" width="220" height="15" fill="#9CB8D2"/>` +
      `<rect y="59" width="220" height="8" fill="#E9A7A9"/>`;
  return (
    `<pattern id="${id}" patternUnits="userSpaceOnUse" width="220" height="220" patternTransform="rotate(${rr})">` +
    `<rect width="220" height="220" fill="${p.linje ? p.bg : "#FBF8F3"}"/>${stripes}</pattern>`
  );
}

const STAR = (() => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 10 : 4.2;
    const a = ((-90 + i * 36) * Math.PI) / 180;
    pts.push(`${fmt(r * Math.cos(a))},${fmt(r * Math.sin(a))}`);
  }
  return "M" + pts.join(" L") + "Z";
})();

const opAttr = (op: number) => (op >= 1 ? "" : ` opacity="${op.toFixed(2)}"`);

function opsSvg(ops: DrawOp[], ids: Partial<Record<PatternSlot, string>>): string {
  return ops
    .map((op) => {
      if (op.k === "group") {
        const inner = opsSvg(op.ops, ids);
        return op.rotate ? `<g transform="rotate(${fmt(op.rotate.deg)} ${fmt(op.rotate.cx)} ${fmt(op.rotate.cy)})">${inner}</g>` : inner;
      }
      if (op.k === "shape") {
        const paths = op.paths.map((d) => `<path d="${d}"/>`).join("");
        const fill = typeof op.fill === "string" ? op.fill : `url(#${ids[op.fill.pattern] ?? ids.g})`;
        const outline = op.outline
          ? `<g fill="${op.outline}" stroke="${op.outline}" stroke-width="${fmt(op.outlineW)}" stroke-linejoin="round">${paths}</g>`
          : "";
        return `${outline}<g fill="${fill}">${paths}</g>`;
      }
      if (op.k === "stroke") {
        return (
          `<path d="${op.d}" fill="none" stroke="${op.color}" stroke-width="${fmt(op.w)}" stroke-linecap="round" ` +
          `stroke-linejoin="round"${opAttr(op.op)}/>`
        );
      }
      return `<path d="${op.d}" fill="${op.color}"${opAttr(op.op)}/>`;
    })
    .join("");
}

/** Figuren som SVG-grupp (normaliserad) plus mönsterdefinitioner med unika id:n. */
export function figureSvg(fig: FigureDrawing, uid: string): { defs: string; group: string } {
  const ids: Partial<Record<PatternSlot, string>> = {};
  let defs = "";
  for (const slot of ["g", "g2", "g3"] as const) {
    const spec = fig.patterns[slot];
    if (!spec) continue;
    ids[slot] = `${uid}-${slot}`;
    defs += patternSvg(ids[slot]!, spec);
  }
  const tr = `${fig.mirror ? "scale(-1 1) " : ""}scale(${fig.s.toFixed(5)}) translate(0 ${fmt(-fig.top)})`;
  return { defs, group: `<g transform="${tr}">${opsSvg(fig.ops, ids)}</g>` };
}

// ---------------------------------------------------------------- canvas

type Ctx = CanvasRenderingContext2D;

function patternTile(p: PatternSpec, pxPerUnit: number): { canvas: HTMLCanvasElement; size: number; scale: number } | null {
  const size = p.kind === "rand" ? 40 : p.kind === "prick" ? 44 : p.kind === "stjarna" ? 64 : 220;
  // Rutans upplösning följer tryckets så att mönstret blir skarpt (max 1024 px).
  const scale = Math.max(0.5, Math.min(pxPerUnit, 1024 / size));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(size * scale));
  canvas.height = canvas.width;
  const c = canvas.getContext("2d");
  if (!c) return null;
  const k = canvas.width / size;
  c.scale(k, k);
  if (p.kind === "rand") {
    c.fillStyle = p.base;
    c.fillRect(0, 0, 40, 40);
    c.fillStyle = p.motif;
    c.fillRect(0, 24, 40, 11);
  } else if (p.kind === "prick") {
    c.fillStyle = p.base;
    c.fillRect(0, 0, 44, 44);
    c.fillStyle = p.motif;
    for (const [x, y] of [[11, 11], [33, 33]] as const) {
      c.beginPath();
      c.arc(x, y, 6, 0, Math.PI * 2);
      c.fill();
    }
  } else if (p.kind === "stjarna") {
    c.fillStyle = p.base;
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = p.motif;
    const star = new Path2D(STAR);
    c.save();
    c.translate(16, 16);
    c.fill(star);
    c.restore();
    c.save();
    c.translate(48, 48);
    c.rotate((18 * Math.PI) / 180);
    c.fill(star);
    c.restore();
  } else {
    c.fillStyle = p.linje ? p.bg : "#FBF8F3";
    c.fillRect(0, 0, 220, 220);
    if (p.linje) {
      c.fillStyle = INK;
      for (const y of [27, 40, 49, 62]) c.fillRect(0, y, 220, 2.6);
    } else {
      c.fillStyle = "#E9A7A9";
      c.fillRect(0, 24, 220, 8);
      c.fillRect(0, 59, 220, 8);
      c.fillStyle = "#9CB8D2";
      c.fillRect(0, 38, 220, 15);
    }
  }
  return { canvas, size, scale: k };
}

function canvasPaint(ctx: Ctx, fig: FigureDrawing, slot: PatternSlot, pxPerUnit: number, cache: Map<PatternSlot, CanvasPattern | string>): CanvasPattern | string {
  const hit = cache.get(slot);
  if (hit) return hit;
  const spec = fig.patterns[slot] ?? fig.patterns.g;
  let paint: CanvasPattern | string = spec?.base ?? "#000000";
  if (spec) {
    const tile = patternTile(spec, pxPerUnit);
    const pat = tile ? ctx.createPattern(tile.canvas, "repeat") : null;
    if (tile && pat) {
      // Rutan ritades i pixlar: skala tillbaka till figurens enheter och vrid.
      const m = new DOMMatrix().rotate(spec.rot).scale(1 / tile.scale);
      pat.setTransform(m);
      paint = pat;
    }
  }
  cache.set(slot, paint);
  return paint;
}

function drawOpsCanvas(ctx: Ctx, ops: DrawOp[], fig: FigureDrawing, pxPerUnit: number, cache: Map<PatternSlot, CanvasPattern | string>): void {
  for (const op of ops) {
    if (op.k === "group") {
      ctx.save();
      if (op.rotate) {
        ctx.translate(op.rotate.cx, op.rotate.cy);
        ctx.rotate((op.rotate.deg * Math.PI) / 180);
        ctx.translate(-op.rotate.cx, -op.rotate.cy);
      }
      drawOpsCanvas(ctx, op.ops, fig, pxPerUnit, cache);
      ctx.restore();
      continue;
    }
    if (op.k === "shape") {
      const paths = op.paths.map((d) => new Path2D(d));
      if (op.outline) {
        ctx.fillStyle = op.outline;
        ctx.strokeStyle = op.outline;
        ctx.lineWidth = op.outlineW;
        ctx.lineJoin = "round";
        for (const p of paths) {
          ctx.fill(p);
          ctx.stroke(p);
        }
      }
      ctx.fillStyle = typeof op.fill === "string" ? op.fill : canvasPaint(ctx, fig, op.fill.pattern, pxPerUnit, cache);
      for (const p of paths) ctx.fill(p);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = op.op;
    if (op.k === "stroke") {
      ctx.strokeStyle = op.color;
      ctx.lineWidth = op.w;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke(new Path2D(op.d));
    } else {
      ctx.fillStyle = op.color;
      ctx.fill(new Path2D(op.d));
    }
    ctx.restore();
  }
}

/** Ritar en normaliserad figur i nuvarande koordinatsystem (hjässa 0, häl 1000).
 *  `pxPerUnit` = hur många enhetspixlar en figurenhet blir (för mönstrens skärpa). */
export function drawFigureCanvas(ctx: Ctx, fig: FigureDrawing, pxPerUnit: number): void {
  ctx.save();
  if (fig.mirror) ctx.scale(-1, 1);
  ctx.scale(fig.s, fig.s);
  ctx.translate(0, -fig.top);
  drawOpsCanvas(ctx, fig.ops, fig, pxPerUnit * fig.s, new Map());
  ctx.restore();
}
