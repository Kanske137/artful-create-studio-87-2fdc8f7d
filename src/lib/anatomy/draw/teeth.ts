// Tandkarta: överkäkens och underkäkens tandbågar sedda från tuggytan,
// med FDI-nummer (11–18, 21–28, 31–38, 41–48). För tandläkare och
// tandhygienister.
import { V, type P } from "@/lib/nature/draw/flowers";

type Ctx = CanvasRenderingContext2D;

type Kind = "i1" | "i2" | "c" | "pm1" | "pm2" | "m1" | "m2" | "m3";
const KINDS: Kind[] = ["i1", "i2", "c", "pm1", "pm2", "m1", "m2", "m3"];

/** Bredd längs bågen och djup tvärs bågen (mm), över- och underkäke. */
const SIZE: Record<"upper" | "lower", Record<Kind, [number, number]>> = {
  upper: { i1: [8.6, 7.0], i2: [6.6, 6.0], c: [7.6, 8.0], pm1: [7.0, 9.0], pm2: [6.6, 9.0], m1: [10.2, 11.0], m2: [9.2, 11.0], m3: [8.6, 10.2] },
  lower: { i1: [5.4, 5.9], i2: [5.9, 6.2], c: [6.9, 7.6], pm1: [7.0, 7.6], pm2: [7.2, 8.2], m1: [11.2, 10.4], m2: [10.4, 10.0], m3: [10.0, 9.6] },
};

export interface Tooth {
  fdi: number;
  kind: Kind;
  jaw: "upper" | "lower";
  /** Mitt, riktning längs bågen (enhetsvektor) och utåt (mot kinden). */
  c: P;
  u: P;
  out: P;
  w: number;
  d: number;
}

/** Placerar tänderna längs en båge. Överkäken öppnar sig nedåt, underkäken uppåt. */
export function dentalArches(gapMm = 0.5): Tooth[] {
  const teeth: Tooth[] = [];
  for (const jaw of ["upper", "lower"] as const) {
    const sz = SIZE[jaw];
    const half = KINDS.reduce((s, k) => s + sz[k][0] + gapMm, 0) - gapMm / 2;
    // Bågen: en hästsko, parametriserad och omskalad till rätt båglängd.
    const W = jaw === "upper" ? 24.5 : 22.5;
    const D = jaw === "upper" ? 44 : 40;
    const curve = (s: number) => {
      const a = 1.35 * s;
      return V((W * Math.sin(a)) / Math.sin(1.35), (D * (1 - Math.cos(a))) / (1 - Math.cos(1.35)));
    };
    // Båglängd som funktion av s (0–1), tabellerad.
    const tab: Array<[number, number]> = [[0, 0]];
    let L = 0;
    let prev = curve(0);
    for (let i = 1; i <= 400; i++) {
      const p = curve(i / 400);
      L += Math.hypot(p.x - prev.x, p.y - prev.y);
      tab.push([i / 400, L]);
      prev = p;
    }
    const scale = half / L;
    const sAt = (len: number) => {
      const target = len / scale;
      for (let i = 1; i < tab.length; i++) if (tab[i]![1] >= target) {
        const [s0, l0] = tab[i - 1]!;
        const [s1, l1] = tab[i]!;
        return s0 + ((s1 - s0) * (target - l0)) / (l1 - l0 || 1);
      }
      return 1;
    };
    for (const side of [-1, 1]) {
      let acc = gapMm / 2;
      KINDS.forEach((k, i) => {
        const [w, d] = sz[k];
        const s = sAt(acc + w / 2);
        acc += w + gapMm;
        const p = curve(s);
        const p2 = curve(Math.min(1, s + 0.002));
        let u = V(p2.x - p.x, p2.y - p.y);
        const l = Math.hypot(u.x, u.y) || 1;
        u = V(u.x / l, u.y / l);
        // Utåt: bort från bågens insida.
        let out = V(-u.y, u.x);
        if (out.y > 0.0001 || (Math.abs(out.y) < 0.0001 && out.x * side < 0)) out = V(-out.x, -out.y);
        const c = V(p.x * scale * side, p.y * scale);
        const uu = V(u.x * side, u.y);
        const oo = V(out.x * side, out.y);
        // FDI: patientens höger (1, 4) till vänster på bilden. Underkäken
        // speglas lodrätt och flyttas ner under överkäken längre fram.
        const quad = jaw === "upper" ? (side < 0 ? 1 : 2) : side < 0 ? 4 : 3;
        teeth.push({ fdi: quad * 10 + i + 1, kind: k, jaw, c, u: uu, out: oo, w, d });
      });
    }
  }
  // Underkäken: spegla och lägg den under överkäken med ett mellanrum.
  const yU = Math.max(...teeth.filter((t) => t.jaw === "upper").map((t) => t.c.y));
  const yL = Math.max(...teeth.filter((t) => t.jaw === "lower").map((t) => t.c.y));
  const T = yU + 20 + yL;
  return teeth.map((t) => (t.jaw === "upper" ? t : { ...t, c: V(t.c.x, T - t.c.y), u: V(t.u.x, -t.u.y), out: V(t.out.x, -t.out.y) }));
}

