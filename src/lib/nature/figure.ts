// Artens bild: ritas i kod (akvarell och tusch, linjeteckning, vintage eller
// pressad) och placeras i en ruta. Varje art ritas i en egen enhet (stjälkens
// höjd, fågelns kroppslängd, fiskens längd …) runt en ankarpunkt i origo;
// FIGURE_BOX (bbox.ts) säger hur stor bilden blir i den enheten, så att den
// kan skalas in i rutan utan att något hamnar utanför.
import { drawBird } from "./draw/birds";
import { drawHedgehog, drawPeacock } from "./draw/creatures";
import { drawFox, drawHare, drawMoose, drawOwl, drawRoeDeer, drawSquirrel } from "./draw/mammals";
import { drawBrimstone, drawBumblebee, drawLadybird } from "./draw/insects";
import { drawFish } from "./draw/fish";
import { V, drawFlower, ink, makeStyle, type Mode, type P, type Style } from "./draw/flowers";
import { FIGURE_BOX, type Box } from "./bbox";
import type { Species } from "./species";

export type FigureMode = Mode | "pressed";
/** "main": artens bild. "alt": andra figuren på skolplanschen (fjärilens undersida,
 *  blomman i närbild i en cirkel, annars samma djur som linjeteckning). */
export type FigureVariant = "main" | "alt";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Blommornas form: blomhuvudets storlek i förhållande till stjälkens höjd, frö m.m. */
interface FlowerShape {
  r: number;
  seed: number;
  dx?: number;
  bend?: number;
  leafScale?: number;
}
const FLOWER: Record<string, FlowerShape> = {
  snodroppe: { r: 0.24, seed: 10 },
  viol: { r: 0.24, seed: 11 },
  pasklilja: { r: 0.24, seed: 12 },
  tusenskona: { r: 0.24, seed: 13 },
  liljekonvalj: { r: 0.24, seed: 14 },
  vallmo: { r: 0.24, seed: 17 },
  ringblomma: { r: 0.24, seed: 19 },
  jarnek: { r: 0.24, seed: 21 },
  gullviva: { r: 0.233, seed: 7, leafScale: 0.95 },
  kungsangslilja: { r: 0.268, seed: 11 },
  prastkrage: { r: 0.21, seed: 21 },
  blaklocka: { r: 0.2, seed: 41 },
  blaklint: { r: 0.216, seed: 51 },
  linnea: { r: 0.24, seed: 23 },
  fjallsippa: { r: 0.24, seed: 24 },
  skogsstjarna: { r: 0.24, seed: 25 },
  vitsippa: { r: 0.2, seed: 26 },
  blasippa: { r: 0.21, seed: 27 },
};
/** Blomhuvudets storlek per art (används av mätningen i zz-measure). */
export const FLOWER_R: Record<string, number> = Object.fromEntries(Object.entries(FLOWER).map(([k, v]) => [k, v.r]));
const BIRD_SEED: Record<string, number> = { talgoxe: 11, blames: 12, domherre: 13, rodhake: 14, kattuggla: 15, koltrast: 16, bofink: 17 };
const FISH_SEED: Record<string, number> = { gadda: 3, abborre: 4, oring: 5, gos: 6, lax: 7 };

/** Fjärilar har en egen andra bild (undersidan); övriga djur visas då som linjeteckning. */
const OWN_ALT = new Set(["pafageloga", "citronfjaril"]);
export function hasOwnAlt(s: Species): boolean {
  return OWN_ALT.has(s.id);
}

/** Ritningens färger och papper. */
export interface FigureStyle {
  mode: FigureMode;
  paper: string;
  lineColor?: string;
  /** Linjebredd i förhållande till en 900 px bred tavla (framsidans kortsida / 900). */
  scale: number;
}

function styleFor(fs: FigureStyle, forceLine = false): Style {
  const mode: Mode = forceLine ? "line" : fs.mode === "pressed" ? "vintage" : fs.mode;
  return makeStyle(mode, { paper: fs.paper, lineColor: fs.lineColor, scale: fs.scale });
}

