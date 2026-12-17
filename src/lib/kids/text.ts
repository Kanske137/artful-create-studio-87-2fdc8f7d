// Text som barnlagret ritar självt (syskonens namn, egenskaperna, hälsningen
// längs regnbågen). Spärrning ritas tecken för tecken, så det blir likadant
// i alla webbläsare och i tryckfilen.
import type { Ctx } from "./canvas";

export interface TextOpts {
  font: string;
  weight?: number;
  size: number;
  color: string;
  /** Spärrning i em. */
  spacing?: number;
  align?: "left" | "center" | "right";
  /** Krymp tills texten ryms i maxW. */
  maxW?: number;
  upper?: boolean;
  locale?: string;
  baseline?: CanvasTextBaseline;
}

const css = (weight: number, px: number, font: string) => `${weight} ${px}px "${font}"`;

export function textWidth(ctx: Ctx, str: string, o: TextOpts, px = o.size): number {
  const t = o.upper ? str.toLocaleUpperCase(o.locale ?? "sv") : str;
  ctx.font = css(o.weight ?? 400, px, o.font);
  return ctx.measureText(t).width + (o.spacing ?? 0) * px * Math.max(0, Array.from(t).length - 1);
}

/** Ritar texten kring (x, y). Returnerar bredd och slutlig storlek. */
export function drawText(ctx: Ctx, str: string, x: number, y: number, o: TextOpts): { w: number; px: number } {
  const t = o.upper ? str.toLocaleUpperCase(o.locale ?? "sv") : str;
  const max = o.maxW ?? Infinity;
  let px = o.size;
  while (textWidth(ctx, str, o, px) > max && px > 2) px *= 0.97;
  const w = textWidth(ctx, str, o, px);
  ctx.font = css(o.weight ?? 400, px, o.font);
  ctx.fillStyle = o.color;
  ctx.textBaseline = o.baseline ?? "middle";
  ctx.textAlign = "left";
  const align = o.align ?? "center";
  let cx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  const spacing = (o.spacing ?? 0) * px;
  if (!spacing) {
    ctx.fillText(t, cx, y);
    return { w, px };
  }
  for (const ch of Array.from(t)) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
  return { w, px };
}

/** Text längs en båge: mitten av bågen i (cx, cy) med radien r, toppen
 *  uppåt. Krymper så att texten ryms inom maxAngle radianer. */
export function arcText(ctx: Ctx, str: string, cx: number, cy: number, r: number, o: TextOpts & { maxAngle?: number }): void {
  const t = o.upper ? str.toLocaleUpperCase(o.locale ?? "sv") : str;
  const chars = Array.from(t);
  if (!chars.length) return;
  let size = o.size;
  const weight = o.weight ?? 500;
  const sp = o.spacing ?? 0.05;
  const total = (px: number) => {
    ctx.font = css(weight, px, o.font);
    return chars.reduce((a, c) => a + ctx.measureText(c).width + sp * px, 0) - sp * px;
  };
  const maxAngle = o.maxAngle ?? Math.PI * 0.9;
  while (total(size) / r > maxAngle && size > 2) size *= 0.96;
  ctx.font = css(weight, size, o.font);
  ctx.fillStyle = o.color;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  const widths = chars.map((c) => ctx.measureText(c).width + sp * size);
  let a = -Math.PI / 2 - total(size) / r / 2;
  ctx.font = css(weight, size, o.font);
  chars.forEach((c, i) => {
    const wch = widths[i]!;
    const mid = a + (wch - sp * size) / 2 / r;
    ctx.save();
    ctx.translate(cx + Math.cos(mid) * r, cy + Math.sin(mid) * r);
    ctx.rotate(mid + Math.PI / 2);
    ctx.fillText(c, 0, 0);
    ctx.restore();
    a += wch / r;
  });
}
