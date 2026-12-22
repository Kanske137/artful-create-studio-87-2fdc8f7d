// EKG ritat i kod: millimeterpapper och en kurva med P-våg, QRS-komplex och
// T-våg vid valfri puls (25 mm/s, 10 mm/mV, som en riktig EKG-utskrift).
import { rng } from "@/lib/kids/colors";

type Ctx = CanvasRenderingContext2D;

const g = (t: number, mu: number, s: number) => Math.exp(-((t - mu) * (t - mu)) / (2 * s * s));

/** Spänningen (mV) vid tiden t (s) för en puls i slag/minut. */
export function ecgSignal(t: number, bpm: number, phase = 0.35): number {
  const rr = 60 / bpm;
  // Avstånd mellan vågorna krymper med pulsen (ungefär som QT-tiden).
  const k = Math.sqrt(rr / 0.857);
  const tt = ((t + phase * rr) % rr) - phase * rr;
  return (
    0.13 * g(tt, -0.165 * k, 0.024 * k) -
    0.09 * g(tt, -0.028, 0.008) +
    1.15 * g(tt, 0, 0.0095) -
    0.27 * g(tt, 0.026, 0.0095) +
    0.32 * g(tt, 0.26 * k, 0.05 * k)
  );
}

export interface EcgPaperOpts {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Pixlar per millimeter. */
  mm: number;
  paper?: string;
  minor?: string;
  major?: string;
}

/** EKG-papper: 1 mm-rutor och kraftigare 5 mm-rutor. */
export function drawEcgPaper(ctx: Ctx, o: EcgPaperOpts): void {
  ctx.save();
  ctx.fillStyle = o.paper ?? "#FFF6F2";
  ctx.fillRect(o.x, o.y, o.w, o.h);
  ctx.beginPath();
  ctx.rect(o.x, o.y, o.w, o.h);
  ctx.clip();
  const nx = Math.ceil(o.w / o.mm);
  const ny = Math.ceil(o.h / o.mm);
  for (const major of [false, true]) {
    ctx.strokeStyle = major ? o.major ?? "rgba(214,92,82,0.55)" : o.minor ?? "rgba(232,140,130,0.32)";
    ctx.lineWidth = major ? Math.max(0.8, o.mm * 0.12) : Math.max(0.4, o.mm * 0.05);
    ctx.beginPath();
    for (let i = 0; i <= nx; i++) {
      if (major !== (i % 5 === 0)) continue;
      const x = o.x + i * o.mm;
      ctx.moveTo(x, o.y);
      ctx.lineTo(x, o.y + o.h);
    }
    for (let j = 0; j <= ny; j++) {
      if (major !== (j % 5 === 0)) continue;
      const y = o.y + j * o.mm;
      ctx.moveTo(o.x, y);
      ctx.lineTo(o.x + o.w, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export interface EcgTraceOpts {
  x0: number;
  /** Baslinjens höjd (px). */
  y0: number;
  w: number;
  mm: number;
  bpm: number;
  color?: string;
  width?: number;
  seed?: number;
  /** Ett hjärta ritat med linjen efter så här stor del av bredden (0–1). */
  heartAt?: number;
  /** Hjärtats höjd i mm. */
  heartMm?: number;
}

/** Kurvan. 25 mm/s horisontellt och 10 mm/mV vertikalt. */
export function drawEcgTrace(ctx: Ctx, o: EcgTraceOpts): void {
  const r = rng(o.seed ?? 4);
  const pts: Array<[number, number]> = [];
  const dur = o.w / o.mm / 25;
  const heartX = o.heartAt !== undefined ? o.x0 + o.w * o.heartAt : null;
  const hh = (o.heartMm ?? 22) * o.mm;
  const wander = r() * 6;
  const N = Math.ceil(o.w / Math.max(0.6, o.mm * 0.12));
  for (let i = 0; i <= N; i++) {
    const x = o.x0 + (o.w * i) / N;
    if (heartX !== null && x > heartX - hh * 0.9 && x < heartX + hh * 0.9) continue;
    const t = (i / N) * dur;
    // Efter hjärtat: rak linje (pulsen "landar" i hjärtat).
    const flat = heartX !== null && x > heartX;
    const v = flat ? 0 : ecgSignal(t, o.bpm) + 0.015 * Math.sin(t * 1.3 + wander);
    pts.push([x, o.y0 - v * 10 * o.mm]);
  }
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = o.color ?? "#1E1A18";
  ctx.lineWidth = o.width ?? Math.max(1, o.mm * 0.32);
  ctx.beginPath();
  let started = false;
  let lastX = -Infinity;
  for (const [x, y] of pts) {
    if (heartX !== null && lastX < heartX - hh * 0.9 && x > heartX) {
      // Hjärtat: en parametrisk hjärtkurva som börjar och slutar på baslinjen.
      const steps = 120;
      for (let k = 0; k <= steps; k++) {
        const t = Math.PI + (k / steps) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        // Spetsen nedåt vid baslinjen.
        ctx.lineTo(heartX + (hx / 17) * hh * 0.55, o.y0 - ((hy + 17) / 29) * hh * 0.95);
      }
    }
    if (!started) {
      ctx.moveTo(x, y);
      started = true;
    } else ctx.lineTo(x, y);
    lastX = x;
  }
  ctx.stroke();
  ctx.restore();
}
