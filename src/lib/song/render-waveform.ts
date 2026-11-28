// Ritar den stiliserade ljudvågen på canvas. Samma funktion används i
// editorn (WaveformView) och i tryckfilen (template-snapshot) — identiskt.
import { resolveFontPx } from "@/lib/text-typography";
import type { WaveformDefaults } from "@/lib/template-schema";
import { heartPolygon } from "./layout-lyrics";
import { formatSongDuration } from "./lyrics";
import { resampleWave } from "./waveform";

type Rect = { x: number; y: number; w: number; h: number };

export function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function roundedBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  round: boolean,
): void {
  const r = round ? Math.min(w / 2, h / 2) : 0;
  ctx.beginPath();
  if (r > 0.5) {
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arc(x + w - r, y + r, r, -Math.PI / 2, 0);
    ctx.lineTo(x + w, y + h - r);
    ctx.arc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    ctx.lineTo(x + r, y + h);
    ctx.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    ctx.lineTo(x, y + r);
    ctx.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  } else {
    ctx.rect(x, y, w, h);
  }
  ctx.fill();
}

/** Vertikala inre spann i en polygon längs x (för hjärtat). */
function verticalExtent(poly: Array<[number, number]>, x: number): [number, number] | null {
  const ys: number[] = [];
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i]!;
    const [x2, y2] = poly[(i + 1) % poly.length]!;
    if ((x1 <= x && x2 > x) || (x2 <= x && x1 > x)) ys.push(y1 + ((x - x1) / (x2 - x1)) * (y2 - y1));
  }
  if (ys.length < 2) return null;
  return [Math.min(...ys), Math.max(...ys)];
}

function drawMirrorBars(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  amps: number[],
  d: WaveformDefaults,
  colorAt: (i: number) => string,
): void {
  const n = amps.length;
  const step = rect.w / n;
  const barW = Math.max(0.6, step * (1 - d.gapRatio));
  const cy = rect.y + rect.h / 2;
  for (let i = 0; i < n; i++) {
    const frac = d.minHeightPct + (1 - d.minHeightPct) * amps[i]!;
    const h = Math.max(barW, frac * rect.h);
    ctx.fillStyle = colorAt(i);
    roundedBar(ctx, rect.x + i * step + (step - barW) / 2, cy - h / 2, barW, h, d.roundCaps);
  }
}

export interface WaveformDrawOptions {
  durationSec?: number | null;
  /** Kundens färg; utelämnad ⇒ mallens. */
  color?: string | null;
}

