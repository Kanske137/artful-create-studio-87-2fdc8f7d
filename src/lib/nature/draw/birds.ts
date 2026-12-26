// Fåglarna i Fågelplansch, Faktaplansch och guiderna: akvarell och tusch, ritade
// i kod. Fågeln sitter på en kvist i profil med näbben åt vänster. Varje art har
// en egen kontur, hållning, vinge, stjärt och näbb; färgfälten läggs bakifrån och
// fram med fjäderkant (plumage.ts). Former och färger är kontrollerade mot foton
// av varje art; teckningarna är våra egna.
//
// Koordinater: 1 = kroppens längd utan stjärt, fötterna i origo, x åt vänster är
// framåt (näbben), y nedåt är plus. Huvudets teckning anges i huvudets egna mått:
// H(u, v) med origo mitt i huvudet, u = -1 vid näbben och +1 i nacken, v = -1 på
// hjässan och +1 vid strupen.
import { mix, rgba, rng, shade, tint } from "@/lib/kids/colors";
import { V, type P, type Style } from "./flowers";
import { Pen, add, curve, darkness, inside, lerp, mixP, mul, perp, quill, scatter, sub, unit, type FieldOpts, type Pt } from "./plumage";

const INK_DARK = "#15161A";

interface Beak {
  /** Längd och höjd vid basen. */
  len: number;
  h: number;
  color: string;
  /** Undernäbbens färg (annars lite ljusare än ovannäbben). */
  lower?: string;
  /** Näbbryggens båge (0 = rak) och hur mycket spetsen pekar nedåt. */
  arch?: number;
  droop?: number;
}

interface Tail {
  /** Stjärtens fäste och spets. */
  a: Pt;
  b: Pt;
  w: number;
  color: string;
  /** Yttre pennornas kant (vit hos bofink, talgoxe …). */
  edge?: string;
  /** Klyfta i spetsen, andel av längden. */
  notch?: number;
  tip?: string;
  tipLen?: number;
  gloss?: string;
  bars?: string;
}

interface Wing {
  /** Vingknogen och vingspetsen. */
  a: Pt;
  b: Pt;
  w: number;
  lesser: string;
  median?: string;
  greater: string;
  tertial: string;
  secondary: string;
  primary: string;
  /** Ljus kant på fjädrarna. */
  coverEdge?: string;
  tertialEdge?: string;
  secondaryEdge?: string;
  primaryEdge?: string;
  /** Vingband: spetsarna på mellersta och stora täckarna. */
  bar1?: string;
  bar2?: string;
  bar1Len?: number;
  bar2Len?: number;
  /** Mörk kärna i täckare och tertialer (sparvar). */
  core?: string;
  bars?: string;
}

interface Kit {
  pen: Pen;
  H: (u: number, v: number) => P;
  HP: (pts: Pt[]) => P[];
  B: (pts: Pt[]) => P[];
  f: (poly: P[], color: string, seed: number, o?: FieldOpts) => void;
  /** Mörka fjäderspolar längs kroppen (sparvarnas rygg, gulsparvens bröst). */
  streaks: (poly: P[], color: string, seed: number, o: { n: number; len: number; w: number; alpha?: number }) => void;
  /** Ljusa fjäderspetsar (starens prickar). */
  spots: (poly: P[], color: string, seed: number, o: { n: number; len: number; w: number; alpha?: number }) => void;
  top: P[];
  bottom: P[];
}

interface Bird {
  name: string;
  latin: string;
  head: { c: Pt; r: number; tilt?: number };
  /** Konturen från näbbens överkant till stjärtens överkant. */
  top: Pt[];
  /** Konturen från näbbens underkant till stjärtens underkant. */
  bottom: Pt[];
  /** Grundfärgen (buken). */
  base: string;
  /** Skuggans färg på buken. */
  shadow?: string;
  tail: Tail;
  wing: Wing;
  beak: Beak;
  eye?: { at?: Pt; r?: number; ring?: string; ringW?: number; iris?: string };
  legs: { color: string; near: [Pt, Pt]; far: [Pt, Pt]; w?: number; thigh?: string };
  /** Huvudets grundfärg, under teckningen. */
  headBase: string;
  /** Kroppens färgfält (före vingen) och huvudets teckning (efter vingen). */
  paint: (k: Kit) => void;
  face: (k: Kit) => void;
  /** Bröstfjädrarna framför vingen (annars grundfärgen). */
  flank?: string;
  /** Ryggfjädrarna som ligger över vingen. */
  scapular?: string;
  scapularAlpha?: number;
  afterWing?: (k: Kit, W: (s: number, t: number) => P) => void;
}

const pts = (xs: Pt[]): P[] => xs.map(([x, y]) => V(x, y));

// ------------------------------------------------------------ arterna

const TIT_TOP: Pt[] = [[-0.525, -0.822], [-0.5, -0.885], [-0.43, -0.962], [-0.325, -0.995], [-0.215, -0.965], [-0.125, -0.885], [0.0, -0.795], [0.15, -0.69], [0.29, -0.572], [0.4, -0.472]];
const TIT_BOTTOM: Pt[] = [[-0.522, -0.775], [-0.512, -0.71], [-0.507, -0.62], [-0.488, -0.5], [-0.415, -0.365], [-0.285, -0.272], [-0.11, -0.238], [0.07, -0.262], [0.23, -0.325], [0.37, -0.392]];

const FINCH_TOP: Pt[] = [[-0.478, -0.83], [-0.46, -0.89], [-0.398, -0.962], [-0.302, -0.992], [-0.203, -0.965], [-0.122, -0.888], [-0.01, -0.785], [0.12, -0.665], [0.243, -0.54], [0.345, -0.428]];
const FINCH_BOTTOM: Pt[] = [[-0.473, -0.778], [-0.462, -0.712], [-0.474, -0.618], [-0.482, -0.49], [-0.42, -0.355], [-0.292, -0.262], [-0.112, -0.226], [0.065, -0.246], [0.205, -0.3], [0.325, -0.36]];

const shift = (xs: Pt[], kx: number, ky: number, dx = 0, dy = 0): Pt[] => xs.map(([x, y]) => [x * kx + dx, y * ky + dy] as Pt);

/** Ryggen och övergumpen på en vanlig tätting (bakom vingen). */
const MANTLE: Pt[] = [[-0.2, -0.93], [-0.05, -0.86], [0.12, -0.74], [0.26, -0.62], [0.2, -0.52], [0.02, -0.56], [-0.18, -0.64], [-0.26, -0.76]];
const RUMP: Pt[] = [[0.18, -0.68], [0.32, -0.56], [0.44, -0.46], [0.42, -0.39], [0.26, -0.46], [0.12, -0.57]];
const VENT: Pt[] = [[0.03, -0.32], [0.2, -0.4], [0.42, -0.5], [0.44, -0.36], [0.26, -0.27], [0.1, -0.21]];

/** Svart hätta ned till ögat (talgoxe och svartmes). */
const TIT_CAP: Pt[] = [[-1.06, 0.06], [-1.0, -0.45], [-0.62, -0.92], [-0.05, -1.12], [0.52, -1.0], [1.0, -0.62], [1.22, -0.1], [0.98, 0.06], [0.72, -0.1], [0.38, -0.24], [0.02, -0.22], [-0.34, -0.04], [-0.7, 0.1]];

const LEGS: { near: [Pt, Pt]; far: [Pt, Pt] } = { near: [[0.03, -0.262], [-0.028, 0.006]], far: [[0.105, -0.262], [0.07, 0.006]] };

