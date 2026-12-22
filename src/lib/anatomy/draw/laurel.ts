// Lagerkrans och doktorshatt ritade i kod för examens- och disputationstavlor.
// Generiska former: inga lärosätens märken eller sigill.
import { rng } from "@/lib/kids/colors";

type Ctx = CanvasRenderingContext2D;

export interface LaurelOpts {
  cx: number;
  cy: number;
  /** Kransens radie (px). */
  r: number;
  /** Hur högt upp grenarna når (radianer från botten, båda sidor). */
  sweep?: number;
  leaves?: number;
  color?: string;
  dark?: string;
  light?: string;
  /** Bara konturer (linjestil). */
  line?: boolean;
  seed?: number;
  /** Rosett där grenarna möts nertill. */
  ribbon?: boolean;
}

/** Ett lagerblad: spetsigt, med mittnerv. */
function leaf(ctx: Ctx, x: number, y: number, ang: number, L: number, W: number, o: Required<Pick<LaurelOpts, "color" | "dark" | "light" | "line">>) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(L * 0.25, -W * 0.62, L * 0.7, -W * 0.58, L, 0);
  ctx.bezierCurveTo(L * 0.7, W * 0.58, L * 0.25, W * 0.62, 0, 0);
  ctx.closePath();
  if (o.line) {
    ctx.strokeStyle = o.dark;
    ctx.lineWidth = Math.max(0.6, L * 0.035);
    ctx.stroke();
  } else {
    const g = ctx.createLinearGradient(0, -W * 0.5, 0, W * 0.5);
    g.addColorStop(0, o.light);
    g.addColorStop(0.55, o.color);
    g.addColorStop(1, o.dark);
    ctx.fillStyle = g;
    ctx.fill();
  }
  // Mittnerven.
  ctx.beginPath();
  ctx.moveTo(L * 0.04, 0);
  ctx.quadraticCurveTo(L * 0.5, -W * 0.06, L * 0.92, 0);
  ctx.strokeStyle = o.line ? o.dark : o.dark;
  ctx.globalAlpha = o.line ? 0.8 : 0.55;
  ctx.lineWidth = Math.max(0.5, L * 0.022);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawLaurel(ctx: Ctx, o: LaurelOpts): void {
  const color = o.color ?? "#B8913A";
  const dark = o.dark ?? "#7A5A1E";
  const light = o.light ?? "#E8CF8A";
  const line = !!o.line;
  const sweep = o.sweep ?? 2.45;
  const n = o.leaves ?? 13;
  const r = rng(o.seed ?? 9);
  const st = { color, dark, light, line };
  ctx.save();
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    // Stjälken: en båge från botten upp längs sidan.
    const a0 = Math.PI / 2 - side * 0.12;
    const pt = (t: number) => {
      const a = a0 + side * t * sweep;
      return { x: o.cx + Math.cos(a) * o.r, y: o.cy + Math.sin(a) * o.r, a };
    };
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const p = pt((i / 60) * 0.98);
      if (i) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
    }
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(0.8, o.r * 0.012);
    ctx.stroke();
    // Bladpar längs stjälken, mindre mot toppen.
    for (let i = 0; i < n; i++) {
      const t = 0.04 + (i / n) * 0.94;
      const p = pt(t);
      // Tangent i växtriktningen.
      const tang = p.a + side * (Math.PI / 2);
      const L = o.r * (0.27 - 0.12 * t) * (0.92 + r() * 0.16);
      const W = L * 0.36;
      for (const s of [-1, 1]) {
        const ang = tang + s * (0.62 + r() * 0.12) * side * -1;
        const off = s * o.r * 0.012;
        leaf(ctx, p.x + Math.cos(p.a) * off, p.y + Math.sin(p.a) * off, ang, L, W, st);
      }
    }
    // Toppblad.
    const tp = pt(0.99);
    leaf(ctx, tp.x, tp.y, tp.a + side * (Math.PI / 2), o.r * 0.14, o.r * 0.05, st);
    // Bär.
    if (!line) {
      for (let i = 0; i < 4; i++) {
        const p = pt(0.18 + i * 0.2);
        const inward = { x: -Math.cos(p.a), y: -Math.sin(p.a) };
        const bx = p.x + inward.x * o.r * 0.07;
        const by = p.y + inward.y * o.r * 0.07;
        ctx.beginPath();
        ctx.arc(bx, by, o.r * 0.018, 0, Math.PI * 2);
        ctx.fillStyle = dark;
        ctx.fill();
      }
    }
  }
  if (o.ribbon) {
    // En liten rosett där stjälkarna korsar varandra.
    const bx = o.cx;
    const by = o.cy + o.r * 1.0;
    const s = o.r * 0.1;
    ctx.fillStyle = line ? "transparent" : color;
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(0.8, o.r * 0.01);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.bezierCurveTo(bx + side * s * 1.4, by - s * 1.0, bx + side * s * 1.9, by + s * 0.4, bx, by);
      if (!line) ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + side * s * 0.6, by + s * 1.2, bx + side * s * 1.1, by + s * 2.2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(bx, by, s * 0.28, 0, Math.PI * 2);
    if (!line) ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export interface HatOpts {
  cx: number;
  /** Brättets underkant. */
  y: number;
  /** Brättets bredd (px). */
  w: number;
  color?: string;
  gold?: string;
}

/** Doktorshatt framifrån: hög kulle, smalt brätte, band och ett guldmärke (lagerkrans). */
export function drawDoctorHat(ctx: Ctx, o: HatOpts): void {
  const black = o.color ?? "#16161A";
  const gold = o.gold ?? "#C9A44E";
  const w = o.w;
  const cw = w * 0.66;
  const h = w * 0.62;
  const x = o.cx;
  const y = o.y;
  ctx.save();
  // Kullen.
  ctx.beginPath();
  ctx.moveTo(x - cw * 0.5, y - w * 0.06);
  ctx.lineTo(x - cw * 0.47, y - h + w * 0.04);
  ctx.quadraticCurveTo(x - cw * 0.46, y - h - w * 0.02, x - cw * 0.38, y - h - w * 0.02);
  ctx.lineTo(x + cw * 0.38, y - h - w * 0.02);
  ctx.quadraticCurveTo(x + cw * 0.46, y - h - w * 0.02, x + cw * 0.47, y - h + w * 0.04);
  ctx.lineTo(x + cw * 0.5, y - w * 0.06);
  ctx.closePath();
  const g = ctx.createLinearGradient(x - cw / 2, 0, x + cw / 2, 0);
  g.addColorStop(0, "#2A2A30");
  g.addColorStop(0.35, "#4A4A52");
  g.addColorStop(0.55, black);
  g.addColorStop(1, "#0A0A0C");
  ctx.fillStyle = g;
  ctx.fill();
  // Sidenglans.
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(x - cw * 0.3, y - h + w * 0.02, cw * 0.06, h - w * 0.1);
  ctx.globalAlpha = 1;
  // Bandet.
  ctx.fillStyle = "#08080A";
  ctx.fillRect(x - cw * 0.5, y - w * 0.2, cw, w * 0.12);
  // Brättet.
  ctx.beginPath();
  ctx.ellipse(x, y - w * 0.05, w * 0.5, w * 0.07, 0, 0, Math.PI * 2);
  ctx.fillStyle = black;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - w * 0.065, w * 0.47, w * 0.045, 0, Math.PI, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = Math.max(0.8, w * 0.01);
  ctx.stroke();
  // Guldmärke: en liten lagerkrans på bandet.
  drawLaurel(ctx, { cx: x, cy: y - w * 0.3, r: w * 0.085, leaves: 6, color: gold, dark: "#8A6A24", light: "#F0DA98", sweep: 2.3, seed: 3 });
  ctx.restore();
}
