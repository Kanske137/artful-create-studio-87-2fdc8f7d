// Statistikraden (distans, tid, tempo, startnr, placering) ritad på canvas.
// Samma funktion i editorn och tryckfilen. Avstängda värden finns inte i
// `items`, så de kvarvarande fördelas jämnt.
import { mmToPx, resolveFontPx } from "@/lib/text-typography";
import type { RaceStatsDefaults } from "@/lib/template-schema";
import type { RaceStatItem } from "./derive";

type Rect = { x: number; y: number; w: number; h: number };

function fontCss(px: number, family: string, weight: number): string {
  return `${weight} ${px}px "${family}"`;
}

/** Ladda typsnitten innan ritning (annars ritar canvas med fallback-font). */
export async function ensureRaceStatsFonts(d: RaceStatsDefaults): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load(fontCss(20, d.valueFont, 600)),
      document.fonts.load(fontCss(20, d.labelFont, 500)),
    ]);
  } catch {
    /* fallback-font duger hellre än att krascha */
  }
}

function spacedWidth(ctx: CanvasRenderingContext2D, text: string, spacingPx: number): number {
  if (!text) return 0;
  return ctx.measureText(text).width + spacingPx * Math.max(0, text.length - 1);
}

/** Rita text med manuell bokstavsavstånd (canvas letterSpacing stöds ojämnt). */
function fillSpaced(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacingPx: number,
  align: "left" | "center" | "right",
): void {
  const total = spacedWidth(ctx, text, spacingPx);
  let cx = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = "left";
  if (spacingPx === 0) {
    ctx.fillText(text, cx, y);
  } else {
    for (const ch of text) {
      ctx.fillText(ch, cx, y);
      cx += ctx.measureText(ch).width + spacingPx;
    }
  }
  ctx.textAlign = prevAlign;
}

/** Krymp fontstorleken tills texten får plats i `maxW`. */
function fitPx(
  ctx: CanvasRenderingContext2D,
  text: string,
  basePx: number,
  family: string,
  weight: number,
  spacingEm: number,
  maxW: number,
): number {
  let px = basePx;
  if (maxW <= 0) return px;
  for (let i = 0; i < 8; i++) {
    ctx.font = fontCss(px, family, weight);
    const w = spacedWidth(ctx, text, spacingEm * px);
    if (w <= maxW) return px;
    px *= (maxW / w) * 0.995;
  }
  return px;
}

export function resolveArrange(d: RaceStatsDefaults, rect: Rect): "row" | "column" {
  if (d.arrange === "row" || d.arrange === "column") return d.arrange;
  return rect.w >= rect.h ? "row" : "column";
}

