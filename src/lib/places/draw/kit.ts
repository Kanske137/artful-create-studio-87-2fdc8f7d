// Ritverktyg för platser: byggnader ritas i meter (x åt höger, y uppåt från
// marken) och visas som linjeteckning, akvarell, natt eller retro.
import { rng } from "@/lib/kids/colors";

export type Ctx = CanvasRenderingContext2D;
export interface P {
  x: number;
  y: number;
}
export const V = (x: number, y: number): P => ({ x, y });

export type PlaceMode = "line" | "wash" | "night" | "retro";

export interface Look {
  mode: PlaceMode;
  ink: string;
  paper: string;
  /** Konturens bredd i px. */
  lw: number;
  /** Betongens ljusa och mörka fält (Svampen). */
  concrete: string;
  concreteDark: string;
  glass: string;
  /** Ljus i fönstren (natt). */
  light?: string;
  seed?: number;
}

export const LOOKS: Record<PlaceMode, Look> = {
  line: { mode: "line", ink: "#2B2723", paper: "#F7F3EC", lw: 1.25, concrete: "#F7F3EC", concreteDark: "#F7F3EC", glass: "#F7F3EC" },
  wash: { mode: "wash", ink: "#3A332C", paper: "#F8F4EC", lw: 1.05, concrete: "#EFE8DA", concreteDark: "#98A0A3", glass: "#5D6E7A" },
  night: { mode: "night", ink: "#8FA6C8", paper: "#0C1628", lw: 1.0, light: "#FFD27A", concrete: "#1C2840", concreteDark: "#141E33", glass: "#0B1220" },
  retro: { mode: "retro", ink: "#23403F", paper: "#F4E6C8", lw: 0, concrete: "#F6EEDC", concreteDark: "#CFC0A0", glass: "#23403F" },
};

export class Pen {
  r: () => number;
  /** Små detaljer (murstenar, spröjsar, skifferskift). Av i miniatyrer, där de ändå inte syns. */
  detail = true;
  /** Skärmpixlar per ritpixel: skuggans suddighet följer inte dukens skala. */
  glow = 1;
  constructor(
    public ctx: Ctx,
    /** Pixlar per meter. */
    public S: number,
    public ox: number,
    public oy: number,
    public look: Look,
  ) {
    this.r = rng(look.seed ?? 3);
  }
  X(x: number) {
    return this.ox + x * this.S;
  }
  Y(y: number) {
    return this.oy - y * this.S;
  }
  path(pts: P[], close = true) {
    const c = this.ctx;
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(this.X(p.x), this.Y(p.y)) : c.moveTo(this.X(p.x), this.Y(p.y))));
    if (close) c.closePath();
  }
  /** Tunn detaljlinje. */
  line(pts: P[], o: { lw?: number; alpha?: number; close?: boolean; color?: string } = {}) {
    const c = this.ctx;
    const L = this.look;
    if (L.mode === "retro" && !o.color) return;
    this.path(pts, o.close ?? false);
    c.strokeStyle = o.color ?? L.ink;
    c.globalAlpha = o.alpha ?? (L.mode === "night" ? 0.45 : 0.8);
    c.lineWidth = o.lw ?? Math.max(0.5, L.lw * 0.6);
    c.lineCap = "round";
    c.lineJoin = "round";
    c.stroke();
    c.globalAlpha = 1;
  }
}