export const BIRDS: Record<string, Bird> = {
  talgoxe: {
    name: "Talgoxe", latin: "Parus major",
    head: { c: [-0.325, -0.795], r: 0.2 },
    top: TIT_TOP, bottom: TIT_BOTTOM,
    base: "#EFCB48", shadow: "#9A8A4A", headBase: "#17181C", flank: "#EFCB48", scapular: "#8D9A4E",
    tail: { a: [0.33, -0.45], b: [0.86, -0.255], w: 0.112, color: "#5D7187", edge: "#F2F1EC", notch: 0.05 },
    wing: { a: [-0.255, -0.555], b: [0.52, -0.405], w: 0.275, lesser: "#5F7C98", greater: "#4C6379", tertial: "#5A6A72", secondary: "#52667A", primary: "#414D5A", secondaryEdge: "#A9C0D0", primaryEdge: "#B9C9D4", tertialEdge: "#D5DBC4", coverEdge: "#8FAABF", bar2: "#F7F5EE", bar2Len: 0.27 },
    beak: { len: 0.105, h: 0.058, color: "#2B2D31" },
    eye: { ring: "#4C525C" },
    legs: { ...LEGS, color: "#6C7A88", thigh: "#E8D27C" },
    paint: ({ B, f }) => {
      f(B(VENT), "#EDEBDD", 1, { len: 0.07 });
      f(B(RUMP), "#7F93A2", 3, { len: 0.06 });
      f(B(MANTLE), "#8D9A4E", 2, { len: 0.06 });
      // Det svarta bandet längs buken.
      f(B([[-0.5, -0.66], [-0.41, -0.56], [-0.385, -0.45], [-0.32, -0.355], [-0.2, -0.29], [-0.06, -0.262], [0.0, -0.25], [-0.04, -0.2], [-0.24, -0.23], [-0.42, -0.34], [-0.54, -0.5]]), "#17181C", 4, { len: 0.045, texture: 0.3 });
    },
    face: ({ HP, f }) => {
      f(HP([[-1.1, 0.2], [-0.6, 0.22], [-0.2, 0.6], [0.2, 0.74], [0.6, 0.55], [0.86, 0.1], [1.22, -0.1], [1.2, 0.35], [0.9, 0.8], [0.42, 1.05], [0.02, 1.25], [-0.3, 1.72], [-0.86, 1.72], [-1.12, 1.0]]), "#17181C", 10, { len: 0.045, texture: 0.35 });
      f(HP([[-0.72, 0.16], [-0.32, 0.0], [0.05, -0.16], [0.42, -0.2], [0.76, -0.04], [0.74, 0.3], [0.5, 0.58], [0.16, 0.7], [-0.16, 0.58], [-0.48, 0.32]]), "#FAF9F5", 11, { len: 0.032, texture: 0.12 });
      f(HP(TIT_CAP), "#1B2130", 12, { len: 0.04, texture: 0.5 });
    },
  },
  blames: {
    name: "Blåmes", latin: "Cyanistes caeruleus",
    head: { c: [-0.315, -0.79], r: 0.2 },
    top: shift(TIT_TOP, 0.98, 0.99, 0.005), bottom: shift(TIT_BOTTOM, 0.97, 0.985, 0, -0.003),
    base: "#EFD257", shadow: "#94924C", headBase: "#FAF9F5", flank: "#EFD257", scapular: "#9BA863",
    tail: { a: [0.32, -0.445], b: [0.79, -0.285], w: 0.102, color: "#4F79B8", edge: "#DCE6F0", notch: 0.05 },
    wing: { a: [-0.24, -0.55], b: [0.49, -0.405], w: 0.27, lesser: "#4C7DC0", greater: "#3F69A8", tertial: "#4F77A6", secondary: "#4774B4", primary: "#3E5C86", secondaryEdge: "#8FB4DC", primaryEdge: "#AFC7DE", tertialEdge: "#DCE6E8", coverEdge: "#7FA6D6", bar2: "#F7F6F0", bar2Len: 0.26 },
    beak: { len: 0.082, h: 0.055, color: "#33353B" },
    legs: { ...LEGS, color: "#64788F", thigh: "#EADB92" },
    paint: ({ B, f }) => {
      f(B(shift(VENT, 0.97, 0.99)), "#EEEBD9", 1, { len: 0.07 });
      f(B(shift(RUMP, 0.97, 0.99)), "#8FA98C", 3, { len: 0.06 });
      f(B(MANTLE), "#9BA863", 2, { len: 0.06 });
    },
    face: ({ HP, f }) => {
      f(HP([[0.92, -0.5], [1.22, -0.3], [1.3, 0.1], [1.12, 0.52], [0.72, 0.9], [0.24, 1.06], [-0.3, 0.98], [-0.44, 0.84], [-0.1, 0.84], [0.3, 0.82], [0.66, 0.6], [0.9, 0.24], [0.94, -0.12]]), "#26365C", 11, { len: 0.04 });
      f(HP([[-1.05, 0.22], [-0.74, 0.26], [-0.6, 0.5], [-0.46, 0.92], [-0.62, 1.2], [-0.94, 0.92], [-1.06, 0.5]]), "#222F4E", 12, { len: 0.03 });
      f(HP([[-1.0, 0.04], [-0.6, -0.1], [-0.3, -0.2], [0.3, -0.24], [0.8, -0.16], [1.12, 0.0], [1.0, 0.2], [0.6, 0.02], [0.1, -0.02], [-0.3, 0.02], [-0.66, 0.1], [-0.98, 0.18]]), "#26365C", 14, { len: 0.03 });
      f(HP([[-0.72, -0.72], [-0.5, -0.96], [0.0, -1.12], [0.5, -1.02], [0.84, -0.74], [0.5, -0.7], [0.0, -0.76], [-0.42, -0.68]]), "#3F78CC", 15, { len: 0.045, texture: 0.7 });
    },
  },
  domherre: {
    name: "Domherre", latin: "Pyrrhula pyrrhula",
    head: { c: [-0.3, -0.8], r: 0.21 },
    top: [[-0.497, -0.845], [-0.482, -0.905], [-0.418, -0.978], [-0.313, -1.01], [-0.2, -0.985], [-0.1, -0.912], [0.012, -0.812], [0.14, -0.692], [0.262, -0.565], [0.362, -0.45]],
    bottom: [[-0.492, -0.772], [-0.49, -0.7], [-0.505, -0.61], [-0.508, -0.48], [-0.45, -0.345], [-0.32, -0.25], [-0.14, -0.215], [0.05, -0.238], [0.2, -0.298], [0.332, -0.37]],
    base: "#E4694F", shadow: "#97392E", headBase: "#E4694F", flank: "#E4694F", scapular: "#8792A0",
    tail: { a: [0.3, -0.43], b: [0.79, -0.18], w: 0.118, color: "#1F2531", notch: 0.08 },
    wing: { a: [-0.235, -0.57], b: [0.49, -0.335], w: 0.275, lesser: "#75808F", median: "#6C7888", greater: "#262D3B", tertial: "#212838", secondary: "#232C40", primary: "#20262F", secondaryEdge: "#46557A", primaryEdge: "#5E6B80", tertialEdge: "#3D4A68", coverEdge: "#5C6A82", bar2: "#D7DADC", bar2Len: 0.46 },
    beak: { len: 0.078, h: 0.092, color: "#2A2B30", lower: "#3C3E45", arch: 0.5, droop: 0.014 },
    eye: { ring: "#4A4C54" },
    legs: { near: [[0.03, -0.24], [-0.028, 0.006]], far: [[0.105, -0.24], [0.07, 0.006]], color: "#6E4C44", thigh: "#F0D9CF" },
    paint: ({ B, f }) => {
      f(B([[0.0, -0.3], [0.16, -0.38], [0.38, -0.5], [0.42, -0.34], [0.24, -0.25], [0.06, -0.19]]), "#F6F4EF", 1, { len: 0.075 });
      f(B(RUMP), "#F1F0EC", 3, { len: 0.06 });
      f(B(shift(MANTLE, 1, 1.01, 0.01)), "#8792A0", 2, { len: 0.06 });
    },
    face: ({ HP, f }) => {
      f(HP([[-1.1, 0.62], [-1.08, -0.35], [-0.66, -0.94], [-0.05, -1.16], [0.55, -1.02], [0.96, -0.66], [1.06, -0.34], [0.7, -0.16], [0.24, -0.1], [-0.12, -0.02], [-0.42, 0.12], [-0.56, 0.42], [-0.74, 0.66]]), "#1A1C22", 12, { len: 0.036, texture: 0.5 });
    },
  },
  rodhake: {
    name: "Rödhake", latin: "Erithacus rubecula",
    head: { c: [-0.31, -0.795], r: 0.2 },
    top: [[-0.505, -0.815], [-0.485, -0.88], [-0.42, -0.955], [-0.32, -0.99], [-0.21, -0.965], [-0.115, -0.89], [0.005, -0.79], [0.135, -0.675], [0.258, -0.552], [0.358, -0.448]],
    bottom: [[-0.5, -0.765], [-0.49, -0.7], [-0.5, -0.6], [-0.5, -0.47], [-0.43, -0.335], [-0.3, -0.245], [-0.12, -0.215], [0.06, -0.24], [0.21, -0.303], [0.335, -0.375]],
    base: "#F1ECDF", shadow: "#A39A80", headBase: "#8B7C5B", flank: "#E6DCC4", scapular: "#8B7C5B",
    tail: { a: [0.29, -0.43], b: [0.76, -0.235], w: 0.108, color: "#7C6748", notch: 0.04 },
    wing: { a: [-0.215, -0.56], b: [0.46, -0.35], w: 0.255, lesser: "#8C7A55", greater: "#7F6D4B", tertial: "#7B694A", secondary: "#7D6946", primary: "#6A5B44", secondaryEdge: "#A8946A", primaryEdge: "#A39270", tertialEdge: "#A08D66", coverEdge: "#A08E68", bar2: "#D9B97E", bar2Len: 0.1 },
    beak: { len: 0.095, h: 0.044, color: "#3A3530" },
    eye: { at: [-0.31, -0.16], r: 0.034, ring: "#8A5A38" },
    legs: { near: [[0.03, -0.24], [-0.028, 0.006]], far: [[0.105, -0.24], [0.07, 0.006]], color: "#7E5644", w: 0.0115, thigh: "#DDD2B8" },
    paint: ({ B, f }) => {
      f(B([[-0.16, -0.4], [0.02, -0.44], [0.2, -0.4], [0.3, -0.34], [0.14, -0.25], [-0.04, -0.23], [-0.18, -0.3]]), "#DECDA6", 1, { len: 0.075, soft: true, alpha: 0.75 });
      f(B(shift(RUMP, 0.97, 0.99)), "#84734F", 3, { len: 0.06 });
      f(B(shift(MANTLE, 0.99, 1)), "#8B7C5B", 2, { len: 0.06 });
    },
    face: ({ B, f }) => {
      f(B([[-0.42, -0.94], [-0.31, -0.905], [-0.235, -0.82], [-0.175, -0.7], [-0.125, -0.58], [-0.135, -0.46], [-0.2, -0.4], [-0.27, -0.42], [-0.22, -0.55], [-0.24, -0.68], [-0.29, -0.79], [-0.37, -0.87]]), "#A7AFB4", 10, { len: 0.045 });
      f(B([[-0.54, -0.83], [-0.475, -0.895], [-0.39, -0.9], [-0.315, -0.865], [-0.27, -0.795], [-0.225, -0.705], [-0.185, -0.6], [-0.185, -0.505], [-0.235, -0.425], [-0.335, -0.385], [-0.45, -0.405], [-0.54, -0.5], [-0.56, -0.68]]), "#DE7434", 11, { len: 0.045, texture: 0.6 });
    },
  },
  koltrast: {
    name: "Koltrast", latin: "Turdus merula",
    head: { c: [-0.37, -0.79], r: 0.165 },
    top: [[-0.535, -0.8], [-0.515, -0.865], [-0.458, -0.93], [-0.37, -0.957], [-0.28, -0.932], [-0.2, -0.86], [-0.07, -0.772], [0.09, -0.682], [0.25, -0.578], [0.39, -0.475]],
    bottom: [[-0.53, -0.755], [-0.51, -0.69], [-0.515, -0.6], [-0.505, -0.475], [-0.435, -0.35], [-0.3, -0.265], [-0.11, -0.23], [0.08, -0.255], [0.24, -0.325], [0.37, -0.392]],
    base: "#2A2828", shadow: "#0B0A0A", headBase: "#262424", flank: "#2A2828", scapular: "#2D2B2B",
    tail: { a: [0.33, -0.445], b: [1.0, -0.225], w: 0.125, color: "#232120", notch: 0.02 },
    wing: { a: [-0.27, -0.555], b: [0.5, -0.36], w: 0.275, lesser: "#302D2D", greater: "#2D2A29", tertial: "#2C2827", secondary: "#322D2A", primary: "#383230", secondaryEdge: "#544C46", primaryEdge: "#5C534B", tertialEdge: "#4A433F", coverEdge: "#4A4442" },
    beak: { len: 0.13, h: 0.052, color: "#EBA02A", lower: "#F0B045", droop: 0.014 },
    eye: { at: [-0.3, -0.12], r: 0.027, ring: "#F0A62C", ringW: 0.34 },
    legs: { near: [[0.02, -0.255], [-0.035, 0.006]], far: [[0.1, -0.255], [0.065, 0.006]], color: "#54423A", w: 0.0155 },
    paint: ({ B, f }) => {
      f(B(shift(MANTLE, 1.08, 0.97, -0.03, -0.01)), "#2D2B2B", 2, { len: 0.055, texture: 0.9 });
      f(B([[-0.5, -0.62], [-0.38, -0.56], [-0.24, -0.4], [-0.06, -0.31], [0.12, -0.3], [0.04, -0.23], [-0.2, -0.23], [-0.42, -0.34], [-0.52, -0.48]]), "#312E2E", 3, { len: 0.06, texture: 1, soft: true, alpha: 0.7 });
    },
    face: ({ HP, f }) => {
      f(HP([[-0.9, -0.5], [-0.4, -1.0], [0.2, -1.05], [0.8, -0.7], [0.9, 0.0], [0.4, 0.5], [-0.4, 0.5], [-0.9, 0.2]]), "#2D2B2B", 10, { len: 0.035, texture: 0.9, soft: true, alpha: 0.8 });
    },
  },
  bofink: {
    name: "Bofink", latin: "Fringilla coelebs",
    head: { c: [-0.302, -0.815], r: 0.178 },
    top: FINCH_TOP, bottom: FINCH_BOTTOM,
    base: "#D8937A", shadow: "#8A4E3C", headBase: "#CF8468", flank: "#D8937A", scapular: "#8C5C44",
    tail: { a: [0.29, -0.41], b: [0.82, -0.14], w: 0.116, color: "#383635", edge: "#F4F2EC", notch: 0.12 },
    wing: { a: [-0.225, -0.575], b: [0.48, -0.31], w: 0.262, lesser: "#6F879B", median: "#F7F5EF", greater: "#2B2928", tertial: "#302B28", secondary: "#2D2B2A", primary: "#2B2A2A", secondaryEdge: "#CFCB98", primaryEdge: "#CFCDB4", tertialEdge: "#C4A584", coverEdge: "#8E8A84", bar2: "#F5EFD6", bar2Len: 0.3 },
    beak: { len: 0.088, h: 0.062, color: "#7F8FA2", lower: "#A6B2C0", arch: 0.18 },
    legs: { ...LEGS, near: [[0.03, -0.252], [-0.028, 0.006]], far: [[0.105, -0.252], [0.07, 0.006]], color: "#8C6656", thigh: "#EBD6C8" },
    paint: ({ B, f }) => {
      f(B(shift(VENT, 0.95, 0.99, 0.01)), "#F3EEE6", 1, { len: 0.075 });
      f(B(shift(RUMP, 0.98, 1)), "#8F9C64", 3, { len: 0.06 });
      f(B(MANTLE), "#8C5C44", 2, { len: 0.06 });
    },
    face: ({ HP, f }) => {
      f(HP([[-0.98, -0.42], [-0.6, -0.98], [0.0, -1.18], [0.62, -1.02], [1.06, -0.55], [1.3, 0.05], [1.22, 0.62], [0.86, 0.86], [0.74, 0.44], [0.66, 0.02], [0.4, -0.32], [0.0, -0.5], [-0.4, -0.54], [-0.72, -0.44]]), "#7B93AC", 12, { len: 0.045, texture: 0.55 });
      f(HP([[-1.08, -0.02], [-1.02, -0.48], [-0.8, -0.7], [-0.62, -0.56], [-0.76, -0.26], [-0.92, -0.02]]), "#1D1E22", 13, { len: 0.02 });
    },
  },
  // ---------- fler fåglar vid fågelbordet
  grasparv: {
    name: "Gråsparv", latin: "Passer domesticus",
    head: { c: [-0.305, -0.8], r: 0.19 },
    top: [[-0.49, -0.828], [-0.472, -0.888], [-0.405, -0.962], [-0.305, -0.992], [-0.2, -0.966], [-0.113, -0.886], [0.0, -0.785], [0.13, -0.668], [0.25, -0.545], [0.35, -0.435]],
    bottom: [[-0.485, -0.762], [-0.476, -0.7], [-0.485, -0.61], [-0.49, -0.48], [-0.43, -0.345], [-0.3, -0.25], [-0.12, -0.215], [0.06, -0.24], [0.21, -0.3], [0.33, -0.365]],
    base: "#D6D0C3", shadow: "#8D8576", headBase: "#D9D6CE", flank: "#CFC7B6", scapular: "#A66E40",
    tail: { a: [0.29, -0.415], b: [0.79, -0.17], w: 0.112, color: "#5B4737", edge: "#A58C6E", notch: 0.09 },
    wing: { a: [-0.225, -0.56], b: [0.47, -0.325], w: 0.268, lesser: "#8E4B2B", median: "#3B2A20", greater: "#6B4A31", tertial: "#4B3627", secondary: "#5A4432", primary: "#4A3A2C", secondaryEdge: "#C09465", primaryEdge: "#B08E68", tertialEdge: "#CB9661", coverEdge: "#C08B57", bar1: "#F8F5ED", bar1Len: 0.6, core: "#2B1F17" },
    beak: { len: 0.088, h: 0.08, color: "#323133", arch: 0.24 },
    eye: { ring: "#5A5450" },
    legs: { near: [[0.03, -0.242], [-0.028, 0.006]], far: [[0.105, -0.242], [0.07, 0.006]], color: "#A7765F", thigh: "#D3CBBB" },
    paint: ({ B, f, streaks }) => {
      f(B(RUMP), "#9A8A72", 3, { len: 0.06 });
      f(B(MANTLE), "#A66E40", 2, { len: 0.06 });
      streaks(B(MANTLE), "#2B1D14", 4, { n: 26, len: 0.11, w: 0.012 });
    },
    afterWing: ({ streaks }, W) => streaks(curve([W(0.0, 0.75), W(0.08, 1.2), W(0.32, 1.32), W(0.5, 1.05), W(0.36, 0.86), W(0.16, 0.7)], true, 4), "#2B1D14", 63, { n: 13, len: 0.075, w: 0.0105 }),
    face: ({ HP, f }) => {
      f(HP([[-0.36, -0.36], [0.1, -0.5], [0.52, -0.9], [0.94, -0.72], [1.26, -0.2], [1.3, 0.4], [1.02, 0.7], [0.72, 0.42], [0.62, 0.02], [0.3, -0.18], [-0.1, -0.2]]), "#8A4627", 11, { len: 0.04, texture: 0.5 });
      f(HP([[-1.0, -0.42], [-0.66, -0.92], [-0.05, -1.14], [0.5, -1.04], [0.72, -0.86], [0.3, -0.62], [-0.2, -0.46], [-0.66, -0.36]]), "#85898F", 12, { len: 0.036, texture: 0.4 });
      f(HP([[-1.1, 0.24], [-0.72, 0.24], [-0.46, 0.44], [-0.36, 0.86], [-0.42, 1.32], [-0.74, 1.62], [-1.06, 1.3], [-1.12, 0.7]]), "#1C1A1A", 13, { len: 0.04 });
      f(HP([[-1.0, 0.1], [-0.76, -0.16], [-0.42, -0.3], [-0.14, -0.2], [-0.2, 0.0], [-0.5, 0.1], [-0.78, 0.26]]), "#1C1A1A", 14, { len: 0.02 });
      f(HP([[-0.1, -0.34], [0.08, -0.38], [0.14, -0.28], [-0.02, -0.24]]), "#F7F5F0", 15, { len: 0.018, texture: 0 });
    },
  },
  pilfink: {
    name: "Pilfink", latin: "Passer montanus",
    head: { c: [-0.3, -0.795], r: 0.188 },
    top: shift([[-0.49, -0.828], [-0.472, -0.888], [-0.405, -0.962], [-0.305, -0.992], [-0.2, -0.966], [-0.113, -0.886], [0.0, -0.785], [0.13, -0.668], [0.25, -0.545], [0.35, -0.435]], 0.985, 0.995),
    bottom: shift([[-0.485, -0.762], [-0.476, -0.7], [-0.485, -0.61], [-0.49, -0.48], [-0.43, -0.345], [-0.3, -0.25], [-0.12, -0.215], [0.06, -0.24], [0.21, -0.3], [0.33, -0.365]], 0.985, 0.995),
    base: "#E0D9CB", shadow: "#94897A", headBase: "#F8F6F0", flank: "#D8CDB8", scapular: "#A8733F",
    tail: { a: [0.285, -0.41], b: [0.76, -0.18], w: 0.108, color: "#5F4B39", edge: "#A58C6E", notch: 0.09 },
    wing: { a: [-0.22, -0.555], b: [0.46, -0.325], w: 0.262, lesser: "#8F4C2B", median: "#3B2A20", greater: "#6E4B30", tertial: "#4B3627", secondary: "#5C4532", primary: "#4A3A2C", secondaryEdge: "#C49A6A", primaryEdge: "#B5936C", tertialEdge: "#D0A06C", coverEdge: "#C08B57", bar1: "#F8F5ED", bar1Len: 0.34, bar2: "#F3EAD8", bar2Len: 0.13, core: "#2B1F17" },
    beak: { len: 0.078, h: 0.07, color: "#2B2A2C", arch: 0.2 },
    eye: { ring: "#5A4438" },
    legs: { near: [[0.03, -0.242], [-0.028, 0.006]], far: [[0.105, -0.242], [0.07, 0.006]], color: "#B98A74", thigh: "#DDD3C2" },
    paint: ({ B, f, streaks }) => {
      f(B(shift(RUMP, 0.97, 0.99)), "#A48C68", 3, { len: 0.06 });
      f(B(shift(MANTLE, 0.98, 0.99)), "#A8733F", 2, { len: 0.06 });
      streaks(B(shift(MANTLE, 0.98, 0.99)), "#2B1D14", 4, { n: 26, len: 0.11, w: 0.012 });
    },
    afterWing: ({ streaks }, W) => streaks(curve([W(0.0, 0.75), W(0.08, 1.2), W(0.32, 1.32), W(0.5, 1.05), W(0.36, 0.86), W(0.16, 0.7)], true, 4), "#2B1D14", 63, { n: 13, len: 0.075, w: 0.0105 }),
    face: ({ HP, f }) => {
      f(HP([[-1.06, -0.02], [-1.0, -0.46], [-0.62, -0.94], [-0.05, -1.14], [0.54, -1.02], [0.98, -0.62], [1.12, -0.16], [0.92, 0.06], [0.5, -0.1], [0.1, -0.16], [-0.3, -0.12], [-0.7, 0.02]]), "#8E4A2C", 12, { len: 0.036, texture: 0.5 });
      f(HP([[-1.02, 0.12], [-0.72, -0.06], [-0.42, -0.2], [-0.2, -0.12], [-0.34, 0.04], [-0.66, 0.16], [-0.82, 0.3]]), "#1C1A1A", 14, { len: 0.02 });
      f(HP([[-1.1, 0.26], [-0.76, 0.26], [-0.58, 0.44], [-0.56, 0.78], [-0.72, 1.06], [-1.02, 0.94], [-1.12, 0.6]]), "#1C1A1A", 13, { len: 0.03 });
      f(HP([[0.1, 0.12], [0.34, 0.06], [0.52, 0.22], [0.46, 0.44], [0.24, 0.52], [0.06, 0.36]]), "#1C1A1A", 15, { len: 0.025 });
    },
  },
  gronfink: {
    name: "Grönfink", latin: "Chloris chloris",
    head: { c: [-0.3, -0.805], r: 0.196 },
    top: [[-0.49, -0.842], [-0.47, -0.9], [-0.405, -0.97], [-0.303, -1.0], [-0.197, -0.973], [-0.108, -0.895], [0.005, -0.792], [0.135, -0.673], [0.258, -0.548], [0.358, -0.438]],
    bottom: [[-0.485, -0.765], [-0.478, -0.7], [-0.49, -0.608], [-0.496, -0.478], [-0.435, -0.343], [-0.305, -0.248], [-0.12, -0.213], [0.06, -0.238], [0.21, -0.3], [0.335, -0.368]],
    base: "#BCC04A", shadow: "#747A2C", headBase: "#96A342", flank: "#B4B94C", scapular: "#84913F",
    tail: { a: [0.3, -0.42], b: [0.76, -0.18], w: 0.118, color: "#4B4E45", edge: "#EFD232", notch: 0.17 },
    wing: { a: [-0.225, -0.565], b: [0.48, -0.32], w: 0.268, lesser: "#8D9A48", median: "#8F9A66", greater: "#979B92", tertial: "#8C908A", secondary: "#7E827E", primary: "#45463F", secondaryEdge: "#C3C6BC", primaryEdge: "#F1D42E", tertialEdge: "#BFC2B8", coverEdge: "#C2C6B4" },
    beak: { len: 0.1, h: 0.098, color: "#E0BBA6", lower: "#E8CBB9", arch: 0.24, droop: 0.016 },
    eye: { ring: "#59603A" },
    legs: { near: [[0.03, -0.24], [-0.028, 0.006]], far: [[0.105, -0.24], [0.07, 0.006]], color: "#C08E80", thigh: "#D8D9A6" },
    paint: ({ B, f }) => {
      f(B(shift(VENT, 0.96, 0.99, 0.01)), "#E6E3B4", 1, { len: 0.075 });
      f(B(RUMP), "#AEB648", 3, { len: 0.06 });
      f(B(MANTLE), "#84913F", 2, { len: 0.06 });
    },
    face: ({ HP, f }) => {
      f(HP([[-1.1, 0.3], [-0.6, 0.2], [-0.1, 0.42], [0.2, 0.86], [-0.1, 1.2], [-0.7, 1.3], [-1.12, 0.9]]), "#BCC04A", 10, { len: 0.045, soft: true, alpha: 0.85 });
      f(HP([[0.2, 0.0], [0.6, -0.1], [0.96, 0.1], [0.98, 0.46], [0.6, 0.66], [0.26, 0.46]]), "#9BA39B", 11, { len: 0.045, soft: true, alpha: 0.55 });
      f(HP([[-1.0, 0.0], [-0.72, -0.24], [-0.36, -0.36], [-0.08, -0.22], [-0.2, 0.0], [-0.56, 0.08], [-0.84, 0.18]]), "#59623A", 12, { len: 0.025, soft: true, alpha: 0.8 });
      f(HP([[-0.9, -0.52], [-0.5, -0.74], [0.0, -0.78], [0.3, -0.62], [-0.1, -0.52], [-0.6, -0.42]]), "#B9C24C", 13, { len: 0.035, soft: true, alpha: 0.75 });
    },
    afterWing: ({ pen }, W) => {
      // Det gula fältet längs handpennornas ytterkant.
      const band = curve([W(0.3, -0.98), W(0.5, -0.78), W(0.74, -0.42), W(0.86, -0.2), W(0.84, -0.32), W(0.62, -0.66), W(0.42, -0.93)], true, 5);
      pen.fill(band, "#F3D62E", 1);
      if (!pen.line) pen.ink(curve([W(0.3, -0.98), W(0.5, -0.78), W(0.74, -0.42), W(0.88, -0.2)], false, 5), 71, 0.45, { alpha: 0.6 });
      const front = curve([W(-0.02, -0.18), W(0.06, -0.5), W(0.14, -0.72), W(0.1, -0.78), W(-0.03, -0.5)], true, 4);
      pen.fill(front, "#EBD338", 0.9);
    },
  },
  steglits: {
    name: "Steglits", latin: "Carduelis carduelis",
    head: { c: [-0.3, -0.812], r: 0.18 },
    top: shift(FINCH_TOP, 1, 1), bottom: shift(FINCH_BOTTOM, 1, 1),
    base: "#F3EEE4", shadow: "#A6988A", headBase: "#FAF8F3", flank: "#E3CDAF", scapular: "#B08759",
    tail: { a: [0.29, -0.41], b: [0.75, -0.17], w: 0.112, color: "#1D1D21", edge: "#5A5A60", notch: 0.13, tip: "#F2F0EA", tipLen: 0.06 },
    wing: { a: [-0.225, -0.575], b: [0.48, -0.31], w: 0.262, lesser: "#1C1C20", greater: "#1C1C20", tertial: "#1D1D21", secondary: "#1E1E22", primary: "#1E1E22", secondaryEdge: "#44444C", primaryEdge: "#4C4C54", tertialEdge: "#4C4C54", coverEdge: "#3C3C44" },
    beak: { len: 0.115, h: 0.064, color: "#E6D5C4", lower: "#EFE3D6", arch: 0.08 },
    eye: { ring: "#3A2A2A" },
    legs: { near: [[0.03, -0.252], [-0.028, 0.006]], far: [[0.105, -0.252], [0.07, 0.006]], color: "#C59C88", thigh: "#F0EADF" },
    paint: ({ B, f }) => {
      f(B([[-0.5, -0.6], [-0.38, -0.62], [-0.24, -0.5], [-0.18, -0.38], [-0.28, -0.32], [-0.42, -0.38], [-0.5, -0.48]]), "#D6AE80", 1, { len: 0.06, soft: true, alpha: 0.85 });
      f(B([[-0.05, -0.4], [0.12, -0.42], [0.24, -0.36], [0.12, -0.28], [-0.04, -0.29]]), "#D9BB95", 5, { len: 0.07, soft: true, alpha: 0.7 });
      f(B(shift(RUMP, 0.98, 1)), "#F1ECE2", 3, { len: 0.06 });
      f(B(MANTLE), "#B08759", 2, { len: 0.06 });
    },
    face: ({ HP, f }) => {
      f(HP([[-0.3, -0.98], [0.1, -1.18], [0.62, -1.06], [1.08, -0.6], [1.26, 0.0], [1.16, 0.56], [0.92, 0.62], [0.8, 0.26], [0.68, -0.14], [0.4, -0.46], [0.08, -0.62], [-0.16, -0.72]]), "#17171A", 12, { len: 0.036 });
      f(HP([[-1.12, 0.3], [-1.08, -0.4], [-0.78, -0.86], [-0.38, -1.06], [-0.08, -0.9], [-0.06, -0.5], [-0.16, -0.12], [-0.2, 0.34], [-0.44, 0.66], [-0.82, 0.74], [-1.1, 0.6]]), "#C3252B", 13, { len: 0.03, texture: 0.6 });
      f(HP([[-1.02, 0.16], [-0.78, -0.08], [-0.48, -0.2], [-0.2, -0.16], [-0.34, 0.02], [-0.66, 0.12], [-0.82, 0.32], [-1.0, 0.36]]), "#17171A", 14, { len: 0.018 });
    },
    afterWing: ({ pen }, W) => {
      // Det breda gula vingbandet och de vita spetsarna.
      const band = curve([W(0.36, 0.62), W(0.5, 0.62), W(0.5, 0.2), W(0.55, -0.1), W(0.84, -0.18), W(0.86, -0.27), W(0.6, -0.6), W(0.42, -0.8), W(0.31, -0.7), W(0.33, -0.1)], true, 5);
      if (!pen.line) pen.knock(band);
      pen.fill(band, "#F3C42A", 1);
      pen.clip(band, () => {
        for (let i = 0; i < 7; i++) {
          const q = i / 6;
          pen.ink([W(0.3, lerp(0.55, -0.85, q)), W(lerp(0.6, 0.9, q), lerp(0.4, -0.2, q))], 320 + i, 0.4, { alpha: 0.5, color: "#7A5A10" });
        }
      });
      pen.ink(band, 330, 0.45, { closed: true, alpha: 0.65 });
      for (const [s, t] of [[0.6, 0.72], [0.7, 0.5], [0.79, 0.3], [0.86, 0.16], [0.92, 0.05]] as Pt[]) {
        const p = W(s, t);
        const e = W(s + 0.05, t - 0.03);
        pen.fill(quill(p, e, 0.024), "#F7F5EF", 1);
      }
    },
  },
  notvacka: {
    name: "Nötväcka", latin: "Sitta europaea",
    head: { c: [-0.36, -0.655], r: 0.19 },
    top: [[-0.552, -0.672], [-0.525, -0.738], [-0.455, -0.812], [-0.355, -0.845], [-0.24, -0.828], [-0.12, -0.785], [0.03, -0.728], [0.18, -0.652], [0.31, -0.562], [0.41, -0.475]],
    bottom: [[-0.546, -0.618], [-0.53, -0.55], [-0.505, -0.46], [-0.45, -0.345], [-0.34, -0.245], [-0.19, -0.188], [-0.02, -0.176], [0.14, -0.212], [0.28, -0.297], [0.39, -0.385]],
    base: "#E7AE76", shadow: "#99663C", headBase: "#7286A0", flank: "#E7AE76", scapular: "#7185A0",
    tail: { a: [0.35, -0.435], b: [0.68, -0.33], w: 0.13, color: "#5E7189", edge: "#F0EEE8", notch: 0.02 },
    wing: { a: [-0.225, -0.46], b: [0.5, -0.41], w: 0.262, lesser: "#71859F", greater: "#647892", tertial: "#677B95", secondary: "#5C6E85", primary: "#465260", secondaryEdge: "#8FA3BA", primaryEdge: "#8A99A8", tertialEdge: "#8FA3BA", coverEdge: "#8A9EB6" },
    beak: { len: 0.17, h: 0.056, color: "#444C58", lower: "#A4AFBA", arch: 0.03, droop: 0.002 },
    eye: { at: [-0.36, -0.12], ring: "#3A3E46" },
    legs: { near: [[0.04, -0.2], [-0.03, 0.006]], far: [[0.115, -0.205], [0.07, 0.006]], color: "#8C7656", w: 0.0155, thigh: "#C98A58" },
    paint: ({ B, f }) => {
      f(B([[0.02, -0.3], [0.18, -0.36], [0.36, -0.44], [0.4, -0.36], [0.26, -0.26], [0.1, -0.18], [-0.02, -0.18]]), "#A65731", 1, { len: 0.07 });
      f(B([[-0.3, -0.8], [-0.12, -0.8], [0.05, -0.74], [0.2, -0.66], [0.33, -0.56], [0.42, -0.46], [0.36, -0.42], [0.14, -0.5], [-0.12, -0.54], [-0.26, -0.6]]), "#7185A0", 2, { len: 0.06 });
    },
    face: ({ HP, f }) => {
      f(HP([[-1.1, 0.2], [-0.5, 0.0], [0.3, 0.0], [0.9, 0.1], [1.0, 0.5], [0.6, 0.86], [0.0, 1.1], [-0.6, 1.1], [-1.12, 0.8]]), "#F8F5EE", 10, { len: 0.05, texture: 0.15 });
      f(HP([[-1.1, 0.72], [-0.6, 0.9], [0.0, 0.98], [0.6, 0.8], [1.0, 0.5], [1.2, 0.7], [0.9, 1.2], [0.2, 1.4], [-0.6, 1.5], [-1.1, 1.3]]), "#EBBB88", 11, { len: 0.05, soft: true, alpha: 0.8 });
      f(HP([[-1.04, 0.02], [-0.66, -0.2], [-0.3, -0.28], [0.2, -0.26], [0.8, -0.18], [1.4, -0.08], [1.62, 0.06], [1.3, 0.22], [0.7, 0.14], [0.1, 0.04], [-0.3, 0.02], [-0.7, 0.08], [-1.02, 0.18]]), "#1A1B20", 12, { len: 0.035 });
    },
  },
  stjartmes: {
    name: "Stjärtmes", latin: "Aegithalos caudatus",
    head: { c: [-0.26, -0.79], r: 0.205 },
    top: [[-0.458, -0.8], [-0.448, -0.868], [-0.385, -0.955], [-0.275, -0.995], [-0.158, -0.968], [-0.068, -0.888], [0.035, -0.782], [0.135, -0.665], [0.215, -0.548], [0.275, -0.435]],
    bottom: [[-0.455, -0.758], [-0.46, -0.685], [-0.477, -0.585], [-0.472, -0.452], [-0.402, -0.325], [-0.27, -0.243], [-0.1, -0.218], [0.05, -0.246], [0.165, -0.302], [0.255, -0.36]],
    base: "#F6F2ED", shadow: "#B5A39D", headBase: "#FBFAF7", flank: "#F2E6E1", scapular: "#D9A3A4",
    tail: { a: [0.215, -0.415], b: [1.08, -0.115], w: 0.084, color: "#1F1D1E", edge: "#F4F1EC", notch: 0 },
    wing: { a: [-0.165, -0.555], b: [0.36, -0.315], w: 0.232, lesser: "#262223", greater: "#262223", tertial: "#2A2627", secondary: "#2A2627", primary: "#2B2728", secondaryEdge: "#EFEAE4", primaryEdge: "#8E8886", tertialEdge: "#F1ECE6", coverEdge: "#4A4446" },
    beak: { len: 0.05, h: 0.046, color: "#1F1E20", arch: 0.4, droop: 0.008 },
    eye: { at: [-0.4, -0.06], r: 0.028, ring: "#D9A34C", ringW: 0.12 },
    legs: { near: [[0.02, -0.242], [-0.028, 0.006]], far: [[0.09, -0.245], [0.06, 0.006]], color: "#3A3330", w: 0.0112, thigh: "#EFE5DF" },
    paint: ({ B, f }) => {
      f(B([[-0.12, -0.4], [0.05, -0.42], [0.2, -0.38], [0.28, -0.34], [0.14, -0.25], [-0.02, -0.225], [-0.12, -0.29]]), "#E3B3B1", 1, { len: 0.075, soft: true, alpha: 0.8 });
      f(B([[-0.1, -0.93], [0.0, -0.84], [0.1, -0.72], [0.2, -0.58], [0.28, -0.44], [0.24, -0.4], [0.12, -0.52], [0.0, -0.62], [-0.1, -0.74]]), "#211F20", 2, { len: 0.055 });
      f(B([[-0.02, -0.7], [0.08, -0.66], [0.17, -0.55], [0.2, -0.46], [0.1, -0.5], [0.0, -0.58]]), "#D9A3A4", 3, { len: 0.055 });
    },
    face: ({ HP, f }) => {
      f(HP([[-0.2, 0.3], [0.4, 0.2], [0.7, 0.6], [0.2, 1.0], [-0.5, 1.0], [-0.8, 0.7]]), "#EFE9E6", 10, { len: 0.045, soft: true, alpha: 0.6 });
    },
  },
  gardsmyg: {
    name: "Gärdsmyg", latin: "Troglodytes troglodytes",
    head: { c: [-0.3, -0.66], r: 0.178 },
    top: [[-0.472, -0.672], [-0.455, -0.735], [-0.395, -0.805], [-0.302, -0.836], [-0.203, -0.815], [-0.108, -0.76], [0.01, -0.705], [0.125, -0.645], [0.22, -0.562], [0.275, -0.46]],
    bottom: [[-0.467, -0.625], [-0.455, -0.562], [-0.465, -0.48], [-0.46, -0.38], [-0.395, -0.272], [-0.275, -0.205], [-0.11, -0.185], [0.05, -0.205], [0.175, -0.268], [0.26, -0.35]],
    base: "#CDAC82", shadow: "#7A5A3A", headBase: "#8E5E38", flank: "#C09A6E", scapular: "#8E5B34",
    tail: { a: [0.205, -0.49], b: [0.335, -0.885], w: 0.13, color: "#80502E", bars: "#3A2414", notch: 0 },
    wing: { a: [-0.165, -0.47], b: [0.33, -0.385], w: 0.225, lesser: "#8E5B34", greater: "#875630", tertial: "#87552F", secondary: "#8A5A33", primary: "#7E5230", secondaryEdge: "#A8774C", primaryEdge: "#C6A27A", tertialEdge: "#A8774C", coverEdge: "#A8774C", bars: "#3A2414" },
    beak: { len: 0.105, h: 0.038, color: "#54443A", lower: "#A98E74", arch: 0.05, droop: 0.018 },
    eye: { at: [-0.36, -0.1], r: 0.0285, ring: "#6A4A34" },
    legs: { near: [[0.0, -0.21], [-0.035, 0.006]], far: [[0.075, -0.215], [0.055, 0.006]], color: "#A87E62", w: 0.0125, thigh: "#B08A60" },
    paint: ({ B, f, streaks }) => {
      f(B([[-0.2, -0.8], [-0.04, -0.74], [0.1, -0.67], [0.22, -0.57], [0.3, -0.44], [0.2, -0.42], [0.02, -0.46], [-0.16, -0.54], [-0.24, -0.66]]), "#8E5B34", 2, { len: 0.055 });
      f(B([[-0.14, -0.36], [0.04, -0.36], [0.22, -0.36], [0.26, -0.3], [0.12, -0.21], [-0.06, -0.18], [-0.2, -0.24]]), "#A97D52", 1, { len: 0.055, soft: true, alpha: 0.75 });
      void streaks;
    },
    afterWing: ({ pen, B }) => {
      // Tvärvattringen på flanken och ryggen.
      const r = rng(pen.seed * 7 + 41);
      const flank = B([[-0.16, -0.33], [0.02, -0.33], [0.2, -0.34], [0.25, -0.31], [0.12, -0.21], [-0.06, -0.185], [-0.2, -0.24]]);
      for (let i = 0; i < 46; i++) {
        const p = V(lerp(-0.2, 0.26, r()), lerp(-0.35, -0.19, r()));
        const d = pen.flow(p);
        const n = perp(d);
        const l = 0.026 + r() * 0.018;
        if (!inside(p, flank)) continue;
        pen.clipBody(() => pen.ink([add(p, mul(n, -l / 2)), add(p, mul(n, l / 2))], 340 + i, 0.75, { alpha: 0.5, color: "#3A2414" }));
      }
    },
    face: ({ HP, f }) => {
      f(HP([[-1.1, 0.3], [-0.6, 0.16], [0.0, 0.2], [0.5, 0.4], [0.3, 0.9], [-0.4, 1.1], [-1.1, 1.0]]), "#D3B690", 10, { len: 0.04, soft: true, alpha: 0.9 });
      f(HP([[-0.96, -0.24], [-0.5, -0.46], [0.0, -0.48], [0.5, -0.34], [0.86, -0.14], [0.5, -0.2], [0.0, -0.3], [-0.5, -0.28]]), "#EADCC2", 12, { len: 0.03, texture: 0.1 });
      f(HP([[-0.96, 0.04], [-0.6, -0.08], [-0.2, -0.02], [0.4, 0.0], [0.76, 0.12], [0.4, 0.2], [-0.2, 0.14], [-0.7, 0.14]]), "#6A4326", 13, { len: 0.03, soft: true, alpha: 0.85 });
    },
  },
  sidensvans: {
    name: "Sidensvans", latin: "Bombycilla garrulus",
    head: { c: [-0.305, -0.81], r: 0.178 },
    top: [[-0.482, -0.825], [-0.462, -0.885], [-0.405, -0.955], [-0.315, -1.0], [-0.2, -1.04], [-0.085, -1.09], [-0.055, -1.1], [-0.075, -1.065], [-0.125, -0.955], [-0.12, -0.88], [0.0, -0.785], [0.13, -0.668], [0.25, -0.545], [0.35, -0.435]],
    bottom: [[-0.477, -0.772], [-0.468, -0.71], [-0.478, -0.615], [-0.484, -0.485], [-0.425, -0.35], [-0.295, -0.255], [-0.115, -0.22], [0.06, -0.243], [0.21, -0.303], [0.33, -0.365]],
    base: "#D3B6A0", shadow: "#8C6E5A", headBase: "#C99C7E", flank: "#D3B6A0", scapular: "#B79378",
    tail: { a: [0.29, -0.415], b: [0.72, -0.2], w: 0.115, color: "#4C4A4C", tip: "#F3C62F", notch: 0 },
    wing: { a: [-0.225, -0.565], b: [0.5, -0.315], w: 0.262, lesser: "#A98D78", median: "#9C8676", greater: "#7E7470", tertial: "#6E6866", secondary: "#3A3839", primary: "#2A292B", secondaryEdge: "#5E5A5A", primaryEdge: "#4A484A", tertialEdge: "#938A84", coverEdge: "#A89C92" },
    beak: { len: 0.068, h: 0.062, color: "#232226", arch: 0.26, droop: 0.014 },
    eye: { at: [-0.34, -0.1], ring: "#3A3432" },
    legs: { near: [[0.03, -0.247], [-0.028, 0.006]], far: [[0.105, -0.247], [0.07, 0.006]], color: "#3A3534", thigh: "#D8C2B0" },
    paint: ({ B, f }) => {
      f(B([[0.08, -0.36], [0.22, -0.42], [0.4, -0.48], [0.42, -0.36], [0.26, -0.27], [0.12, -0.23]]), "#A5552F", 1, { len: 0.07 });
      f(B(RUMP), "#8F9296", 3, { len: 0.06 });
      f(B(MANTLE), "#B79378", 2, { len: 0.06 });
    },
    face: ({ HP, f }) => {
      f(HP([[-0.7, -0.7], [-0.2, -1.05], [0.5, -1.25], [1.2, -1.55], [1.5, -1.7], [1.2, -1.2], [0.9, -0.7], [0.5, -0.5], [0.0, -0.5], [-0.5, -0.4]]), "#C48F6E", 10, { len: 0.06, texture: 0.6 });
      f(HP([[-1.1, 0.5], [-0.7, 0.5], [-0.44, 0.7], [-0.4, 1.06], [-0.66, 1.26], [-1.0, 1.06], [-1.12, 0.8]]), "#17161A", 13, { len: 0.03 });
      f(HP([[-1.08, 0.06], [-0.72, -0.24], [-0.36, -0.34], [0.1, -0.36], [0.6, -0.42], [0.92, -0.42], [0.6, -0.18], [0.1, -0.02], [-0.34, 0.06], [-0.7, 0.16], [-1.02, 0.28]]), "#17161A", 14, { len: 0.03 });
      f(HP([[-0.8, 0.27], [-0.56, 0.2], [-0.34, 0.2], [-0.44, 0.31], [-0.64, 0.37]]), "#F3EDE6", 15, { len: 0.014, texture: 0 });
    },
    afterWing: ({ pen }, W) => {
      // Vita fält på täckarna, gula och vita spetsar på handpennorna, röda vaxdroppar.
      const mark = (a: Pt, b: Pt, w: number, c: string) => {
        const q = quill(W(...a), W(...b), w);
        pen.fill(q, c, 1);
        pen.ink(q, 360 + Math.round(a[0] * 40), 0.35, { closed: true, alpha: 0.5 });
      };
      mark([0.33, -0.66], [0.45, -0.56], 0.026, "#F7F5F0");
      mark([0.5, 0.1], [0.59, 0.09], 0.026, "#F7F5F0");
      mark([0.5, -0.67], [0.9, -0.17], 0.017, "#F4CB2F");
      for (let i = 0; i < 4; i++) {
        const q = i / 3;
        mark([lerp(0.7, 0.88, q), lerp(-0.28, -0.1, q)], [lerp(0.755, 0.93, q), lerp(-0.25, -0.07, q)], 0.013, "#F7F5F0");
      }
      for (const [s, t] of [[0.62, 0.2], [0.665, 0.09], [0.7, -0.02], [0.725, -0.13]] as Pt[]) mark([s, t], [s + 0.042, t - 0.015], 0.0125, "#D3282E");
    },
  },
  tofsmes: {
    name: "Tofsmes", latin: "Lophophanes cristatus",
    head: { c: [-0.32, -0.785], r: 0.195 },
    top: [[-0.512, -0.81], [-0.492, -0.872], [-0.435, -0.94], [-0.365, -1.0], [-0.285, -1.075], [-0.2, -1.135], [-0.17, -1.15], [-0.178, -1.115], [-0.18, -1.03], [-0.18, -0.935], [-0.12, -0.875], [0.0, -0.785], [0.15, -0.68], [0.285, -0.565], [0.39, -0.468]],
    bottom: shift(TIT_BOTTOM, 0.98, 0.985),
    base: "#EFE6D4", shadow: "#A3947A", headBase: "#F6F4EE", flank: "#E6D3B4", scapular: "#94815F",
    tail: { a: [0.325, -0.445], b: [0.79, -0.27], w: 0.104, color: "#7C6B52", notch: 0.05 },
    wing: { a: [-0.245, -0.55], b: [0.49, -0.4], w: 0.266, lesser: "#8E7B5C", greater: "#84735A", tertial: "#806F58", secondary: "#7C6C55", primary: "#6A5D4B", secondaryEdge: "#B4A384", primaryEdge: "#B0A184", tertialEdge: "#AE9C7C", coverEdge: "#A9977A" },
    beak: { len: 0.085, h: 0.048, color: "#2B2A2C" },
    eye: { at: [-0.34, -0.1], ring: "#3A3230", iris: "#8A3A26" },
    legs: { ...LEGS, color: "#6E7A86", thigh: "#E6D8BE" },
    paint: ({ B, f }) => {
      f(B([[-0.06, -0.36], [0.12, -0.4], [0.32, -0.42], [0.36, -0.34], [0.18, -0.26], [0.0, -0.24]]), "#DFC59C", 1, { len: 0.075, soft: true, alpha: 0.75 });
      f(B(shift(RUMP, 0.97, 0.99)), "#9A8664", 3, { len: 0.06 });
      f(B(shift(MANTLE, 0.99, 0.99)), "#94815F", 2, { len: 0.06 });
    },
    face: ({ pen, HP, H, f }) => {
      // Halsband och haklapp.
      f(HP([[1.02, -0.42], [1.24, -0.1], [1.16, 0.44], [0.78, 0.86], [0.26, 1.04], [-0.3, 1.02], [-0.5, 0.84], [-0.1, 0.84], [0.3, 0.8], [0.7, 0.54], [0.94, 0.16], [0.98, -0.12]]), "#17171A", 11, { len: 0.036 });
      f(HP([[-1.1, 0.26], [-0.72, 0.28], [-0.54, 0.5], [-0.42, 0.92], [-0.62, 1.2], [-0.98, 1.0], [-1.12, 0.6]]), "#17171A", 12, { len: 0.03 });
      // Den svarta bågen bakom kinden.
      f(HP([[-0.24, -0.2], [0.2, -0.22], [0.56, -0.08], [0.68, 0.2], [0.5, 0.5], [0.24, 0.6], [0.16, 0.5], [0.38, 0.38], [0.5, 0.18], [0.4, 0.0], [0.14, -0.1], [-0.2, -0.08]]), "#1D1D20", 13, { len: 0.022 });
      // Tofsen: svarta fjädrar med vita kanter.
      const crest = HP([[-0.9, -0.42], [-0.5, -0.9], [-0.2, -1.15], [0.16, -1.5], [0.6, -1.86], [0.78, -1.86], [0.72, -1.36], [0.7, -0.86], [0.4, -0.5], [-0.1, -0.42], [-0.6, -0.36]]);
      const r = rng(pen.seed * 11 + 5);
      for (let i = 0; i < 130; i++) {
        const u = lerp(-0.85, 0.72, r());
        const v = lerp(-1.85, -0.42, r());
        const p = H(u, v);
        if (!inside(p, crest)) continue;
        const d = unit(V(0.45 + u * 0.35, -1));
        if (pen.line) pen.ink([p, add(p, mul(d, 0.03))], 350 + i, 0.8);
        else pen.barb(p, d, 0.045, 0.0085, "#1D1C1E", 0.9, 0.1);
      }
    },
  },
  svartmes: {
    name: "Svartmes", latin: "Periparus ater",
    head: { c: [-0.31, -0.785], r: 0.2 },
    top: shift(TIT_TOP, 0.95, 0.985), bottom: shift(TIT_BOTTOM, 0.94, 0.98),
    base: "#E9DECA", shadow: "#9C8D74", headBase: "#17181C", flank: "#E3D2B4", scapular: "#737F8D",
    tail: { a: [0.305, -0.44], b: [0.72, -0.29], w: 0.1, color: "#5C6470", notch: 0.05 },
    wing: { a: [-0.235, -0.545], b: [0.46, -0.4], w: 0.262, lesser: "#6B7786", median: "#5C6876", greater: "#58626F", tertial: "#5C6570", secondary: "#59636F", primary: "#4A525C", secondaryEdge: "#A3AFB6", primaryEdge: "#A9B2B8", tertialEdge: "#B4BCBE", coverEdge: "#8793A0", bar1: "#F7F5EE", bar1Len: 0.3, bar2: "#F7F5EE", bar2Len: 0.2 },
    beak: { len: 0.088, h: 0.046, color: "#26272B" },
    eye: { ring: "#4A4E56" },
    legs: { ...LEGS, color: "#5E6C7C", thigh: "#DDCDB0" },
    paint: ({ B, f }) => {
      f(B([[-0.04, -0.36], [0.12, -0.4], [0.3, -0.42], [0.34, -0.34], [0.18, -0.26], [0.0, -0.24]]), "#DCC29A", 1, { len: 0.075, soft: true, alpha: 0.75 });
      f(B(shift(RUMP, 0.94, 0.985)), "#8E8E84", 3, { len: 0.06 });
      f(B(shift(MANTLE, 0.97, 0.99)), "#737F8D", 2, { len: 0.06 });
    },
    face: ({ HP, f }) => {
      f(HP([[-1.1, 0.2], [-0.6, 0.22], [-0.2, 0.6], [0.2, 0.74], [0.56, 0.6], [0.8, 0.3], [1.04, 0.3], [0.86, 0.78], [0.4, 1.06], [-0.1, 1.36], [-0.56, 1.5], [-1.0, 1.3], [-1.12, 0.8]]), "#17181C", 10, { len: 0.045, texture: 0.35 });
      f(HP([[-0.72, 0.16], [-0.32, 0.0], [0.05, -0.14], [0.42, -0.16], [0.78, 0.0], [0.86, 0.3], [0.56, 0.58], [0.16, 0.7], [-0.16, 0.58], [-0.48, 0.32]]), "#FAF9F5", 11, { len: 0.032, texture: 0.12 });
      f(HP(TIT_CAP), "#191C24", 12, { len: 0.04, texture: 0.5 });
      // Den vita nackfläcken.
      f(HP([[0.72, -0.86], [1.0, -0.62], [1.24, -0.16], [1.2, 0.14], [1.0, -0.04], [0.86, -0.36], [0.68, -0.66]]), "#FAF9F5", 13, { len: 0.03, texture: 0.1 });
    },
  },
  skata: {
    name: "Skata", latin: "Pica pica",
    head: { c: [-0.36, -0.86], r: 0.165 },
    top: [[-0.522, -0.882], [-0.505, -0.938], [-0.448, -1.002], [-0.36, -1.028], [-0.27, -1.002], [-0.193, -0.926], [-0.08, -0.832], [0.06, -0.732], [0.195, -0.625], [0.315, -0.535]],
    bottom: [[-0.516, -0.822], [-0.492, -0.75], [-0.498, -0.65], [-0.478, -0.53], [-0.41, -0.42], [-0.29, -0.342], [-0.12, -0.312], [0.055, -0.338], [0.19, -0.4], [0.3, -0.462]],
    base: "#F8F7F3", shadow: "#9C9CA4", headBase: "#17181C", flank: "#F8F7F3", scapular: "#F8F7F3",
    tail: { a: [0.245, -0.505], b: [1.42, -0.3], w: 0.128, color: "#17302F", gloss: "#2F7F63", notch: 0 },
    wing: { a: [-0.225, -0.625], b: [0.5, -0.475], w: 0.262, lesser: "#16171C", median: "#1B2430", greater: "#1D3558", tertial: "#1B2C4C", secondary: "#1E4B86", primary: "#1B4650", secondaryEdge: "#4F86C6", primaryEdge: "#4C8C90", tertialEdge: "#3A6AA8", coverEdge: "#2F507E" },
    beak: { len: 0.118, h: 0.072, color: "#1B1B1E", arch: 0.24, droop: 0.02 },
    eye: { at: [-0.32, -0.12], r: 0.0245, ring: "#4A4A50" },
    legs: { near: [[0.0, -0.345], [-0.04, 0.006]], far: [[0.085, -0.35], [0.06, 0.006]], color: "#2B2B30", w: 0.0175, thigh: "#1B1C20" },
    paint: ({ B, f }) => {
      f(B([[0.04, -0.4], [0.18, -0.44], [0.36, -0.56], [0.38, -0.44], [0.2, -0.37], [0.06, -0.3], [-0.02, -0.29], [-0.02, -0.34]]), "#17181C", 1, { len: 0.07 });
      f(B([[-0.2, -0.96], [-0.05, -0.87], [0.1, -0.77], [0.24, -0.65], [0.36, -0.55], [0.3, -0.49], [0.12, -0.58], [-0.1, -0.68], [-0.24, -0.76]]), "#17181C", 2, { len: 0.055 });
      f(B([[-0.56, -0.86], [-0.3, -0.76], [-0.22, -0.66], [-0.3, -0.56], [-0.4, -0.47], [-0.47, -0.44], [-0.54, -0.58]]), "#17181C", 3, { len: 0.055, texture: 0.6 });
    },
    face: ({ HP, f }) => {
      f(HP([[-1.0, -0.4], [-0.4, -1.0], [0.3, -1.0], [0.9, -0.6], [1.2, 0.0], [0.8, 0.5], [0.0, 0.6], [-0.8, 0.4]]), "#1C1E24", 10, { len: 0.04, texture: 0.9, soft: true, alpha: 0.8 });
    },
  },
  gulsparv: {
    name: "Gulsparv", latin: "Emberiza citrinella",
    head: { c: [-0.302, -0.812], r: 0.18 },
    top: FINCH_TOP, bottom: FINCH_BOTTOM,
    base: "#EACB36", shadow: "#93782A", headBase: "#F1D53A", flank: "#E2BE3E", scapular: "#A97B45",
    tail: { a: [0.29, -0.41], b: [0.91, -0.105], w: 0.11, color: "#4C3D30", edge: "#F4F2EC", notch: 0.12 },
    wing: { a: [-0.225, -0.575], b: [0.48, -0.31], w: 0.262, lesser: "#9A7A4A", median: "#6B4B32", greater: "#8A5F3C", tertial: "#4B3728", secondary: "#5A4532", primary: "#4A3B2C", secondaryEdge: "#C9A45E", primaryEdge: "#D3BE62", tertialEdge: "#C98F58", coverEdge: "#CB9A62", core: "#2B1F17" },
    beak: { len: 0.082, h: 0.06, color: "#7E8B98", lower: "#A7B1BA", arch: 0.12 },
    eye: { ring: "#6A5C2A" },
    legs: { near: [[0.03, -0.252], [-0.028, 0.006]], far: [[0.105, -0.252], [0.07, 0.006]], color: "#BE9076", thigh: "#EBD875" },
    paint: ({ B, f, streaks }) => {
      f(B(shift(RUMP, 0.98, 1)), "#B4602F", 3, { len: 0.06 });
      f(B(MANTLE), "#A97B45", 2, { len: 0.06 });
      streaks(B(MANTLE), "#2F2016", 4, { n: 24, len: 0.1, w: 0.011 });
      streaks(B([[-0.44, -0.56], [-0.3, -0.52], [-0.16, -0.42], [0.04, -0.36], [0.2, -0.36], [0.1, -0.28], [-0.12, -0.28], [-0.32, -0.36], [-0.44, -0.46]]), "#B0602F", 5, { n: 30, len: 0.075, w: 0.0095, alpha: 0.7 });
    },
    afterWing: ({ streaks }, W) => streaks(curve([W(0.0, 0.75), W(0.08, 1.2), W(0.32, 1.32), W(0.5, 1.05), W(0.36, 0.86), W(0.16, 0.7)], true, 4), "#2B1D14", 63, { n: 13, len: 0.075, w: 0.0105 }),
    face: ({ HP, f }) => {
      f(HP([[0.6, -0.9], [1.1, -0.5], [1.3, 0.1], [1.14, 0.6], [0.8, 0.8], [0.76, 0.3], [0.7, -0.2], [0.5, -0.6]]), "#9A9446", 9, { len: 0.04, soft: true, alpha: 0.85 });
      f(HP([[-0.7, -0.68], [-0.3, -0.86], [0.2, -0.86], [0.7, -0.62], [0.9, -0.36], [0.5, -0.56], [0.0, -0.66], [-0.4, -0.62]]), "#77703A", 12, { len: 0.03, alpha: 0.9 });
      f(HP([[-0.2, -0.12], [0.2, -0.22], [0.6, -0.1], [0.72, 0.16], [0.6, 0.36], [0.5, 0.2], [0.3, 0.0], [0.0, -0.04]]), "#7C7440", 13, { len: 0.03, alpha: 0.85 });
      f(HP([[-0.7, 0.32], [-0.3, 0.42], [0.1, 0.46], [0.5, 0.32], [0.3, 0.58], [-0.1, 0.62], [-0.5, 0.5]]), "#8C7A40", 14, { len: 0.03, soft: true, alpha: 0.75 });
    },
  },
  stare: {
    name: "Stare", latin: "Sturnus vulgaris",
    head: { c: [-0.345, -0.83], r: 0.165 },
    top: [[-0.507, -0.845], [-0.49, -0.903], [-0.435, -0.966], [-0.345, -0.992], [-0.25, -0.962], [-0.165, -0.88], [-0.04, -0.77], [0.09, -0.648], [0.205, -0.517], [0.295, -0.4]],
    bottom: [[-0.502, -0.795], [-0.475, -0.73], [-0.482, -0.64], [-0.486, -0.52], [-0.435, -0.39], [-0.325, -0.29], [-0.16, -0.242], [0.0, -0.245], [0.14, -0.278], [0.255, -0.325]],
    base: "#272934", shadow: "#07070B", headBase: "#22252E", flank: "#2A2E3E", scapular: "#2C3E3C",
    tail: { a: [0.22, -0.375], b: [0.54, -0.145], w: 0.13, color: "#3A3734", edge: "#A08A66", notch: 0.06 },
    wing: { a: [-0.235, -0.585], b: [0.46, -0.235], w: 0.262, lesser: "#2B4744", median: "#2C403F", greater: "#33363A", tertial: "#3C3A38", secondary: "#3E3B38", primary: "#3B3835", secondaryEdge: "#B59A70", primaryEdge: "#A8916C", tertialEdge: "#BFA67C", coverEdge: "#A8946E" },
    beak: { len: 0.168, h: 0.05, color: "#E9C14A", lower: "#D9C27A", arch: 0.02, droop: 0.012 },
    eye: { at: [-0.34, -0.06], r: 0.0245, ring: "#3A3632" },
    legs: { near: [[0.0, -0.265], [-0.035, 0.006]], far: [[0.08, -0.27], [0.06, 0.006]], color: "#C9806E", w: 0.0155, thigh: "#2A2C36" },
    paint: ({ B, f }) => {
      f(B([[-0.54, -0.72], [-0.36, -0.68], [-0.24, -0.58], [-0.3, -0.46], [-0.44, -0.42], [-0.54, -0.54]]), "#4A3468", 1, { len: 0.055, soft: true, alpha: 0.85 });
      f(B([[-0.46, -0.44], [-0.26, -0.42], [-0.04, -0.34], [0.1, -0.3], [-0.04, -0.23], [-0.26, -0.25], [-0.42, -0.35]]), "#2A3D66", 5, { len: 0.055, soft: true, alpha: 0.8 });
      f(B(shift(MANTLE, 0.98, 0.99, -0.03)), "#2A4A44", 2, { len: 0.055, texture: 0.9 });
      f(B([[0.1, -0.64], [0.2, -0.52], [0.3, -0.4], [0.26, -0.35], [0.14, -0.44], [0.04, -0.54]]), "#2C3338", 3, { len: 0.05 });
    },
    afterWing: ({ B, spots }) => {
      spots(B([[-0.2, -0.9], [-0.02, -0.76], [0.12, -0.62], [0.24, -0.47], [0.28, -0.4], [0.16, -0.46], [0.0, -0.56], [-0.18, -0.68]]), "#D9C193", 60, { n: 54, len: 0.024, w: 0.009 });
      spots(B([[-0.46, -0.6], [-0.3, -0.6], [-0.26, -0.5], [-0.12, -0.4], [0.06, -0.32], [0.18, -0.29], [0.02, -0.25], [-0.2, -0.26], [-0.4, -0.38], [-0.47, -0.5]]), "#EFE7D2", 61, { n: 62, len: 0.022, w: 0.0085 });
    },
    face: ({ HP, f, spots }) => {
      f(HP([[-1.0, -0.3], [-0.4, -1.0], [0.3, -1.0], [0.9, -0.5], [1.1, 0.1], [0.6, 0.6], [-0.2, 0.7], [-0.9, 0.4]]), "#2B3040", 10, { len: 0.036, texture: 0.9, soft: true, alpha: 0.85 });
      spots(HP([[-0.5, -0.9], [0.3, -0.95], [0.9, -0.5], [1.1, 0.2], [0.6, 0.9], [-0.1, 1.1], [-0.6, 0.9], [0.0, 0.4], [0.1, -0.2]]), "#CFC3A4", 62, { n: 42, len: 0.014, w: 0.0055, alpha: 0.8 });
    },
  },
  kungsfagel: {
    name: "Kungsfågel", latin: "Regulus regulus",
    head: { c: [-0.27, -0.735], r: 0.2 },
    top: [[-0.463, -0.748], [-0.45, -0.812], [-0.382, -0.898], [-0.275, -0.936], [-0.16, -0.91], [-0.065, -0.832], [0.05, -0.735], [0.16, -0.635], [0.252, -0.532], [0.325, -0.435]],
    bottom: [[-0.46, -0.708], [-0.452, -0.64], [-0.465, -0.545], [-0.455, -0.42], [-0.39, -0.305], [-0.265, -0.23], [-0.1, -0.205], [0.06, -0.233], [0.19, -0.297], [0.3, -0.362]],
    base: "#DDDBBF", shadow: "#8E8D66", headBase: "#A9AE82", flank: "#D3D3AE", scapular: "#8E9C4C",
    tail: { a: [0.265, -0.405], b: [0.68, -0.265], w: 0.092, color: "#5E6840", edge: "#B7BF76", notch: 0.1 },
    wing: { a: [-0.175, -0.5], b: [0.415, -0.355], w: 0.236, lesser: "#7F8C48", median: "#5A6040", greater: "#3C3F33", tertial: "#4A4D3E", secondary: "#4E5239", primary: "#4A4C3C", secondaryEdge: "#C6CC62", primaryEdge: "#BBC26A", tertialEdge: "#E6E8D0", coverEdge: "#97A060", bar1: "#F3F2E4", bar1Len: 0.24, bar2: "#F8F7EE", bar2Len: 0.36 },
    beak: { len: 0.072, h: 0.034, color: "#2B2A2A", arch: 0.04 },
    eye: { at: [-0.36, -0.04], r: 0.034, ring: "#6A684E" },
    legs: { near: [[0.02, -0.228], [-0.028, 0.006]], far: [[0.09, -0.232], [0.062, 0.006]], color: "#9A7448", w: 0.0108, thigh: "#D3CFAE" },
    paint: ({ B, f }) => {
      f(B([[-0.16, -0.88], [-0.03, -0.8], [0.1, -0.69], [0.22, -0.57], [0.33, -0.44], [0.26, -0.4], [0.1, -0.48], [-0.08, -0.58], [-0.2, -0.7]]), "#8E9C4C", 2, { len: 0.055 });
      f(B([[-0.08, -0.36], [0.08, -0.38], [0.24, -0.38], [0.28, -0.33], [0.12, -0.24], [-0.04, -0.215]]), "#C3C584", 1, { len: 0.065, soft: true, alpha: 0.7 });
    },
    face: ({ HP, f }) => {
      f(HP([[-1.1, 0.24], [-0.6, 0.1], [0.0, 0.3], [0.5, 0.5], [0.3, 0.9], [-0.3, 1.1], [-1.1, 1.0]]), "#DDD9BE", 10, { len: 0.045, soft: true, alpha: 0.85 });
      f(HP([[-0.9, -0.12], [-0.62, -0.42], [-0.3, -0.48], [0.0, -0.3], [0.04, 0.02], [-0.2, 0.24], [-0.56, 0.28], [-0.84, 0.12]]), "#EDEADB", 11, { len: 0.03, soft: true, alpha: 0.9 });
      f(HP([[-0.84, -0.48], [-0.5, -0.84], [0.0, -1.0], [0.5, -0.94], [0.94, -0.66], [0.7, -0.62], [0.3, -0.72], [-0.1, -0.74], [-0.5, -0.58], [-0.78, -0.4]]), "#1C1C1E", 12, { len: 0.03 });
      f(HP([[-0.74, -0.76], [-0.42, -1.02], [0.0, -1.14], [0.5, -1.04], [0.86, -0.78], [0.5, -0.86], [0.0, -0.92], [-0.44, -0.82]]), "#F5C62C", 13, { len: 0.035, texture: 0.5 });
      f(HP([[-1.0, 0.28], [-0.7, 0.24], [-0.44, 0.36], [-0.3, 0.52], [-0.56, 0.44], [-0.86, 0.36]]), "#6E6A52", 14, { len: 0.02, soft: true, alpha: 0.4 });
    },
  },
};

