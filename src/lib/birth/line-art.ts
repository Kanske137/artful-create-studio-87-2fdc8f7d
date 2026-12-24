// Födelsetavlans linjestilar: barnet på sidan i penna, skiss, en enda linje,
// tusch med lavyr (akvarell), linje på en akvarellfläck (flack) eller som
// siluett med ljusa linjer (form). Punkterna ligger i line-art-data.ts, dragen ritas av
// pen.ts och lavyren av watercolor.ts. Resultatet är samma slags färdiga
// ritoperationer som figure.ts ger, så editorn, stilbilderna och tryckfilen
// använder samma väg som för de tecknade figurerna, och 1:1 håller på samma sätt:
// hjässan på 0 och lägsta hälen på 1000.
import type { DrawOp, FigureDrawing, FigureOptions } from "./figure";
import { mix, qline, type Pt } from "./geometry";
import {
  BOW,
  DETAIL_AREAS,
  EAR,
  EYES,
  FACE_UNDER_CURLS,
  FACE_UNDER_HAT,
  HAIR_ART,
  HAT_BASE,
  HAT_BEAR,
  HAT_POM,
  MOUTH,
  ONE_CROWN,
  ONE_EAR,
  ONE_FACE,
  ONE_NAPE,
  PACIFIER,
  POSE_ART,
  SKULL,
  type LinePose,
  type PenStroke,
  type PoseArt,
} from "./line-art-data";
import { brush, curve, pencil, polyPath, seeded } from "./pen";
import { washPaint, washShape } from "./watercolor";

export const LINE_ART_STYLES = ["penna", "skiss", "enlinje", "akvarell", "flack", "form"] as const;
export type LineArtStyle = (typeof LINE_ART_STYLES)[number];
export const isLineArt = (style: string): style is LineArtStyle => (LINE_ART_STYLES as readonly string[]).includes(style);

/** Linjens färg, när kunden väljer en egen. */
export const LINE_INK = {
  svart: "#2B2724",
  brun: "#6E4B39",
  lera: "#AF5F40",
  salvia: "#5C7860",
  marin: "#2E4A6B",
  vit: "#F7F2E9",
} as const;
export type LineInkKey = keyof typeof LINE_INK;

/** Akvarellens pigment. Starkare än tygfärgerna, eftersom de läggs i tunna lager. */
export const WASH = {
  salvia: "#6E977A",
  dimbla: "#6F94B4",
  rosa: "#D07F74",
  senap: "#D59F3C",
  lera: "#BE6E48",
  marin: "#3A5A82",
  gra: "#85807B",
  s1: "#EDB79C",
  s2: "#E0A27C",
  s3: "#C98756",
  s4: "#A9683E",
  s5: "#83502F",
  s6: "#5E3B29",
} as const;
export type WashKey = keyof typeof WASH;

/** Färgerna kunden kan välja: bara hudtoner när barnet målas (ett grått barn
 *  ser livlöst ut), färger när fläcken ligger bakom linjen och för siluetten. */
export const WASH_CHOICES: Partial<Record<LineArtStyle, readonly WashKey[]>> = {
  akvarell: ["s1", "s2", "s3", "s4", "s5", "s6"],
  flack: ["salvia", "dimbla", "rosa", "senap", "lera", "marin", "gra"],
  form: ["salvia", "dimbla", "rosa", "senap", "lera", "marin", "gra"],
};

/** Kundens färg om den finns i stilen, annars stilens egen. */
export function washFor(style: LineArtStyle, chosen: WashKey | undefined, own: WashKey | undefined): WashKey {
  const choices = WASH_CHOICES[style] ?? [];
  if (chosen && choices.includes(chosen)) return chosen;
  return own && choices.includes(own) ? own : (choices[0] ?? "gra");
}

const BUNNY_WASH = "#B08F6C";
const BLUSH = "#D9705F";

/** Konturens bredd: 5,6 enheter är knappt 3 mm på ett barn som är 51 cm. */
const LINE = { penna: 5.6, flack: 5.2, akvarell: 4.5, enlinje: 4.7, form: 4.6 } as const;
/** Lavyren ligger lite förskjuten mot linjen, som i ett handmålat blad. */
const WASH_OFFSET: Pt = [9, 7];
const WASH_SEED: Record<LinePose, number> = { sover: 37, gosar: 11, inlindad: 23, stracker: 37 };
const STAIN_SEED: Record<LinePose, number> = { sover: 5, gosar: 15, inlindad: 25, stracker: 35 };

const luminance = (hex: string): number => {
  const c = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};
const contrast = (a: string, b: string): number => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** Linjens färg på bakgrunden. Väljer kunden en bakgrund där linjen inte syns
 *  (svart linje på svart papper) blir linjen ljus, och tvärtom. */
