// Örebros landmärken ritade i egen stil efter proportionerna hos de verkliga
// byggnaderna (byggnader får fritt avbildas, 2 kap. 24 § URL).
// Alla mått i meter, origo på marken mitt under byggnaden.
import { type Pen, type P, V, winShape } from "./kit";

/** Vattentornet Svampen (1958): räfflat skaft som vidgas till en hatt med strålformade ribbor. */
export function drawSvampen(p: Pen, cx = 0) {
  const RIM = 21;
  const SH = 5.6;
  const prof = (y: number) => {
    if (y <= 29) return SH;
    const t = Math.min(1, (y - 29) / 23.5);
    return SH + (RIM - SH) * Math.pow(t, 1.75);
  };
  const ys: number[] = [];
  for (let y = 0; y <= 52.5; y += 0.5) ys.push(y);
  const body: P[] = [...ys.map((y) => V(cx + prof(y), y)), ...ys.map((y) => V(cx - prof(y), y)).reverse()];
  const L = p.look;
  // Överbyggnaden: nätburen och hisshuset bakom hattens kant.
  const cage = [V(cx - RIM + 0.6, 55.4), V(cx + RIM - 0.6, 55.4), V(cx + RIM - 0.6, 57.6), V(cx - RIM + 0.6, 57.6)];
  p.shape([V(cx - 3, 55.4), V(cx + 3, 55.4), V(cx + 3, 59.8), V(cx - 3, 59.8)], "concreteDark");
  p.line([V(cx, 59.8), V(cx, 66.5)], { lw: 1, alpha: L.mode === "night" ? 0.6 : 0.9, color: L.mode === "retro" ? L.ink : undefined });
  p.shape(cage, "concrete", { alpha: L.mode === "wash" ? 0.6 : 1 });
  for (let x = cx - RIM + 1.4; x < cx + RIM - 0.8; x += 0.9) p.line([V(x, 55.4), V(x, 57.6)], { lw: 0.45, alpha: L.mode === "night" ? 0.25 : 0.4 });
  // Skaftet och hattens undersida.
  p.shape(body, "concrete");
  // Ränderna under hatten: varannan ribba mörkare, som på riktigt.
  const N = 22;
  const ribX = (k: number, y: number) => cx + prof(y) * Math.sin(-Math.PI / 2 + (k / N) * Math.PI);
  if (L.mode !== "line") {
    const c = p.ctx;
    c.save();
    p.path(body);
    c.clip();
    for (let k = 0; k < N; k += 2) {
      const band: P[] = [...ys.map((y) => V(ribX(k, y), y)), ...ys.map((y) => V(ribX(k + 1, y), y)).reverse()];
      p.path(band);
      c.fillStyle = L.mats.concreteDark;
      c.globalAlpha = L.mode === "night" ? 0.6 : 0.55;
      c.fill();
    }
    c.restore();
    c.globalAlpha = 1;
  }
  for (let k = 1; k < N; k++) p.line(ys.map((y) => V(ribX(k, y), y)), { lw: 0.5, alpha: L.mode === "line" ? 0.55 : L.mode === "night" ? 0.3 : 0.35 });
  p.shade(body, cx, cx + RIM, { strength: 0.9 });
  // Hattens kant.
  const rim = [V(cx - RIM - 0.3, 52.4), V(cx + RIM + 0.3, 52.4), V(cx + RIM + 0.3, 55.4), V(cx - RIM - 0.3, 55.4)];
  p.shape(rim, "concrete");
  p.shade(rim, cx + RIM * 0.3, cx + RIM + 0.3, { strength: 0.6 });
  if (L.mode === "night") {
    // Kaféets fönsterband lyser i kanten.
    for (let x = cx - RIM + 1; x < cx + RIM - 1; x += 1.6) p.window(x + 0.6, 53.2, 1.0, 1.3, "rect", true);
  }
  // Entrén vid foten.
  p.window(cx - 1.3, 0, 1.6, 2.6, "rect", true);
}

/** Örebro slott: långa slottslängan med branta skiffertak, takkupor och en
 * renässansgavel, flankerad av två runda hörntorn med kupoltak och lanternin. */