// ------------------------------------------------------------ ritningen

/** Så mycket sänks kroppen från arternas mått: benen är delvis dolda i dunet. */
const LOW = 0.045;

interface FeatherOpts {
  seed: number;
  bend?: number;
  edge?: string;
  edgeW?: number;
  tip?: string;
  tipLen?: number;
  core?: string;
  bars?: string;
  inkW?: number;
  inkA?: number;
  round?: number;
}

/** En penna eller täckare: färg, mörkare innerfan, ljus kant, spets och tunn tuschkant. */
function feather(pen: Pen, a: P, b: P, w: number, color: string, o: FeatherOpts): void {
  const poly = quill(a, b, w, o.bend ?? 0, o.round ?? 1);
  const c = pen.col(color);
  if (pen.line) {
    const dark = darkness(color);
    if (dark > 0.72) {
      pen.path(poly);
      pen.ctx.fillStyle = pen.inkColor;
      pen.ctx.fill();
      pen.ctx.strokeStyle = pen.st.paper;
      pen.ctx.lineWidth = Math.max(0.6, 0.62 * pen.st.inkW * pen.st.scale);
      pen.ctx.stroke();
    } else {
      pen.knock(poly);
      if (dark > 0.4) pen.clip(poly, () => pen.hatch(poly, dark * 0.62, o.seed, 0.07));
    }
    if (o.tip) pen.clip(poly, () => pen.knock(tipOf(a, b, w, o.tipLen ?? 0.2)));
    pen.ink(poly, o.seed, 0.5, { closed: true });
    return;
  }
  pen.fill(poly, color);
  pen.clip(poly, () => {
    const d = unit(sub(b, a));
    const n = perp(d);
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    // Innerfanet (upptill) i skugga av fjädern ovanför, ytterfanet ljusare.
    const up = n.y < 0 ? 1 : -1;
    pen.path([add(a, mul(n, up * w * 0.6)), add(b, mul(n, up * w * 0.6)), b, a]);
    pen.ctx.fillStyle = rgba(shade(c, 0.35), 0.34);
    pen.ctx.fill();
    if (o.core) {
      pen.path(quill(add(a, mul(d, L * 0.12)), add(a, mul(d, L * 0.8)), w * 0.62));
      pen.ctx.fillStyle = rgba(pen.col(o.core), 0.85);
      pen.ctx.fill();
    }
    if (o.bars) {
      pen.ctx.strokeStyle = rgba(pen.col(o.bars), 0.8);
      pen.ctx.lineWidth = L * 0.05 * pen.S;
      for (let k = 1; k < 7; k++) {
        const p = add(a, mul(d, (L * k) / 7));
        pen.path([add(p, mul(n, w * 0.55)), add(add(p, mul(d, L * 0.03)), mul(n, -w * 0.55))], false);
        pen.ctx.stroke();
      }
    }
    if (o.tip) {
      pen.path(tipOf(a, b, w, o.tipLen ?? 0.2));
      pen.ctx.fillStyle = rgba(pen.col(o.tip), 0.97);
      pen.ctx.fill();
    }
    if (o.edge) {
      pen.path(poly);
      pen.ctx.strokeStyle = rgba(pen.col(o.edge), 0.92);
      pen.ctx.lineWidth = (o.edgeW ?? 0.012) * pen.S;
      pen.ctx.stroke();
    }
  });
  pen.ink(poly, o.seed, o.inkW ?? 0.42, { closed: true, alpha: o.inkA ?? 0.62 });
}

