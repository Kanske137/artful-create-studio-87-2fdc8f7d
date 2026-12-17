// Ritar molekyler (strukturformel eller kulor och pinnar) och atomer
// (skalmodell) i kod, i Arthenas egen stil. Koordinaterna kommer från
// RDKit (data.ts); ritningen är vår egen.
import { ELEMENTS } from "@/lib/elements/data";
import type { MoleculeDefaults } from "@/lib/template-schema";
import { MOLECULES, type MolAtom, type MolGraph, type MoleculeData } from "./data";

type Ctx = CanvasRenderingContext2D;
export type Box = { x: number; y: number; w: number; h: number };

export interface MolStyle {
  mode: "skeletal" | "ballstick";
  /** Bindningarnas färg. */
  line: string;
  /** Linjebredd som andel av bindningslängden. */
  lineW?: number;
  /** Etiketter (O, N, OH …). */
  label: string;
  labelFont: string;
  labelWeight?: number;
  /** Färg per grundämne för etiketter (skeletal) och kulor (ballstick). */
  colors?: Partial<Record<string, string>>;
  /** Kulornas kant och text (ballstick). */
  ballStroke?: string;
  ballText?: string;
  /** Största bindningslängd i px (små molekyler blir inte jättestora). */
  maxBond?: number;
  /** Vrid molekylen (grader, helst multiplar av 30 så bindningarna ser raka ut). */
  rotate?: number;
}

export const PASTEL_ATOMS: Record<string, string> = {
  C: "#4E5560",
  O: "#D9776A",
  N: "#6E92C4",
  S: "#E4BE57",
  H: "#F6F2EA",
};

const SUB = "₀₁₂₃₄₅₆₇₈₉";
/** C8H10N4O2 → C₈H₁₀N₄O₂ */
export function prettyFormula(f: string): string {
  return f.replace(/\d/g, (d) => SUB[Number(d)]!);
}

interface Placed {
  x: number;
  y: number;
  atom: MolAtom;
  label: string | null;
  /** Väte till vänster ("HO") i stället för höger ("OH"). */
  hLeft: boolean;
  /** Etikettens halva bredd i bindningslängder (för att korta bindningar). */
  gap: number;
}

function graphOf(mol: MoleculeData, mode: MolStyle["mode"], rotate = 0): MolGraph {
  // Vatten och andra molekyler med en enda tung atom ritas med vätena utsatta
  // (H–O–H), annars blir strukturformeln bara en ensam etikett.
  const useFull = (mode === "ballstick" || mol.skeletal.atoms.length === 1) && mol.full;
  const g = useFull ? mol.full! : mol.skeletal;
  if (!rotate) return g;
  const a = (rotate * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const R = (x: number, y: number): [number, number] => [x * c - y * s, x * s + y * c];
  return {
    atoms: g.atoms.map((at) => {
      const [x, y] = R(at.x, at.y);
      return { ...at, x, y };
    }),
    bonds: g.bonds.map((b) => (b.c ? { ...b, c: R(b.c[0], b.c[1]) } : b)),
  };
}

function neighbors(g: MolGraph, i: number): number[] {
  const out: number[] = [];
  for (const b of g.bonds) {
    if (b.a === i) out.push(b.b);
    else if (b.b === i) out.push(b.a);
  }
  return out;
}

function bounds(g: MolGraph) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const a of g.atoms) {
    x0 = Math.min(x0, a.x);
    y0 = Math.min(y0, a.y);
    x1 = Math.max(x1, a.x);
    y1 = Math.max(y1, a.y);
  }
  return { x0, y0, x1, y1 };
}

/** Molekylens storlek i bindningslängder (med marginal för etiketter). */
export function moleculeSpan(mol: MoleculeData, mode: MolStyle["mode"] = "skeletal", rotate = 0): { w: number; h: number } {
  const b = bounds(graphOf(mol, mode, rotate));
  return { w: b.x1 - b.x0 + 1.2, h: b.y1 - b.y0 + 1.2 };
}

