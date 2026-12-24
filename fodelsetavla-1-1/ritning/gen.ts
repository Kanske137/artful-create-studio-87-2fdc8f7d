// Skriver line-art-data.ts till repot från ritningarna i den här mappen
import { readFileSync, writeFileSync } from "node:fs";
import * as P from "./poser";
import { FACE_ONLY, CURL_FACE, HAIRS, EYES, DETAILS } from "./huvud";
import { HEAD } from "./poser";
import { FACE, EAR, ONE } from "./enlinje";
import type { Pt } from "/home/claude/artful-create-studio-87-2fdc8f7d/src/lib/birth/geometry";
const K = JSON.parse(readFileSync("konturer.json", "utf8")) as Record<string, { hole: boolean; pts: Pt[] }[]>;
const n = (v: number) => String(Math.round(v * 10) / 10);
const pts = (p: Pt[]) => `[${p.map((q) => `[${n(q[0])}, ${n(q[1])}]`).join(", ")}]`;
const st = (s: P.S) => `{ p: ${pts(s.p)}${s.w ? `, w: ${s.w}` : ""}${s.t ? `, t: [${s.t.join(", ")}]` : ""}${s.fill ? ", fill: true" : ""} }`;
const list = (a: P.S[], ind = "  ") => `[\n${a.map((s) => `${ind}  ${st(s)},\n`).join("")}${ind}]`;
const BUNNY = new Set(["bhead", "bear1", "bear2", "bfoot", "beye1", "beye2", "bnose"]);
// kroppens del av den obrutna linjen (huvudet läggs in av line-art.ts)
const headLen = EAR.length + FACE.length;
const split = (name: string, first: number) => { const all = ONE[name]!((P as never)[name]); return { a: all.slice(0, first), b: all.slice(first + headLen) }; };
const find = (name: string) => { const all = ONE[name]!((P as never)[name]); for (let i = 0; i < all.length; i++) if (!Number.isInteger(all[i]![0]) || !Number.isInteger(all[i]![1])) return i; return -1; };
const hatch: Record<string, string> = {
  SOVER: `[
      { a: [152, 330], b: [118, 640], w: 46, ang: 28, n: 32, op: 0.42 },
      { a: [44, 462], b: [-66, 490], w: 38, ang: 62, n: 14, op: 0.42 },
      { a: [74, 688], b: [-36, 698], w: 34, ang: 60, n: 12, op: 0.4 },
      { a: [38, 764], b: [22, 900], w: 38, ang: 30, n: 15, op: 0.38 },
      { a: [96, 82], b: [82, 186], w: 38, ang: 28, n: 13, op: 0.36 },
    ]`,
  GOSAR: `[
      { a: [142, 326], b: [114, 640], w: 46, ang: 28, n: 32, op: 0.42 },
      { a: [48, 454], b: [-52, 486], w: 36, ang: 62, n: 13, op: 0.42 },
      { a: [74, 686], b: [-30, 692], w: 34, ang: 60, n: 12, op: 0.4 },
      { a: [52, 760], b: [44, 904], w: 38, ang: 30, n: 15, op: 0.38 },
      { a: [96, 82], b: [82, 186], w: 38, ang: 28, n: 13, op: 0.36 },
    ]`,
  INLINDAD: `[
      { a: [164, 350], b: [138, 640], w: 46, ang: 30, n: 30, op: 0.42 },
      { a: [126, 690], b: [44, 930], w: 50, ang: 30, n: 26, op: 0.4 },
      { a: [40, 540], b: [-120, 452], w: 34, ang: 70, n: 18, op: 0.36 },
      { a: [70, 742], b: [-120, 636], w: 32, ang: 70, n: 20, op: 0.34 },
      { a: [98, 82], b: [86, 180], w: 38, ang: 28, n: 13, op: 0.36 },
    ]`,
  STRACKER: `[
      { a: [152, 330], b: [118, 640], w: 46, ang: 28, n: 32, op: 0.42 },
      { a: [10, 404], b: [-66, 420], w: 34, ang: 62, n: 11, op: 0.4 },
      { a: [74, 688], b: [-36, 698], w: 34, ang: 60, n: 12, op: 0.4 },
      { a: [38, 764], b: [22, 900], w: 38, ang: 30, n: 15, op: 0.38 },
      { a: [98, 82], b: [86, 186], w: 38, ang: 28, n: 13, op: 0.36 },
    ]`,
};
const stain: Record<string, string> = {
  SOVER: "{ c: [14, 520], rx: 205, ry: 420, rot: 8 }",
  GOSAR: "{ c: [2, 520], rx: 205, ry: 420, rot: 8 }",
  INLINDAD: "{ c: [14, 530], rx: 212, ry: 415, rot: 7 }",
  STRACKER: "{ c: [14, 520], rx: 205, ry: 420, rot: 8 }",
};
let out = `// Födelsetavlans linjeteckningar: punkterna för poserna, huvudet, håret och
// tillbehören. Ritade för hand för Arthena (december 2026). Alla barn ligger på
// sidan och är vända åt vänster; line-art.ts speglar dem åt höger.
//
// Koordinater som i figure.ts: hjässan på y = 0, lägsta hälen på y = 1000.
// Huvudet har ett eget system med mitten i (0, 0) och flyttas, vrids och
// skalas av posens \`head\`. Varje drag är styrpunkter för en mjuk kurva.
import type { Pt } from "./geometry";

export interface PenStroke {
  p: readonly Pt[];
  /** Bredd i andelar av grundbredden (1 = kroppens kontur). */
  w?: number;
  /** Hur långt draget smalnar av i början och slutet (enheter). */
  t?: readonly [number, number];
  /** Fylld form (pupillen) i stället för ett drag. */
  fill?: boolean;
}

/** Skuggning i blyertsstilen: n parallella drag från a till b. */
export interface HatchZone {
  a: Pt;
  b: Pt;
  w: number;
  ang: number;
  n: number;
  op: number;
}

export interface PoseArt {
  head: { c: Pt; rot: number; k: number };
  body: readonly PenStroke[];
  /** Kaninen i Gosar. */
  bunny?: readonly PenStroke[];
  /** Kroppens och huvudets ytterkontur (sluten), för akvarellen och för att
   *  dölja det som ligger bakom barnet. */
  outline: readonly Pt[];
  bunnyOutlines?: readonly (readonly Pt[])[];
  /** Filten i Inlindad: målas i filtens färg, huvudet i hudtonen. */
  blanket?: readonly Pt[];
  /** Kroppens del av den obrutna linjen, före och efter huvudet. */
  one: { a: readonly Pt[]; b: readonly Pt[]; from: "neck" | "back" };
  hatch: readonly HatchZone[];
  /** Akvarellfläcken bakom barnet: mitt, halvaxlar och lutning. */
  stain: { c: Pt; rx: number; ry: number; rot: number };
  /** Den utsträckta handens mitt (Hand i hand). */
  reach?: Pt;
}

// ---------------------------------------------------------------- huvudet

/** Hela huvudet i ett drag: nacke, hjässa, panna, näsa, mun, haka. */
export const SKULL: PenStroke = ${st(HEAD.find((s) => s.id === "skull")!)};
export const MOUTH: PenStroke = ${st(HEAD.find((s) => s.id === "mouth")!)};
export const EAR: readonly PenStroke[] = ${list(HEAD.filter((s) => s.id.startsWith("ear")), "")};
/** Under en mössa: bara ansiktet och nacken. */
export const FACE_UNDER_HAT: readonly PenStroke[] = ${list(FACE_ONLY, "")};
/** Under lockigt hår: ansiktet från hårfästet, och nacken. */
export const FACE_UNDER_CURLS: readonly PenStroke[] = ${list(CURL_FACE, "")};

export const EYES = {
  closed: ${list(EYES.closed!)},
  open: ${list(EYES.open!)},
} as const satisfies Record<string, readonly PenStroke[]>;

export const HAIR_ART = {
${Object.entries(HAIRS).map(([k, v]) => `  ${k}: ${v.length ? list(v) : "[]"},`).join("\n")}
} as const satisfies Record<string, readonly PenStroke[]>;

/** Mössans valk och kulle, gemensamt för pompom- och björnmössan. */
export const HAT_BASE: readonly PenStroke[] = ${list(DETAILS.mossa!.add.filter((s) => !s.id.startsWith("pom")), "")};
export const HAT_POM: readonly PenStroke[] = ${list(DETAILS.mossa!.add.filter((s) => s.id.startsWith("pom")), "")};
export const HAT_BEAR: readonly PenStroke[] = ${list(DETAILS.bjornmossa!.add.filter((s) => s.id.startsWith("be")), "")};
export const PACIFIER: readonly PenStroke[] = ${list(DETAILS.napp!.add, "")};
export const BOW: readonly PenStroke[] = ${list(DETAILS.rosett!.add, "")};

/** Ytorna som målas i detaljens färg i akvarellen (slutna). */
export const DETAIL_AREAS: Record<"hat" | "pom" | "bear" | "pacifier" | "bow", readonly (readonly Pt[])[]> = {
  hat: [[[-117, -16], [-124, -36], [-117, -54], [-108, -92], [-78, -124], [-30, -143], [24, -145], [76, -130], [112, -98], [130, -50], [133, -8], [127, 40], [110, 62], [72, 56], [22, 34], [-34, 8], [-84, -10]]],
  pom: [[[8, -146], [-6, -156], [-6, -170], [6, -178], [12, -190], [28, -192], [44, -186], [54, -174], [52, -154], [40, -144]]],
  bear: [
    [[-62, -132], [-74, -156], [-60, -180], [-34, -180], [-20, -160], [-24, -144]],
    [[62, -136], [66, -160], [88, -172], [108, -158], [110, -134], [98, -112]],
  ],
  pacifier: [[[-114, 70], [-125, 78], [-128, 92], [-125, 106], [-113, 112], [-108, 92]]],
  bow: [
    [[-36, -42], [-52, -66], [-78, -74], [-88, -58], [-80, -38], [-58, -32]],
    [[-26, -42], [-14, -68], [10, -80], [24, -66], [18, -46], [-2, -36]],
  ],
};

/** Den obrutna linjens väg genom huvudet: örat, käken, ansiktet, hjässan, nacken. */
export const ONE_EAR: readonly Pt[] = ${pts(EAR)};
export const ONE_FACE: readonly Pt[] = ${pts(FACE.slice(0, FACE.findIndex((q) => q[0] === -115 && q[1] === -28) + 1))};
export const ONE_CROWN: readonly Pt[] = ${pts(FACE.slice(FACE.findIndex((q) => q[0] === -115 && q[1] === -28) + 1, FACE.findIndex((q) => q[0] === 121 && q[1] === 18)))};
export const ONE_NAPE: readonly Pt[] = ${pts(FACE.slice(FACE.findIndex((q) => q[0] === 121 && q[1] === 18)))};

// ---------------------------------------------------------------- poserna

`;
for (const [key, name, doc] of [["sover", "SOVER", "Hopkrupen på sidan, handen vid munnen och fötterna i kors"], ["gosar", "GOSAR", "På sidan med en mjuk kanin i famnen"], ["inlindad", "INLINDAD", "Inlindad i en filt"], ["stracker", "STRACKER", "På sidan med armen utsträckt framåt (även Hand i hand)"]] as const) {
  const pose = (P as never)[name] as P.PoseArt;
  const body = pose.strokes.filter((s) => !BUNNY.has(s.id)), bunny = pose.strokes.filter((s) => BUNNY.has(s.id));
  const f = find(name); const { a, b } = split(name, f);
  if (a.concat(b).some((q) => !Number.isInteger(q[0]))) throw new Error("huvudet blandat i kroppen: " + name);
  out += `/** ${doc}. */\nconst ${name}: PoseArt = {\n  head: { c: [${pose.head.c.join(", ")}], rot: ${pose.head.rot}, k: ${pose.head.k} },\n  body: ${list(body)},\n`;
  if (bunny.length) out += `  bunny: ${list(bunny)},\n  bunnyOutlines: [\n${P.POLY[name + "_KANIN"]!.map((q) => `    ${pts(q)},\n`).join("")}  ],\n`;
  if (name === "INLINDAD") out += `  blanket: ${pts([[106, 208], [152, 258], [182, 340], [192, 446], [184, 566], [160, 690], [128, 800], [94, 892], [60, 960], [22, 996], [-16, 998], [-54, 966], [-90, 896], [-124, 802], [-154, 690], [-174, 574], [-178, 462], [-166, 370], [-138, 308], [-108, 286], [-72, 314], [-12, 322], [48, 298], [92, 248]])},\n`;
  out += `  outline: ${pts(K[name]!.find((k) => !k.hole)!.pts)},\n  one: {\n    from: "${name === "STRACKER" ? "back" : "neck"}",\n    a: ${pts(a)},\n    b: ${pts(b)},\n  },\n  hatch: ${hatch[name]!.replace(/\n    /g, "\n  ")},\n  stain: ${stain[name]},\n${name === "STRACKER" ? "  reach: [-250, 289],\n" : ""}};\n\n`;
}
out += `export type LinePose = "sover" | "gosar" | "inlindad" | "stracker";\nexport const POSE_ART: Record<LinePose, PoseArt> = { sover: SOVER, gosar: GOSAR, inlindad: INLINDAD, stracker: STRACKER };\n`;
writeFileSync("/home/claude/artful-create-studio-87-2fdc8f7d/src/lib/birth/line-art-data.ts", out);
console.log((out.length / 1024).toFixed(1), "kB");