function tipOf(a: P, b: P, w: number, part: number): P[] {
  const d = unit(sub(b, a));
  const n = perp(d);
  const L = Math.hypot(b.x - a.x, b.y - a.y);
  const c = add(a, mul(d, L * (1 - part)));
  return curve([add(c, mul(n, w * 0.7)), add(c, mul(d, -L * part * 0.12)), add(c, mul(n, -w * 0.7)), add(b, mul(n, -w * 0.8)), add(b, mul(d, w)), add(b, mul(n, w * 0.8))], true, 3);
}

function drawTail(pen: Pen, t: Tail, base: string): void {
  const a = V(...t.a);
  const b = V(...t.b);
  const d = unit(sub(b, a));
  const n = perp(d).y < 0 ? perp(d) : mul(perp(d), -1);
  const L = Math.hypot(b.x - a.x, b.y - a.y);
  const N = 5;
  // Undersidan först: de yttre pennorna (med ljus kant), sedan mittpennorna ovanpå.
  for (let i = 0; i < N; i++) {
    const q = i / (N - 1);
    const off = lerp(-0.5, 0.34, q);
    const from = add(a, mul(n, off * t.w * 0.55));
    const short = t.notch ? t.notch * L * Math.abs(q - 0.15) * 1.15 : L * 0.05 * (1 - q);
    const to = add(add(b, mul(n, off * t.w)), mul(d, -short));
    feather(pen, from, to, t.w * 0.5, i === 0 && t.edge ? mix(t.color, t.edge, 0.12) : t.color, {
      seed: 200 + i,
      edge: i === 0 ? t.edge : undefined,
      edgeW: 0.03,
      tip: t.tip,
      tipLen: t.tipLen ?? 0.13,
      bars: t.bars,
      round: 0.7,
      inkA: 0.7,
    });
  }
  if (t.gloss && !pen.line) {
    const poly = quill(add(a, mul(n, t.w * 0.1)), add(b, mul(n, t.w * 0.2)), t.w * 0.7);
    pen.fill(poly, t.gloss, 0.35);
  }
  void base;
}