export function lineInk(wanted: string, bg: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(bg) || contrast(wanted, bg) >= 2.2) return wanted;
  return contrast(LINE_INK.vit, bg) > contrast(LINE_INK.svart, bg) ? LINE_INK.vit : LINE_INK.svart;
}

export const linePose = (o: FigureOptions): LinePose =>
  o.outfit === "lindad" ? "inlindad" : o.pose === "handihand" ? "stracker" : (o.pose ?? "sover");

type Placed = PenStroke & { p: readonly Pt[] };

function headTransform({ head }: PoseArt): (p: Pt) => Pt {
  const r = (head.rot * Math.PI) / 180;
  const [c, s] = [Math.cos(r) * head.k, Math.sin(r) * head.k];
  return ([x, y]) => [head.c[0] + x * c - y * s, head.c[1] + x * s + y * c];
}

/** Huvudets drag utom själva konturen, och vad som döljer den. */
function headDetails(o: FigureOptions): { cover: "hat" | "curls" | null; hair: readonly PenStroke[]; eyes: readonly PenStroke[]; detail: readonly PenStroke[] } {
  const hat = o.hat ?? null;
  const hair = o.hair ?? "dun";
  return {
    cover: hat ? "hat" : hair === "lockigt" ? "curls" : null,
    hair: hat ? [] : HAIR_ART[hair],
    eyes: EYES[o.eyes ?? "closed"],
    detail: [
      ...(hat ? [...HAT_BASE, ...(hat === "bear" ? HAT_BEAR : hat === "pom" ? HAT_POM : [])] : []),
      ...(o.pacifier ? PACIFIER : []),
      ...(o.bow && !hat ? BOW : []),
    ],
  };
}

/** Alla drag i en pose, i ritordning, med huvudet på plats. */
function strokesFor(o: FigureOptions, art: PoseArt, at: (p: Pt) => Pt): Placed[] {
  const { cover, hair, eyes, detail } = headDetails(o);
  const contour = cover === "hat" ? FACE_UNDER_HAT : cover === "curls" ? FACE_UNDER_CURLS : [SKULL];
  const head = [...contour, ...(o.pacifier ? [] : [MOUTH]), ...(cover === "hat" ? [] : EAR), ...eyes, ...hair, ...detail];
  return [...art.body, ...(art.bunny ?? []), ...head.map((s) => ({ ...s, p: s.p.map(at) }))];
}

/** Den obrutna linjen: kroppen och huvudet i ett drag. Med mössa eller lockar
 *  delas den vid hårfästet och nacken. */
function oneLine(o: FigureOptions, art: PoseArt, at: (p: Pt) => Pt): { lines: Pt[][]; extra: Placed[] } {
  const { cover, hair, eyes, detail } = headDetails(o);
  // Under en mössa syns inte örat.
  const face = [...(cover === "hat" ? [] : ONE_EAR), ...(cover ? ONE_FACE.slice(0, -1) : ONE_FACE)].map(at);
  const nape = (cover ? ONE_NAPE.slice(1) : ONE_NAPE).map(at);
  const crown = cover ? null : ONE_CROWN.map(at);
  const fromNeck = art.one.from === "neck";
  const first = fromNeck ? [...art.one.a, ...face] : [...art.one.a, ...[...nape].reverse()];
  const last = fromNeck ? [...nape, ...art.one.b] : [...[...face].reverse(), ...art.one.b];
  const middle = crown ? (fromNeck ? crown : [...crown].reverse()) : null;
  const small = [...eyes, ...hair, ...detail].map((s) => ({ ...s, p: s.p.map(at) }));
  // Kaninens kontur ingår i linjen; ögonen och nosen är små egna drag.
  const bunnyFace = (art.bunny ?? []).filter((s) => s.fill || s.p.length <= 3);
  return { lines: middle ? [[...first, ...middle, ...last]] : [first, last], extra: [...bunnyFace, ...small] };
}

// Lavyrens form beror bara på posen och tillbehören, inte på färgen. Den tar
// några tiotal millisekunder att räkna ut, så de senaste sparas.
const SHAPES_MAX = 24;
const shapes = new Map<string, string[]>();
function washOf(key: string, outline: () => readonly Pt[], seed: number, cell: number): string[] {
  const k = `${key}|${seed}|${cell}`;
  let shape = shapes.get(k);
  if (!shape) {
    shape = washShape(outline(), seed, cell);
    shapes.set(k, shape);
    if (shapes.size > SHAPES_MAX) shapes.delete(shapes.keys().next().value!);
  }
  return shape;
}