export function drawSlottet(p: Pen, cx = 0) {
  const L = p.look;
  // Kajmuren längs vattnet.
  const plinth = [V(cx - 37, -1.2), V(cx + 38, -1.2), V(cx + 38, 1.6), V(cx - 37, 1.6)];
  p.shape(plinth, "stone");
  p.masonry(plinth, cx - 37, cx + 38, -1.2, 1.6, 1.2);
  // Längan.
  const wall = [V(cx - 17, 1.6), V(cx + 20, 1.6), V(cx + 20, 19), V(cx - 17, 19)];
  const roof = [V(cx - 17.8, 19), V(cx + 13, 19), V(cx + 13, 27.5), V(cx - 12.5, 27.5)];
  p.shape(roof, "slate");
  // Skifferraderna.
  for (let y = 19.9; y < 27.4; y += 0.85) {
    const t = (y - 19) / 8.5;
    p.line([V(cx - 17.8 + 5.3 * t, y), V(cx + 13, y)], { lw: 0.4, alpha: L.mode === "night" ? 0.12 : 0.22 });
  }
  // Takkupor.
  for (const dx of [-10, -4.5, 1, 6.5]) {
    const d = [V(cx + dx - 1.3, 19.6), V(cx + dx + 1.3, 19.6), V(cx + dx + 1.3, 22.6), V(cx + dx, 24.2), V(cx + dx - 1.3, 22.6)];
    p.shape(d, "copper");
    p.window(cx + dx, 20.2, 1.2, 1.8, "rect");
  }
  p.shape(wall, "stone");
  p.masonry(wall, cx - 17, cx + 20, 1.6, 19, 0.9);
  // Renässansgaveln i längans högra ände, med trappsteg och små spiror.
  const gx0 = cx + 12.2;
  const gx1 = cx + 20;
  const steps = [19, 21.6, 24.2, 26.8, 29.2];
  const gable: P[] = [V(gx0, 1.6), V(gx1, 1.6), V(gx1, steps[0]!)];
  const w = gx1 - gx0;
  steps.forEach((y, i) => {
    const inset = (i * w) / 2 / steps.length;
    if (i) gable.push(V(gx1 - inset, steps[i - 1]!), V(gx1 - inset, y));
  });
  gable.push(V(gx0 + w / 2 + 0.7, 30.6), V(gx0 + w / 2 - 0.7, 30.6));
  [...steps].reverse().forEach((y, i) => {
    const j = steps.length - 1 - i;
    const inset = (j * w) / 2 / steps.length;
    if (j) gable.push(V(gx0 + inset, y), V(gx0 + inset, steps[j - 1]!));
  });
  gable.push(V(gx0, steps[0]!));
  p.shape(gable, "stone");
  p.masonry(gable, gx0, gx1, 1.6, 30.6, 0.9);
  for (let i = 1; i < steps.length; i++) {
    const inset = (i * w) / 2 / steps.length;
    for (const x of [gx0 + inset, gx1 - inset]) p.line([V(x, steps[i]!), V(x, steps[i]! + 1.6)], { lw: 0.9 });
  }
  p.line([V(gx0 + w / 2, 30.6), V(gx0 + w / 2, 33)], { lw: 0.9 });
  // Fönster i längan och gaveln.
  for (const y of [4.2, 9.2, 14.2]) {
    for (let x = cx - 14; x <= cx + 9.5; x += 3.4) p.window(x, y, 1.5, 2.6, "rect");
    for (const x of [gx0 + 2.2, gx1 - 2.2]) p.window(x, y, 1.4, 2.5, "rect");
  }
  p.window(gx0 + w / 2, 19.8, 1.3, 2.2, "arch");
  p.window(gx0 + w / 2, 23.4, 1.0, 1.7, "arch");
  p.shade(wall, cx + 4, cx + 20, { strength: 0.45 });
  // Tornen framför längan.
  tower(p, cx - 24, 9.6, 21, 1);
  tower(p, cx + 27.5, 8.2, 19.5, 0.88);
  if (L.mode === "night") p.window(cx - 24, 1.8, 1.8, 3.2, "arch", true);
}