/** Etikettens text (OH, H₂N …) och om vätet står till vänster om grundämnet. */
function labelOf(g: MolGraph, i: number, mode: MolStyle["mode"]): { label: string | null; hLeft: boolean } {
  const atom = g.atoms[i]!;
  const showLabel = mode === "skeletal" && (atom.el !== "C" || atom.q !== 0 || g.atoms.length === 1);
  if (!showLabel) return { label: null, hLeft: false };
  const nb = neighbors(g, i);
  const dx = nb.reduce((sum, j) => sum + (g.atoms[j]!.x - atom.x), 0);
  const hLeft = nb.length > 0 && dx > 0.2;
  const hs = atom.h > 0 ? (atom.h > 1 ? `H${SUB[atom.h]}` : "H") : "";
  let label = hLeft && hs ? `${hs}${atom.el}` : `${atom.el}${hs}`;
  if (atom.q) label += atom.q > 0 ? "⁺" : "⁻";
  return { label, hLeft };
}

/** Etiketternas storlek i bindningslängder och luft runt det som ritas. */
const LABEL_SIZE = 0.42;
const LABEL_HALF_H = 0.3;
const EDGE = 0.12;
const MAX_BOND_SHORT = 0.25;

/** Ritar molekylen centrerad och så stor som möjligt i box. Etiketter och kulor
 *  räknas med, så att inget hamnar utanför rutan (och tryckfilen). Returnerar
 *  bindningslängden i px och ritad ruta. */