const shifted = (pts: readonly Pt[], [dx, dy]: Pt): Pt[] => pts.map(([x, y]) => [x + dx, y + dy]);

/** Akvarellfläcken bakom barnet: en ojämn, lutande oval. */
function stain({ c, rx, ry, rot }: PoseArt["stain"]): Pt[] {
  const r = (rot * Math.PI) / 180;
  return Array.from({ length: 26 }, (_, i): Pt => {
    const a = (i / 26) * 2 * Math.PI;
    const w = 1 + 0.07 * Math.sin(3 * a + 1) + 0.05 * Math.sin(2 * a + 2.2);
    const x = rx * w * Math.cos(a);
    const y = ry * w * Math.sin(a);
    return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)];
  });
}

/** Barnet som färdigstilade ritoperationer. `coarse` ger en enklare lavyr för
 *  små bilder i panelerna. Dragen räknas ut först när de ska ritas: passformen
 *  och centreringen behöver bara måtten. */
export function lineArtDrawing(o: FigureOptions, style: LineArtStyle, bg: string, coarse = false): FigureDrawing {
  const pose = linePose(o);
  const art = POSE_ART[pose];
  const at = headTransform(art);
  const one = style === "enlinje" ? oneLine(o, art, at) : null;
  const strokes = one ? one.extra : strokesFor(o, art, at);

  // Måtten räknas på linjens mitt: hjässan är skallens högsta punkt, även
  // under en mössa, och hälen kroppens lägsta.
  const crown = Math.min(...curve(SKULL.p.map(at), 4).map((p) => p[1]));
  const heel = Math.max(...art.body.flatMap((s) => curve(s.p, 4).map((p) => p[1])));
  const s = 1000 / (heel - crown);
  let minx = Infinity;
  let maxx = -Infinity;
  let highest = crown;
  for (const p of [...(one?.lines ?? []), ...strokes.map((d) => d.p)]) {
    for (const [x, y] of p) {
      if (x < minx) minx = x;
      if (x > maxx) maxx = x;
      if (y < highest) highest = y;
    }
  }
  const mirror = (o.dir ?? "left") === "right";
  const reach = pose === "stracker" ? art.reach : undefined;
  let ops: DrawOp[] | null = null;
  return {
    get ops() {
      return (ops ??= buildOps(o, style, bg, coarse, pose, art, at, strokes, one?.lines ?? []));
    },
    patterns: {},
    s,
    top: crown,
    mirror,
    minx: (mirror ? -maxx : minx) * s,
    maxx: (mirror ? -minx : maxx) * s,
    headroom: (crown - highest + 3) * s,
    reach: reach ? [(mirror ? -1 : 1) * reach[0] * s, (reach[1] - crown) * s] : null,
  };
}