/** Två stjälkar som på herbarieark: geometri i enheter (stjälk 1 har höjden 1). */
const PRESSED = {
  a: { base: V(0, 0), head: V(0.206, -1), r: 0.165, seed: 51, bend: 0.06 },
  b: { base: V(0.088, 0.029), head: V(-0.103, -0.794), r: 0.135, seed: 53, bend: -0.1, leafScale: 0.85 },
};

function flowerSpec(id: string, unit: number) {
  const f = FLOWER[id] ?? { r: 0.24, seed: 10 };
  return {
    base: V(0, 0),
    head: V((f.dx ?? 0.02) * unit, -unit),
    size: f.r * unit,
    bend: f.bend,
    seed: f.seed,
    leafScale: f.leafScale,
  };
}

/** Ritar arten runt origo i enheten `unit` (px). Kvist för fåglar och skugga för däggdjur ingår om `staging`. */
export function drawUnitFigure(ctx: CanvasRenderingContext2D, s: Species, unit: number, fs: FigureStyle, variant: FigureVariant, staging = true): void {
  const line = variant === "alt" && s.group !== "flower" && !hasOwnAlt(s);
  const st = styleFor(fs, line);
  switch (s.group) {
    case "flower": {
      if (fs.mode === "pressed") {
        for (const k of ["a", "b"] as const) {
          const p = PRESSED[k];
          drawFlower(
            ctx,
            s.id,
            {
              base: V(p.base.x * unit, p.base.y * unit),
              head: V(p.head.x * unit, p.head.y * unit),
              size: p.r * unit,
              seed: p.seed,
              bend: p.bend,
              leafScale: "leafScale" in p ? p.leafScale : undefined,
            },
            st,
          );
        }
        if (staging) drawTapes(ctx, unit);
        return;
      }
      drawFlower(ctx, s.id, flowerSpec(s.id, unit), st);
      return;
    }
    case "bird": {
      // Ugglan sitter upprätt (enheten är höjden): kortare kvist.
      if (staging) drawTwig(ctx, unit, st, s.upright ? 0.55 : 0.95);
      if (s.id === "kattuggla") drawOwl(ctx, { x: 0, y: 0, size: unit, st, seed: BIRD_SEED[s.id] });
      else drawBird(ctx, { id: s.id, x: 0, y: 0, size: unit, st, seed: BIRD_SEED[s.id] ?? 11 });
      return;
    }
    case "fish":
      drawFish(ctx, { id: s.id, x: 0, y: 0, L: unit, st, seed: FISH_SEED[s.id] ?? 3 });
      return;
    case "mammal": {
      const o = { x: 0, y: 0, size: unit, st };
      if (staging && st.mode !== "line") groundShadow(ctx, SHADOW[s.id]?.[0] ?? 0, unit * 0.01, unit * (SHADOW[s.id]?.[1] ?? 0.5), unit * 0.06);
      if (s.id === "ekorre") drawSquirrel(ctx, { ...o, seed: 31 });
      else if (s.id === "rav") drawFox(ctx, { ...o, seed: 32 });
      else if (s.id === "radjur") drawRoeDeer(ctx, { ...o, seed: 33 });
      else if (s.id === "alg") drawMoose(ctx, { ...o, seed: 34 });
      else if (s.id === "falthare") drawHare(ctx, { ...o, seed: 35 });
      else drawHedgehog(ctx, { ...o, seed: 5, spines: st.mode === "line" ? 480 : undefined });
      return;
    }
    case "insect": {
      const view = variant === "alt" ? "closed" : "open";
      if (s.id === "citronfjaril") drawBrimstone(ctx, { x: 0, y: 0, size: unit, st, seed: 41, view });
      else if (s.id === "humla") drawBumblebee(ctx, { x: 0, y: 0, size: unit, st, seed: 42 });
      else if (s.id === "nyckelpiga") drawLadybird(ctx, { x: 0, y: 0, size: unit, st, seed: 43 });
      else drawPeacock(ctx, { x: 0, y: 0, size: unit, st, seed: 9, view });
      return;
    }
  }
}

/** Skuggan under däggdjuren: mitt (x) och halva bredden, i enheter. */
const SHADOW: Record<string, [number, number]> = {
  ekorre: [0.04, 0.38],
  rav: [0.09, 0.44],
  radjur: [0.11, 0.38],
  alg: [0.12, 0.4],
  falthare: [0.08, 0.46],
};

