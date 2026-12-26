// Designade bokstäver för barntavlorna: rundat typsnitt (Fredoka, OFL) med
// fem fyllningar (enfärgad, randig, prickig, blommig, akvarell) plus blank
// ballong. Fyllningarna ritas i kod, så alla 31 tecken (A–Ö, Æ, Ø) finns i
// alla mönster och färger.
import { makeCanvas, ctx2d, grainOver, type AnyCanvas, type Ctx } from "./canvas";
import { mix, rgba, rng, shade, tint, type KidsPalette } from "./colors";
import { KIDS_PATTERN_IDS, type KidsPattern } from "./ids";
export { KIDS_PATTERN_IDS, type KidsPattern };

export const KIDS_LETTER_FONT = "Fredoka";

interface Glyph {
  canvas: AnyCanvas;
  w: number;
  h: number;
  pad: number;
  inkW: number;
  inkH: number;
  /** Versalhöjdens överkant i masken: det som sticker upp över den är
   *  prickar, ringar eller accenter (Å, Ä, Ö, É). */
  capY: number;
  /** Baslinjen i masken. */
  baseY: number;
}

const fontCss = (font: string, weight: number, px: number) => `${weight} ${px}px "${font}"`;

let measureCanvas: AnyCanvas | null = null;
function measure(ch: string, font: string, weight: number, px: number) {
  measureCanvas ??= makeCanvas(4, 4);
  const m = ctx2d(measureCanvas);
  m.font = fontCss(font, weight, px);
  const t = m.measureText(ch);
  const left = t.actualBoundingBoxLeft ?? 0;
  const right = t.actualBoundingBoxRight ?? t.width;
  const asc = t.actualBoundingBoxAscent ?? px * 0.75;
  const desc = t.actualBoundingBoxDescent ?? 0;
  return { left, right, asc, desc };
}

/** Bokstavens mask (svart på genomskinligt) i storleken px. */
export function glyph(ch: string, font: string, weight: number, px: number): Glyph {
  const { left, right, asc, desc } = measure(ch, font, weight, px);
  const pad = Math.ceil(px * 0.06);
  const inkW = Math.max(1, left + right);
  const inkH = Math.max(1, asc + desc);
  const w = Math.ceil(inkW) + pad * 2;
  const h = Math.ceil(inkH) + pad * 2;
  const c = makeCanvas(w, h);
  const g = ctx2d(c);
  g.font = fontCss(font, weight, px);
  g.fillStyle = "#000";
  g.textBaseline = "alphabetic";
  g.textAlign = "left";
  g.fillText(ch, pad + left, pad + asc);
  const cap = measure("H", font, weight, px).asc;
  return { canvas: c, w, h, pad, inkW, inkH, capY: pad + Math.max(0, asc - cap), baseY: pad + asc };
}

/** Teckenstorleken (px) som gör bokstaven så stor som möjligt i w × h. */
export function fitPx(ch: string, font: string, weight: number, w: number, h: number): number {
  const m = measure(ch, font, weight, 1000);
  const inkW = Math.max(1, m.left + m.right);
  const inkH = Math.max(1, m.asc + m.desc);
  return Math.max(2, Math.min(w / inkW, h / inkH) * 1000);
}

const REF = 1000;

/** Versalhöjden vid storleken 1 px. */
export function capHeight(font = KIDS_LETTER_FONT, weight = 600): number {
  return Math.max(0.01, measure("H", font, weight, REF).asc / REF);
}

/** Bokstavens synliga bredd vid storleken 1 px. */
export function inkWidth(ch: string, font = KIDS_LETTER_FONT, weight = 600): number {
  const m = measure(ch, font, weight, REF);
  return Math.max(0.01, (m.left + m.right) / REF);
}

/** Gemensam teckenstorlek (px): alla bokstäver blir lika höga. Versalhöjden
 *  ryms i h och den bredaste bokstaven i w (annars blir W, M och Å mindre än
 *  bokstäverna bredvid). */
export function commonPx(chars: string[], w: number, h: number, font = KIDS_LETTER_FONT, weight = 600): number {
  const widest = Math.max(...chars.map((c) => inkWidth(c, font, weight)));
  return Math.max(2, Math.min(h / capHeight(font, weight), w / widest));
}

export function fitGlyph(ch: string, font: string, weight: number, w: number, h: number): Glyph {
  return glyph(ch, font, weight, fitPx(ch, font, weight, w, h));
}

// ------------------------------------------------------------ fyllningar

type Fill = (g: Ctx, w: number, h: number, p: KidsPalette, seed: number, pxPerMm: number) => void;