function buildOps(
  o: FigureOptions,
  style: LineArtStyle,
  bg: string,
  coarse: boolean,
  pose: LinePose,
  art: PoseArt,
  at: (p: Pt) => Pt,
  strokes: readonly Placed[],
  lines: readonly (readonly Pt[])[],
): DrawOp[] {
  // Siluetten: formen i färg och linjerna i bakgrundens färg.
  const body = style === "form" ? (o.wash && WASH_CHOICES.form!.includes(o.wash) ? WASH[o.wash] : (o.solid ?? WASH.gra)) : null;
  const ink = body ? bg : lineInk(o.ink ? LINE_INK[o.ink] : (o.solid ?? LINE_INK.svart), bg);
  const cell = coarse ? 11 : 5;
  const step = coarse ? 5 : 2.2;
  const ops: DrawOp[] = [];
  const fill = (d: string, color: string, op = 1) => ops.push({ k: "fill", d, color, op });
  const cover = (pts: readonly Pt[], color = bg) => fill(polyPath(curve(pts, coarse ? 8 : 4, true)), color);

  // Barnet täcker det som ligger bakom: stjärnor, och syskonet intill.
  art.bunnyOutlines?.forEach((b) => cover(b));
  cover(art.outline);

  const areas = [
    ...(o.hat ? [...(o.hat === "bear" ? DETAIL_AREAS.bear : o.hat === "pom" ? DETAIL_AREAS.pom : []), ...DETAIL_AREAS.hat] : []),
    ...(o.pacifier ? DETAIL_AREAS.pacifier : []),
    ...(o.bow && !o.hat ? DETAIL_AREAS.bow : []),
  ].map((a) => a.map(at));

  const paint = (key: string, outline: () => readonly Pt[], seed: number, color: string, strength?: number) =>
    washPaint(washOf(key, outline, seed, cell), color, strength).forEach((l) => fill(l.d, l.color, l.op));
  if (style === "flack") {
    paint(`${pose}-flack`, () => stain(art.stain), STAIN_SEED[pose], WASH[washFor(style, o.wash, o.ownWash)], 0.075);
    areas.forEach((a) => cover(a));
  } else if (style === "akvarell") {
    const wash = washFor(style, o.wash, o.ownWash);
    art.bunnyOutlines?.forEach((b, i) => paint(`${pose}-kanin${i}`, () => shifted(b, [5, 4]), 71 + i, BUNNY_WASH, 0.075));
    paint(pose, () => shifted(art.outline, WASH_OFFSET), WASH_SEED[pose], WASH[wash]);
    // En lätt rodnad på kinden.
    const [cx, cy] = at([-58, 82]);
    for (let k = 0; k < 4; k++) {
      const R = 25 - k * 4.5;
      const ring = Array.from({ length: 12 }, (_, i): Pt => [cx + R * 1.15 * Math.cos((i * Math.PI) / 6), cy + R * 0.85 * Math.sin((i * Math.PI) / 6)]);
      fill(polyPath(curve(ring, 4, true)), BLUSH, 0.06);
    }
    if (art.blanket) {
      const blanket = art.blanket;
      cover(blanket);
      paint(`${pose}-filt`, () => shifted(blanket, WASH_OFFSET), WASH_SEED[pose], WASH[o.cloth as WashKey] ?? WASH.salvia);
    }
    const tone = WASH[(o.hat ? o.hatCol : o.pacifier ? o.pacifierCol : o.bowCol) as WashKey] ?? WASH.gra;
    areas.forEach((a, i) => {
      cover(a);
      paint(`${pose}-${o.hat ?? (o.pacifier ? "napp" : "rosett")}${i}`, () => shifted(a, [5, 4]), 91 + i, tone);
    });
  } else if (body) {
    // Formen i färg, och en smal kant i bakgrundens färg så att den blir ren
    // även där linjerna smalnar av längs konturen.
    const cut = (pts: readonly Pt[], color: string) => {
      const d = polyPath(curve(pts, coarse ? 8 : 4, true));
      fill(d, color);
      ops.push({ k: "stroke", d, color: bg, w: 3, op: 1 });
    };
    art.bunnyOutlines?.forEach((b) => cut(b, mix(body, bg, 0.35)));
    cut(art.outline, body);
    areas.forEach((a) => cut(a, body));
  } else {
    areas.forEach((a) => cover(a));
  }

  if (style === "skiss") {
    // Skuggningen först, sedan konturen. Huvudets skugga utgår under hår och mössa.
    const zones = o.hat || o.hair === "kalufs" || o.hair === "lockigt" ? art.hatch.slice(0, -1) : art.hatch;
    zones.forEach((z, zi) => {
      const r = seeded(900 + zi);
      const a = (z.ang * Math.PI) / 180;
      const dir: Pt = [Math.cos(a), Math.sin(a)];
      for (let i = 0; i < z.n; i++) {
        const t = (i + 0.5) / z.n;
        const L = z.w * (0.65 + 0.35 * Math.sin(Math.PI * t)) * (0.8 + r() * 0.4);
        const shift = (r() - 0.5) * 6;
        const bend = (r() - 0.5) * 5;
        const c: Pt = [z.a[0] + (z.b[0] - z.a[0]) * t, z.a[1] + (z.b[1] - z.a[1]) * t];
        const on = (u: number, v: number): Pt => [c[0] + dir[0] * u - dir[1] * v, c[1] + dir[1] * u + dir[0] * v];
        ops.push({ k: "stroke", d: qline(on(shift - L / 2, 0), on(shift, bend), on(shift + L / 2, 0)), color: ink, w: 1.5, op: z.op * (0.7 + r() * 0.5) });
      }
    });
    strokes.forEach((d, i) => {
      if (d.fill) {
        fill(polyPath(d.p), ink, 0.85);
        return;
      }
      const { core, loose } = pencil(d.p, (d.w ?? 1) > 0.7 && d.p.length > 5, i + 1, step);
      loose.forEach((l) => ops.push({ k: "stroke", d: l.d, color: ink, w: l.w, op: l.op }));
      fill(core, ink, 0.86);
    });
    return ops;
  }

  lines.forEach((p, i) => fill(brush(p, { w: LINE.enlinje, t0: 30, t1: 30, min: 0.6, seed: i + 3, wobble: 0.5, nib: 0.06, vary: 0.06, step }), ink));
  strokes.forEach((d, i) =>
    fill(d.fill ? polyPath(d.p) : brush(d.p, { w: LINE[style] * (d.w ?? 1), t0: d.t?.[0], t1: d.t?.[1], seed: i + 1, step }), ink),
  );
  return ops;
}
