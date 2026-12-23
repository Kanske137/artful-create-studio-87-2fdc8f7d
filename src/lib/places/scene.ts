// Landmärket i sin omgivning: himmel, träd, vatten eller mark, i de fyra
// utseendena linjer, akvarell, natt och retro. Motivet ritas från sin uppmätta
// kameraplats och skalas efter ytan; omgivningen är fri illustration.
import { rng } from "@/lib/kids/colors";
import { LOOKS, Pen, type Look, type P, type PlaceMode } from "./draw/kit";
import { blob, flatCloud, nightSky, oval, ragged, rays, ripple, trace, tree, TREES, washSky, waves, type Stage, type TreeTones } from "./draw/nature";
import { mix } from "./draw/persp";
import { drawSlott, slottCamera, SLOTT_VIEW } from "./draw/slott";
import { drawSvampen } from "./draw/svampen";
import type { PlaceId } from "./places";

/** Motivets ruta i ritmeter: x från mitten, y från marken eller vattnet. Mätt på ritningarna. */
export const MOTIF_BOX: Record<PlaceId, { x0: number; x1: number; y1: number; body: number }> = {
  svampen: { x0: -22.8, x1: 22.8, y1: 71.4, body: 57.6 },
  slottet: { x0: -36.2, x1: 38.6, y1: 48.7, body: 40 },
};

/** Pixlar per meter som ritningarna är gjorda för; linjernas tjocklek följer med skalan. */
const NATIVE: Record<PlaceId, number> = { svampen: 13, slottet: 20 };

export interface Compose {
  /** Mitten och markens (vattenlinjens) höjd i tavelpixlar, och pixlar per meter. */
  cx: number;
  base: number;
  s: number;
}

/** Ritar landmärket. Linjetjockleken följer skalan, så att allt ser likadant ut i alla storlekar. */
export function drawMotif(st: Stage, id: PlaceId, look: Look, c: Compose, o: { flip?: boolean; plain?: boolean; seed?: number; view?: Parameters<typeof drawSlott>[2]; tower?: Parameters<typeof drawSvampen>[2]; base?: boolean; bare?: boolean } = {}) {
  const n = NATIVE[id];
  const k = c.s / n;
  const ctx = st.ctx;
  ctx.save();
  ctx.translate(c.cx, c.base);
  ctx.scale(k, o.flip ? -k : k);
  const p = new Pen(ctx, n, 0, 0, { ...look, seed: o.seed ?? 3 });
  p.detail = !o.plain && c.s * st.px > 3.4;
  p.glow = k * st.px;
  if (id === "svampen") drawSvampen(p, 0, o.tower ?? {});
  else drawSlott(p, 0, o.view ?? {}, { base: o.base, bare: o.bare });
  ctx.restore();
}

/** Horisonten vid slottet i tavelpixlar: ögonhöjden över vattnet. */
const slottHorizon = (c: Compose) => c.base - slottCamera(SLOTT_VIEW, 0).horizon * c.s;

export interface SceneOpts {
  look: PlaceMode;
  /** Himmel och omgivning (annars bara motivet på genomskinlig botten). */
  sky: boolean;
  /** Mark, träd och vatten. */
  ground: boolean;
  /** Marken tar slut mjukt i papperet i stället för att fylla ner till kanten. */
  fade: boolean;
  paper: string;
  /** Gången fram till Svampen (av där text ligger på marken). */
  path?: boolean;
  /** Mörk ton längst ner i nattscenen, bakom texten: börjar på den här höjden. */
  veil?: number;
}

