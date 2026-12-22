// Anatomibok: skelettet som ett kopparstick — tuschkontur med varierande
// tjocklek och skuggning med fina linjer (ljuset från övre vänstra hörnet).
import { rng } from "@/lib/kids/colors";
import type { P } from "@/lib/nature/draw/flowers";
import type { Bone } from "./hand";

type Ctx = CanvasRenderingContext2D;

export interface EngraveOpts {
  S: number;
  ox: number;
  oy: number;
  ink?: string;
  /** Benets ljusa ton (papperet syns igenom). */
  fill?: string;
  seed?: number;
  /** Linjetäthet: mm mellan skugglinjerna. */
  spacing?: number;
}

/** Ljusets riktning (varifrån ljuset kommer, normaliserad): uppe till vänster. */
const LIGHT = { x: -0.62, y: -0.78 };

export function drawEngraved(ctx: Ctx, bones: Bone[], o: EngraveOpts): void {
  const { S, ox, oy } = o;
  const ink = o.ink ?? "#2E2620";
  const fill = o.fill ?? "#FBF6EA";
  const sp = o.spacing ?? 0.62;
  const r = rng(o.seed ?? 3);
  const X = (p: P) => ox + p.x * S;
  const Y = (p: P) => oy + p.y * S;
  const path = (pts: P[]) => {
    pts.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p))));
    ctx.closePath();
  };
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Ben som ligger bakom andra (ärtbenet, haken, sesamben) ritas först och svagare.
  const order = [...bones].sort((a, b) => Number(!!b.over) - Number(!!a.over));
  for (const b of order) {
    const pts = b.pts;
    let cx = 0;
    let cy = 0;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const p of pts) {
      cx += p.x;
      cy += p.y;
      x0 = Math.min(x0, p.x);
      y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x);
      y1 = Math.max(y1, p.y);
    }
    cx /= pts.length;
    cy /= pts.length;
    if (!b.over) {
      ctx.beginPath();
      path(pts);
      ctx.fillStyle = fill;
      ctx.fill();
    }
    // Skuggning: linjer längs benets axel (långa ben) eller snett (korta ben),
    // tätare och mörkare på skuggsidan.
    ctx.save();
    ctx.beginPath();
    path(pts);
    ctx.clip();
    const A = b.axis;
    const ang = A ? Math.atan2(A[1].y - A[0].y, A[1].x - A[0].x) : 1.05;
    const u = { x: Math.cos(ang), y: Math.sin(ang) };
    const n = { x: -u.y, y: u.x };
    // Halva bredden tvärs linjerna och halva längden längs dem.
    let hw = 0;
    let hl = 0;
    for (const p of pts) {
      hw = Math.max(hw, Math.abs((p.x - cx) * n.x + (p.y - cy) * n.y));
      hl = Math.max(hl, Math.abs((p.x - cx) * u.x + (p.y - cy) * u.y));
    }
    // Skuggsidan: den sida av benet som vetter bort från ljuset.
    const shadeSign = n.x * LIGHT.x + n.y * LIGHT.y > 0 ? -1 : 1;
    const lines = Math.ceil((hw * 2) / sp);
    for (let i = 0; i <= lines; i++) {
      const s = -hw + i * sp;
      // 0 på ljussidan, 1 vid skuggsidans kant.
      const k = (s * shadeSign + hw) / (2 * hw);
      const dark = Math.pow(Math.max(0, (k - 0.3) / 0.7), 1.15);
      if (dark <= 0.02 && !b.over) continue;
      const a = b.over ? 0.22 : 0.24 + 0.66 * dark;
      ctx.strokeStyle = ink;
      ctx.globalAlpha = a;
      ctx.lineWidth = Math.max(0.4, (0.11 + 0.19 * dark) * S);
      // Linjen ritas i bitar med små avbrott, som en gravyr.
      const L0 = -hl - 2;
      const L1 = hl + 2;
      let t = L0 + r() * 2;
      while (t < L1) {
        const seg = 2.5 + r() * 6;
        const px = cx + n.x * s + u.x * t;
        const py = cy + n.y * s + u.y * t;
        const qx = cx + n.x * s + u.x * (t + seg);
        const qy = cy + n.y * s + u.y * (t + seg);
        ctx.beginPath();
        ctx.moveTo(ox + px * S, oy + py * S);
        ctx.lineTo(ox + qx * S, oy + qy * S);
        ctx.stroke();
        t += seg + 0.5 + r() * 0.9 * (1 - dark);
      }
    }
    // Spongiösa benändar: några prickar.
    if (!b.over) {
      ctx.fillStyle = ink;
      const dots = Math.round((x1 - x0) * (y1 - y0) * 0.09);
      for (let i = 0; i < dots; i++) {
        const x = x0 + r() * (x1 - x0);
        const y = y0 + r() * (y1 - y0);
        if (A) {
          const L2 = (A[1].x - A[0].x) ** 2 + (A[1].y - A[0].y) ** 2;
          const t = ((x - A[0].x) * (A[1].x - A[0].x) + (y - A[0].y) * (A[1].y - A[0].y)) / L2;
          if (t > 0.16 && t < 0.84) continue;
        }
        ctx.globalAlpha = 0.18 + r() * 0.2;
        ctx.beginPath();
        ctx.arc(ox + x * S, oy + y * S, Math.max(0.3, 0.12 * S), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    // Konturen: tjockare på skuggsidan.
    ctx.globalAlpha = 1;
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(0.6, (b.over ? 0.16 : 0.24) * S);
    ctx.beginPath();
    path(pts);
    if (b.over) ctx.setLineDash([0.9 * S, 0.7 * S]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!b.over) {
      // Förstärk skuggsidans kant.
      ctx.save();
      ctx.beginPath();
      path(pts);
      ctx.clip();
      ctx.lineWidth = Math.max(0.8, 0.42 * S);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]!;
        const q = pts[(i + 1) % pts.length]!;
        // Utåtnormal för kantsegmentet (konturen kan gå åt båda hållen).
        let nx = q.y - p.y;
        let ny = -(q.x - p.x);
        const mx = (p.x + q.x) / 2 - cx;
        const my = (p.y + q.y) / 2 - cy;
        if (nx * mx + ny * my < 0) {
          nx = -nx;
          ny = -ny;
        }
        const l = Math.hypot(nx, ny) || 1;
        const d = -(nx * LIGHT.x + ny * LIGHT.y) / l;
        if (d <= 0.1) continue;
        ctx.globalAlpha = Math.min(1, d * 0.9);
        ctx.beginPath();
        ctx.moveTo(X(p), Y(p));
        ctx.lineTo(X(q), Y(q));
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}