/** Kvisten fågeln sitter på (som på förslaget Naturlig storlek). */
function drawTwig(ctx: CanvasRenderingContext2D, unit: number, st: Style, half = 0.95): void {
  const pts: P[] = [];
  for (let i = 0; i <= 20; i++) pts.push(V(-half * unit + (i / 20) * 2 * half * unit, Math.sin(i / 3) * unit * 0.012));
  ink(ctx, pts, st, 4, { w: 3.4 * Math.max(0.6, Math.min(1.6, unit / (270 * st.scale))), color: st.mode === "line" ? undefined : "#6B5A4C" });
}

function groundShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a = 0.12): void {
  const g = ctx.createRadialGradient(x, y / (ry / rx), 0, x, y / (ry / rx), rx);
  g.addColorStop(0, `rgba(60,48,40,${a})`);
  g.addColorStop(1, "rgba(60,48,40,0)");
  ctx.save();
  ctx.scale(1, ry / rx);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y / (ry / rx), rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Tejpbitar över stjälkarna på herbariearket. */
function drawTapes(ctx: CanvasRenderingContext2D, unit: number): void {
  const along = (k: "a" | "b", t: number): P => {
    const p = PRESSED[k];
    return V((p.base.x + (p.head.x - p.base.x) * t) * unit, (p.base.y + (p.head.y - p.base.y) * t) * unit);
  };
  const tapes: Array<[P, number, number, number]> = [
    [along("a", 0.16), 0.132, 0.038, -0.5],
    [along("b", 0.33), 0.118, 0.035, 0.6],
    [along("a", 0.6), 0.118, 0.035, -0.3],
  ];
  for (const [c, w, h, a] of tapes) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(a);
    ctx.fillStyle = "rgba(236,226,205,0.85)";
    ctx.fillRect((-w / 2) * unit, (-h / 2) * unit, w * unit, h * unit);
    ctx.strokeStyle = "rgba(160,140,110,0.25)";
    ctx.lineWidth = Math.max(1, unit * 0.0016);
    ctx.strokeRect((-w / 2) * unit, (-h / 2) * unit, w * unit, h * unit);
    ctx.restore();
  }
}

// ------------------------------------------------------------ placering

export function figureKey(s: Species, mode: FigureMode, variant: FigureVariant): string {
  if (s.group === "flower" && mode === "pressed") return `${s.id}:pressed`;
  if (variant === "alt" && hasOwnAlt(s)) return `${s.id}:alt`;
  return s.id;
}

/** Bildens yta i enheter (med kvist/skugga) och själva artens yta (utan). */
export function figureBox(s: Species, mode: FigureMode, variant: FigureVariant): { all: Box; body: Box } {
  const hit = FIGURE_BOX[figureKey(s, mode, variant)] ?? FIGURE_BOX[s.id];
  if (hit) return hit;
  const b: Box = [-0.6, -1.1, 0.6, 0.05];
  return { all: b, body: b };
}

/** Artens verkliga mått (figureCm) ligger längs höjden (växter, ugglan, ekorren) eller bredden (övriga djur). */
export function realAxisIsHeight(s: Species): boolean {
  return s.group === "flower" || !!s.upright;
}

/** Kroppslängden mäts från nos till bak. Djur med svansen i profil har egna mått, i enheter. */
const LENGTH_SPAN: Record<string, [number, number]> = { rav: [-0.537, 0.46], falthare: [-0.527, 0.474] };
/** Var måttlinjen för längden börjar och slutar. */
export function lengthSpan(s: Species, body: readonly [number, number, number, number]): [number, number] {
  return LENGTH_SPAN[s.id] ?? [body[0], body[2]];
}

export const SCALE_STEPS = [1, 2, 5, 10, 20, 50, 100];
/** Små djur (humla, nyckelpiga) förstoras: 10:1, 5:1 eller 2:1. */
export const ENLARGE_STEPS = [10, 5, 2];

export interface FigurePlacement {
  /** Px per enhet. */
  unit: number;
  /** Ankarpunkten (origo i artens enhet) i px. */
  origin: P;
  /** Skala 1:n när bilden ritas i verklig storlek (scaleMode "true"); under 1 är förstoring (0,2 = 5:1). */
  scaleN: number | null;
  /** Bildens yta i px (med kvist/skugga). */
  rect: Rect;
}