/** Hela scenen inom ytan. */
export function drawScene(st: Stage, id: PlaceId, c: Compose, o: SceneOpts) {
  const look: Look = { ...LOOKS[o.look], ...(o.look === "line" || o.look === "wash" ? { paper: o.paper } : {}) };
  if (id === "svampen") towerScene(st, c, o, look);
  else castleScene(st, c, o, look);
  if (o.veil !== undefined && o.look === "night") {
    const y = o.veil;
    const g = st.ctx.createLinearGradient(0, y, 0, st.h);
    g.addColorStop(0, "rgba(7,14,28,0)");
    g.addColorStop(0.45, "rgba(7,14,28,0.62)");
    g.addColorStop(1, "rgba(7,14,28,0.86)");
    st.ctx.fillStyle = g;
    st.ctx.fillRect(st.ox, y, st.ow, st.oy + st.oh - y);
  }
}

const tones = (o: SceneOpts): TreeTones => (o.look === "line" ? { ...TREES.line, light: o.paper, mid: o.paper } : TREES[o.look]);

// ------------------------------------------------------------ Svampen i parken

function towerScene(st: Stage, c: Compose, o: SceneOpts, look: Look) {
  const { ctx, r } = st;
  const s = c.s;
  const mode = o.look;
  const x0 = st.ox;
  const x1 = st.ox + st.ow;
  const bottom = st.oy + st.oh;
  const horizon = c.base - 1.2 * s;
  const capY = c.base - 52 * s;
  if (o.sky) {
    if (mode === "night") {
      const mr = Math.min(st.w, st.h) * 0.045;
      nightSky(st, horizon + 2, { x: st.w * 0.815, y: st.h * 0.13, r: mr }, (x, y) => Math.abs(x - c.cx) < 24 * s && y > c.base - 64 * s);
    } else if (mode === "retro") {
      rays(st, c.cx, capY, c.base + 2, "#F6E0B0", "#F2CF8E");
      ctx.fillStyle = "#EC9A4E";
      ctx.beginPath();
      ctx.arc(c.cx, capY, 27.5 * s, 0, 7);
      ctx.fill();
      for (const [fx, fy, w] of [
        [0.12, 0.2, 0.2],
        [0.88, 0.32, 0.24],
        [0.08, 0.5, 0.15],
        [0.93, 0.56, 0.13],
      ] as const)
        flatCloud(st, st.w * fx, c.base * fy + st.h * 0.04, st.w * w, "#FBF1DC");
    } else if (mode === "wash") {
      washSky(st, st.w * 0.03, st.w * 0.97, Math.max(st.h * 0.07, c.base - 74 * s), c.base - 6 * s);
    } else {
      ctx.fillStyle = "#EFD9BB";
      ctx.beginPath();
      ctx.arc(c.cx + 9 * s, capY - 2 * s, 20 * s, 0, 7);
      ctx.fill();
    }
  }
  if (o.ground) {
    const T = tones(o);
    // Trädridån bakom tornet, lägst närmast skaftet.
    const trees: { x: number; h: number; y: number; w: number }[] = [];
    const reach = Math.max(c.cx - (o.fade ? st.w * 0.05 : x0), (o.fade ? st.w * 0.95 : x1) - c.cx) / s;
    for (const side of [-1, 1])
      for (let d = 9.5; d < reach + (o.fade ? -3 : 6); ) {
        const h = Math.min(17, 7.5 + (d - 9) * 0.22 + r() * 4.2);
        trees.push({ x: c.cx + side * d * s, h: h * s, y: c.base - r() * 0.7 * s, w: 1 + r() * 0.35 });
        d += h * (0.42 + r() * 0.24);
      }
    trees.sort((a, b) => b.h - a.h);
    if (mode === "wash") {
      // Överkanten har tätt mellan punkterna så att gräset alltid når trädens stammar.
      blob(st, [
        ...[0.06, 0.17, 0.28, 0.39].map((t) => ({ x: st.w * t, y: c.base - (0.6 + t * 1.6) * s })),
        { x: c.cx, y: c.base - 1.4 * s },
        ...[0.61, 0.72, 0.83, 0.94].map((t) => ({ x: st.w * t, y: c.base - (0.6 + (1 - t) * 1.6) * s })),
        { x: st.w * 0.97, y: c.base + 4 * s },
        { x: st.w * 0.72, y: c.base + 7.2 * s },
        { x: c.cx - 2 * s, y: c.base + 8.4 * s },
        { x: st.w * 0.2, y: c.base + 6.4 * s },
        { x: st.w * 0.03, y: c.base + 3 * s },
      ], "#AFC07A", { strength: 0.55, rough: 0.16 });
      for (const t of trees) tree(st, t.x, t.y, t.h, mode, T, t.w);
      blob(st, oval(c.cx + 9 * s, c.base + 1.5 * s, 20 * s, 1.5 * s, 12, r, 0.3), "#6F8A5A", { strength: 0.36, layers: 12 });
    } else if (mode === "line") {
      for (const t of trees) tree(st, t.x, t.y, t.h, mode, T, t.w);
    } else {
      for (const t of trees) tree(st, t.x, t.y, t.h, mode, T, t.w);
      const g = mode === "night" ? ["#0E1C2A", "#08121D"] : ["#4C8B6C", "#4C8B6C"];
      const gr = ctx.createLinearGradient(0, c.base, 0, Math.max(c.base + 1, bottom));
      gr.addColorStop(0, g[0]!);
      gr.addColorStop(1, g[1]!);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(x0, c.base + 0.4 * s);
      ctx.quadraticCurveTo(c.cx, c.base - 1.6 * s, x1, c.base + 0.4 * s);
      ctx.lineTo(x1, bottom);
      ctx.lineTo(x0, bottom);
      ctx.closePath();
      ctx.fill();
      if (mode === "retro") {
        ctx.fillStyle = "#3B7359";
        ctx.beginPath();
        ctx.moveTo(x0, c.base + 7 * s);
        ctx.quadraticCurveTo(c.cx - 10 * s, c.base + 1.5 * s, x1, c.base + 8 * s);
        ctx.lineTo(x1, bottom);
        ctx.lineTo(x0, bottom);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  drawMotif(st, "svampen", look, c);
  if (o.ground && o.path !== false) towerPath(st, c, o, look);
}

/** Gången fram till entrén, gräset och skuggan vid foten. */
function towerPath(st: Stage, c: Compose, o: SceneOpts, look: Look) {
  const { ctx, r } = st;
  const s = c.s;
  const mode = o.look;
  const deep = Math.min(o.fade ? 9 : 40, (st.oy + st.oh - c.base) / s);
  const door = c.cx + 0.4 * s;
  const at = (t: number, side: number): P => {
    const y = c.base + Math.pow(t, 1.5) * deep * s;
    const half = (0.9 + Math.pow(t, 1.35) * deep * 0.34) * s;
    return { x: door + Math.sin(t * 1.8) * deep * 0.22 * s + side * half, y };
  };
  const L = Array.from({ length: 15 }, (_, i) => at(i / 14, -1));
  const R = Array.from({ length: 15 }, (_, i) => at(i / 14, 1));
  ctx.save();
  if (mode === "line") {
    ctx.strokeStyle = look.ink;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(0.7, s * 0.07);
    ctx.globalAlpha = 0.85;
    // Marklinjen, bruten vid gången.
    for (const [a, b] of [
      [st.w * 0.05, L[1]!.x],
      [R[1]!.x, st.w * 0.95],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(a, c.base + 0.5 * s);
      ctx.quadraticCurveTo((a + b) / 2, c.base - 0.1 * s, b, c.base + 0.15 * s);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.6;
    trace(ctx, L, false);
    ctx.stroke();
    trace(ctx, R, false);
    ctx.stroke();
    ctx.lineWidth = Math.max(0.5, s * 0.045);
    const tufts = st.detail ? 90 : 0;
    for (let i = 0; i < tufts; i++) {
      const x = st.w * 0.06 + r() * st.w * 0.88;
      const y = c.base + (0.8 + r() * (deep - 1.6)) * s;
      const t = Math.pow((y - c.base) / (deep * s), 1 / 1.5);
      const [l, q] = [at(t, -1.15), at(t, 1.15)];
      if (x > l.x && x < q.x) continue;
      const g = (0.35 + r() * 0.5) * s;
      ctx.globalAlpha = 0.3 + r() * 0.35;
      ctx.beginPath();
      for (const d of [-0.35, 0, 0.35]) {
        ctx.moveTo(x + d * g * 0.5, y);
        ctx.lineTo(x + d * g * 1.4, y - g * (1 - Math.abs(d)));
      }
      ctx.stroke();
    }
  } else if (mode === "wash") {
    blob(st, [...L, ...[...R].reverse()], "#E6D3B0", { strength: 0.8, rough: 0.1, layers: 16 });
  } else {
    trace(ctx, [...L, ...[...R].reverse()]);
    if (mode === "night") {
      const g = ctx.createRadialGradient(door, c.base, 0, door, c.base, 9 * s);
      g.addColorStop(0, "rgba(255,210,122,0.5)");
      g.addColorStop(0.5, "rgba(120,130,140,0.28)");
      g.addColorStop(1, "rgba(60,84,112,0.3)");
      ctx.fillStyle = g;
    } else ctx.fillStyle = "#F1DCAE";
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------ Slottet vid Svartån

function castleScene(st: Stage, c: Compose, o: SceneOpts, look: Look) {
  const { ctx, r } = st;
  const s = c.s;
  const mode = o.look;
  const x0 = st.ox;
  const x1 = st.ox + st.ow;
  const horizon = slottHorizon(c);
  // Motsatta strandkanten, ungefär 200 m bort.
  const shore = horizon + 2.1 * s;
  const bottom = o.fade ? Math.min(st.oy + st.oh, c.base + 25 * s) : st.oy + st.oh;
  const fx0 = o.fade ? st.w * 0.035 : x0;
  const fx1 = o.fade ? st.w * 0.965 : x1;

  if (o.sky) {
    if (mode === "night") {
      const mr = Math.min(st.w, st.h) * 0.042;
      nightSky(st, shore + 2, { x: st.w * 0.62, y: st.h * 0.14, r: mr }, (x, y) => y > c.base - 40 * s && x > c.cx - 36 * s && x < c.cx + 36 * s);
    } else if (mode === "retro") {
      rays(st, c.cx + 4 * s, c.base - 30 * s, shore + 2, "#F6E0B0", "#F2CF8E", 30);
      ctx.fillStyle = "#EC9A4E";
      ctx.beginPath();
      ctx.arc(c.cx + 9 * s, c.base - 38 * s, 15 * s, 0, 7);
      ctx.fill();
      for (const [fx, fy, w] of [
        [0.18, 0.34, 0.2],
        [0.86, 0.22, 0.24],
        [0.7, 0.44, 0.13],
      ] as const)
        flatCloud(st, st.w * fx, (c.base - 44 * s) * fy + st.h * 0.06, st.w * w, "#FBF1DC");
    } else if (mode === "wash") {
      washSky(st, st.w * 0.03, st.w * 0.97, Math.max(st.h * 0.07, c.base - 60 * s), shore - 1 * s);
    } else {
      ctx.fillStyle = "#EFD9BB";
      ctx.beginPath();
      ctx.arc(c.cx + 6 * s, c.base - 33 * s, 17 * s, 0, 7);
      ctx.fill();
    }
  }

  // Träden på andra sidan ån, till vänster och höger om slottet.
  const T = tones(o);
  const trees: { x: number; h: number; w: number }[] = [];
  if (o.ground) {
    const put = (from: number, to: number, h0: number, h1: number) => {
      for (let x = from; x < to; ) {
        const h = h0 + r() * (h1 - h0);
        trees.push({ x: c.cx + x * s, h: h * s, w: 1.1 + r() * 0.5 });
        x += h * (0.36 + r() * 0.22);
      }
    };
    put((fx0 - c.cx) / s + (o.fade ? 2.6 : -2), -27, 7, 11);
    put(30, (fx1 - c.cx) / s + (o.fade ? -2.6 : 3), 10, 15.5);
    trees.sort((a, b) => b.h - a.h);
  }
  const bank = () => {
    for (const t of trees) tree(st, t.x, shore - 0.2 * s, t.h, mode, T, t.w);
    if (!o.ground) return;
    if (mode === "wash") blob(st, oval(c.cx, shore - 0.6 * s, (fx1 - fx0) / 2 - 1.5 * s, 1.1 * s, 16, r, 0.2), "#7E9A5E", { strength: 0.6, layers: 12, rough: 0.12 });
    else if (mode === "line") {
      ctx.save();
      ctx.strokeStyle = look.ink;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = Math.max(0.7, s * 0.05);
      ctx.beginPath();
      ctx.moveTo(fx0, shore);
      ctx.lineTo(fx1, shore);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = mode === "night" ? "#0B1824" : "#2F6A57";
      ctx.fillRect(fx0, shore - 1.6 * s, fx1 - fx0, 1.8 * s);
    }
  };
  bank();

  if (o.ground) {
    // Vattnet med spegelbilden: samma modell sedd från en kamera lika långt under ytan.
    ctx.save();
    // Akvarellens vatten: en fläck med ojämn kant, inåt eller utåt med d meter.
    const pool = (d: number, top = 0): P[] => {
      const e = (v: number) => v * s;
      const y0 = Math.max(shore, shore + e(top));
      return [
        { x: fx0 + e(1 + d), y: y0 + e(0.3) },
        { x: c.cx, y: y0 },
        { x: fx1 - e(1 + d), y: y0 + e(0.3) },
        { x: fx1 - e(d), y: Math.max(y0 + e(1), c.base + e(6)) },
        { x: fx1 - e(5 + d), y: bottom - e(7 + d) },
        { x: c.cx + e(12), y: bottom - e(3.5 + d) },
        { x: c.cx - e(10), y: bottom - e(2 + d) },
        { x: fx0 + e(6 + d), y: bottom - e(6 + d) },
        { x: fx0 + e(d), y: Math.max(y0 + e(1), c.base + e(7)) },
      ];
    };
    if (mode === "wash") blob(st, pool(0), "#9FC0CC", { strength: 0.62, rough: 0.12, layers: 24 });
    else if (mode !== "line") {
      const g = ctx.createLinearGradient(0, shore, 0, bottom);
      const stops = mode === "night" ? ["#34557C", "#182E4E", "#0A1629"] : ["#8CC1BF", "#6FB0B1", "#5CA0A4"];
      stops.forEach((q, i) => g.addColorStop(i / 2, q));
      ctx.fillStyle = g;
      ctx.fillRect(x0, shore, x1 - x0, bottom - shore);
    }
    ctx.save();
    ctx.beginPath();
    if (mode === "wash") trace(ctx, ragged(st, pool(1.6)));
    else ctx.rect(fx0, shore, fx1 - fx0, bottom - shore);
    ctx.clip();
    ripple(st, fx0, fx1, shore, bottom, mode === "line" ? { first: 2.4, gap: 1.6, grow: 0.3, amp: 1.3 } : mode === "retro" ? { first: 12, gap: 5, grow: 0.8, amp: 2.4 } : { first: 7, gap: 1.6, grow: 0.7, amp: 1.5 });
    ctx.clip();
    ctx.globalAlpha = 1;
    // Trädens spegling, sedan slottets.
    ctx.save();
    ctx.translate(0, 2 * shore);
    ctx.scale(1, -1);
    if (mode !== "line") for (const t of trees) tree(st, t.x, shore - 0.2 * s, t.h * 0.95, mode === "wash" ? "wash" : mode, T, t.w);
    ctx.restore();
    if (mode === "line") {
      // Speglingen bleknar nedåt: tre zoner med allt ljusare tusch, utan murstenar.
      const cut = [0, 0.3, 0.62, 1].map((t) => shore + (bottom - shore) * t);
      [0.42, 0.62, 0.78].forEach((t, i) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(fx0, cut[i]!, fx1 - fx0, cut[i + 1]! - cut[i]!);
        ctx.clip();
        drawMotif(st, "slottet", { ...look, ink: mix(look.ink, o.paper, t) }, c, { flip: true, view: { eye: -SLOTT_VIEW.eye }, seed: 3, plain: true });
        ctx.restore();
      });
    } else drawMotif(st, "slottet", look, c, { flip: true, view: { eye: -SLOTT_VIEW.eye }, seed: 3, plain: true });
    if (mode === "wash") {
      // Speglingen löses upp i vattnets färg innan fläcken tar slut.
      const water = mix(o.paper, "#9FC0CC", 0.6);
      const g = ctx.createLinearGradient(0, shore, 0, bottom);
      const tone = (a: number) => water.replace("rgb(", "rgba(").replace(")", `,${a})`);
      g.addColorStop(0, tone(0));
      g.addColorStop(0.3, tone(0.08));
      g.addColorStop(0.5, tone(0.45));
      g.addColorStop(0.7, tone(0.95));
      ctx.fillStyle = g;
      ctx.fillRect(fx0, shore, fx1 - fx0, bottom - shore);
    }
    ctx.restore();
    // Vattnets egen färg ovanpå speglingen, starkare längre ner.
    if (mode === "wash") {
      blob(st, pool(1), "#C5D6DA", { strength: 0.34, rough: 0.12, layers: 12 });
      blob(st, pool(1.5, 11), "#D3DEDD", { strength: 0.5, rough: 0.14, layers: 12 });
    } else if (mode !== "line") {
      const veil = ctx.createLinearGradient(0, shore, 0, bottom);
      const [vr, a0, a1, a2] = mode === "night" ? ["14,30,56", 0.34, 0.56, 0.9] : ["111,176,177", 0.42, 0.62, 0.9];
      veil.addColorStop(0, `rgba(${vr},${a0})`);
      veil.addColorStop(0.5, `rgba(${vr},${a1})`);
      veil.addColorStop(1, `rgba(${vr},${a2})`);
      ctx.fillStyle = veil;
      ctx.fillRect(fx0, shore, fx1 - fx0, bottom - shore);
    }
    ctx.restore();
    const wave = mode === "line" ? look.ink : mode === "night" ? "#A9C4E6" : mode === "retro" ? "#E9F2E4" : "#F4F8F6";
    waves(st, fx0 + 4, fx1 - 4, shore + 1.2 * s, bottom - (o.fade ? 3 * s : 0), wave, { n: mode === "line" ? 130 : 90, alpha: mode === "line" ? 0.45 : mode === "night" ? 0.28 : 0.6, lw: mode === "retro" ? 1.8 : 0.9 });
  }
  drawMotif(st, "slottet", look, c);
}

/** Ytan för en ruta: tavelpixlar (900 på framsidans kortsida) med rutans övre vänstra hörn i origo. */
export function stageFor(ctx: CanvasRenderingContext2D, rect: { x: number; y: number; w: number; h: number }, outer: { x: number; y: number; w: number; h: number }, px: number, seed = 41): Stage {
  return {
    ctx,
    w: rect.w / px,
    h: rect.h / px,
    ox: (outer.x - rect.x) / px,
    oy: (outer.y - rect.y) / px,
    ow: outer.w / px,
    oh: outer.h / px,
    r: rng(seed),
    px,
    detail: px > 0.45,
  };
}
