// Ritverktyg för platser: byggnader ritas i meter (x åt höger, y uppåt från
// marken) och kan visas som linjeteckning, akvarell, natt eller retro.
import { rng } from "@/lib/kids/colors";

type Ctx = CanvasRenderingContext2D;
export interface P {
  x: number;
  y: number;
}
export const V = (x: number, y: number): P => ({ x, y });

export type PlaceMode = "line" | "wash" | "night" | "retro";
export type Mat =
  | "stone"
  | "stoneDark"
  | "limestone"
  | "brick"
  | "slate"
  | "copper"
  | "concrete"
  | "concreteDark"
  | "plaster"
  | "roof"
  | "tree"
  | "treeDark"
  | "glass"
  | "metal";

export interface Look {
  mode: PlaceMode;
  ink: string;
  paper: string;
  /** Konturens bredd i px. */
  lw: number;
  mats: Record<Mat, string>;
  /** Ljus i fönstren (natt). */
  light?: string;
  seed?: number;
}

export const LOOKS: Record<PlaceMode, Look> = {
  line: {
    mode: "line",
    ink: "#2B2723",
    paper: "#F7F3EC",
    lw: 1.25,
    mats: {
      stone: "#F7F3EC", stoneDark: "#F7F3EC", limestone: "#F7F3EC", brick: "#F7F3EC", slate: "#F7F3EC", copper: "#F7F3EC", concrete: "#F7F3EC", concreteDark: "#F7F3EC",
      plaster: "#F7F3EC", roof: "#F7F3EC", tree: "#F7F3EC", treeDark: "#F7F3EC", glass: "#F7F3EC", metal: "#F7F3EC",
    },
  },
  wash: {
    mode: "wash",
    ink: "#3A332C",
    paper: "#F8F4EC",
    lw: 1.05,
    mats: {
      stone: "#CDBFA6", stoneDark: "#9C9A93", limestone: "#CFC9BC", brick: "#B4573F", slate: "#5E6670", copper: "#8DC1A8", concrete: "#ECE9E2", concreteDark: "#A9A69F",
      plaster: "#E9D9B8", roof: "#A65E46", tree: "#86A86F", treeDark: "#5E8A5A", glass: "#5D6E7A", metal: "#8D949A",
    },
  },
  night: {
    mode: "night",
    ink: "#8FA6C8",
    paper: "#0C1628",
    lw: 1.0,
    light: "#FFD27A",
    mats: {
      stone: "#18233A", stoneDark: "#141D31", limestone: "#17223A", brick: "#1D2236", slate: "#0F1729", copper: "#15283A", concrete: "#1C2840", concreteDark: "#141E33",
      plaster: "#1A2540", roof: "#121B2F", tree: "#0E1A24", treeDark: "#0B1620", glass: "#0B1220", metal: "#2A3650",
    },
  },
  retro: {
    mode: "retro",
    ink: "#23403F",
    paper: "#F4E6C8",
    lw: 0,
    mats: {
      stone: "#E7C9A0", stoneDark: "#8C8A84", limestone: "#E3D6BC", brick: "#C9553C", slate: "#34505A", copper: "#5E9C88", concrete: "#F6EEDC", concreteDark: "#D9CDB2",
      plaster: "#F1DDB5", roof: "#B8573F", tree: "#3F7A62", treeDark: "#2D5E4C", glass: "#23403F", metal: "#23403F",
    },
  },
};