export function drawMolecule(ctx: Ctx, mol: MoleculeData, box: Box, s: MolStyle): { bond: number; drawn: Box } {
  const g = graphOf(mol, s.mode, s.rotate);
  const bb = bounds(g);
  const pad = s.mode === "ballstick" ? 0.7 : 0.6;
  const labels = g.atoms.map((_, i) => labelOf(g, i, s.mode));

  // Ritad yta i bindningslängder: atomerna med marginal, men aldrig mindre än
  // etiketterna (mätta i labelFont) eller kulorna.
  let x0 = bb.x0 - pad;
  let x1 = bb.x1 + pad;
  let y0 = bb.y0 - pad;
  let y1 = bb.y1 + pad;
  ctx.save();
  ctx.font = `${s.labelWeight ?? 500} 100px "${s.labelFont}"`;
  const k = LABEL_SIZE / 100;
  g.atoms.forEach((atom, i) => {
    let left = 0;
    let right = 0;
    let half = 0;
    if (s.mode === "ballstick") {
      left = right = half = (atom.el === "H" ? 0.2 : 0.3) + 0.03;
    } else {
      const { label, hLeft } = labels[i]!;
      if (!label) return;
      const elW = ctx.measureText(atom.el).width * k;
      const rest = hLeft ? label.slice(0, label.length - atom.el.length) : label.slice(atom.el.length);
      const restW = rest ? ctx.measureText(rest).width * k : 0;
      left = elW / 2 + (hLeft ? restW : 0);
      right = elW / 2 + (hLeft ? 0 : restW);
      half = LABEL_HALF_H;
    }
    x0 = Math.min(x0, atom.x - left - EDGE);
    x1 = Math.max(x1, atom.x + right + EDGE);
    y0 = Math.min(y0, atom.y - half - EDGE);
    y1 = Math.max(y1, atom.y + half + EDGE);
  });
  ctx.restore();

  // Små molekyler (vatten) blir inte större än de vanliga: högst en fjärdedel
  // av rutans kortsida per bindning om stilen inte säger annat.
  const bond = Math.min(box.w / (x1 - x0), box.h / (y1 - y0), s.maxBond ?? MAX_BOND_SHORT * Math.min(box.w, box.h));
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const P = (a: MolAtom) => ({ x: cx + (a.x - mx) * bond, y: cy + (a.y - my) * bond });

  const placed: Placed[] = g.atoms.map((atom, i) => {
    const p = P(atom);
    const { label, hLeft } = labels[i]!;
    const gap = label ? 0.3 : 0;
    return { x: p.x, y: p.y, atom, label, hLeft, gap };
  });

  const lw = Math.max(1, bond * (s.lineW ?? (s.mode === "ballstick" ? 0.1 : 0.055)));
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = s.line;
  ctx.lineWidth = lw;

  const seg = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  for (const b of g.bonds) {
    const A = placed[b.a]!;
    const B = placed[b.b]!;
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    // Korta av vid etiketter (strukturformel) eller kulor (kulor och pinnar).
    const cutA = s.mode === "ballstick" ? 0 : A.gap * bond;
    const cutB = s.mode === "ballstick" ? 0 : B.gap * bond;
    const ax = A.x + ux * cutA;
    const ay = A.y + uy * cutA;
    const bx = B.x - ux * cutB;
    const by = B.y - uy * cutB;
    const nx = -uy;
    const ny = ux;
    if (b.o === 1) {
      seg(ax, ay, bx, by);
    } else if (b.o === 2 && b.c && s.mode === "skeletal") {
      // Dubbelbindning i ring: andra linjen innanför ringen, lite kortare.
      seg(ax, ay, bx, by);
      const rcx = cx + (b.c[0] - mx) * bond;
      const rcy = cy + (b.c[1] - my) * bond;
      const side = Math.sign((rcx - (ax + bx) / 2) * nx + (rcy - (ay + by) / 2) * ny) || 1;
      const off = bond * 0.17 * side;
      const sh = bond * 0.14;
      seg(ax + nx * off + ux * sh, ay + ny * off + uy * sh, bx + nx * off - ux * sh, by + ny * off - uy * sh);
    } else if (b.o === 2) {
      const off = bond * (s.mode === "ballstick" ? 0.08 : 0.085);
      if (s.mode === "ballstick") ctx.lineWidth = lw * 0.62;
      seg(ax + nx * off, ay + ny * off, bx + nx * off, by + ny * off);
      seg(ax - nx * off, ay - ny * off, bx - nx * off, by - ny * off);
      ctx.lineWidth = lw;
    } else {
      const off = bond * 0.12;
      seg(ax, ay, bx, by);
      seg(ax + nx * off, ay + ny * off, bx + nx * off, by + ny * off);
      seg(ax - nx * off, ay - ny * off, bx - nx * off, by - ny * off);
    }
  }

  if (s.mode === "ballstick") {
    for (const a of placed) {
      const el = a.atom.el;
      const r = bond * (el === "H" ? 0.2 : 0.3);
      ctx.beginPath();
      ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
      ctx.fillStyle = s.colors?.[el] ?? PASTEL_ATOMS[el] ?? "#9AA0A6";
      ctx.fill();
      if (s.ballStroke) {
        ctx.lineWidth = Math.max(1, bond * 0.03);
        ctx.strokeStyle = s.ballStroke;
        ctx.stroke();
      }
      // Liten högdager.
      ctx.beginPath();
      ctx.arc(a.x - r * 0.32, a.y - r * 0.32, r * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.fill();
      if (el !== "H" && el !== "C" && s.ballText) {
        ctx.fillStyle = s.ballText;
        ctx.font = `${s.labelWeight ?? 600} ${r * 0.95}px "${s.labelFont}"`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(el, a.x, a.y + r * 0.04);
      }
    }
  } else {
    const size = bond * LABEL_SIZE;
    ctx.textBaseline = "middle";
    for (const a of placed) {
      if (!a.label) continue;
      ctx.fillStyle = s.colors?.[a.atom.el] ?? s.label;
      ctx.font = `${s.labelWeight ?? 500} ${size}px "${s.labelFont}"`;
      // Grundämnet centreras på atomen; väte och siffror hänger på bredvid.
      const el = a.atom.el;
      const elW = ctx.measureText(el).width;
      if (a.label === el) {
        ctx.textAlign = "center";
        ctx.fillText(el, a.x, a.y);
        continue;
      }
      ctx.textAlign = "left";
      const rest = a.hLeft ? a.label.slice(0, a.label.length - el.length) : a.label.slice(el.length);
      const restW = ctx.measureText(rest).width;
      if (a.hLeft) {
        ctx.fillText(rest, a.x - elW / 2 - restW, a.y);
        ctx.fillText(el, a.x - elW / 2, a.y);
      } else {
        ctx.fillText(el, a.x - elW / 2, a.y);
        ctx.fillText(rest, a.x + elW / 2, a.y);
      }
    }
  }
  ctx.restore();
  return { bond, drawn: { x: cx + (x0 - mx) * bond, y: cy + (y0 - my) * bond, w: (x1 - x0) * bond, h: (y1 - y0) * bond } };
}

// ------------------------------------------------------------ atomen

export interface AtomStyle {
  orbit: string;
  orbitW: number;
  electron: string;
  nucleus: string;
  symbol: string;
  symbolFont: string;
  /** Elektronernas storlek som andel av radien. */
  electronR?: number;
  /** Klassisk atomsymbol: tre elliptiska banor i stället för skal. */
  classic?: boolean;
}

/** Skalmodell (Bohr) för grundämne z: kärna med symbol och elektronskal. */
export function drawAtom(ctx: Ctx, z: number, cx: number, cy: number, R: number, s: AtomStyle): void {
  const el = ELEMENTS[z - 1];
  if (!el) return;
  ctx.save();
  const nucleusR = R * (s.classic ? 0.2 : 0.15);
  if (s.classic) {
    ctx.strokeStyle = s.orbit;
    ctx.lineWidth = s.orbitW;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, R, R * 0.36, (k * Math.PI) / 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3;
      const t = 0.35 + k * 0.9;
      const ex = Math.cos(t) * R;
      const ey = Math.sin(t) * R * 0.36;
      ctx.beginPath();
      ctx.arc(cx + ex * Math.cos(a) - ey * Math.sin(a), cy + ex * Math.sin(a) + ey * Math.cos(a), R * (s.electronR ?? 0.035), 0, Math.PI * 2);
      ctx.fillStyle = s.electron;
      ctx.fill();
    }
  } else {
    const n = el.shells.length;
    for (let k = 0; k < n; k++) {
      const r = nucleusR * 1.6 + ((R - nucleusR * 1.6) * (k + 1)) / n;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = s.orbit;
      ctx.lineWidth = s.orbitW;
      ctx.stroke();
      const e = el.shells[k]!;
      const er = Math.min(R * (s.electronR ?? 0.028), (Math.PI * r) / Math.max(e, 1) * 0.32);
      for (let i = 0; i < e; i++) {
        const a = -Math.PI / 2 + k * 0.35 + (i * Math.PI * 2) / e;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, er, 0, Math.PI * 2);
        ctx.fillStyle = s.electron;
        ctx.fill();
      }
    }
  }
  ctx.beginPath();
  ctx.arc(cx, cy, nucleusR, 0, Math.PI * 2);
  ctx.fillStyle = s.nucleus;
  ctx.fill();
  ctx.fillStyle = s.symbol;
  ctx.font = `600 ${nucleusR * 0.95}px "${s.symbolFont}"`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(el.symbol, cx, cy + nucleusR * 0.04);
  ctx.restore();
}

