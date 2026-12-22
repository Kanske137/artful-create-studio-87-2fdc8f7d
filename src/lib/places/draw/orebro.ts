// Örebros landmärken ritade i egen stil efter proportionerna hos de verkliga
// byggnaderna (byggnader får fritt avbildas, 2 kap. 24 § URL).
// Alla mått i meter, origo på marken mitt under byggnaden.
import { type Pen, type P, V, winShape } from "./kit";

/** Vattentornet Svampen (1958), efter kända mått: 58 m högt, hatten 45,5 m
 * i diameter och skaftet 10,5 m vid marken (Wikipedia, Länsstyrelsen Örebro).
 * Profilen är uppmätt på fotot "Svampen nästan klar 2" (1957, Örebro
 * stadsarkiv, fri från upphovsrätt): skaftet är rakt till cirka 27 m och vidgas
 * sedan i en svängd trumpetform till hattens underkant vid 45,8 m. Ovanpå:
 * kantbandet, terrassen med nätburen (2012), kaféets glasade paviljong under ett
 * lågt koniskt tak, en räfflad trumma och antennmasten. */
export const SVAMPEN = {
  R: 22.75, // hattens radie
  RS: 5.25, // skaftets radie
  Y0: 27, // där skaftet börjar vidgas
  Y1: 45.8, // hattens underkant
  RIM: 48.4, // kantbandets överkant (terrassen)
  EAVES: 50.6, // paviljongtakets takfot
  ROOF: 55.6, // takets topp vid trumman
  DRUM: 56.9, // trummans överkant
  TOP: 58, // högsta punkt utan antenn
  MAST: 75, // antennens topp
};

export function svampenRadius(y: number) {
  const { R, RS, Y0, Y1 } = SVAMPEN;
  if (y <= Y0) return RS;
  const t = Math.min(1, (y - Y0) / (Y1 - Y0));
  const K = 2.5;
  return RS + (R - RS) * ((Math.exp(K * t) - 1) / (Math.exp(K) - 1));
}