function drawWing(pen: Pen, w: Wing, k: Kit, bird: Bird): (s: number, t: number) => P {
  const a = V(...w.a);
  const b = V(...w.b);
  const e1 = unit(sub(b, a));
  const e2 = V(e1.y, -e1.x);
  const L = Math.hypot(b.x - a.x, b.y - a.y);
  const W = (s: number, t: number): P => add(a, add(mul(e1, s * L), mul(e2, (t * w.w) / 2)));
  // Skuggan under vingen.
  pen.clipBody(() => pen.shadeAlong([W(0.03, -0.75), W(0.3, -1.0), W(0.6, -0.72), W(0.95, -0.2)], 0.075, bird.shadow ?? shade(bird.base, 0.4), 0.55));
  const uw = w.w;
  // Handpennorna: den längsta ytterst (underst), de inre ovanpå.
  for (let i = 5; i >= 0; i--) {
    const q = i / 5;
    feather(pen, W(0.34, lerp(-0.12, -0.72, q)), W(lerp(0.8, 1.0, q), lerp(0.3, -0.02, q)), uw * 0.2, w.primary, { seed: 100 + i, bend: -0.03, edge: w.primaryEdge, edgeW: 0.008, round: 0.8 });
  }
  // Armpennorna.
  for (let i = 5; i >= 0; i--) {
    const q = i / 5;
    feather(pen, W(0.32, lerp(0.36, -0.4, q)), W(lerp(0.68, 0.84, q), lerp(0.56, 0.02, q)), uw * 0.2, w.secondary, { seed: 110 + i, bend: -0.04, edge: w.secondaryEdge, edgeW: 0.009, bars: w.bars });
  }
  // Tertialerna: tre breda fjädrar överst.
  for (let i = 0; i < 3; i++) {
    const q = i / 2;
    feather(pen, W(lerp(0.36, 0.3, q), lerp(0.2, 0.62, q)), W(lerp(0.8, 0.62, q), lerp(0.36, 0.8, q)), uw * 0.3, w.tertial, { seed: 120 + i, bend: -0.05, edge: w.tertialEdge, edgeW: 0.014, core: w.core, bars: w.bars });
  }
  // Stora täckarna.
  const NG = 8;
  for (let i = 0; i < NG; i++) {
    const q = i / (NG - 1);
    feather(pen, W(lerp(0.1, 0.26, q), lerp(-0.7, 0.62, q)), W(lerp(0.32, 0.52, q), lerp(-0.86, 0.66, q)), uw * 0.25, w.greater, { seed: 130 + i, bend: -0.03, edge: w.coverEdge, edgeW: 0.007, tip: w.bar2, tipLen: w.bar2Len ?? 0.3, core: w.core, bars: w.bars });
  }
  // Mellersta täckarna.
  const NM = 7;
  for (let i = 0; i < NM; i++) {
    const q = i / (NM - 1);
    feather(pen, W(lerp(0.0, 0.14, q), lerp(-0.5, 0.68, q)), W(lerp(0.19, 0.36, q), lerp(-0.74, 0.72, q)), uw * 0.25, w.median ?? w.greater, { seed: 140 + i, edge: w.coverEdge, edgeW: 0.007, tip: w.bar1, tipLen: w.bar1Len ?? 0.42, core: w.core });
  }
  // Små täckarna: fjäll.
  const small = curve([W(-0.02, 0.1), W(0.04, 0.62), W(0.16, 0.9), W(0.27, 0.7), W(0.2, 0.2), W(0.13, -0.3), W(0.1, -0.7), W(0.02, -0.5)], true, 5);
  if (pen.line) pen.knock(small);
  k.f(small, w.lesser, 40, { len: 0.045, texture: 0.75 });
  // Bröstets fjädrar ligger över vingknogen och vingens nedre framkant.
  const flank = curve([W(-0.09, 0.2), W(-0.02, -0.12), W(0.05, -0.56), W(0.16, -0.86), W(0.27, -0.99), W(0.2, -1.32), W(0.02, -1.2), W(-0.12, -0.6)], true, 5);
  // Bara där de ligger över vingen, så att bröstets egen färg syns i övrigt.
  const cover = curve([W(-0.06, 0.8), W(0.3, 1.3), W(1.05, 0.2), W(1.0, -0.3), W(0.5, -1.05), W(0.27, -1.12), W(0.08, -1.02), W(-0.045, -0.74), W(-0.075, -0.25)], true, 4);
  pen.clip(cover, () => {
    if (pen.line) pen.knock(flank);
    pen.clipBody(() => k.f(flank, bird.flank ?? bird.base, 42, { len: 0.06, texture: 0.4 }));
  });
  // Ryggens fjädrar ligger över vingens överkant.
  const sc = bird.scapular ?? bird.base;
  const over = curve([W(-0.02, 0.62), W(0.06, 1.25), W(0.3, 1.35), W(0.52, 1.12), W(0.44, 0.82), W(0.28, 0.66), W(0.12, 0.46)], true, 5);
  if (pen.line) pen.knock(over);
  k.f(over, sc, 41, { len: 0.085, texture: 0.5, alpha: bird.scapularAlpha ?? 1 });
  return W;
}