function tower(p: Pen, x: number, r: number, h: number, k: number) {
  const L = p.look;
  const body = [V(x - r, 1.6), V(x + r, 1.6), V(x + r, h), V(x - r, h)];
  p.shape(body, "stone");
  p.masonry(body, x - r, x + r, 1.6, h, 1.1);
  // Fönster i tre våningar, glesare mot kanterna (rundningen).
  const rows = [5.5, 10.5, 15.2].map((y) => y * (h / 21));
  rows.forEach((y, i) => {
    for (const a of i === 1 ? [-0.75, 0, 0.75] : [-0.45, 0.45]) {
      const xx = x + Math.sin(a) * r * 0.92;
      p.window(xx, y, 1.5 * Math.cos(a) * k, 2.4 * k, "rect");
    }
  });
  // Krönet med en rad små vindsfönster.
  const corn = [V(x - r - 0.4, h - 1.6), V(x + r + 0.4, h - 1.6), V(x + r + 0.4, h), V(x - r - 0.4, h)];
  p.shape(corn, "stone");
  for (let a = -1.2; a <= 1.21; a += 0.4) p.window(x + Math.sin(a) * r * 0.95, h - 1.25, 0.7 * Math.cos(a) + 0.15, 0.9, "rect");
  p.shade([...body, ...corn], x + r * 0.2, x + r + 0.4, { strength: 0.85 });
  // Kupoltaket: svängd profil upp till lanterninen.
  const R = r + 0.5;
  const domeH = 8.5 * k;
  const dome: P[] = [];
  const n = 24;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const rr = 2.1 * k + (R - 2.1 * k) * Math.cos((t * Math.PI) / 2) ** 0.75;
    dome.push(V(x + rr, h + t * domeH));
  }
  const domeL = dome.map((q) => V(2 * x - q.x, q.y)).reverse();
  const domePts = [...dome, ...domeL];
  p.shape(domePts, "slate");
  // Takets plåtfalsar.
  for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) p.line(dome.map((q) => V(x + (q.x - x) * Math.sin(a), q.y)), { lw: 0.45, alpha: L.mode === "night" ? 0.25 : 0.4 });
  p.shade(domePts, x + 0.3 * r, x + R, { strength: 0.8 });
  // Lanterninen med en liten lökkupol och spira.
  const lw = 2.1 * k;
  const ly = h + domeH;
  const lant = [V(x - lw, ly), V(x + lw, ly), V(x + lw, ly + 2.8 * k), V(x - lw, ly + 2.8 * k)];
  p.shape(lant, "slate");
  p.window(x - lw * 0.45, ly + 0.5 * k, 0.6 * k, 1.6 * k, "arch");
  p.window(x + lw * 0.45, ly + 0.5 * k, 0.6 * k, 1.6 * k, "arch");
  const oy = ly + 2.8 * k;
  const onion: P[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const rr = lw * 1.05 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (1 - t * 0.35) + 0.12;
    onion.push(V(x + rr, oy + t * 3 * k));
  }
  p.shape([...onion, ...onion.map((q) => V(2 * x - q.x, q.y)).reverse()], "slate");
  p.line([V(x, oy + 3 * k), V(x, oy + 6.5 * k)], { lw: 0.9, alpha: 0.9 });
  p.line([V(x - 0.6, oy + 5.2 * k), V(x + 0.6, oy + 5.2 * k)], { lw: 0.7, alpha: 0.8 });
}

/** S:t Nicolai kyrka sedd från sidan: västtornet med tegelklockvåning och hög
 * gotisk spira, långhuset med kopparklätt tak och tvärskeppets gavel. */