export function drawSvampen(p: Pen, cx = 0) {
  const { R, Y0, Y1, RIM, EAVES, ROOF, DRUM, TOP, MAST } = SVAMPEN;
  const L = p.look;
  const ys: number[] = [];
  for (let y = 0; y < Y0; y += 3) ys.push(y);
  for (let y = Y0; y <= Y1 + 1e-6; y += 0.25) ys.push(Math.min(y, Y1));
  const body: P[] = [...ys.map((y) => V(cx + svampenRadius(y), y)), ...ys.map((y) => V(cx - svampenRadius(y), y)).reverse()];
  // Antennen bakom allt.
  const mc = L.mode === "retro" ? L.ink : undefined;
  p.line([V(cx, DRUM), V(cx, MAST)], { lw: 1.1, alpha: L.mode === "night" ? 0.6 : 0.9, color: mc });
  for (const [y, w] of [
    [MAST - 4.5, 1.6],
    [MAST - 2.2, 1.1],
  ] as const)
    p.line([V(cx - w, y), V(cx + w, y)], { lw: 0.8, alpha: L.mode === "night" ? 0.55 : 0.85, color: mc });
  // Kaféets glasväggar under taket.
  const glass = [V(cx - 11.6, RIM), V(cx + 11.6, RIM), V(cx + 11.6, EAVES), V(cx - 11.6, EAVES)];
  p.shape(glass, "glass", { alpha: L.mode === "line" ? 1 : 0.85 });
  for (let x = cx - 10.4; x < cx + 11; x += 2.3) p.line([V(x, RIM), V(x, EAVES)], { lw: 0.5, alpha: L.mode === "night" ? 0.3 : 0.55 });
  if (L.mode === "night") for (let x = cx - 9.5; x < cx + 9.6; x += 2.3) p.window(x + 0.1, RIM + 0.4, 1.7, 1.5, "rect", true);
  // Paviljongens låga, koniska tak.
  const roof = [V(cx - 14.2, EAVES), V(cx + 14.2, EAVES), V(cx + 14.2, EAVES + 0.4), V(cx + 2.3, ROOF), V(cx - 2.3, ROOF), V(cx - 14.2, EAVES + 0.4)];
  p.shape(roof, "concrete");
  p.shade(roof, cx, cx + 14.2, { strength: 0.6 });
  // Trumman med räfflor.
  const drum = [V(cx - 2.3, ROOF), V(cx + 2.3, ROOF), V(cx + 2.3, DRUM), V(cx - 2.3, DRUM)];
  p.shape(drum, "concrete");
  for (let a = -1.3; a <= 1.31; a += 0.26) p.line([V(cx + 2.3 * Math.sin(a), ROOF + 0.1), V(cx + 2.3 * Math.sin(a), DRUM - 0.1)], { lw: 0.4, alpha: 0.5 });
  p.shape([V(cx - 2.5, DRUM), V(cx + 2.5, DRUM), V(cx + 1.2, TOP), V(cx - 1.2, TOP)], "concrete");
  // Nätburen längs kanten (sedan 2012): stolpar som lutar inåt och tre räcken.
  const CAGE = 2.8;
  const post = (a: number, k: number) => V(cx + (R - 0.3 - 0.9 * k * k) * Math.sin(a), RIM + CAGE * k);
  if (L.mode !== "line" && L.mode !== "retro") {
    const band = [post(-Math.PI / 2, 0), post(Math.PI / 2, 0), post(Math.PI / 2, 1), post(-Math.PI / 2, 1)];
    p.path(band);
    p.ctx.fillStyle = L.mode === "night" ? "rgba(140,160,190,0.10)" : "rgba(120,124,128,0.16)";
    p.ctx.fill();
  }
  for (let a = -Math.PI / 2 + 0.05; a < Math.PI / 2; a += Math.PI / 26) {
    const pts = [0, 0.25, 0.5, 0.75, 1].map((k) => post(a, k));
    p.line(pts, { lw: 0.45, alpha: L.mode === "night" ? 0.35 : 0.6, color: mc });
  }
  for (const k of [0.33, 0.66, 1]) p.line([post(-Math.PI / 2, k), post(Math.PI / 2, k)], { lw: 0.55, alpha: L.mode === "night" ? 0.4 : 0.7, color: mc });
  // Skaftet och hattens undersida.
  p.shape(body, "concrete");
  // Räfflorna: tjugo ribbor runt om. På skaftet är fårorna smala, under
  // hatten är de mörka fälten lika breda som ribborna.
  const N = 20;
  const span = (Math.PI * 2) / N;
  const darkHalf = (y: number) => {
    const t = y <= Y0 ? 0 : Math.min(1, (y - Y0) / (Y1 - Y0));
    return (span / 2) * (0.32 + 0.66 * Math.pow(t, 0.8));
  };
  const c = p.ctx;
  c.save();
  p.path(body);
  c.clip();
  for (let k = -N / 2; k <= N / 2; k++) {
    const mid = k * span;
    const edge = (y: number, sgn: number) => V(cx + svampenRadius(y) * Math.sin(Math.max(-Math.PI / 2, Math.min(Math.PI / 2, mid + sgn * darkHalf(y)))), y);
    const band = [...ys.map((y) => edge(y, -1)), ...ys.map((y) => edge(y, 1)).reverse()];
    p.path(band);
    // Fälten mörknar uppåt: smala fåror på skaftet, grå fält under hatten.
    const [rgb, a0, a1] =
      L.mode === "line" ? ["43,39,35", 0.04, 0.15] : L.mode === "night" ? ["4,8,18", 0.35, 0.8] : L.mode === "retro" ? ["35,64,63", 0.12, 0.42] : ["120,126,132", 0.28, 0.88];
    const gr = c.createLinearGradient(0, p.Y(0), 0, p.Y(Y1));
    gr.addColorStop(0, `rgba(${rgb},${a0})`);
    gr.addColorStop(Y0 / Y1, `rgba(${rgb},${a0})`);
    gr.addColorStop(1, `rgba(${rgb},${a1})`);
    c.fillStyle = gr;
    c.fill();
    for (const sgn of [-1, 1]) p.line(ys.map((y) => edge(y, sgn)), { lw: 0.45, alpha: L.mode === "line" ? 0.6 : L.mode === "night" ? 0.25 : 0.3 });
  }
  c.restore();
  // Undersidan vetter nedåt och ligger i skugga, mest ute vid kanten.
  if (L.mode !== "line") {
    c.save();
    p.path(body);
    c.clip();
    const g = c.createLinearGradient(0, p.Y(Y0), 0, p.Y(Y1));
    const dark = L.mode === "night" ? "0,0,0" : L.mode === "retro" ? "35,64,63" : "40,36,30";
    g.addColorStop(0, `rgba(${dark},0)`);
    g.addColorStop(1, `rgba(${dark},${L.mode === "retro" ? 0.18 : 0.22})`);
    c.fillStyle = g;
    c.fillRect(p.X(cx - R), p.Y(Y1), 2 * R * p.S, (Y1 - Y0) * p.S);
    c.restore();
  }
  p.shade(body, cx, cx + R, { strength: 0.85 });
  // Kantbandet: en tjock, något rundad läpp.
  const rim: P[] = [];
  for (let i = 0; i <= 8; i++) {
    const y = Y1 + ((RIM - Y1) * i) / 8;
    rim.push(V(cx + R + 0.35 * Math.sin((Math.PI * i) / 8), y));
  }
  const rimPts = [...rim, ...rim.map((q) => V(2 * cx - q.x, q.y)).reverse()];
  p.shape(rimPts, "concrete");
  p.line([V(cx - R + 0.4, Y1 + 0.25), V(cx + R - 0.4, Y1 + 0.25)], { lw: 0.5, alpha: L.mode === "night" ? 0.25 : 0.4 });
  p.shade(rimPts, cx + R * 0.35, cx + R + 0.4, { strength: 0.5 });
  // Dörren vid foten.
  p.window(cx - 0.4, 0, 1.4, 2.5, "rect", true);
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
  for (const x of [-9.5, 0.5, 9]) p.shape([V(cx + x - 0.7, 26), V(cx + x + 0.7, 26), V(cx + x + 0.7, 29.4), V(cx + x - 0.7, 29.4)], "stone");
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
  for (const y of [3.2, 7.3, 11.4, 15.5]) {
    for (let x = cx - 14; x <= cx + 9.5; x += 3.4) p.window(x, y, 1.4, 2.3, "rect");
    for (const x of [gx0 + 2.2, gx1 - 2.2]) p.window(x, y, 1.3, 2.2, "rect");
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
  // Murarna lutar lite inåt uppåt (slagning).
  const body = [V(x - r - 0.5, 1.6), V(x + r + 0.5, 1.6), V(x + r, h), V(x - r, h)];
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
  // Kragstenar under krönet.
  for (let a = -1.35; a <= 1.36; a += 0.15) {
    const xx = x + Math.sin(a) * (r + 0.1);
    const w = 0.32 * Math.cos(a) + 0.08;
    p.shape([V(xx - w, h - 2.3), V(xx + w, h - 2.3), V(xx + w, h - 1.6), V(xx - w, h - 1.6)], "stone", { lw: 0.45 });
  }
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

/** S:t Nicolai kyrka, södra fasaden mot Stortorget (tornet i väster till vänster).
 * Efter fotot "Sankt Nicolai kyrka May 2014" och Länsstyrelsens beskrivning:
 * tornets nedre del av gråsten, övre delen av rött tegel med kalkstenshörn,
 * parade spetsbågiga ljudöppningar, gavlar med urtavlor och fyra hörnfialer
 * runt en åttkantig spira av kalksten (1800-talets restaurering). Långhuset av
 * kalksten med sidoskepp, kopparklädda tak, vapenhuset vid tornet och
 * korsarmens stora gavel med spetsbågefönster och rosfönster. */
export function drawNicolai(p: Pen, cx = 0) {
  const L = p.look;
  const T = (x: number) => cx + x - 29.5;
  const lit = L.mode === "night";
  // Långhusets tak (koppar) och sidoskeppets pulpettak.
  const nave = [V(T(10), 14.3), V(T(58.6), 14.3), V(T(58.6), 25), V(T(10), 25)];
  p.shape(nave, "copper");
  for (let x = 11.5; x < 58.4; x += 1.5) p.line([V(T(x), 14.4), V(T(x), 24.9)], { lw: 0.35, alpha: lit ? 0.12 : 0.22 });
  const aisleRoof = [V(T(10), 9), V(T(58.8), 9), V(T(58.8), 14.5), V(T(10), 14.5)];
  p.shape(aisleRoof, "copper");
  for (let x = 11; x < 58.6; x += 1.2) p.line([V(T(x), 9.1), V(T(x), 14.4)], { lw: 0.35, alpha: lit ? 0.12 : 0.22 });
  p.shade([...nave], T(40), T(58.6), { strength: 0.35 });
  // Sidoskeppets mur med strävpelare och spetsbågefönster.
  const wall = [V(T(10), 0), V(T(58.8), 0), V(T(58.8), 9), V(T(10), 9)];
  p.shape(wall, "limestone");
  p.masonry(wall, T(10), T(58.8), 0, 9, 0.8);
  for (const x of [21.5, 26, 46.5, 50.5, 54.6]) p.window(T(x), 1.8, 2.0, 5.6, "pointed", lit ? true : undefined);
  for (const x of [19.6, 23.8, 28.2, 44.8, 48.5, 52.5, 56.6]) {
    p.shape([V(T(x - 0.4), 0), V(T(x + 0.4), 0), V(T(x + 0.4), 7.6), V(T(x), 8.6), V(T(x - 0.4), 7.6)], "limestone");
  }
  // Östra hörnet med fial.
  p.shape([V(T(58.2), 0), V(T(59.4), 0), V(T(59.4), 22.5), V(T(58.2), 22.5)], "limestone");
  p.shape([V(T(58.2), 22.5), V(T(59.4), 22.5), V(T(58.8), 27)], "limestone");
  // Vapenhuset vid tornet.
  const porch = [V(T(12.4), 0), V(T(18.6), 0), V(T(18.6), 6.6), V(T(15.5), 10.6), V(T(12.4), 6.6)];
  p.shape(porch, "limestone");
  p.masonry(porch, T(12.4), T(18.6), 0, 10.6, 0.8);
  p.line([V(T(12.2), 6.5), V(T(15.5), 10.9), V(T(18.8), 6.5)], { lw: 1, alpha: 0.9 });
  p.window(T(15.5), 0, 2.3, 4.4, "pointed", lit ? true : undefined);
  for (const x of [12.1, 18.9]) {
    p.shape([V(T(x - 0.35), 0), V(T(x + 0.35), 0), V(T(x + 0.35), 7.2), V(T(x), 10.2), V(T(x - 0.35), 7.2)], "limestone");
  }
  // Korsarmens gavel med strävpelare och fialer.
  const g0 = 30;
  const g1 = 43;
  const gm = (g0 + g1) / 2;
  const gable = [V(T(g0), 0), V(T(g1), 0), V(T(g1), 14.5), V(T(gm), 25.5), V(T(g0), 14.5)];
  p.shape(gable, "limestone");
  p.masonry(gable, T(g0), T(g1), 0, 25.5, 0.8);
  p.line([V(T(g0 - 0.3), 14.3), V(T(gm), 25.9), V(T(g1 + 0.3), 14.3)], { lw: 1.1, alpha: 0.9 });
  p.window(T(gm), 2.8, 5.2, 9, "pointed", lit ? true : undefined);
  if (!lit) {
    for (const dx of [-0.87, 0.87]) p.line([V(T(gm + dx), 2.8), V(T(gm + dx), 9.6)], { lw: 0.6 });
    p.line([V(T(gm - 2.6), 6.4), V(T(gm + 2.6), 6.4)], { lw: 0.5, alpha: 0.6 });
  }
  p.window(T(gm), 18.8, 2.8, 2.8, "round", lit ? true : undefined);
  if (!lit) p.window(T(gm), 18.8, 1.1, 1.1, "round");
  for (const x of [g0 - 0.2, g1 + 0.2]) {
    p.shape([V(T(x - 0.8), 0), V(T(x + 0.8), 0), V(T(x + 0.8), 23.5), V(T(x - 0.8), 23.5)], "limestone");
    p.shape([V(T(x - 0.8), 23.5), V(T(x + 0.8), 23.5), V(T(x), 28.6)], "limestone");
    p.line([V(T(x - 0.8), 14.2), V(T(x + 0.8), 14.2)], { lw: 0.5, alpha: 0.6 });
  }
  p.shade(gable, T(gm + 1), T(g1 + 1), { strength: 0.45 });
  // Tornet: gråsten nertill, rött tegel med kalkstenshörn upptill.
  const TB = 35;
  const base = [V(T(0), 0), V(T(10), 0), V(T(10), 14.5), V(T(0), 14.5)];
  const brick = [V(T(0), 14.5), V(T(10), 14.5), V(T(10), TB), V(T(0), TB)];
  p.shape(base, "limestone");
  p.masonry(base, T(0), T(10), 0, 14.5, 1);
  p.shape(brick, "brick");
  if (L.mode === "line") for (let y = 15.1; y < TB; y += 0.6) p.line([V(T(0.7), y), V(T(9.3), y)], { lw: 0.3, alpha: 0.2 });
  for (const x of [0, 9.4]) {
    const q = [V(T(x), 14.5), V(T(x + 0.6), 14.5), V(T(x + 0.6), TB), V(T(x), TB)];
    p.shape(q, "limestone", { lw: 0.5 });
  }
  p.line([V(T(-0.2), 14.5), V(T(10.2), 14.5)], { lw: 1.1, alpha: 0.9 });
  p.line([V(T(-0.2), TB), V(T(10.2), TB)], { lw: 1.1, alpha: 0.9 });
  p.window(T(5), 6, 1.6, 4.4, "pointed", lit ? false : undefined);
  p.window(T(5), 17, 1.4, 3.4, "pointed", lit ? false : undefined);
  for (const x of [3.3, 6.7]) p.window(T(x), 23.8, 1.5, 7, "pointed", false);
  p.line([V(T(2.1), 31.4), V(T(5), 32.4), V(T(7.9), 31.4)], { lw: 0.7, alpha: 0.8 });
  p.window(T(5), 32.9, 1.3, 1.3, "round", lit ? false : undefined);
  p.shade([...base, ...brick], T(6), T(10.2), { strength: 0.7 });
  // Spiran av kalksten, åttkantig, med små takkupor.
  const top = 57.5;
  const spire = [V(T(1.2), TB), V(T(8.8), TB), V(T(5.12), top), V(T(4.88), top)];
  p.shape(spire, "stoneDark");
  for (const dx of [-1.55, 1.55]) p.line([V(T(5 + dx), TB), V(T(5), top)], { lw: 0.55, alpha: lit ? 0.3 : 0.5 });
  if (L.mode === "line") for (let y = TB + 1; y < top - 1; y += 1.1) {
    const w = 3.8 * (1 - (y - TB) / (top - TB));
    p.line([V(T(5 - w), y), V(T(5 + w), y)], { lw: 0.3, alpha: 0.18 });
  }
  p.shade(spire, T(5), T(8.8), { strength: 0.8 });
  for (const [x, s] of [
    [5, 1],
    [3.1, 0.7],
    [6.9, 0.7],
  ] as const) {
    const y = 43;
    p.shape([V(T(x - 0.55 * s), y), V(T(x + 0.55 * s), y), V(T(x + 0.55 * s), y + 1.3), V(T(x), y + 2.3), V(T(x - 0.55 * s), y + 1.3)], "stoneDark");
  }
  // Gaveln med urtavlan och hörnfialerna runt spirans fot.
  const wim = [V(T(1.4), TB), V(T(8.6), TB), V(T(5), TB + 5)];
  p.shape(wim, "limestone");
  p.window(T(5), TB + 1.6, 2.3, 2.3, "round", lit ? true : undefined);
  if (!lit) {
    const ccx = T(5);
    p.line([V(ccx, TB + 1.6), V(ccx, TB + 2.3)], { lw: 0.7, alpha: 0.9 });
    p.line([V(ccx, TB + 1.6), V(ccx + 0.5, TB + 1.6)], { lw: 0.7, alpha: 0.9 });
  }
  for (const x of [0.5, 9.5]) {
    p.shape([V(T(x - 0.6), TB), V(T(x + 0.6), TB), V(T(x + 0.6), TB + 2.4), V(T(x), TB + 7.2), V(T(x - 0.6), TB + 2.4)], "limestone");
  }
  // Korset.
  const mc = L.mode === "retro" ? L.ink : undefined;
  p.line([V(T(5), top), V(T(5), top + 2.8)], { lw: 1, alpha: 0.95, color: mc });
  p.line([V(T(4.2), top + 1.9), V(T(5.8), top + 1.9)], { lw: 0.9, alpha: 0.95, color: mc });
}

export const LANDMARKS = {
  svampen: { draw: drawSvampen, w: 46.2, h: 75, name: "Svampen", year: 1958 },
  slottet: { draw: drawSlottet, w: 76, h: 42, name: "Örebro slott", year: 1627 },
  nicolai: { draw: drawNicolai, w: 60, h: 60.3, name: "S:t Nicolai kyrka", year: 1300 },
} as const;

export { winShape };