export function drawRaceStats(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  items: RaceStatItem[],
  d: RaceStatsDefaults,
  canvasShortPx: number,
): void {
  if (items.length === 0 || rect.w <= 0 || rect.h <= 0) return;
  const valuePx0 = resolveFontPx({ fontSizePt: d.valueSizePt }, canvasShortPx);
  const labelPx0 = resolveFontPx({ fontSizePt: d.labelSizePt }, canvasShortPx);
  const spacing = d.letterSpacingEm ?? 0.08;
  const labelColor = d.labelColor ?? d.color;
  const dividerColor = d.dividerColor ?? labelColor;
  const dividerPx = Math.max(1, mmToPx(0.25, canvasShortPx));
  const arrange = resolveArrange(d, rect);

  ctx.save();
  ctx.textBaseline = "alphabetic";

  if (arrange === "row" && (d.align ?? "spread") !== "spread") {
    // Tätt packad rad mot vänster/höger kant: etikett ovanför värde,
    // vänsterställt (start) eller högerställt (end), jämn lucka emellan.
    const packed = d.align === "end" ? "end" : "start";
    let valuePx = Math.min(valuePx0, rect.h * 0.62);
    let labelPx = Math.min(labelPx0, valuePx * 0.6);
    // Etikett + lucka + värde ska rymmas i rutans höjd.
    const hK = Math.min(1, rect.h / (labelPx * 1.55 + valuePx));
    valuePx *= hK;
    labelPx *= hK;
    const widths = (vp: number, lp: number) => {
      ctx.font = fontCss(vp, d.valueFont, 600);
      const vw = items.map((it) => spacedWidth(ctx, it.value, 0));
      ctx.font = fontCss(lp, d.labelFont, 500);
      const lw = items.map((it) => spacedWidth(ctx, it.label, spacing * lp));
      return items.map((_, i) => Math.max(vw[i]!, lw[i]!));
    };
    let gap = valuePx * 1.6;
    let w = widths(valuePx, labelPx);
    let total = w.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
    for (let i = 0; i < 4 && total > rect.w; i++) {
      const k = (rect.w / total) * 0.995;
      valuePx *= k;
      labelPx *= k;
      gap *= k;
      w = widths(valuePx, labelPx);
      total = w.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
    }
    const lgap = labelPx * 0.55;
    const blockH = labelPx + lgap + valuePx;
    const top = rect.y + Math.max(0, (rect.h - blockH) / 2);
    let x = packed === "start" ? rect.x : rect.x + rect.w - total;
    items.forEach((it, i) => {
      const ax = packed === "start" ? x : x + w[i]!;
      const al = packed === "start" ? "left" : "right";
      ctx.fillStyle = labelColor;
      ctx.font = fontCss(labelPx, d.labelFont, 500);
      fillSpaced(ctx, it.label, ax, top + labelPx, spacing * labelPx, al);
      ctx.fillStyle = d.color;
      ctx.font = fontCss(valuePx, d.valueFont, 600);
      fillSpaced(ctx, it.value, ax, top + labelPx + lgap + valuePx * 0.92, 0, al);
      if (d.dividers && i < items.length - 1) {
        ctx.fillStyle = dividerColor;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(x + w[i]! + gap / 2 - dividerPx / 2, top, dividerPx, blockH);
        ctx.globalAlpha = 1;
      }
      x += w[i]! + gap;
    });
  } else if (arrange === "row") {
    const colW = rect.w / items.length;
    const pad = colW * 0.06;
    // Gemensam storlek för alla värden (den minsta som får plats) → jämn rad.
    let valuePx = valuePx0;
    for (const it of items) {
      valuePx = Math.min(valuePx, fitPx(ctx, it.value, valuePx0, d.valueFont, 600, 0, colW - 2 * pad));
    }
    let labelPx = Math.min(labelPx0, valuePx * 0.6);
    for (const it of items) {
      labelPx = Math.min(labelPx, fitPx(ctx, it.label, labelPx, d.labelFont, 500, spacing, colW - 2 * pad));
    }
    // Etikett + lucka + värde ska rymmas i rutans höjd.
    const hK = Math.min(1, rect.h / (labelPx * 1.7 + valuePx));
    valuePx *= hK;
    labelPx *= hK;
    const gap = labelPx * 0.7;
    const blockH = labelPx + gap + valuePx;
    const top = rect.y + Math.max(0, (rect.h - blockH) / 2);
    items.forEach((it, i) => {
      const cx = rect.x + colW * (i + 0.5);
      ctx.fillStyle = labelColor;
      ctx.font = fontCss(labelPx, d.labelFont, 500);
      fillSpaced(ctx, it.label, cx, top + labelPx, spacing * labelPx, "center");
      ctx.fillStyle = d.color;
      ctx.font = fontCss(valuePx, d.valueFont, 600);
      fillSpaced(ctx, it.value, cx, top + labelPx + gap + valuePx * 0.92, 0, "center");
      if (d.dividers && i > 0) {
        ctx.fillStyle = dividerColor;
        ctx.globalAlpha = 0.35;
        const x = rect.x + colW * i - dividerPx / 2;
        ctx.fillRect(x, top, dividerPx, blockH);
        ctx.globalAlpha = 1;
      }
    });
  } else {
    const rowH = rect.h / items.length;
    let valuePx = Math.min(valuePx0, rowH * 0.6);
    for (const it of items) {
      valuePx = Math.min(valuePx, fitPx(ctx, it.value, valuePx, d.valueFont, 600, 0, rect.w * 0.6));
    }
    let labelPx = Math.min(labelPx0, valuePx * 0.6);
    ctx.font = fontCss(valuePx, d.valueFont, 600);
    const valueW = items.map((it) => spacedWidth(ctx, it.value, 0));
    const colGap = Math.min(valuePx * 0.4, rect.w * 0.05);
    items.forEach((it, i) => {
      labelPx = Math.min(labelPx, fitPx(ctx, it.label, labelPx, d.labelFont, 500, spacing, rect.w - valueW[i]! - colGap));
    });
    items.forEach((it, i) => {
      const baseline = rect.y + rowH * i + rowH / 2 + valuePx * 0.35;
      ctx.fillStyle = labelColor;
      ctx.font = fontCss(labelPx, d.labelFont, 500);
      fillSpaced(ctx, it.label, rect.x, baseline, spacing * labelPx, "left");
      ctx.fillStyle = d.color;
      ctx.font = fontCss(valuePx, d.valueFont, 600);
      fillSpaced(ctx, it.value, rect.x + rect.w, baseline, 0, "right");
      if (d.dividers && i > 0) {
        ctx.fillStyle = dividerColor;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(rect.x, rect.y + rowH * i - dividerPx / 2, rect.w, dividerPx);
        ctx.globalAlpha = 1;
      }
    });
  }
  ctx.restore();
}