export class Pen {
  r: () => number;
  constructor(
    public ctx: Ctx,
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
  /** Fyll en yta i materialets färg (enligt läget) och dra konturen. */
  shape(pts: P[], mat: Mat, o: { stroke?: boolean; lw?: number; alpha?: number } = {}) {
    const c = this.ctx;
    const L = this.look;
    c.save();
    if (L.mode === "wash") {
      this.wash(pts, L.mats[mat], o.alpha ?? 1);
      // Täck det som ligger bakom, men låt akvarellen leva.
    } else {
      this.path(pts);
      c.fillStyle = L.mats[mat];
      c.globalAlpha = o.alpha ?? 1;
      c.fill();
      c.globalAlpha = 1;
    }
    if (o.stroke !== false && (L.lw > 0 || o.lw)) {
      this.path(pts);
      c.strokeStyle = L.ink;
      c.globalAlpha = L.mode === "night" ? 0.55 : L.mode === "wash" ? 0.85 : 1;
      c.lineWidth = o.lw ?? L.lw;
      c.lineJoin = "round";
      c.stroke();
    }
    c.restore();
  }
  /** Akvarell: ett täckande grundlager i papperets ton och flera mjuka lager färg med ojämna kanter. */
  wash(pts: P[], color: string, alpha = 1) {
    const c = this.ctx;
    const r = this.r;
    this.path(pts);
    c.fillStyle = this.look.paper;
    c.fill();
    const jit = (k: number) =>
      pts.map((p, i) => V(p.x + (Math.sin(i * 1.7 + k * 3.1) + (r() - 0.5)) * 0.18 * k, p.y + (Math.cos(i * 2.3 + k) + (r() - 0.5)) * 0.18 * k));
    c.globalAlpha = 0.55 * alpha;
    this.path(pts);
    c.fillStyle = color;
    c.fill();
    for (let k = 1; k <= 3; k++) {
      c.globalAlpha = 0.16 * alpha;
      this.path(jit(k));
      c.fill();
    }
    // Pigmentet samlas i kanten.
    c.globalAlpha = 0.28 * alpha;
    this.path(pts);
    c.strokeStyle = color;
    c.lineWidth = 2.2;
    c.stroke();
    c.globalAlpha = 1;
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
    c.stroke();
    c.globalAlpha = 1;
  }
  /** Skugga på högra sidan (ljuset kommer uppifrån vänster). */
  shade(clip: P[], x0: number, x1: number, o: { strength?: number; step?: number } = {}) {
    const c = this.ctx;
    const L = this.look;
    const k = o.strength ?? 1;
    c.save();
    this.path(clip);
    c.clip();
    if (L.mode === "line") {
      // Lodräta streck, tätare mot kanten.
      const step = o.step ?? 0.55;
      c.strokeStyle = L.ink;
      c.lineWidth = 0.55;
      for (let x = x0; x < x1; x += step * (1.25 - (x - x0) / (x1 - x0) * 0.75)) {
        c.globalAlpha = 0.18 + 0.4 * ((x - x0) / (x1 - x0)) * k;
        c.beginPath();
        c.moveTo(this.X(x), this.Y(-50));
        c.lineTo(this.X(x), this.Y(200));
        c.stroke();
      }
    } else {
      const g = c.createLinearGradient(this.X(x0), 0, this.X(x1), 0);
      const dark = L.mode === "night" ? "0,0,0" : L.mode === "retro" ? "35,64,63" : "40,30,20";
      g.addColorStop(0, `rgba(${dark},0)`);
      g.addColorStop(1, `rgba(${dark},${(L.mode === "retro" ? 0.22 : L.mode === "night" ? 0.35 : 0.3) * k})`);
      c.fillStyle = g;
      c.fillRect(this.X(x0), this.Y(200), (x1 - x0) * this.S, 250 * this.S);
    }
    c.restore();
  }
  /** Fönster: rektangel, rundbåge eller spetsbåge. */
  window(x: number, y: number, w: number, h: number, kind: "rect" | "arch" | "pointed" | "round" = "rect", lit?: boolean) {
    const pts = winShape(x, y, w, h, kind);
    const c = this.ctx;
    const L = this.look;
    if (L.mode === "night") {
      const on = lit ?? this.r() < 0.55;
      this.path(pts);
      if (on) {
        c.save();
        c.shadowColor = L.light!;
        c.shadowBlur = 6;
        c.fillStyle = L.light!;
        c.globalAlpha = 0.9;
        c.fill();
        c.restore();
      } else {
        c.fillStyle = "#070C16";
        c.fill();
      }
      return;
    }
    if (L.mode === "retro") {
      this.path(pts);
      c.fillStyle = L.mats.glass;
      c.globalAlpha = 0.85;
      c.fill();
      c.globalAlpha = 1;
      return;
    }
    this.path(pts);
    c.fillStyle = L.mode === "wash" ? "rgba(70,82,92,0.55)" : L.paper;
    c.fill();
    this.path(pts);
    c.strokeStyle = L.ink;
    c.lineWidth = Math.max(0.5, L.lw * 0.62);
    c.globalAlpha = 0.9;
    c.stroke();
    c.globalAlpha = 1;
  }
  /** Små streck som antyder murad sten. */
  masonry(clip: P[], x0: number, x1: number, y0: number, y1: number, density = 0.5) {
    const L = this.look;
    if (L.mode === "retro") return;
    const c = this.ctx;
    c.save();
    this.path(clip);
    c.clip();
    c.strokeStyle = L.ink;
    c.lineWidth = 0.5;
    const n = Math.round((x1 - x0) * (y1 - y0) * density * 0.12);
    for (let i = 0; i < n; i++) {
      const x = x0 + this.r() * (x1 - x0);
      const y = y0 + this.r() * (y1 - y0);
      const w = 0.6 + this.r() * 1.2;
      c.globalAlpha = L.mode === "night" ? 0.12 : 0.22 + this.r() * 0.2;
      c.beginPath();
      c.moveTo(this.X(x), this.Y(y));
      c.lineTo(this.X(x + w), this.Y(y));
      c.stroke();
    }
    c.restore();
  }
}

export function winShape(x: number, y: number, w: number, h: number, kind: "rect" | "arch" | "pointed" | "round"): P[] {
  if (kind === "round") {
    return Array.from({ length: 24 }, (_, i) => V(x + (w / 2) * Math.cos((i / 24) * Math.PI * 2), y + (w / 2) * Math.sin((i / 24) * Math.PI * 2)));
  }
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  if (kind === "rect") return [V(x0, y), V(x1, y), V(x1, y + h), V(x0, y + h)];
  const pts: P[] = [V(x0, y), V(x1, y)];
  if (kind === "arch") {
    const yc = y + h - w / 2;
    pts.push(V(x1, yc));
    for (let i = 1; i < 12; i++) {
      const a = (i / 12) * Math.PI;
      pts.push(V(x + (w / 2) * Math.cos(a), yc + (w / 2) * Math.sin(a)));
    }
    pts.push(V(x0, yc));
  } else {
    // Spetsbåge: två cirkelbågar med radien w.
    const ys = y + h - w * 0.87;
    pts.push(V(x1, ys));
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 3);
      pts.push(V(x0 + w * Math.cos(a), ys + w * Math.sin(a)));
    }
    for (let i = 7; i >= 0; i--) {
      const a = (i / 8) * (Math.PI / 3);
      pts.push(V(x1 - w * Math.cos(a), ys + w * Math.sin(a)));
    }
    pts.push(V(x0, ys));
  }
  return pts;
}