export interface PlaceOpts {
  /** "fit": så stor som rutan tillåter. "true": i verklig storlek 1:1, 1:2, 1:5 … */
  scaleMode?: "fit" | "true";
  /** Px per mm på tavlan (krävs för "true"). */
  pxPerMm?: number;
  /** Lodrät placering i rutan. */
  valign?: "top" | "middle" | "bottom";
  /** Andel av rutan som får fyllas (0–1). */
  fill?: number;
}

/** Var och hur stor arten ritas i rutan. Hela bilden hamnar alltid inom rutan. */
export function placeFigure(s: Species, box: Rect, mode: FigureMode, variant: FigureVariant, o: PlaceOpts = {}): FigurePlacement {
  const { all, body } = figureBox(s, mode, variant);
  const fill = Math.max(0.05, Math.min(1, o.fill ?? 1));
  const bw = all[2] - all[0];
  const bh = all[3] - all[1];
  const fitUnit = Math.min((box.w * fill) / bw, (box.h * fill) / bh);
  let unit = fitUnit;
  let scaleN: number | null = null;
  if (o.scaleMode === "true" && o.pxPerMm && o.pxPerMm > 0) {
    // Px per enhet i verklig storlek: artens mått (cm) motsvarar kroppens bredd/höjd.
    const bodyUnits = realAxisIsHeight(s) ? body[3] - body[1] : body[2] - body[0];
    const trueUnit = (s.figureCm * 10 * o.pxPerMm) / bodyUnits;
    let n = SCALE_STEPS.find((k) => trueUnit / k <= fitUnit * 1.0001) ?? SCALE_STEPS[SCALE_STEPS.length - 1]!;
    // Mycket små djur blir knappt synliga i verklig storlek: förstora dem i stället.
    if (n === 1 && trueUnit < fitUnit * 0.3) {
      const m = ENLARGE_STEPS.find((k) => trueUnit * k <= fitUnit * 0.9);
      if (m) n = 1 / m;
    }
    unit = Math.min(fitUnit, trueUnit / n);
    scaleN = n;
  }
  const w = bw * unit;
  const h = bh * unit;
  const x = box.x + (box.w - w) / 2;
  const valign = o.valign ?? "middle";
  const y = valign === "top" ? box.y : valign === "bottom" ? box.y + box.h - h : box.y + (box.h - h) / 2;
  return { unit, origin: V(x - all[0] * unit, y - all[1] * unit), scaleN, rect: { x, y, w, h } };
}

/** Ritar arten i rutan enligt placeringen. */
export function drawFigure(ctx: CanvasRenderingContext2D, s: Species, place: FigurePlacement, fs: FigureStyle, variant: FigureVariant): void {
  ctx.save();
  ctx.translate(place.origin.x, place.origin.y);
  drawUnitFigure(ctx, s, place.unit, fs, variant);
  ctx.restore();
}

/** Blomman i närbild i en cirkel (skolplanschens andra figur). Ringen ritas i `ringColor`
 *  och ligger helt inom rutan. */
export function drawFlowerCloseUp(ctx: CanvasRenderingContext2D, s: Species, box: Rect, fs: FigureStyle, ringColor: string): void {
  const lw = Math.max(1, fs.scale * 1.4);
  const rc = Math.min(box.w, box.h) / 2 - lw;
  if (rc <= 0) return;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const fb = FIGURE_BOX[s.id];
  const r = FLOWER[s.id]?.r ?? 0.24;
  // Blomhuvudet (och det som hänger ihop med det överst i bilden) fyller cirkelns mitt.
  const [fx, fy, fw] = fb?.focus ?? [0.02, -1, r * 2.4];
  const unit = (1.5 * rc) / Math.max(fw, r * 2.4);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rc, 0, Math.PI * 2);
  ctx.fillStyle = fs.paper;
  ctx.fill();
  ctx.clip();
  ctx.translate(cx - fx * unit, cy - fy * unit);
  drawUnitFigure(ctx, s, unit, fs, "main", false);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(cx, cy, rc, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
