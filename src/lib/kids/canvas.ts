// Ritverktyg för barntavlorna: dukar utanför skärmen, korn, papper och
// enkla former. Fungerar i webbläsaren (förhandsvisning och tryckfil) och i
// testmiljön, där document.createElement("canvas") ger en riktig duk.
import { rgba, rng } from "./colors";

export type Ctx = CanvasRenderingContext2D;
export type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;

/** Ytan som ritas i lokala koordinater: (0, 0)–(W, H) är tavlans framsida.
 *  ox/oy/OW/OH är den yttre ytan (canvasens kant och utfall), som bakgrund
 *  och kullar fyller ut så att kanten aldrig blir tom. */
export interface Frame {
  W: number;
  H: number;
  ox: number;
  oy: number;
  OW: number;
  OH: number;
  /** Pixlar per millimeter på tavlan (kornets storlek). */
  pxPerMm: number;
}

export function makeCanvas(w: number, h: number): AnyCanvas {
  const W = Math.max(1, Math.ceil(w));
  const H = Math.max(1, Math.ceil(h));
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(W, H);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  return c;
}

export function ctx2d(c: AnyCanvas): Ctx {
  return c.getContext("2d") as unknown as Ctx;
}

// ------------------------------------------------------------ korn

const grainCache = new Map<string, AnyCanvas>();

/** Brusplatta med ljusa och mörka korn (genomskinlig i övrigt). */
export function grainTile(seed: number, density: number): AnyCanvas {
  const key = `${seed}-${density}`;
  const hit = grainCache.get(key);
  if (hit) return hit;
  const size = 128;
  const c = makeCanvas(size, size);
  const g = ctx2d(c);
  const img = g.createImageData(size, size);
  const r = rng(seed);
  for (let i = 0; i < size * size; i++) {
    const v = r();
    const a = v < 0.5 * density ? Math.floor(r() * 90) : 0;
    const s = r() < 0.5 ? 0 : 255;
    img.data[i * 4] = s;
    img.data[i * 4 + 1] = s;
    img.data[i * 4 + 2] = s;
    img.data[i * 4 + 3] = a;
  }
  g.putImageData(img, 0, 0);
  grainCache.set(key, c);
  return c;
}

/** Korn som ett mönster, skalat så att ett korn är ungefär 0,2 mm på tavlan. */
function grainPattern(ctx: Ctx, pxPerMm: number, seed: number, density: number): CanvasPattern | null {
  const pat = ctx.createPattern(grainTile(seed, density) as unknown as CanvasImageSource, "repeat");
  if (!pat) return null;
  const s = Math.max(0.6, pxPerMm * 0.2);
  if (typeof DOMMatrix !== "undefined" && pat.setTransform) pat.setTransform(new DOMMatrix([s, 0, 0, s, 0, 0]));
  return pat;
}

/** Lägger korn över det som redan är ritat i rutan (bara där det finns färg). */
export function grainOver(ctx: Ctx, x: number, y: number, w: number, h: number, alpha: number, seed: number, pxPerMm: number): void {
  const pat = grainPattern(ctx, pxPerMm, seed, 1);
  if (!pat) return;
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.globalAlpha = alpha;
  ctx.fillStyle = pat;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/** Papper: grundfärg, fint korn och en mjuk vinjett. Fyller hela ytan. */
export function paper(ctx: Ctx, f: Frame, bg: string, seed = 11): void {
  ctx.fillStyle = bg;
  ctx.fillRect(f.ox, f.oy, f.OW, f.OH);
  const pat = grainPattern(ctx, f.pxPerMm, seed, 0.6);
  if (pat) {
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = pat;
    ctx.fillRect(f.ox, f.oy, f.OW, f.OH);
    ctx.restore();
  }
  const g = ctx.createRadialGradient(f.W / 2, f.H / 2, Math.min(f.W, f.H) * 0.35, f.W / 2, f.H / 2, Math.max(f.W, f.H) * 0.8);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(60,40,20,0.07)");
  ctx.fillStyle = g;
  ctx.fillRect(f.ox, f.oy, f.OW, f.OH);
}

// ------------------------------------------------------------ former

export function ellipsePath(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2);
}

export function fillEllipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, rot = 0): void {
  ellipsePath(ctx, x, y, rx, ry, rot);
  ctx.fillStyle = color;
  ctx.fill();
}

export function circle(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  fillEllipse(ctx, x, y, r, r, color);
}

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export { rgba };