// ------------------------------------------------------------ lagret

/** Molekylen med detta id, annars koffein (ogiltigt eller borttaget id). */
export function resolveMolecule(id: string | undefined): MoleculeData {
  return (id && MOLECULES.find((m) => m.id === id)) || MOLECULES[0]!;
}

/** Ett hjärta centrerat i (cx, cy). */
function drawHeart(ctx: Ctx, cx: number, cy: number, s: number, color: string): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.35);
  ctx.bezierCurveTo(cx - s * 0.9, cy - s * 0.25, cx - s * 0.45, cy - s * 0.85, cx, cy - s * 0.35);
  ctx.bezierCurveTo(cx + s * 0.45, cy - s * 0.85, cx + s * 0.9, cy - s * 0.25, cx, cy + s * 0.35);
  ctx.fill();
  ctx.restore();
}

/** Akvarellfläck: en polygon som deformeras rekursivt och läggs i många
 *  tunna lager med multiplicering (oberoende av upplösning). */
function wash(ctx: Ctx, cx: number, cy: number, r: number, color: string, seed: number): void {
  let sd = seed;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  type P = [number, number, number];
  const deform = (pts: P[], depth: number): P[] => {
    if (depth === 0) return pts;
    const out: P[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!;
      const b = pts[(i + 1) % pts.length]!;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const v = (a[2] + b[2]) / 2;
      out.push(a, [(a[0] + b[0]) / 2 + gauss() * len * v, (a[1] + b[1]) / 2 + gauss() * len * v, v * (0.8 + rnd() * 0.4)]);
    }
    return deform(out, depth - 1);
  };
  const base: P[] = [];
  for (let i = 0; i < 10; i++) {
    const t = (i / 10) * Math.PI * 2;
    const rr = r * (0.85 + rnd() * 0.3);
    base.push([cx + Math.cos(t) * rr, cy + Math.sin(t) * rr * 0.8, 0.35 + rnd() * 0.25]);
  }
  const shape = deform(base, 2);
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.016;
  for (let k = 0; k < 30; k++) {
    const poly = deform(shape, 3);
    ctx.beginPath();
    poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Fläckarnas plats och storlek i lagrets ruta (andel av bredden). */
const WASH_SPOTS: Array<[number, number, number, number]> = [
  [0.265, 0.333, 0.353, 11],
  [0.706, 0.286, 0.324, 23],
  [0.647, 0.738, 0.324, 37],
  [0.25, 0.81, 0.25, 53],
];

export function molStyleOf(d: MoleculeDefaults, short: number): MolStyle {
  const colors: Partial<Record<string, string>> = {};
  if (d.oxygen) colors.O = d.oxygen;
  if (d.nitrogen) colors.N = d.nitrogen;
  if (d.sulfur) colors.S = d.sulfur;
  return {
    mode: d.mode,
    line: d.line,
    label: d.label,
    labelFont: d.labelFont,
    labelWeight: d.labelWeight,
    colors,
    lineW: d.lineW,
    maxBond: d.maxBondPct ? d.maxBondPct * short : undefined,
    rotate: d.rotate,
    ballText: d.ballText,
    ballStroke: d.ballStroke,
  };
}

/** Ritar molekyllagret i `rect` (samma funktion i editorn och tryckfilen). */
export function drawMoleculeLayer(ctx: Ctx, rect: Box, d: MoleculeDefaults): void {
  const short = Math.min(rect.w, rect.h);
  if (d.layout === "atom") {
    const R = short * 0.46;
    drawAtom(ctx, d.element, rect.x + rect.w / 2, rect.y + rect.h / 2, R, {
      orbit: d.orbit,
      orbitW: Math.max(1, R * 0.0072),
      electron: d.electron,
      nucleus: d.nucleus,
      symbol: d.symbolColor,
      symbolFont: d.labelFont,
      electronR: 0.035,
    });
    return;
  }
  const st = molStyleOf(d, short);
  if (d.layout === "pair") {
    const w = rect.w * 0.44;
    drawMolecule(ctx, resolveMolecule(d.molecule), { x: rect.x, y: rect.y, w, h: rect.h }, st);
    drawMolecule(ctx, resolveMolecule(d.molecule2), { x: rect.x + rect.w - w, y: rect.y, w, h: rect.h }, st);
    if (d.heart) drawHeart(ctx, rect.x + rect.w / 2, rect.y + rect.h / 2, short * 0.075, d.heart);
    return;
  }
  if (d.wash?.length) {
    WASH_SPOTS.forEach(([fx, fy, fr, seed], i) => {
      const c = d.wash![i % d.wash!.length]!;
      wash(ctx, rect.x + fx * rect.w, rect.y + fy * rect.h, fr * rect.w, c, seed);
    });
  }
  drawMolecule(ctx, resolveMolecule(d.molecule), rect, st);
}

/** Ladda lagrets typsnitt innan ritning (annars reservtypsnitt i första bilden). */
export async function ensureMoleculeFonts(d: MoleculeDefaults): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load(`${d.labelWeight} 40px "${d.labelFont}"`, "OHNC"),
      document.fonts.load(`600 40px "${d.labelFont}"`, "OHNC"),
    ]);
  } catch {
    /* reservtypsnitt hellre än krasch */
  }
}