/** Enkelt hus med sadeltak. */
export function drawHouse(p: Pen, x: number, w: number, h: number, roofH: number, o: { mat?: Mat; roof?: Mat; rows?: number } = {}) {
  p.shape([V(x - w / 2, 0), V(x + w / 2, 0), V(x + w / 2, h), V(x - w / 2, h)], o.mat ?? "plaster");
  p.shape([V(x - w / 2 - 0.4, h), V(x + w / 2 + 0.4, h), V(x, h + roofH)], o.roof ?? "roof");
  const rows = o.rows ?? Math.max(1, Math.floor(h / 3.2));
  const cols = Math.max(1, Math.floor(w / 3));
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) p.window(x - w / 2 + (j + 0.5) * (w / cols), 1.2 + i * 3.1, 1.1, 1.6);
}

/** Lövträd med rundad krona. */
export function drawTree(p: Pen, x: number, h: number, r: number, mat: Mat = "tree") {
  p.shape([V(x - 0.35, 0), V(x + 0.35, 0), V(x + 0.25, h - r), V(x - 0.25, h - r)], "treeDark", { stroke: p.look.mode !== "retro" });
  const pts: P[] = [];
  const n = 26;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const bump = 1 + 0.09 * Math.sin(a * 7 + x) + 0.05 * Math.sin(a * 3 + h);
    pts.push(V(x + Math.cos(a) * r * bump, h - r * 0.9 + Math.sin(a) * r * 0.95 * bump));
  }
  p.shape(pts, mat);
  p.shade(pts, x, x + r * 1.1, { strength: 0.8 });
}
