import { createCanvas } from "./lib.mjs";

/** Text med spärrning, centrerad kring x; krymper till maxW. */
export function text(ctx, str, x, y, o) {
  const { font, weight = 400, size, color, spacing = 0, align = "center", maxW = Infinity, upper = false, italic = false, baseline = "middle" } = o;
  const t = upper ? str.toLocaleUpperCase("sv") : str;
  let px = size;
  const css = () => `${italic ? "italic " : ""}${weight} ${px}px "${font}"`;
  const width = () => {
    ctx.font = css();
    return ctx.measureText(t).width + spacing * px * (Array.from(t).length - 1);
  };
  while (width() > maxW && px > 4) px *= 0.97;
  ctx.font = css();
  ctx.fillStyle = color;
  ctx.textBaseline = baseline;
  ctx.textAlign = "left";
  const w = width();
  let cx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  for (const ch of Array.from(t)) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing * px;
  }
  return { w, px };
}

/** Text längs en båge (mitten av bågen i (cx, cy), radie r, toppen uppåt). */
export function arcText(ctx, str, cx, cy, r, o) {
  const { font, weight = 500, size, color, spacing = 0.05, upper = false } = o;
  const t = upper ? str.toLocaleUpperCase("sv") : str;
  ctx.font = `${weight} ${size}px "${font}"`;
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  const chars = Array.from(t);
  const widths = chars.map((c) => ctx.measureText(c).width + spacing * size);
  const total = widths.reduce((a, b) => a + b, 0) - spacing * size;
  let a = -Math.PI / 2 - total / r / 2;
  chars.forEach((c, i) => {
    const wch = widths[i];
    const mid = a + (wch - spacing * size) / 2 / r;
    ctx.save();
    ctx.translate(cx + Math.cos(mid) * r, cy + Math.sin(mid) * r);
    ctx.rotate(mid + Math.PI / 2);
    ctx.fillText(c, 0, 0);
    ctx.restore();
    a += wch / r;
  });
}