function drawLeg(pen: Pen, leg: [Pt, Pt], color: string, w: number, seed: number, far: boolean): void {
  const a = V(...leg[0]);
  const f = V(leg[1][0], leg[1][1] - LOW);
  const c = pen.line ? undefined : pen.col(far ? shade(color, 0.12) : color);
  const inkC = pen.line ? undefined : pen.st.ink;
  const { ctx } = pen;
  const stroke = (p: P[], lw: number, col: string) => {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    pen.path(p, false);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw * pen.S;
    ctx.stroke();
    ctx.restore();
  };
  const paper = pen.st.paper;
  const line = pen.st.lineColor ?? pen.st.ink;
  const outline = pen.line ? line : (inkC ?? line);
  const edge = Math.max(0.0042, (0.5 * pen.st.inkW * pen.st.scale) / pen.S);
  const shank = curve([a, mixP(a, f, 0.55), f], false, 6);
  // Tårna griper om kvisten framifrån.
  const toe = (dx: number, dy: number, bow: number) => curve([f, add(f, V(dx * 0.62, bow)), add(f, V(dx, dy))], false, 5);
  const toes: P[][] = [toe(-0.048, 0.03, -0.003), toe(-0.019, 0.035, 0.005), toe(0.013, 0.033, 0.005)];
  const tw = w * 0.88;
  for (const t of toes) stroke(t, tw + edge * 2, outline);
  stroke(shank, w + edge * 2, outline);
  stroke(shank, w, c ?? paper);
  for (const t of toes) stroke(t, tw, c ?? paper);
  // Fjäll på tarsen och klor.
  for (let i = 1; i < 6; i++) {
    const p = mixP(a, f, 0.3 + i * 0.11);
    stroke([add(p, V(-w * 0.4, 0)), add(p, V(w * 0.3, 0.003))], edge * 0.7, rgba(pen.line ? outline : pen.st.ink, 0.45));
  }
  for (const t of toes) {
    const e = t[t.length - 1]!;
    stroke([e, add(e, V(-0.002, 0.008))], w * 0.4, outline);
  }
  void seed;
}