export function drawNicolai(p: Pen, cx = 0) {
  const L = p.look;
  // Koret i öster.
  p.shape([V(cx + 31, 12), V(cx + 39, 12), V(cx + 37, 18), V(cx + 31, 19)], "copper");
  p.shape([V(cx + 31, 0), V(cx + 39, 0), V(cx + 39, 12), V(cx + 31, 12)], "limestone");
  // Långhuset.
  const nave = [V(cx - 21, 0), V(cx + 31, 0), V(cx + 31, 12.5), V(cx - 21, 12.5)];
  const roof = [V(cx - 21, 12.5), V(cx + 31.5, 12.5), V(cx + 31.5, 21.5), V(cx - 21, 21.5)];
  p.shape(roof, "copper");
  for (let x = cx - 19; x < cx + 31; x += 1.6) p.line([V(x, 12.6), V(x, 21.4)], { lw: 0.4, alpha: L.mode === "night" ? 0.15 : 0.28 });
  p.shape(nave, "limestone");
  p.masonry(nave, cx - 21, cx + 39, 0, 12.5, 0.7);
  // Strävpelare och spetsbågefönster.
  for (const x of [cx - 15, cx - 8.5, cx + 21.5, cx + 27]) {
    p.shape([V(x - 0.7, 0), V(x + 0.7, 0), V(x + 0.7, 9.5), V(x, 10.8), V(x - 0.7, 9.5)], "limestone");
  }
  for (const x of [cx - 18, cx - 11.7, cx - 5, cx + 18.5, cx + 24.3, cx + 35]) p.window(x, 3, 2.2, 7, "pointed");
  // Tvärskeppets gavel mot betraktaren.
  const g0 = cx + 2;
  const g1 = cx + 16;
  const gm = (g0 + g1) / 2;
  p.shape([V(g0 - 0.6, 12.8), V(g1 + 0.6, 12.8), V(gm, 21.8)], "copper");
  const gable = [V(g0, 0), V(g1, 0), V(g1, 13.5), V(gm, 24.5), V(g0, 13.5)];
  p.shape(gable, "limestone");
  p.masonry(gable, g0, g1, 0, 24.5, 0.8);
  p.line([V(g0 - 0.4, 13.3), V(gm, 24.9), V(g1 + 0.4, 13.3)], { lw: 1.1, alpha: 0.9 });
  p.window(gm, 2.5, 6.2, 10, "pointed");
  for (const dx of [-1.05, 1.05]) p.line([V(gm + dx, 2.5), V(gm + dx, 10.2)], { lw: 0.6 });
  p.line([V(gm - 3.1, 7), V(gm + 3.1, 7)], { lw: 0.5, alpha: 0.6 });
  p.window(gm, 17.6, 3.2, 3.2, "round");
  p.window(gm, 17.6, 1.4, 1.4, "round");
  // Hörnpelare med fialer.
  for (const x of [g0 - 0.3, g1 + 0.3]) {
    p.shape([V(x - 0.8, 0), V(x + 0.8, 0), V(x + 0.8, 22), V(x - 0.8, 22)], "limestone");
    p.shape([V(x - 0.8, 22), V(x + 0.8, 22), V(x, 27)], "limestone");
  }
  p.shade(gable, gm, g1 + 1, { strength: 0.5 });
  // Tornet.
  const t0 = cx - 32;
  const t1 = cx - 21;
  const tm = (t0 + t1) / 2;
  const base = [V(t0, 0), V(t1, 0), V(t1, 21), V(t0, 21)];
  const belfry = [V(t0, 21), V(t1, 21), V(t1, 37.5), V(t0, 37.5)];
  p.shape(base, "limestone");
  p.masonry(base, t0, t1, 0, 21, 0.8);
  p.shape(belfry, "brick");
  if (L.mode === "line") {
    // Tegelmönster i klockvåningen.
    for (let y = 21.6; y < 37.4; y += 0.7) p.line([V(t0, y), V(t1, y)], { lw: 0.35, alpha: 0.22 });
  }
  p.line([V(t0 - 0.3, 21), V(t1 + 0.3, 21)], { lw: 1.1, alpha: 0.9 });
  p.window(tm, 2.2, 2.6, 6.5, "pointed");
  p.window(tm, 12.5, 1.6, 4.2, "pointed");
  for (const dx of [-1.6, 1.6]) p.window(tm + dx, 24, 1.9, 8.2, "pointed", false);
  p.window(tm, 34.3, 2.6, 2.6, "round", L.mode === "night");
  p.shade([...base, ...belfry], tm + 1.5, t1 + 0.2, { strength: 0.75 });
  // Spirans bas med små gavlar och hörnfialer.
  const sb = 37.5;
  p.shape([V(tm - 2.6, sb), V(tm + 2.6, sb), V(tm, sb + 5.2)], "limestone");
  for (const x of [t0 + 0.6, t1 - 0.6]) {
    p.shape([V(x - 0.7, sb), V(x + 0.7, sb), V(x + 0.7, sb + 2.2), V(x, sb + 7.5), V(x - 0.7, sb + 2.2)], "limestone");
  }
  // Spiran (åttkantig): yttre kontur och två synliga hörnlinjer.
  const top = 74;
  const spire = [V(t0 + 1.4, sb), V(t1 - 1.4, sb), V(tm + 0.15, top), V(tm - 0.15, top)];
  p.shape(spire, "slate");
  for (const dx of [-1.6, 1.6]) p.line([V(tm + dx, sb), V(tm, top)], { lw: 0.55, alpha: L.mode === "night" ? 0.3 : 0.5 });
  p.shade(spire, tm, t1 - 1.4, { strength: 0.8 });
  // Små takkupor på spiran.
  for (const [y, s] of [
    [47, 1],
    [58, 0.7],
  ] as const) {
    p.shape([V(tm - 0.8 * s, y), V(tm + 0.8 * s, y), V(tm + 0.8 * s, y + 1.4 * s), V(tm, y + 2.6 * s), V(tm - 0.8 * s, y + 1.4 * s)], "slate");
  }
  // Korset.
  p.line([V(tm, top), V(tm, top + 3.2)], { lw: 1, alpha: 0.95, color: L.mode === "retro" ? L.ink : undefined });
  p.line([V(tm - 0.9, top + 2.2), V(tm + 0.9, top + 2.2)], { lw: 0.9, alpha: 0.95, color: L.mode === "retro" ? L.ink : undefined });
}

export const LANDMARKS = {
  svampen: { draw: drawSvampen, w: 43, h: 66.5, name: "Svampen", year: 1958 },
  slottet: { draw: drawSlottet, w: 76, h: 42, name: "Örebro slott", year: 1627 },
  nicolai: { draw: drawNicolai, w: 71, h: 77, name: "S:t Nicolai kyrka", year: 1300 },
} as const;

export { winShape };
