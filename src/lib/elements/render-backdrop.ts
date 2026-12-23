// Bakgrundsdekor för planscher: papper med struktur, rutpapper, ram med
// hörnornament och atombanor. Ritas procedurellt (inga bildfiler), så den är
// skarp i alla storlekar och lika i förhandsvisning och tryck.

import type { BackdropDefaults } from "@/lib/template-schema";

export type { BackdropDefaults };

type Rect = { x: number; y: number; w: number; h: number };


type MakeCanvas = (w: number, h: number) => HTMLCanvasElement | OffscreenCanvas;

function rgba(hex: string, a: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/** Deterministiskt brus: samma struktur varje gång (förhandsvisning = tryck). */
function prng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function defaultMakeCanvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function drawPaper(ctx: CanvasRenderingContext2D, rect: Rect, d: BackdropDefaults, pxPerMm: number, make: MakeCanvas, front: Rect): void {
  // Korn: en liten brusplatta som upprepas, skalad så att kornet är ~0,25 mm.
  const tile = 192;
  const c = make(tile, tile) as HTMLCanvasElement;
  const g = c.getContext("2d") as CanvasRenderingContext2D | null;
  if (g) {
    const rnd = prng(7);
    for (let i = 0; i < tile * tile * 0.35; i++) {
      const a = rnd() * d.opacity * 0.22;
      g.fillStyle = rgba(d.color, a);
      g.fillRect(Math.floor(rnd() * tile), Math.floor(rnd() * tile), 1, 1);
    }
    const pattern = ctx.createPattern(c as unknown as CanvasImageSource, "repeat");
    if (pattern) {
      const scale = Math.max(0.5, pxPerMm * 0.25);
      if (typeof DOMMatrix !== "undefined") pattern.setTransform?.(new DOMMatrix([scale, 0, 0, scale, rect.x, rect.y]));
      ctx.save();
      ctx.fillStyle = pattern;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.restore();
    }
  }
  // Vinjett: kanterna en aning mörkare, som gammalt papper.
  // Räknas från framsidan, så att canvasens vikta kant får samma ton som hörnen.
  const cx = front.x + front.w / 2;
  const cy = front.y + front.h / 2;
  const r = Math.hypot(front.w, front.h) / 2;
  const v = ctx.createRadialGradient(cx, cy, r * 0.55, cx, cy, r);
  v.addColorStop(0, rgba(d.color, 0));
  v.addColorStop(1, rgba(d.color, d.opacity * 0.18));
  ctx.fillStyle = v;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
}

function drawGrid(ctx: CanvasRenderingContext2D, rect: Rect, d: BackdropDefaults, pxPerMm: number): void {
  const step = Math.max(2, (d.spacingMm ?? 5) * pxPerMm);
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();
  const cols = Math.ceil(rect.w / step);
  const rows = Math.ceil(rect.h / step);
  // Centrera rutnätet så att marginalerna blir lika.
  const ox = rect.x + (rect.w - cols * step) / 2;
  const oy = rect.y + (rect.h - rows * step) / 2;
  for (let i = 0; i <= cols; i++) {
    const major = i % 5 === 0;
    ctx.strokeStyle = rgba(d.color, d.opacity * (major ? 0.55 : 0.25));
    ctx.lineWidth = Math.max(0.5, pxPerMm * (major ? 0.12 : 0.06));
    ctx.beginPath();
    ctx.moveTo(ox + i * step, rect.y);
    ctx.lineTo(ox + i * step, rect.y + rect.h);
    ctx.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    const major = j % 5 === 0;
    ctx.strokeStyle = rgba(d.color, d.opacity * (major ? 0.55 : 0.25));
    ctx.lineWidth = Math.max(0.5, pxPerMm * (major ? 0.12 : 0.06));
    ctx.beginPath();
    ctx.moveTo(rect.x, oy + j * step);
    ctx.lineTo(rect.x + rect.w, oy + j * step);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFrame(ctx: CanvasRenderingContext2D, rect: Rect, d: BackdropDefaults, pxPerMm: number): void {
  const short = Math.min(rect.w, rect.h);
  const inset = short * (d.insetPct ?? 0.035);
  const gap = Math.max(2, pxPerMm * 1.6);
  ctx.save();
  ctx.strokeStyle = rgba(d.color, d.opacity);
  const outer = { x: rect.x + inset, y: rect.y + inset, w: rect.w - 2 * inset, h: rect.h - 2 * inset };
  ctx.lineWidth = Math.max(1, pxPerMm * 0.55);
  ctx.strokeRect(outer.x, outer.y, outer.w, outer.h);
  ctx.lineWidth = Math.max(0.6, pxPerMm * 0.18);
  ctx.strokeRect(outer.x + gap, outer.y + gap, outer.w - 2 * gap, outer.h - 2 * gap);
  // Hörnornament: små romber där ramarna möts.
  const m = gap * 1.1;
  ctx.fillStyle = rgba(d.color, d.opacity);
  for (const [px, py] of [
    [outer.x, outer.y],
    [outer.x + outer.w, outer.y],
    [outer.x, outer.y + outer.h],
    [outer.x + outer.w, outer.y + outer.h],
  ]) {
    ctx.beginPath();
    ctx.moveTo(px, py - m);
    ctx.lineTo(px + m, py);
    ctx.lineTo(px, py + m);
    ctx.lineTo(px - m, py);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawOrbits(ctx: CanvasRenderingContext2D, rect: Rect, d: BackdropDefaults, pxPerMm: number): void {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const R = Math.min(rect.w, rect.h) / 2;
  ctx.save();
  ctx.strokeStyle = rgba(d.color, d.opacity * 0.5);
  ctx.lineWidth = Math.max(0.6, pxPerMm * 0.15);
  // Tre lutade elliptiska banor, som den klassiska atomsymbolen.
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, R, R * 0.36, (i * Math.PI) / 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Rita bakgrundsdekoren i `rect`. `physShortMm` = tavlans kortsida i mm.
 * `front` = tavlans framsida när `rect` är förlängd ut i canvasens kant
 * (bara papperet förlängs, se layerFillsWrap i layer-utils.ts).
 */
export function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  d: BackdropDefaults,
  canvasShortPx: number,
  physShortMm = 300,
  makeCanvas: MakeCanvas = defaultMakeCanvas,
  front: Rect = rect,
): void {
  const pxPerMm = canvasShortPx / Math.max(1, physShortMm);
  if (d.kind === "paper") drawPaper(ctx, rect, d, pxPerMm, makeCanvas, front);
  else if (d.kind === "grid") drawGrid(ctx, rect, d, pxPerMm);
  else if (d.kind === "frame") drawFrame(ctx, rect, d, pxPerMm);
  else drawOrbits(ctx, rect, d, pxPerMm);
}
