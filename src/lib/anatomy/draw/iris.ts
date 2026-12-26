// Iris ritad i kod: fibrer, krypter, krage (collarette), pupill och
// reflexer, i fem ögonfärger. För "Familjens ögon" och liknande tavlor.
import { rng } from "@/lib/kids/colors";

type Ctx = CanvasRenderingContext2D;

export type EyeColor = "blue" | "green" | "brown" | "hazel" | "gray";

export interface IrisPalette {
  /** Grundton, ljus ton, mörk ton, inre ring (kring pupillen). */
  base: string;
  light: string;
  dark: string;
  inner: string;
  /** Pigmentfläckar (fräknar), om några. */
  fleck?: string;
}

export const EYE_PALETTES: Record<EyeColor, IrisPalette> = {
  blue: { base: "#4C7BA6", light: "#B4D2EA", dark: "#17324F", inner: "#C7A46A" },
  green: { base: "#6A8A4C", light: "#C3D69A", dark: "#26361A", inner: "#B6863A", fleck: "#5B3A1A" },
  brown: { base: "#6A3C1C", light: "#B9844F", dark: "#200F06", inner: "#9A6532", fleck: "#2E1708" },
  hazel: { base: "#7C6E38", light: "#D1B868", dark: "#2E2610", inner: "#9A5726", fleck: "#4A2A0E" },
  gray: { base: "#7A8892", light: "#D3DCE2", dark: "#2E3940", inner: "#A68E62" },
};

export interface IrisOpts {
  cx: number;
  cy: number;
  /** Irisens yttre radie (px). */
  r: number;
  color?: EyeColor;
  /** Kundens egen färg (irisPalette i eye-color.ts); går före color. */
  palette?: IrisPalette;
  seed?: number;
  /** Pupillens radie i förhållande till irisen (0,25–0,4). */
  pupil?: number;
  /** "photo": som ett irisfoto; "line": tuschlinjer på papper. */
  mode?: "photo" | "line";
  ink?: string;
}