export const FILLS: Record<KidsPattern, Fill> = {
  solid(g, w, h, p) {
    g.fillStyle = p.main;
    g.fillRect(0, 0, w, h);
  },
  stripes(g, w, h, p, seed) {
    g.fillStyle = p.second;
    g.fillRect(0, 0, w, h);
    const band = Math.max(w, h) / 11;
    const r = rng(seed);
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(-Math.PI / 6);
    g.fillStyle = p.main;
    const L = Math.hypot(w, h);
    for (let x = -L; x < L; x += band * 2) {
      g.beginPath();
      const steps = 24;
      for (let i = 0; i <= steps; i++) {
        const y = -L + (2 * L * i) / steps;
        g.lineTo(x + Math.sin(i * 0.9 + r() * 0.4) * band * 0.06, y);
      }
      for (let i = steps; i >= 0; i--) {
        const y = -L + (2 * L * i) / steps;
        g.lineTo(x + band + Math.sin(i * 0.8 + 1.7) * band * 0.06, y);
      }
      g.closePath();
      g.fill();
    }
    g.restore();
  },
  dots(g, w, h, p) {
    g.fillStyle = p.main;
    g.fillRect(0, 0, w, h);
    const step = Math.max(w, h) / 9;
    const r = step * 0.2;
    g.fillStyle = tint(p.bg, 0.2);
    let row = -1;
    for (let y = -step; y < h + step; y += step * 0.866, row++) {
      for (let x = (row % 2 ? step / 2 : 0) - step; x < w + step; x += step) {
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
    }
  },
  flowers(g, w, h, p, seed) {
    g.fillStyle = p.soft;
    g.fillRect(0, 0, w, h);
    const r = rng(seed);
    const leaf = mix(p.main, "#6E8B63", 0.45);
    const S = Math.max(w, h);
    const items: { x: number; y: number }[] = [];
    const minD = S / 7.2;
    for (let tries = 0; tries < 4000 && items.length < 140; tries++) {
      const x = r() * w;
      const y = r() * h;
      if (items.every((q) => Math.hypot(q.x - x, q.y - y) > minD)) items.push({ x, y });
    }
    for (const it of items) {
      for (let k = 0; k < 2; k++) {
        const a = r() * Math.PI * 2;
        const lx = it.x + Math.cos(a) * minD * 0.42;
        const ly = it.y + Math.sin(a) * minD * 0.42;
        g.save();
        g.translate(lx, ly);
        g.rotate(a);
        g.beginPath();
        g.ellipse(0, 0, minD * 0.22, minD * 0.09, 0, 0, Math.PI * 2);
        g.fillStyle = leaf;
        g.fill();
        g.restore();
      }
    }
    const petals = [p.main, p.accent, "#FFFFFF", p.second];
    items.forEach((it, i) => {
      const col = petals[i % petals.length]!;
      const pr = minD * (0.13 + r() * 0.05);
      const rot = r() * Math.PI;
      for (let k = 0; k < 5; k++) {
        const a = rot + (k * Math.PI * 2) / 5;
        g.beginPath();
        g.ellipse(it.x + Math.cos(a) * pr, it.y + Math.sin(a) * pr, pr * 0.95, pr * 0.72, a, 0, Math.PI * 2);
        g.fillStyle = col;
        g.fill();
      }
      g.beginPath();
      g.arc(it.x, it.y, pr * 0.55, 0, Math.PI * 2);
      g.fillStyle = col === "#FFFFFF" ? p.accent : mix(col, "#F3D27A", 0.6);
      g.fill();
    });
  },
  balloon(g, w, h, p) {
    // Folieballong: blank grundton med mjuka högdagrar.
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, tint(p.main, 0.25));
    gr.addColorStop(0.5, p.main);
    gr.addColorStop(1, shade(p.main, 0.12));
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    const spots: Array<[number, number, number, number, number]> = [
      [0.3, 0.22, 0.16, 0.07, 0.55],
      [0.72, 0.7, 0.1, 0.05, 0.3],
      [0.22, 0.6, 0.05, 0.12, 0.25],
    ];
    for (const [x, y, rx, ry, a] of spots) {
      const rg = g.createRadialGradient(w * x, h * y, 0, w * x, h * y, Math.max(w * rx, h * ry));
      rg.addColorStop(0, `rgba(255,255,255,${a})`);
      rg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = rg;
      g.beginPath();
      g.ellipse(w * x, h * y, w * rx, h * ry, -0.5, 0, Math.PI * 2);
      g.fill();
    }
  },
  watercolor(g, w, h, p, seed) {
    g.fillStyle = tint(p.main, 0.58);
    g.fillRect(0, 0, w, h);
    const r = rng(seed);
    const S = Math.max(w, h);
    const cols = [p.main, shade(p.main, 0.1), tint(p.main, 0.15), mix(p.main, p.accent, 0.4), mix(p.main, p.second, 0.5)];
    for (let i = 0; i < 46; i++) {
      const x = r() * w;
      const y = r() * h;
      const rad = S * (0.08 + r() * 0.2);
      const c = cols[Math.floor(r() * cols.length)]!;
      const gr = g.createRadialGradient(x, y, rad * 0.1, x, y, rad);
      gr.addColorStop(0, rgba(c, 0.42));
      gr.addColorStop(0.55, rgba(c, 0.22));
      gr.addColorStop(0.85, rgba(c, 0.1));
      gr.addColorStop(1, rgba(c, 0));
      g.fillStyle = gr;
      g.beginPath();
      g.ellipse(x, y, rad, rad * (0.6 + r() * 0.5), r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    // Granulering: pigmentkorn som lägger sig i papperet (små prickar).
    g.fillStyle = "rgba(0,0,0,0.11)";
    const dot = Math.max(1, S / 700);
    const n = Math.min(60000, Math.round((w * h) / (dot * dot * 22)));
    for (let i = 0; i < n; i++) g.fillRect(r() * w, r() * h, dot, dot);
  },
};

// ------------------------------------------------------------ bokstaven

export interface LetterBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DrawnLetter {
  x: number;
  y: number;
  w: number;
  h: number;
  pad: number;
  mask: AnyCanvas;
  /** Versalhöjdens överkant i masken (se Glyph.capY). */
  capY: number;
  /** Överkant och nederkant per kolumn (lokalt i masken), räknas vid behov. */
  profile?: { top: Int32Array; bottom: Int32Array; body: Int32Array };
}

export interface LetterOpts {
  font?: string;
  weight?: number;
  fill?: KidsPattern;
  palette: KidsPalette;
  seed?: number;
  shadow?: boolean;
  edge?: boolean;
  /** Fast teckenstorlek: bokstaven centreras i sidled i rutan och ställs med
   *  baslinjen på rutans nederkant. Utelämnad ⇒ så stor som ryms i rutan. */
  px?: number;
  pxPerMm: number;
}

/** Krymp masken d pixlar (skärning av förskjutna kopior). */
function erode(src: AnyCanvas, w: number, h: number, d: number): AnyCanvas {
  const c = makeCanvas(w, h);
  const g = ctx2d(c);
  g.drawImage(src as unknown as CanvasImageSource, 0, 0);
  g.globalCompositeOperation = "destination-in";
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    g.drawImage(src as unknown as CanvasImageSource, Math.cos(a) * d, Math.sin(a) * d);
  }
  return c;
}

/** Ritar en bokstav med fyllning, kant och mjuk skugga, så stor som möjligt
 *  och centrerad i box. Returnerar bokstavens ruta och mask. */
export function drawLetter(ctx: Ctx, ch: string, box: LetterBox, o: LetterOpts): DrawnLetter {
  const font = o.font ?? KIDS_LETTER_FONT;
  const weight = o.weight ?? 600;
  const fill = o.fill ?? "solid";
  const p = o.palette;
  const seed = o.seed ?? 3;
  const gl = o.px ? glyph(ch, font, weight, o.px) : fitGlyph(ch, font, weight, box.w, box.h);
  const x = box.x + (box.w - gl.w) / 2;
  const y = o.px ? box.y + box.h - gl.baseY : box.y + (box.h - gl.h) / 2;
  const src = gl.canvas as unknown as CanvasImageSource;

  const c = makeCanvas(gl.w, gl.h);
  const g = ctx2d(c);
  FILLS[fill](g, gl.w, gl.h, p, seed, o.pxPerMm);
  if (fill === "watercolor") {
    // Pigmentet samlas i kanten: masken minus en krympt mask.
    const edge = makeCanvas(gl.w, gl.h);
    const eg = ctx2d(edge);
    eg.drawImage(src, 0, 0);
    eg.globalCompositeOperation = "source-in";
    eg.fillStyle = shade(p.main, 0.22);
    eg.fillRect(0, 0, gl.w, gl.h);
    eg.globalCompositeOperation = "destination-out";
    eg.drawImage(erode(gl.canvas, gl.w, gl.h, Math.max(1.5, gl.w * 0.012)) as unknown as CanvasImageSource, 0, 0);
    g.globalAlpha = 0.55;
    g.drawImage(edge as unknown as CanvasImageSource, 0, 0);
    g.globalAlpha = 1;
  }
  g.globalCompositeOperation = "destination-in";
  if (fill === "watercolor") {
    // Ojämn kant som våt färg.
    const rough = makeCanvas(gl.w, gl.h);
    const rg = ctx2d(rough);
    const rr = rng(seed + 11);
    const j = Math.max(1, gl.w * 0.006);
    for (let k = 0; k < 5; k++) {
      rg.globalAlpha = k === 0 ? 1 : 0.45;
      rg.drawImage(src, (rr() - 0.5) * 2 * j, (rr() - 0.5) * 2 * j);
    }
    g.drawImage(rough as unknown as CanvasImageSource, 0, 0);
  } else {
    g.drawImage(src, 0, 0);
  }
  g.globalCompositeOperation = "source-over";
  grainOver(g, 0, 0, gl.w, gl.h, 0.28, seed + 2, o.pxPerMm);

  if (o.shadow !== false) {
    const s = makeCanvas(gl.w, gl.h);
    const sg = ctx2d(s);
    sg.drawImage(src, 0, 0);
    sg.globalCompositeOperation = "source-in";
    sg.fillStyle = rgba(shade(p.main, 0.5), 0.16);
    sg.fillRect(0, 0, gl.w, gl.h);
    ctx.drawImage(s as unknown as CanvasImageSource, x + gl.w * 0.018, y + gl.w * 0.026);
  }
  ctx.drawImage(c as unknown as CanvasImageSource, x, y);
  if (o.edge !== false && fill !== "watercolor") {
    // Tunn mörkare kant upptill till vänster, som tryckt.
    const k = makeCanvas(gl.w, gl.h);
    const kg = ctx2d(k);
    kg.drawImage(src, 0, 0);
    kg.globalCompositeOperation = "source-in";
    kg.fillStyle = rgba(shade(p.main, 0.35), 0.5);
    kg.fillRect(0, 0, gl.w, gl.h);
    const off = Math.max(1, gl.w * 0.006);
    kg.globalCompositeOperation = "destination-out";
    kg.drawImage(src, off, off);
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.drawImage(k as unknown as CanvasImageSource, x, y);
    ctx.restore();
  }
  return { x, y, w: gl.w, h: gl.h, pad: gl.pad, mask: gl.canvas, capY: gl.capY };
}

/** Bokstavens mått och mask utan att rita (för att placera djur bakom). */
export function probeLetter(ch: string, box: LetterBox, font = KIDS_LETTER_FONT, weight = 600): DrawnLetter {
  const gl = fitGlyph(ch, font, weight, box.w, box.h);
  return { x: box.x + (box.w - gl.w) / 2, y: box.y + (box.h - gl.h) / 2, w: gl.w, h: gl.h, pad: gl.pad, mask: gl.canvas, capY: gl.capY };
}

// ------------------------------------------------------------ mätning i masken

function profileOf(L: DrawnLetter): { top: Int32Array; bottom: Int32Array; body: Int32Array } {
  if (L.profile) return L.profile;
  const w = Math.max(1, Math.round(L.w));
  const h = Math.max(1, Math.round(L.h));
  const d = ctx2d(L.mask).getImageData(0, 0, w, h).data;
  const on = (x: number, y: number) => d[(y * w + x) * 4 + 3]! > 128;
  const top = new Int32Array(w).fill(-1);
  const bottom = new Int32Array(w).fill(-1);
  const body = new Int32Array(w).fill(-1);
  // Prickar, ringar och accenter ligger ovanför versalhöjden.
  const capLine = Math.max(0, Math.round(L.capY - h * 0.02));
  for (let x = 0; x < w; x++) {
    let y = 0;
    while (y < h && !on(x, y)) y++;
    if (y >= h) continue;
    top[x] = y;
    let yb = Math.max(y, capLine);
    while (yb < h && !on(x, yb)) yb++;
    body[x] = yb < h ? yb : y;
    for (let yy = h - 1; yy >= 0; yy--) {
      if (on(x, yy)) {
        bottom[x] = yy;
        break;
      }
    }
  }
  L.profile = { top, bottom, body };
  return L.profile;
}

/** Har bokstaven prickar, ring eller accent ovanför kroppen (Å, Ä, Ö, É …)? */
export function hasMarks(L: DrawnLetter): boolean {
  return L.capY - L.pad > L.h * 0.04;
}

/** Bokstavskroppens överkant vid x (utan prickar och ringar), eller null. */
export function bodyTopAt(L: DrawnLetter, x: number): number | null {
  const pr = profileOf(L);
  const col = Math.round(x - L.x);
  if (col < 0 || col >= pr.body.length) return null;
  const t = pr.body[col]!;
  return t < 0 ? null : L.y + t;
}

/** Första synliga y i bokstavens kolumn vid x (överkanten), eller null. */
export function topAt(L: DrawnLetter, x: number): number | null {
  const pr = profileOf(L);
  const col = Math.round(x - L.x);
  if (col < 0 || col >= pr.top.length) return null;
  const t = pr.top[col]!;
  return t < 0 ? null : L.y + t;
}

/** Bokstavens nederkant vid x, eller null. */
export function bottomAt(L: DrawnLetter, x: number): number | null {
  const pr = profileOf(L);
  const col = Math.round(x - L.x);
  if (col < 0 || col >= pr.bottom.length) return null;
  const b = pr.bottom[col]!;
  return b < 0 ? null : L.y + b;
}

/** Bokstavens synliga vänster- och högerkant (utan marginal). */
export function inkSpan(L: DrawnLetter): { left: number; right: number; top: number; bottom: number } {
  const pr = profileOf(L);
  let a = -1;
  let b = -1;
  let t = Infinity;
  let bt = -Infinity;
  for (let i = 0; i < pr.top.length; i++) {
    if (pr.top[i]! >= 0) {
      if (a < 0) a = i;
      b = i;
      t = Math.min(t, pr.top[i]!);
      bt = Math.max(bt, pr.bottom[i]!);
    }
  }
  if (a < 0) return { left: L.x, right: L.x + L.w, top: L.y, bottom: L.y + L.h };
  return { left: L.x + a, right: L.x + b, top: L.y + t, bottom: L.y + bt };
}

/** Högsta punkten (minsta y) i ett horisontellt intervall av bokstaven,
 *  sökt nära `prefer` (andel av bredden). Där tittar ett djur fram. */
export function peakNear(L: DrawnLetter, prefer: number, span = 0.35, bodyOnly = false): { x: number; y: number } {
  const pr0 = profileOf(L);
  const pr = bodyOnly ? { ...pr0, top: pr0.body } : pr0;
  const w = pr.top.length;
  const c = Math.round(w * prefer);
  const half = Math.round(w * span);
  let best = -1;
  let bestScore = Infinity;
  for (let i = Math.max(0, c - half); i <= Math.min(w - 1, c + half); i++) {
    const t = pr.top[i]!;
    if (t < 0) continue;
    // Lite straff för avstånd från önskad punkt så att vi inte hamnar i kanten.
    const score = t + Math.abs(i - c) * 0.15;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  }
  if (best < 0) return { x: L.x + L.w * prefer, y: L.y + L.pad };
  // Mitten av den platta toppen kring best.
  const t0 = pr.top[best]!;
  let a = best;
  let b = best;
  while (a > 0 && pr.top[a - 1]! >= 0 && pr.top[a - 1]! <= t0 + L.h * 0.02) a--;
  while (b < w - 1 && pr.top[b + 1]! >= 0 && pr.top[b + 1]! <= t0 + L.h * 0.02) b++;
  const mid = Math.round((a + b) / 2);
  return { x: L.x + mid, y: L.y + pr.top[mid]! };
}

/** Punkt i bokstavens nederkant närmast mitten (där ett ballongsnöre fästs). */
export function bottomAttach(L: DrawnLetter): { x: number; y: number } {
  const pr = profileOf(L);
  const w = pr.bottom.length;
  let maxB = -1;
  for (let i = 0; i < w; i++) maxB = Math.max(maxB, pr.bottom[i]!);
  if (maxB < 0) return { x: L.x + L.w / 2, y: L.y + L.h };
  // Sammanhängande bitar på (nästan) lägsta raden; ta den närmast mitten.
  const runs: Array<[number, number]> = [];
  let start = -1;
  for (let i = 0; i <= w; i++) {
    const on = i < w && pr.bottom[i]! >= maxB - Math.max(1, L.h * 0.01);
    if (on && start < 0) start = i;
    if (!on && start >= 0) {
      runs.push([start, i - 1]);
      start = -1;
    }
  }
  const mid = w / 2;
  runs.sort((r1, r2) => Math.abs((r1[0] + r1[1]) / 2 - mid) - Math.abs((r2[0] + r2[1]) / 2 - mid));
  const run = runs[0] ?? [Math.round(mid), Math.round(mid)];
  const x = Math.round((run[0] + run[1]) / 2);
  return { x: L.x + x, y: L.y + pr.bottom[x]! };
}