/**
 * Ritar en fågel. o: { x, y (där fötterna griper kvisten), size (kroppslängd px), id, st, seed, flip }
 */
export function drawBird(ctx: CanvasRenderingContext2D, o: { id: string; x: number; y: number; size: number; st: Style; seed?: number; flip?: boolean }): void {
  const b = BIRDS[o.id];
  if (!b) return;
  // Kroppen sänks mot kvisten (LOW); fötterna står kvar.
  const pen = new Pen(ctx, o.st, o.x, o.y + LOW * o.size, o.size, o.flip ? -1 : 1, o.seed ?? 3);
  const top = curve(pts(b.top), false, 7);
  const bottom = curve(pts(b.bottom), false, 7);
  pen.setBody(top, bottom);
  const hc = V(...b.head.c);
  const hr = b.head.r;
  const ht = b.head.tilt ?? 0;
  const H = (u: number, v: number): P => {
    const [x, y] = [u * hr, v * hr];
    return V(hc.x + x * Math.cos(ht) - y * Math.sin(ht), hc.y + x * Math.sin(ht) + y * Math.cos(ht));
  };
  const f = (poly: P[], color: string, seed: number, fo: FieldOpts = {}) => pen.field(poly, color, seed, fo);
  const marks = (light: boolean) => (poly: P[], color: string, seed: number, m: { n: number; len: number; w: number; alpha?: number }) => {
    // I linjeteckning blir mörka spolar tuschstreck och ljusa prickar papperets färg.
    const c = pen.col(color);
    for (const [i, p] of scatter(poly, m.n, pen.seed * 37 + seed * 13 + 2).entries()) {
      const d = pen.flow(p);
      if (pen.line && light) pen.knock(quill(p, add(p, mul(d, m.len)), m.w));
      else if (pen.line) pen.ink([p, add(p, mul(d, m.len))], 400 + i, 0.7);
      else if (light) pen.fill(quill(p, add(p, mul(d, m.len)), m.w), color, m.alpha ?? 0.92);
      else pen.barb(p, d, m.len, m.w, c, m.alpha ?? 0.85);
    }
  };
  const k: Kit = {
    pen,
    H,
    HP: (xs) => curve(xs.map(([u, v]) => H(u, v)), true, 5),
    B: (xs) => curve(pts(xs), true, 5),
    f,
    streaks: marks(false),
    spots: marks(true),
    top,
    bottom,
  };
  const lw = b.legs.w ?? 0.0135;

  drawLeg(pen, b.legs.far, b.legs.color, lw, 1, true);
  drawTail(pen, b.tail, b.base);

  // Kroppen
  pen.knock(pen.body);
  pen.clipBody(() => {
    if (pen.line) f(pen.body, b.base, 5, { len: 0.055 });
    pen.fill(pen.body, b.base, 0.96);
    pen.speckle(pen.body, b.base, 5, 0.055, 0.45, 0.45);
    b.paint(k);
    // Rundning: skugga längs buken och bak, dager på bröstet.
    const sh = pen.col(b.shadow ?? shade(b.base, 0.35));
    pen.shadeAlong(bottom, 0.15, sh, 0.5);
    pen.shadeAlong(bottom, 0.07, sh, 0.35);
  });
  const W = drawWing(pen, b.wing, k, b);
  if (b.afterWing) b.afterWing(k, W);

  // Huvudet
  pen.clipBody(() => {
    const whole = k.HP([[-1.2, -0.3], [-0.85, -1.05], [0, -1.3], [0.85, -1.1], [1.18, -0.5], [1.1, 0.2], [0.68, 0.78], [0, 1.02], [-0.7, 1.0], [-1.2, 0.6]]);
    f(whole, b.headBase, 9, { len: 0.045, texture: 0.25 });
    b.face(k);
    // Dager på hjässan och skugga under kinden ger huvudet rundning.
    pen.glow(H(-0.15, -0.62), hr * 0.85, "#FFFFFF", 0.2, "source-over", 0.5, -0.1);
    pen.glow(H(0.3, 1.0), hr * 0.9, pen.col(b.shadow ?? shade(b.base, 0.35)), 0.22, "multiply", 0.6, 0.2);
  });
  pen.grain(pen.body, 0.16);

  // Kontur
  pen.ink(top, 20, 0.8, { alpha: pen.line ? 1 : 0.85 });
  pen.ink(bottom, 21, 0.75, { alpha: pen.line ? 1 : 0.7 });

  drawBeak(pen, b.beak, H, hr);
  drawEye(pen, b, H, hr);

  // Närmaste benet: låret i bukens färg och tarsen framför kroppen.
  drawLeg(pen, b.legs.near, b.legs.color, lw, 2, false);
  downy(pen, V(...b.legs.near[0]), V(b.legs.near[1][0], b.legs.near[1][1] - LOW), b.legs.thigh ?? b.base);
}