function hex(h: string): [number, number, number] {
  const n = parseInt(h.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, t: number, alpha = 1): string {
  const [r1, g1, b1] = hex(a);
  const [r2, g2, b2] = hex(b);
  return `rgba(${Math.round(r1 + (r2 - r1) * t)},${Math.round(g1 + (g2 - g1) * t)},${Math.round(b1 + (b2 - b1) * t)},${alpha})`;
}

export function drawIris(ctx: Ctx, o: IrisOpts): void {
  const pal = o.palette ?? EYE_PALETTES[o.color ?? "blue"];
  const r = rng(o.seed ?? 21);
  const { cx, cy, r: R } = o;
  const rp = R * (o.pupil ?? 0.3);
  const line = o.mode === "line";
  const ink = o.ink ?? "#2B2620";
  const TAU = Math.PI * 2;
  // Pupillkanten är lite oregelbunden.
  const wob = Array.from({ length: 7 }, () => [r() * TAU, (r() - 0.5) * 0.035] as const);
  const pupilR = (a: number) => rp * (1 + wob.reduce((s, [p, k]) => s + k * Math.sin(a * 3 + p), 0));
  // Krage (collarette): vågig ring ungefär en tredjedel ut.
  const colR0 = rp + (R - rp) * 0.28;
  const cw = Array.from({ length: 5 }, (_, i) => [r() * TAU, (0.012 + r() * 0.02) * R, 5 + i * 3 + Math.floor(r() * 3)] as const);
  const collar = (a: number) => colR0 + cw.reduce((s, [p, k, f]) => s + k * Math.sin(a * f + p), 0);

  ctx.save();
  ctx.lineCap = "round";
  if (!line) {
    // 1. Grundtonen: ljusare inre zon, mörkare mot kanten och en mörk limbusring.
    const g = ctx.createRadialGradient(cx, cy, rp * 0.9, cx, cy, R);
    g.addColorStop(0, pal.inner);
    g.addColorStop(0.24, mix(pal.inner, pal.base, 0.55));
    g.addColorStop(0.42, pal.base);
    g.addColorStop(0.8, mix(pal.base, pal.dark, 0.3));
    g.addColorStop(0.93, mix(pal.base, pal.dark, 0.75));
    g.addColorStop(1, pal.dark);
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.fillStyle = g;
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1, R * 0.012);
    ctx.stroke();
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.995, 0, TAU);
  ctx.clip();

  // 2. Fibrer: tunna, lätt vågiga strängar från kragen ut mot kanten (och inåt mot pupillen).
  const fibers = line ? 320 : 2300;
  for (let i = 0; i < fibers; i++) {
    const a0 = r() * TAU;
    const inner = r() < 0.32;
    const rs = inner ? pupilR(a0) * 1.04 : collar(a0) * (0.96 + r() * 0.08);
    const re = inner ? collar(a0) * (0.92 + r() * 0.1) : rs + (R - rs) * (0.55 + r() * 0.47);
    const bend = (r() - 0.5) * 0.12;
    const steps = 8;
    ctx.beginPath();
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const rr = rs + (re - rs) * t;
      const a = a0 + bend * Math.sin(t * Math.PI) + Math.sin(t * 9 + a0 * 5) * 0.006;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      if (k) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    if (line) {
      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.18 + r() * 0.35;
      ctx.lineWidth = Math.max(0.5, R * (0.003 + r() * 0.004));
    } else {
      const light = r() < 0.55;
      // Ibland en grövre ljus sträng (trabekel) som ger irisen struktur.
      const bundle = light && r() < 0.18;
      ctx.strokeStyle = light ? mix(pal.base, pal.light, 0.45 + r() * 0.55, bundle ? 0.4 + r() * 0.3 : 0.12 + r() * 0.35) : mix(pal.base, pal.dark, 0.45 + r() * 0.55, 0.12 + r() * 0.35);
      ctx.lineWidth = Math.max(0.5, R * (bundle ? 0.012 + r() * 0.012 : 0.003 + r() * 0.008));
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 3. Krypter: mörka, avlånga gropar mellan kragen och kanten.
  const crypts = line ? 18 : 34;
  for (let i = 0; i < crypts; i++) {
    const a = r() * TAU;
    // Krypterna sitter mest strax utanför kragen.
    const rr = collar(a) + (R - collar(a)) * (0.03 + Math.pow(r(), 2) * 0.55);
    const len = R * (0.05 + r() * 0.11);
    const wid = R * (0.012 + r() * 0.03);
    ctx.save();
    ctx.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(len * 0.5, 0, len * 0.5, wid, 0, 0, TAU);
    if (line) {
      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = Math.max(0.6, R * 0.004);
      ctx.stroke();
    } else {
      const g = ctx.createRadialGradient(len * 0.5, 0, 0, len * 0.5, 0, len * 0.55);
      g.addColorStop(0, mix(pal.dark, "#000000", 0.4, 0.75));
      g.addColorStop(1, mix(pal.dark, pal.base, 0.3, 0));
      ctx.fillStyle = g;
      ctx.fill();
      // Ljus kant på ena sidan: gropen får djup.
      ctx.strokeStyle = mix(pal.light, "#FFFFFF", 0.2, 0.25);
      ctx.lineWidth = Math.max(0.5, R * 0.003);
      ctx.beginPath();
      ctx.ellipse(len * 0.5, -wid * 0.3, len * 0.48, wid * 0.8, 0, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // 4. Sammandragningsfåror: bågar nära kanten.
  for (let i = 0; i < (line ? 4 : 6); i++) {
    const rr = R * (0.74 + i * 0.045 + r() * 0.02);
    const a0 = r() * TAU;
    const span = 0.5 + r() * 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, a0, a0 + span);
    ctx.strokeStyle = line ? ink : mix(pal.dark, "#000000", 0.3, 0.22);
    ctx.globalAlpha = line ? 0.3 : 1;
    ctx.lineWidth = Math.max(0.6, R * 0.006);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 5. Pigmentfläckar.
  if (pal.fleck && !line) {
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU;
      const rr = collar(a) + (R - collar(a)) * (0.1 + r() * 0.6);
      const s = R * (0.015 + r() * 0.03);
      const g = ctx.createRadialGradient(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 0, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, s);
      g.addColorStop(0, mix(pal.fleck, pal.fleck, 0, 0.8));
      g.addColorStop(1, mix(pal.fleck, pal.fleck, 0, 0));
      ctx.fillStyle = g;
      ctx.fillRect(cx + Math.cos(a) * rr - s, cy + Math.sin(a) * rr - s, s * 2, s * 2);
    }
  }

  // 6. Kragen: en upphöjd vågig ås.
  ctx.beginPath();
  for (let k = 0; k <= 240; k++) {
    const a = (k / 240) * TAU;
    const rr = collar(a);
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (k) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.closePath();
  if (line) {
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = Math.max(0.7, R * 0.005);
    ctx.setLineDash([R * 0.02, R * 0.008]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  } else {
    ctx.save();
    ctx.shadowColor = mix(pal.light, "#FFFFFF", 0.3, 0.5);
    ctx.shadowBlur = R * 0.04;
    ctx.strokeStyle = mix(pal.inner, pal.light, 0.5, 0.32);
    ctx.lineWidth = R * 0.028;
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = mix(pal.dark, "#000000", 0.3, 0.16);
    ctx.lineWidth = R * 0.006;
    ctx.stroke();
  }
  ctx.restore();

  // 7. Pupillen med en tunn pigmentkrans.
  ctx.beginPath();
  for (let k = 0; k <= 180; k++) {
    const a = (k / 180) * TAU;
    const rr = pupilR(a);
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (k) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.closePath();
  if (line) {
    ctx.fillStyle = ink;
    ctx.fill();
  } else {
    ctx.fillStyle = "#050404";
    ctx.fill();
    ctx.strokeStyle = "rgba(92,52,24,0.75)";
    ctx.lineWidth = R * 0.016;
    ctx.setLineDash([R * 0.01, R * 0.008]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (!line) {
    // 8. Limbus: mjuk mörk kant som tonar ut.
    const lg = ctx.createRadialGradient(cx, cy, R * 0.86, cx, cy, R * 1.04);
    lg.addColorStop(0, "rgba(0,0,0,0)");
    lg.addColorStop(0.7, "rgba(0,0,0,0.45)");
    lg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.05, 0, TAU);
    ctx.fill();
    // 9. Reflexer: ett fönster uppe till vänster och en liten punkt.
    ctx.save();
    ctx.translate(cx - R * 0.36, cy - R * 0.4);
    ctx.rotate(-0.5);
    const wg = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.2);
    wg.addColorStop(0, "rgba(255,255,255,0.85)");
    wg.addColorStop(0.5, "rgba(255,255,255,0.35)");
    wg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.2, R * 0.12, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx + R * 0.22, cy + R * 0.25, R * 0.025, 0, TAU);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fill();
  }
  ctx.restore();
}