export function drawWaveform(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  samples: number[],
  d: WaveformDefaults,
  canvasShortPx: number,
  opts: WaveformDrawOptions = {},
): void {
  if (rect.w <= 1 || rect.h <= 1 || !samples.length) return;
  const color = opts.color || d.color;
  const track = d.trackColor ?? hexToRgba(color, 0.3);
  const n = Math.max(12, d.bars);
  const amps = resampleWave(samples, n);
  ctx.save();

  switch (d.style) {
    case "bars": {
      const step = rect.w / n;
      const barW = Math.max(0.6, step * (1 - d.gapRatio));
      const bottom = rect.y + rect.h;
      ctx.fillStyle = color;
      for (let i = 0; i < n; i++) {
        const frac = d.minHeightPct + (1 - d.minHeightPct) * amps[i]!;
        const h = Math.max(barW, frac * rect.h);
        roundedBar(ctx, rect.x + i * step + (step - barW) / 2, bottom - h, barW, h, d.roundCaps);
      }
      break;
    }
    case "mirror":
      drawMirrorBars(ctx, rect, amps, d, () => color);
      break;
    case "line": {
      // Ett sammanhängande svängande streck, som på ett oscilloskop.
      const step = rect.w / (n - 1);
      const cy = rect.y + rect.h / 2;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, Math.min(rect.h * 0.02, step * 0.35));
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const frac = d.minHeightPct + (1 - d.minHeightPct) * amps[i]!;
        const y = cy + (i % 2 === 0 ? -1 : 1) * (frac * rect.h) / 2;
        const x = rect.x + i * step;
        if (i === 0) ctx.moveTo(x, cy);
        else {
          const px = rect.x + (i - 1) * step;
          ctx.quadraticCurveTo(px + step / 2, y, x, y);
        }
      }
      ctx.lineTo(rect.x + rect.w, cy);
      ctx.stroke();
      break;
    }
    case "dots": {
      const step = rect.w / n;
      const dotR = Math.max(0.5, (step * (1 - d.gapRatio)) / 2);
      const spacing = dotR * 2.6;
      const cy = rect.y + rect.h / 2;
      const maxDots = Math.max(1, Math.floor(rect.h / 2 / spacing));
      ctx.fillStyle = color;
      for (let i = 0; i < n; i++) {
        const k = Math.max(1, Math.round((d.minHeightPct + (1 - d.minHeightPct) * amps[i]!) * maxDots));
        const x = rect.x + i * step + step / 2;
        for (let j = 0; j < k; j++) {
          for (const sgn of j === 0 ? [0] : [-1, 1]) {
            ctx.beginPath();
            ctx.arc(x, cy + sgn * j * spacing, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      break;
    }
    case "circle": {
      const cx = rect.x + rect.w / 2;
      const cy = rect.y + rect.h / 2;
      const outerR = Math.min(rect.w, rect.h) / 2;
      const innerR = outerR * d.innerRadiusPct;
      const span = outerR - innerR;
      const width = Math.max(0.6, ((2 * Math.PI * innerR) / n) * (1 - d.gapRatio));
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = d.roundCaps ? "round" : "butt";
      const capPad = d.roundCaps ? width / 2 : 0;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
        const len = Math.max(width, (d.minHeightPct + (1 - d.minHeightPct) * amps[i]!) * (span - capPad * 2));
        const r0 = innerR + capPad;
        const r1 = r0 + len;
        ctx.beginPath();
        ctx.moveTo(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a));
        ctx.lineTo(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a));
        ctx.stroke();
      }
      break;
    }
    case "heart": {
      const poly = heartPolygon(rect);
      const xs = poly.map((p) => p[0]);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const step = (maxX - minX) / n;
      const barW = Math.max(0.6, step * (1 - d.gapRatio));
      ctx.fillStyle = color;
      for (let i = 0; i < n; i++) {
        const x = minX + (i + 0.5) * step;
        const ext = verticalExtent(poly, x);
        if (!ext) continue;
        const span = ext[1] - ext[0];
        const frac = 0.32 + 0.68 * (d.minHeightPct + (1 - d.minHeightPct) * amps[i]!);
        const h = Math.max(barW, span * frac);
        const mid = (ext[0] + ext[1]) / 2;
        roundedBar(ctx, x - barW / 2, Math.max(ext[0], mid - h / 2), barW, Math.min(span, h), d.roundCaps);
      }
      break;
    }
    case "player": {
      const showCtl = d.showControls;
      const waveRect = { x: rect.x, y: rect.y, w: rect.w, h: rect.h * (showCtl ? 0.56 : 0.78) };
      const cut = Math.floor(n * d.progress);
      drawMirrorBars(ctx, waveRect, amps, d, (i) => (i < cut ? color : track));
      // Förloppslinje
      const lineY = rect.y + rect.h * (showCtl ? 0.66 : 0.9);
      const lw = Math.max(1, rect.h * 0.012);
      const px = rect.x + rect.w * d.progress;
      ctx.lineCap = "round";
      ctx.lineWidth = lw;
      ctx.strokeStyle = track;
      ctx.beginPath();
      ctx.moveTo(rect.x, lineY);
      ctx.lineTo(rect.x + rect.w, lineY);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(rect.x, lineY);
      ctx.lineTo(px, lineY);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, lineY, lw * 3, 0, Math.PI * 2);
      ctx.fill();
      if (showCtl) {
        const fontPx = resolveFontPx({ fontSizePt: d.labelSizePt ?? 9 }, canvasShortPx);
        const font = d.font ?? "Montserrat";
        ctx.font = `500 ${fontPx}px "${font}", sans-serif`;
        ctx.textBaseline = "top";
        const dur = opts.durationSec && opts.durationSec > 0 ? opts.durationSec : 210;
        const tY = lineY + lw * 5;
        ctx.textAlign = "left";
        ctx.fillText(formatSongDuration(dur * d.progress) || "0:00", rect.x, tY);
        ctx.textAlign = "right";
        ctx.fillText(formatSongDuration(dur), rect.x + rect.w, tY);
        // Knappar: föregående, paus, nästa (generiska, inga varumärken).
        const iconH = Math.min(rect.h * 0.16, rect.w * 0.07);
        const cy = rect.y + rect.h - iconH * 0.75;
        const cx = rect.x + rect.w / 2;
        const gap = iconH * 2.4;
        drawSkip(ctx, cx - gap, cy, iconH * 0.55, -1);
        drawSkip(ctx, cx + gap, cy, iconH * 0.55, 1);
        // Paus: ring + två staplar (ingen genomstansning — tryckfilen har
        // bakgrunden på samma canvas).
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1, iconH * 0.08);
        ctx.beginPath();
        ctx.arc(cx, cy, iconH * 0.75, 0, Math.PI * 2);
        ctx.stroke();
        const bw = iconH * 0.16;
        const bh = iconH * 0.62;
        ctx.fillRect(cx - bw * 1.6, cy - bh / 2, bw, bh);
        ctx.fillRect(cx + bw * 0.6, cy - bh / 2, bw, bh);
      }
      break;
    }
  }
  ctx.restore();
}

/** Hoppa-knapp: triangel + streck. dir = -1 bakåt, 1 framåt. */
function drawSkip(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, dir: 1 | -1): void {
  ctx.beginPath();
  ctx.moveTo(cx - dir * s * 0.6, cy - s);
  ctx.lineTo(cx + dir * s * 0.6, cy);
  ctx.lineTo(cx - dir * s * 0.6, cy + s);
  ctx.closePath();
  ctx.fill();
  const bw = s * 0.28;
  ctx.fillRect(dir === 1 ? cx + s * 0.6 : cx - s * 0.6 - bw, cy - s, bw, s * 2);
}