/** Låret: dunfjädrar från buken ned över benets övre del. */
function downy(pen: Pen, a: P, foot: P, color: string): void {
  const r = rng(pen.seed * 19 + 7);
  const d = unit(sub(foot, a));
  const c = pen.line ? pen.st.paper : pen.col(color);
  const up = add(a, mul(d, -0.055));
  const n = pen.line ? 26 : 90;
  if (pen.line && darkness(color) > 0.72) return;
  if (pen.line) pen.knock(curve([add(up, V(-0.055, 0)), add(up, V(0.06, 0)), add(a, V(0.02, 0.03)), add(a, V(-0.022, 0.035))], true, 4));
  for (let i = 0; i < n; i++) {
    const q = i / n;
    const side = (r() - 0.5) * 2;
    const p = add(up, V(side * lerp(0.07, 0.02, q), q * 0.06));
    const dir = unit(V(d.x - side * 0.45, d.y));
    const L = lerp(0.034, 0.05, r());
    if (pen.line) pen.ink([p, add(p, mul(dir, L))], 300 + i, 0.4, { alpha: 0.8 });
    else pen.barb(p, dir, L, 0.0055, r() < 0.35 ? shade(c, 0.06 + r() * 0.08) : tint(c, r() * 0.14), lerp(0.22, 0.85, q), (r() - 0.5) * 0.3);
  }
}

function drawBeak(pen: Pen, bk: Beak, H: (u: number, v: number) => P, hr: number): void {
  const L = bk.len / hr;
  const h = bk.h / hr;
  const arch = bk.arch ?? 0.1;
  const dr = (bk.droop ?? 0.012) / hr;
  const u0 = -0.93;
  const v0 = 0.12;
  const tip = H(u0 - L, v0 + dr);
  const gape = H(u0 + 0.2, v0 + 0.07);
  const bez = (a: P, b: P, c: P, d: P): P[] =>
    Array.from({ length: 15 }, (_, i) => {
      const t = i / 14;
      const m = 1 - t;
      return V(m * m * m * a.x + 3 * m * m * t * b.x + 3 * m * t * t * c.x + t * t * t * d.x, m * m * m * a.y + 3 * m * m * t * b.y + 3 * m * t * t * c.y + t * t * t * d.y);
    });
  const upper = bez(H(u0 + 0.1, v0 - h * 0.58), H(u0 - L * 0.4, v0 - h * (0.52 + arch * 0.35)), H(u0 - L * 0.9, v0 - h * (0.1 + arch * 0.8) + dr), tip);
  const mid = curve([tip, H(u0 - L * 0.5, v0 + dr * 0.45), H(u0 - L * 0.05, v0 + 0.015), gape], false, 5);
  const lower = bez(tip, H(u0 - L * 0.72, v0 + h * (0.12 + arch * 0.35) + dr), H(u0 - L * 0.3, v0 + h * (0.36 + arch * 0.12)), H(u0 + 0.12, v0 + h * 0.44));
  const upPoly = [...upper, ...mid];
  const loPoly = [...lower, gape, ...[...mid].reverse()];
  pen.knock([...upper, ...[...lower].slice(1), gape]);
  const c = pen.col(bk.color);
  if (!pen.line) {
    pen.fill(loPoly, bk.lower ?? tint(bk.color, 0.14));
    pen.fill(upPoly, bk.color);
    pen.clip(upPoly, () => {
      // Dager längs näbbryggen.
      pen.path(upper, false);
      pen.ctx.strokeStyle = rgba(tint(c, 0.55), 0.6);
      pen.ctx.lineWidth = bk.h * 0.3 * pen.S;
      pen.ctx.stroke();
    });
    pen.clip(loPoly, () => pen.shadeAlong(lower, bk.h * 0.35, shade(c, 0.4), 0.35));
  } else if (darkness(bk.color) > 0.5) {
    pen.clip(upPoly, () => pen.hatch(upPoly, darkness(bk.color) * 0.8, 3, 0.04));
  }
  pen.ink(upper, 41, 0.7);
  pen.ink(lower, 42, 0.65);
  pen.ink(mid, 43, 0.5, { alpha: 0.9 });
  // Näsborren.
  pen.dot(H(u0 - L * 0.1, v0 - h * 0.2), 0.005, pen.line ? pen.st.lineColor ?? pen.st.ink : shade(c, 0.55), 0.8);
}

function drawEye(pen: Pen, b: Bird, H: (u: number, v: number) => P, hr: number): void {
  const e = b.eye ?? {};
  const at = H(...(e.at ?? ([-0.33, -0.14] as Pt)));
  const r = e.r ?? hr * 0.145;
  const line = pen.st.lineColor ?? pen.st.ink;
  if (pen.line) {
    pen.dot(at, r * 1.35, pen.st.paper);
    pen.dot(at, r * 1.2, line);
    pen.dot(at, r * 1.05, pen.st.paper);
    pen.dot(at, r * 0.92, line);
  } else {
    pen.dot(at, r * (1.16 + (e.ringW ?? 0)), pen.col(e.ring ?? "#6A6460"), 0.9);
    if (e.iris) {
      pen.dot(at, r * 1.02, pen.col(e.iris));
      pen.dot(at, r * 0.6, "#0E0D0D");
    } else {
      pen.dot(at, r, "#14110F");
      // Varm glans i irisens nederkant.
      pen.dot(add(at, V(r * 0.12, r * 0.3)), r * 0.5, "#4A3428", 0.55);
    }
  }
  pen.dot(add(at, V(-r * 0.32, -r * 0.36)), r * 0.27, "#FFFFFF", 0.95);
}