function superellipse(w: number, d: number, n: number, k: number, squeeze = 0): Array<[number, number]> {
  // Lokala koordinater: x längs bågen, y utåt. squeeze > 0 gör insidan smalare.
  const out: Array<[number, number]> = [];
  for (let i = 0; i < k; i++) {
    const t = (i / k) * Math.PI * 2;
    const ct = Math.cos(t);
    const st = Math.sin(t);
    let x = Math.sign(ct) * Math.pow(Math.abs(ct), 2 / n) * (w / 2);
    const y = Math.sign(st) * Math.pow(Math.abs(st), 2 / n) * (d / 2);
    if (y < 0) x *= 1 - squeeze * (-y / (d / 2));
    out.push([x, y]);
  }
  return out;
}

export interface TeethOpts {
  S: number;
  ox: number;
  oy: number;
  mode?: "color" | "line";
  ink?: string;
}

export function drawTeeth(ctx: Ctx, teeth: Tooth[], o: TeethOpts): void {
  const { S, ox, oy } = o;
  const line = o.mode === "line";
  const ink = o.ink ?? "#3A322B";
  const W = (lx: number, ly: number, t: Tooth) => V(ox + (t.c.x + t.u.x * lx + t.out.x * ly) * S, oy + (t.c.y + t.u.y * lx + t.out.y * ly) * S);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const t of teeth) {
    const { w, d } = t;
    let shape: Array<[number, number]>;
    if (t.kind === "i1" || t.kind === "i2") shape = superellipse(w, d * 0.82, 2.6, 60, 0.42);
    else if (t.kind === "c") shape = superellipse(w * 0.95, d, 2.1, 60, 0.3);
    else if (t.kind === "pm1" || t.kind === "pm2") shape = superellipse(w, d, 2.5, 60, 0.12);
    else shape = superellipse(w, d, 3.2, 60, 0.08);
    const pts = shape.map(([x, y]) => W(x, y, t));
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    if (!line) {
      const c = W(0, 0, t);
      const hi = W(-w * 0.15, d * 0.18, t);
      const g = ctx.createRadialGradient(hi.x, hi.y, 0, c.x, c.y, Math.max(w, d) * 0.62 * S);
      g.addColorStop(0, "#FFFDF7");
      g.addColorStop(0.65, "#F2E9D8");
      g.addColorStop(1, "#D9CBB2");
      ctx.fillStyle = g;
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.0)";
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(0.8, 0.22 * S);
    ctx.stroke();
    // Tuggytans detaljer: fåror och knölar.
    const seg = (a: [number, number], b: [number, number], wd = 0.14) => {
      const p = W(a[0], a[1], t);
      const q = W(b[0], b[1], t);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.lineWidth = Math.max(0.6, wd * S);
      ctx.stroke();
    };
    const curveTo = (a: [number, number], c1: [number, number], b: [number, number], wd = 0.14) => {
      const p = W(a[0], a[1], t);
      const cc = W(c1[0], c1[1], t);
      const q = W(b[0], b[1], t);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(cc.x, cc.y, q.x, q.y);
      ctx.lineWidth = Math.max(0.6, wd * S);
      ctx.stroke();
    };
    ctx.strokeStyle = line ? ink : "rgba(110,90,66,0.75)";
    ctx.globalAlpha = line ? 0.7 : 1;
    if (t.kind === "i1" || t.kind === "i2") {
      // Skärkanten och en liten tuberkel på insidan.
      curveTo([-w * 0.38, d * 0.12], [0, d * 0.22], [w * 0.38, d * 0.12]);
      curveTo([-w * 0.16, -d * 0.18], [0, -d * 0.3], [w * 0.16, -d * 0.18], 0.1);
    } else if (t.kind === "c") {
      seg([-w * 0.32, -d * 0.02], [0, d * 0.22]);
      seg([0, d * 0.22], [w * 0.32, -d * 0.02]);
      seg([0, d * 0.22], [0, -d * 0.28], 0.1);
    } else if (t.kind === "pm1" || t.kind === "pm2") {
      curveTo([-w * 0.3, -d * 0.02], [0, -d * 0.12], [w * 0.3, -d * 0.02]);
      seg([-w * 0.3, -d * 0.02], [-w * 0.38, d * 0.08], 0.1);
      seg([w * 0.3, -d * 0.02], [w * 0.38, d * 0.08], 0.1);
    } else {
      // Kindtänder: fårmönster (H i överkäken, Y-format i underkäken).
      if (t.jaw === "upper") {
        seg([-w * 0.32, d * 0.05], [w * 0.32, -d * 0.05]);
        seg([-w * 0.05, d * 0.32], [-w * 0.12, d * 0.02]);
        seg([w * 0.12, -d * 0.02], [w * 0.05, -d * 0.32]);
        seg([w * 0.1, d * 0.3], [w * 0.2, d * 0.0], 0.1);
      } else {
        seg([-w * 0.36, 0], [w * 0.36, 0]);
        seg([-w * 0.06, 0], [-w * 0.12, d * 0.32]);
        seg([w * 0.18, 0], [w * 0.26, d * 0.32]);
        seg([0, 0], [0, -d * 0.32]);
      }
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** Ytterkanter för tandkartan i mm: [x0, y0, x1, y1] för båda bågarna med mellanrum. */
export function teethBox(teeth: Tooth[]): [number, number, number, number] {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const t of teeth) {
    x0 = Math.min(x0, t.c.x - 7);
    x1 = Math.max(x1, t.c.x + 7);
    y0 = Math.min(y0, t.c.y - 7);
    y1 = Math.max(y1, t.c.y + 7);
  }
  return [x0, y0, x1, y1];
}
