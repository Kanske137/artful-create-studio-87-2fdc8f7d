// Ritar låttexten (eller kundens egen text) som vinylspiral, hjärta eller
// block. Samma funktion i editorn (LyricsView) och tryckfilen.
import { resolveFontPx } from "@/lib/text-typography";
import type { LyricsDefaults } from "@/lib/template-schema";
import {
  heartPolygon,
  layoutSpiral,
  layoutTextInShape,
  scanSegments,
  type LineSegment,
  type Measure100,
} from "./layout-lyrics";
import { flattenLyrics } from "./lyrics";

type Rect = { x: number; y: number; w: number; h: number };

function fontString(d: LyricsDefaults, px: number): string {
  return `500 ${px}px "${d.font}", sans-serif`;
}

/** Ladda typsnittet innan ritning (tryckfilen väntar annars inte på det). */
export async function ensureLyricsFont(d: LyricsDefaults): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await document.fonts.load(fontString(d, 40));
  } catch {
    /* fallback-typsnitt */
  }
}

function makeMeasure(ctx: CanvasRenderingContext2D, d: LyricsDefaults): Measure100 {
  ctx.font = fontString(d, 100);
  const cache = new Map<string, number>();
  return (s: string) => {
    let w = cache.get(s);
    if (w === undefined) {
      w = ctx.measureText(s).width;
      cache.set(s, w);
    }
    return w;
  };
}

/** Skärning av två segmentlistor (raden måste rymmas både upptill och nedtill). */
function intersect(a: LineSegment[], b: LineSegment[]): LineSegment[] {
  const out: LineSegment[] = [];
  for (const s of a) {
    for (const t of b) {
      const x0 = Math.max(s.x0, t.x0);
      const x1 = Math.min(s.x1, t.x1);
      if (x1 > x0) out.push({ x0, x1 });
    }
  }
  return out;
}

export interface LyricsDrawOptions {
  color?: string | null;
}

export function drawLyrics(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  rawText: string,
  d: LyricsDefaults,
  canvasShortPx: number,
  opts: LyricsDrawOptions = {},
): void {
  if (rect.w <= 1 || rect.h <= 1) return;
  let text = flattenLyrics(rawText);
  if (d.uppercase) text = text.toUpperCase();
  const color = opts.color || d.color;
  const minPx = Math.max(2, resolveFontPx({ fontSizePt: d.minSizePt }, canvasShortPx));
  const maxPx = Math.max(minPx, resolveFontPx({ fontSizePt: d.maxSizePt }, canvasShortPx));
  ctx.save();
  const measure = makeMeasure(ctx, d);

  if (d.style === "spiral") {
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const outerR = Math.min(rect.w, rect.h) / 2;
    const innerR = outerR * d.innerRadiusPct;
    if (d.discColor) {
      ctx.fillStyle = d.discColor;
      ctx.beginPath();
      ctx.arc(cx, cy, innerR * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    if (d.holeColor) {
      ctx.fillStyle = d.holeColor;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(1.5, innerR * 0.13), 0, Math.PI * 2);
      ctx.fill();
    }
    if (text) {
      const layout = layoutSpiral(text, {
        cx,
        cy,
        outerR,
        innerR,
        measure,
        minFontPx: minPx,
        maxFontPx: maxPx,
        lineHeight: d.lineHeight,
        letterSpacingEm: d.letterSpacingEm,
      });
      ctx.font = fontString(d, layout.fontPx);
      ctx.fillStyle = color;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      for (const g of layout.glyphs) {
        if (g.ch === " ") continue;
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate(g.angle);
        ctx.fillText(g.ch, 0, 0);
        ctx.restore();
      }
    }
    ctx.restore();
    return;
  }

  if (!text) {
    ctx.restore();
    return;
  }

  let top = rect.y;
  let bottom = rect.y + rect.h;
  let segmentsAt: (a: number, b: number) => LineSegment[];
  if (d.style === "heart") {
    const poly = heartPolygon(rect);
    const ys = poly.map((p) => p[1]);
    top = Math.min(...ys);
    bottom = Math.max(...ys);
    segmentsAt = (a, b) => intersect(scanSegments(poly, a), scanSegments(poly, b));
  } else {
    segmentsAt = () => [{ x0: rect.x, x1: rect.x + rect.w }];
  }
  const layout = layoutTextInShape(text, {
    top,
    bottom,
    segmentsAt,
    measure,
    minFontPx: minPx,
    maxFontPx: maxPx,
    lineHeight: d.lineHeight,
  });
  // Blocket centreras lodrätt; hjärtat fyller formen uppifrån.
  let dy = 0;
  if (d.style === "block" && layout.lines.length) {
    const last = layout.lines[layout.lines.length - 1]!;
    const used = last.y + layout.fontPx * 0.25 - top;
    dy = Math.max(0, (bottom - top - used) / 2);
  }
  ctx.font = fontString(d, layout.fontPx);
  ctx.fillStyle = color;
  ctx.textBaseline = "alphabetic";
  const spaceW = (measure(" ") * layout.fontPx) / 100;
  layout.lines.forEach((line, li) => {
    const isLast = li === layout.lines.length - 1;
    for (const seg of line.segments) {
      const words = seg.text.split(" ");
      const wordWs = words.map((w) => (measure(w) * layout.fontPx) / 100);
      const textW = wordWs.reduce((a, b) => a + b, 0) + spaceW * (words.length - 1);
      const avail = seg.x1 - seg.x0;
      // Hjärtat: utfyllda rader (utom sista) så formen syns. Blocket: centrerat.
      if (d.style === "heart" && !isLast && words.length > 1 && textW > avail * 0.6) {
        const gap = (avail - (textW - spaceW * (words.length - 1))) / (words.length - 1);
        let x = seg.x0;
        ctx.textAlign = "left";
        words.forEach((w, i) => {
          ctx.fillText(w, x, line.y + dy);
          x += wordWs[i]! + gap;
        });
      } else {
        ctx.textAlign = "center";
        ctx.fillText(seg.text, (seg.x0 + seg.x1) / 2, line.y + dy);
      }
    }
  });
  ctx.restore();
}
