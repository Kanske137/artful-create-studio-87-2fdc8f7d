// Röntgenbild av ett skelett ritad i kod: mörk film, mjukdelarna som en svag
// skugga, benen ljusa med tjockare kortex, märghåla och trabekler. Ben som
// ligger över varandra blir ljusare (additiv blandning), som på riktig film.
import { rng } from "@/lib/kids/colors";
import type { P } from "@/lib/nature/draw/flowers";
import type { Bone } from "./hand";

type Ctx = CanvasRenderingContext2D;

export interface XrayModel {
  bones: Bone[];
  soft: P[][];
  core?: P[][];
}

/** Bara en suddig skugga av formen (själva formen ritas utanför duken). */
function blurOnly(ctx: Ctx, draw: () => void, color: string, blur: number): void {
  const OFF = 40000;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetX = OFF;
  ctx.shadowOffsetY = 0;
  ctx.translate(-OFF, 0);
  ctx.beginPath();
  draw();
  ctx.fillStyle = "#000";
  ctx.fill("nonzero");
  ctx.restore();
}

export interface XrayOpts {
  /** Skala mm → px och var origo hamnar. */
  S: number;
  ox: number;
  oy: number;
  /** Benens färg (ljus) och mjukdelarnas. */
  bone?: string;
  soft?: string;
  seed?: number;
  /** Hur många av mjukdelskonturerna (sist i listan) som är tjockare vävnad. */
  thick?: number;
}

export function rgba(hex: string, a: number): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function drawXray(ctx: Ctx, m: XrayModel, o: XrayOpts): void {
  const { S, ox, oy } = o;
  const bone = o.bone ?? "#E6F0F4";
  const soft = o.soft ?? "#8EA3AF";
  const X = (p: P) => ox + p.x * S;
  const Y = (p: P) => oy + p.y * S;
  const path = (pts: P[]) => {
    pts.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p))));
    ctx.closePath();
  };
  const r = rng(o.seed ?? 7);

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // Allt läggs till filmen (som strålning på film). Då blir handen likadan
  // ritad direkt på filmen och ritad i en egen duk som läggs på (uttoningen).
  ctx.globalCompositeOperation = "lighter";

  // Mjukdelarna: svag skugga med mjuk hudlinje; tjockare (ljusare) mot mitten.
  ctx.beginPath();
  for (const s of m.soft) path(s);
  ctx.shadowColor = rgba(soft, 0.5);
  ctx.shadowBlur = 1.4 * S;
  ctx.fillStyle = rgba(soft, 0.13);
  ctx.fill("nonzero");
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  if (m.core?.length) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    blurOnly(ctx, () => m.core!.forEach(path), rgba(soft, 0.1), 6 * S);
    ctx.restore();
  }

  ctx.globalCompositeOperation = "lighter";

  // Grundton; ben som ligger över varandra blir ljusare.
  ctx.shadowColor = rgba(bone, 0.1);
  ctx.shadowBlur = 0.45 * S;
  for (const b of m.bones) {
    ctx.beginPath();
    path(b.pts);
    ctx.fillStyle = rgba(bone, b.over ? 0.1 : 0.3);
    ctx.fill();
  }

  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  // Kortex längs skaften, mjuk inåt mot märghålan.
  for (const b of m.bones) {
    if (!b.canal) continue;
    ctx.save();
    ctx.beginPath();
    path(b.pts);
    ctx.clip();
    ctx.beginPath();
    path(b.pts);
    path(b.canal);
    ctx.shadowColor = rgba(bone, 0.2);
    ctx.shadowBlur = 0.9 * S;
    ctx.fillStyle = rgba(bone, 0.2);
    ctx.fill("evenodd");
    ctx.restore();
  }

  // Ojämn täthet i benändarna: några mjuka ljusa fläckar.
  for (const b of m.bones) {
    if (b.over) continue;
    ctx.save();
    ctx.beginPath();
    path(b.pts);
    ctx.clip();
    const A = b.axis;
    const spots = A ? [0.08, 0.92] : [0.5];
    for (const t of spots) {
      const c = A ? { x: A[0].x + (A[1].x - A[0].x) * t, y: A[0].y + (A[1].y - A[0].y) * t } : b.anchor;
      const rad = (A ? 5 : 7) * S;
      const g = ctx.createRadialGradient(X(c), Y(c), 0, X(c), Y(c), rad);
      g.addColorStop(0, rgba(bone, 0.07));
      g.addColorStop(1, rgba(bone, 0));
      ctx.fillStyle = g;
      ctx.fillRect(X(c) - rad, Y(c) - rad, rad * 2, rad * 2);
    }
    ctx.restore();
  }

  // Trabekler i benändarna och handlovsbenen: korta, fina streck.
  for (const b of m.bones) {
    if (b.over) continue;
    ctx.save();
    ctx.beginPath();
    path(b.pts);
    ctx.clip();
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const p of b.pts) {
      x0 = Math.min(x0, p.x);
      y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x);
      y1 = Math.max(y1, p.y);
    }
    const A = b.axis;
    const ax = A ? Math.atan2(A[1].y - A[0].y, A[1].x - A[0].x) : null;
    const L2 = A ? (A[1].x - A[0].x) ** 2 + (A[1].y - A[0].y) ** 2 : 1;
    const n = Math.round((x1 - x0) * (y1 - y0) * 1.1);
    ctx.lineWidth = Math.max(0.5, 0.13 * S);
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0);
      const y = y0 + r() * (y1 - y0);
      if (A) {
        // Bara i ändarna av de långa benen; skaftet är kompakt ben.
        const t = ((x - A[0].x) * (A[1].x - A[0].x) + (y - A[0].y) * (A[1].y - A[0].y)) / L2;
        if (t > 0.2 && t < 0.8) continue;
      }
      const a = ax === null ? r() * Math.PI : ax + (r() - 0.5) * 1.1;
      const l = (0.4 + r() * 0.9) * 0.5;
      ctx.strokeStyle = rgba(bone, 0.035 + r() * 0.05);
      ctx.beginPath();
      ctx.moveTo(ox + (x - Math.cos(a) * l) * S, oy + (y - Math.sin(a) * l) * S);
      ctx.lineTo(ox + (x + Math.cos(a) * l) * S, oy + (y + Math.sin(a) * l) * S);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Tunn ljus benkant (kortex och ledytornas subkondrala ben), ritad innanför kanten.
  for (const b of m.bones) {
    ctx.save();
    ctx.beginPath();
    path(b.pts);
    ctx.clip();
    ctx.beginPath();
    path(b.pts);
    ctx.shadowColor = rgba(bone, 0.2);
    ctx.shadowBlur = 0.6 * S;
    ctx.strokeStyle = rgba(bone, b.over ? 0.09 : 0.1);
    ctx.lineWidth = (b.over ? 1.4 : 1.4) * S;
    ctx.stroke();
    ctx.strokeStyle = rgba(bone, b.over ? 0.05 : 0.09);
    ctx.lineWidth = 0.5 * S;
    ctx.stroke();
    ctx.restore();
  }

  // Svag glöd runt benen.
  blurOnly(ctx, () => m.bones.filter((b) => !b.over).forEach((b) => path(b.pts)), rgba(bone, 0.07), 2.2 * S);
  ctx.restore();
}
