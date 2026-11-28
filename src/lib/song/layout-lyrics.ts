// Geometri för låttexten: spiral (vinylskiva), hjärta och textblock.
// Rena funktioner med en injicerad mätfunktion — samma resultat i editorn,
// tryckfilen och testerna.

/** Bredden av `s` i px vid teckenstorlek 100 px. */
export type Measure100 = (s: string) => number;

export interface PlacedGlyph {
  ch: string;
  /** Teckenmitt på baslinjen. */
  x: number;
  y: number;
  /** Rotation i radianer. */
  angle: number;
}

export interface SpiralOptions {
  cx: number;
  cy: number;
  outerR: number;
  innerR: number;
  measure: Measure100;
  minFontPx: number;
  maxFontPx: number;
  /** Avstånd mellan varven, som multipel av teckenstorleken. */
  lineHeight?: number;
  letterSpacingEm?: number;
}

export interface SpiralLayout {
  fontPx: number;
  glyphs: PlacedGlyph[];
  /** Sant om hela texten fick plats. */
  complete: boolean;
}

function charWidths(text: string, measure: Measure100): Map<string, number> {
  const out = new Map<string, number>();
  for (const ch of text) if (!out.has(ch)) out.set(ch, measure(ch));
  return out;
}

function placeOnSpiral(
  chars: string[],
  widths100: Map<string, number>,
  fontPx: number,
  o: SpiralOptions,
): SpiralLayout {
  const lh = o.lineHeight ?? 1.25;
  const ls = (o.letterSpacingEm ?? 0) * fontPx;
  const pitch = fontPx * lh;
  const rBase = o.outerR - fontPx * 0.78;
  const minR = o.innerR + fontPx * 0.25;
  const glyphs: PlacedGlyph[] = [];
  let phi = 0; // vinkel från start (medurs), radianer
  const theta0 = -Math.PI / 2; // börja högst upp
  for (const ch of chars) {
    const w = ((widths100.get(ch) ?? 50) * fontPx) / 100 + ls;
    const r = rBase - (pitch * phi) / (2 * Math.PI);
    if (r < minR) return { fontPx, glyphs, complete: false };
    const mid = phi + w / 2 / r;
    const rMid = rBase - (pitch * mid) / (2 * Math.PI);
    const theta = theta0 + mid;
    glyphs.push({
      ch,
      x: o.cx + rMid * Math.cos(theta),
      y: o.cy + rMid * Math.sin(theta),
      angle: theta + Math.PI / 2,
    });
    phi += w / r;
  }
  return { fontPx, glyphs, complete: true };
}

/**
 * Lägg texten i en spiral utifrån och in, med största teckenstorlek som får
 * plats mellan ytterkanten och mittcirkeln.
 */
export function layoutSpiral(text: string, o: SpiralOptions): SpiralLayout {
  const chars = Array.from(text);
  if (!chars.length || o.outerR <= o.innerR) return { fontPx: o.maxFontPx, glyphs: [], complete: true };
  const widths = charWidths(text, o.measure);
  const lh = o.lineHeight ?? 1.25;
  const ls = o.letterSpacingEm ?? 0;
  // Total textbredd vid 1 px ≈ c; spiralens längd vid storlek f ≈ π(R²−r²)/(lh·f).
  let c = 0;
  for (const ch of chars) c += (widths.get(ch) ?? 50) / 100 + ls;
  const area = Math.PI * (o.outerR * o.outerR - o.innerR * o.innerR);
  let f = Math.sqrt(area / (lh * Math.max(c, 1e-6)));
  f = Math.max(o.minFontPx, Math.min(o.maxFontPx, f));
  // Uppskattningen är lite generös; krymp tills allt får plats.
  for (let i = 0; i < 40; i++) {
    const res = placeOnSpiral(chars, widths, f, o);
    if (res.complete || f <= o.minFontPx) return res;
    f = Math.max(o.minFontPx, f * 0.97);
  }
  return placeOnSpiral(chars, widths, f, o);
}

// ---------- rader inom en form (hjärta, block) ----------

export interface LineSegment {
  x0: number;
  x1: number;
}

export interface PlacedLine {
  y: number;
  segments: Array<{ x0: number; x1: number; text: string }>;
}

export interface ShapeTextLayout {
  fontPx: number;
  lines: PlacedLine[];
  complete: boolean;
}

/** Hjärtats kontur som polygon inom en rektangel (bevarar proportionerna). */
export function heartPolygon(
  rect: { x: number; y: number; w: number; h: number },
  steps = 360,
): Array<[number, number]> {
  const raw: Array<[number, number]> = [];
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    raw.push([x, y]);
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of raw) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const bw = maxX - minX;
  const bh = maxY - minY;
  const s = Math.min(rect.w / bw, rect.h / bh);
  const ox = rect.x + (rect.w - bw * s) / 2;
  const oy = rect.y + (rect.h - bh * s) / 2;
  return raw.map(([x, y]) => [ox + (x - minX) * s, oy + (y - minY) * s]);
}

/** Polygonens innersegment längs en horisontell linje. */
export function scanSegments(poly: Array<[number, number]>, y: number): LineSegment[] {
  const xs: number[] = [];
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i]!;
    const [x2, y2] = poly[(i + 1) % poly.length]!;
    if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
      xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
    }
  }
  xs.sort((a, b) => a - b);
  const out: LineSegment[] = [];
  for (let i = 0; i + 1 < xs.length; i += 2) out.push({ x0: xs[i]!, x1: xs[i + 1]! });
  return out;
}

export type SegmentsAt = (yTop: number, yBottom: number) => LineSegment[];

/** Slå ihop segment med smalt mellanrum (hjärtats skåra). Annars blir två
 *  utfyllda segment kant i kant och sista ordet i det vänstra flyter ihop med
 *  första ordet i det högra ("och stjärnorna" → "ochstjärnorna"). */
export function mergeNarrowGaps(segs: LineSegment[], fontPx: number): LineSegment[] {
  const sorted = [...segs].sort((a, b) => a.x0 - b.x0);
  const out: LineSegment[] = [];
  for (const s of sorted) {
    const prev = out[out.length - 1];
    if (prev && s.x0 - prev.x1 < fontPx * 1.2) prev.x1 = Math.max(prev.x1, s.x1);
    else out.push({ ...s });
  }
  return out;
}

function fillLines(
  words: string[],
  fontPx: number,
  top: number,
  bottom: number,
  segmentsAt: SegmentsAt,
  wordW: (w: string) => number,
  spaceW: number,
  lineHeight: number,
): ShapeTextLayout {
  const lines: PlacedLine[] = [];
  let wi = 0;
  const pitch = fontPx * lineHeight;
  for (let y = top + fontPx * 0.9; y <= bottom - fontPx * 0.15 && wi < words.length; y += pitch) {
    // Segmentet måste rymma hela raden (tak + baslinje), annars kapas bokstäverna.
    const segs = mergeNarrowGaps(
      segmentsAt(y - fontPx * 0.75, y + fontPx * 0.2),
      fontPx,
    ).filter((s) => s.x1 - s.x0 > fontPx * 1.5);
    const placed: PlacedLine = { y, segments: [] };
    for (const seg of segs) {
      const avail = seg.x1 - seg.x0;
      const parts: string[] = [];
      let used = 0;
      while (wi < words.length) {
        const w = wordW(words[wi]!);
        const add = parts.length ? spaceW + w : w;
        if (used + add > avail) break;
        parts.push(words[wi]!);
        used += add;
        wi++;
      }
      if (parts.length) placed.segments.push({ x0: seg.x0, x1: seg.x1, text: parts.join(" ") });
    }
    if (placed.segments.length) lines.push(placed);
  }
  return { fontPx, lines, complete: wi >= words.length };
}

export interface ShapeTextOptions {
  top: number;
  bottom: number;
  segmentsAt: SegmentsAt;
  measure: Measure100;
  minFontPx: number;
  maxFontPx: number;
  lineHeight?: number;
}

/** Största teckenstorlek där hela texten ryms i formen (binärsökning). */
export function layoutTextInShape(text: string, o: ShapeTextOptions): ShapeTextLayout {
  const words = text.split(/\s+/).filter(Boolean);
  const lh = o.lineHeight ?? 1.2;
  if (!words.length) return { fontPx: o.maxFontPx, lines: [], complete: true };
  const w100 = new Map<string, number>();
  for (const w of words) if (!w100.has(w)) w100.set(w, o.measure(w));
  const space100 = o.measure(" ") || 25;
  const run = (f: number) =>
    fillLines(
      words,
      f,
      o.top,
      o.bottom,
      o.segmentsAt,
      (w) => ((w100.get(w) ?? 50) * f) / 100,
      (space100 * f) / 100,
      lh,
    );
  let lo = o.minFontPx;
  let hi = o.maxFontPx;
  let best = run(lo);
  if (!best.complete) return best;
  const atMax = run(hi);
  if (atMax.complete) return atMax;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    const r = run(mid);
    if (r.complete) {
      best = r;
      lo = mid;
    } else {
      hi = mid;
    }
    if (hi - lo < 0.25) break;
  }
  return best;
}
