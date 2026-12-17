// Fåglar ritade i kod (akvarell + tusch) för Fågelplansch. Utforskning.
// Fågeln sitter på en kvist i profil med näbben åt vänster. Kroppen byggs
// av en silhuett (huvud + kropp) och färgfält klipps in i den.
import { rng, mix, rgba, shade } from "@/lib/kids/colors";
import { grainPattern } from "./grain";
import { V, makeStyle, ink, wash, type P } from "./flowers";

const add = (a, b) => V(a.x + b.x, a.y + b.y);
const rot = (a, t) => V(a.x * Math.cos(t) - a.y * Math.sin(t), a.x * Math.sin(t) + a.y * Math.cos(t));

function spline(pts, n = 8, closed = false) {
  const P = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  const out = [];
  for (let i = 1; i < P.length - 2; i++) {
    const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push(V(
        0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      ));
    }
  }
  if (!closed) out.push(pts[pts.length - 1]);
  return out;
}
function pathOf(ctx, pts, closed = true) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  if (closed) ctx.closePath();
}
function circlePts(c, r, n = 28) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(V(c.x + Math.cos((i / n) * Math.PI * 2) * r, c.y + Math.sin((i / n) * Math.PI * 2) * r));
  return out;
}

/**
 * Arter. Koordinater i enheter av fågelns storlek (1 = kroppens längd utan stjärt),
 * x åt vänster är framåt (näbben), y nedåt. Kroppen lutar uppåt framåt.
 */
export const BIRDS = {
  talgoxe: {
    name: "Talgoxe", latin: "Parus major",
    beak: { len: 0.13, h: 0.055, color: "#2A2A2A" },
    head: { r: 0.2 }, tail: { len: 0.5, w: 0.13, color: "#6E7E8E" },
    back: "#8E9A55", belly: "#F0CE4A", wing: "#7F8FA0", bar: "#F4F1E6",
    patches: [
      { kind: "cap", color: "#1E1E1E" },
      { kind: "bib", color: "#1E1E1E" },
      { kind: "stripe", color: "#1E1E1E" },
      { kind: "cheek", color: "#F8F6F0" },
    ],
  },
  blames: {
    name: "Blåmes", latin: "Cyanistes caeruleus",
    beak: { len: 0.09, h: 0.05, color: "#2A2A2A" },
    head: { r: 0.2 }, tail: { len: 0.42, w: 0.12, color: "#5F84C4" },
    back: "#A3AD6C", belly: "#F2D35A", wing: "#5F84C4", bar: "#F4F1E6",
    patches: [
      { kind: "face", color: "#F8F6F0" },
      { kind: "cap", color: "#4F7CC8" },
      { kind: "eyestripe", color: "#22314E" },
      { kind: "collar", color: "#22314E" },
    ],
  },
  domherre: {
    name: "Domherre", latin: "Pyrrhula pyrrhula",
    beak: { len: 0.1, h: 0.085, color: "#1E1E1E", thick: true },
    head: { r: 0.22 }, tail: { len: 0.45, w: 0.14, color: "#1E1E1E" },
    back: "#8A8E95", belly: "#E06A5A", wing: "#2A2A2A", bar: "#D8D8D4",
    patches: [
      { kind: "cheekRed", color: "#E06A5A" },
      { kind: "cap", color: "#1A1A1A" },
      { kind: "chin", color: "#1A1A1A" },
      { kind: "vent", color: "#F4F2EC" },
    ],
  },
  koltrast: {
    name: "Koltrast", latin: "Turdus merula",
    beak: { len: 0.12, h: 0.05, color: "#E3A22E" },
    head: { r: 0.185 }, tail: { len: 0.66, w: 0.13, color: "#1E1B1A" },
    back: "#2A2624", belly: "#2D2927", wing: "#24201E", bar: null,
    eyeRing: "#E3A22E",
    patches: [{ kind: "gloss", color: "#8E8780" }],
  },
  bofink: {
    name: "Bofink", latin: "Fringilla coelebs",
    beak: { len: 0.1, h: 0.065, color: "#8E9DAC", thick: true },
    head: { r: 0.2 }, tail: { len: 0.5, w: 0.13, color: "#3A3533" },
    back: "#8E6449", belly: "#DA977E", wing: "#2E2A29", bar: "#F3EFE6", bar2: "#F3EFE6",
    patches: [
      { kind: "cap", color: "#7D93AE", over: true },
      { kind: "nape", color: "#7D93AE", over: true },
      { kind: "cheekRed", color: "#D88D73" },
      { kind: "rump", color: "#8DA066" },
    ],
  },
  rodhake: {
    name: "Rödhake", latin: "Erithacus rubecula",
    beak: { len: 0.1, h: 0.04, color: "#2A2A2A" },
    head: { r: 0.21 }, tail: { len: 0.45, w: 0.13, color: "#7A6A50" },
    back: "#8C7B5C", belly: "#F1EDE3", wing: "#7E6E52", bar: null,
    patches: [
      { kind: "breast", color: "#E8834A" },
      { kind: "border", color: "#A9B0B6" },
    ],
  },
};

/**
 * Ritar en fågel. o: { x, y (där fötterna griper kvisten), size (kroppslängd px), id, st, seed, flip }
 */
export function drawBird(ctx, o) {
  const b = BIRDS[o.id];
  const st = o.st;
  const S = o.size;
  const s = o.flip ? -1 : 1;
  const seed = o.seed ?? 3;
  const col = (c) => (st.mode === "vintage" ? mix(mix(c, "#A89070", 0.3), "#F2E6CC", 0.06) : c);
  // Lokala koordinater: origo i kroppens mitt, lutning uppåt framåt.
  const tilt = 0.3;
  const origin = V(o.x, o.y - S * 0.5);
  const T = (p) => {
    const q = rot(V(p.x * s, p.y), tilt * s);
    return V(origin.x + q.x * S, origin.y + q.y * S);
  };
  const TP = (pts) => pts.map(T);

  // ---------- stjärt (bakom)
  const tl = b.tail;
  const tailPts = TP([V(0.38, -0.06), V(0.38 + tl.len * 0.6, -tl.w * 0.6), V(0.38 + tl.len, -tl.w * 0.55), V(0.38 + tl.len + 0.02, 0), V(0.38 + tl.len, tl.w * 0.45), V(0.38 + tl.len * 0.6, tl.w * 0.5), V(0.36, 0.08)]);
  const tail = spline(tailPts, 5, true);
  wash(ctx, tail, col(tl.color), st, seed + 1, { edge: 3, base: tailPts[0], baseR: S * 0.3, baseAlpha: 0.3 });
  for (let k = -1; k <= 1; k++) ink(ctx, TP([V(0.45, k * 0.03), V(0.36 + tl.len, k * tl.w * 0.35)]), st, seed + 2 + k, { w: 0.5, alpha: 0.6 });
  ink(ctx, tail, st, seed + 3, { closed: true, w: 0.9 });

  // ---------- ben och fötter (bakom kroppen)
  const legTop = [T(V(0.02, 0.28)), T(V(0.14, 0.26))];
  for (const [i, lt] of legTop.entries()) {
    const foot = V(o.x + (i ? 0.06 : -0.07) * S * s, o.y);
    ink(ctx, [lt, foot], st, seed + 10 + i, { w: 1.4, color: st.mode === "line" ? undefined : col("#6B5A4C") });
    for (const d of [-1, 0.2, 1]) ink(ctx, [foot, V(foot.x + d * S * 0.05 * s, foot.y + S * 0.025)], st, seed + 12 + i + d, { w: 1.0, color: st.mode === "line" ? undefined : col("#6B5A4C") });
  }

  // ---------- silhuett: kropp + huvud
  const hr = b.head.r;
  const headC = V(-0.34, -0.2);
  const bodyKeys = [
    V(-0.18, -0.34), // nacke
    V(0.12, -0.3), V(0.36, -0.18), // rygg
    V(0.46, -0.04), // övergump
    V(0.36, 0.12), V(0.12, 0.28), V(-0.12, 0.3), // buk
    V(-0.36, 0.18), V(-0.48, 0.02), // bröst
    V(-0.52, -0.12), // strupe
  ];
  const headPts = circlePts(headC, hr, 30);
  const body = spline(TP(bodyKeys), 6, true);
  const head = TP(headPts);
  const sil = (ctxx) => {
    pathOf(ctxx, body);
    pathOf(ctxx, head);
  };
  // Täck bakgrunden
  ctx.save();
  ctx.fillStyle = st.paper;
  pathOf(ctx, body);
  ctx.fill();
  pathOf(ctx, head);
  ctx.fill();
  ctx.restore();
  if (st.mode !== "line") {
    ctx.save();
    // Klipp till kropp ∪ huvud
    ctx.beginPath();
    body.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    head.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.clip("nonzero");
    ctx.globalCompositeOperation = "multiply";
    // Grund: rygg uppe, buk nere (i fågelns lutande koordinater)
    const top = T(V(0, -0.5)), bot = T(V(0, 0.35));
    const g = ctx.createLinearGradient(top.x, top.y, bot.x, bot.y);
    g.addColorStop(0, rgba(col(b.back), 0.95));
    g.addColorStop(0.45, rgba(col(b.back), 0.85));
    g.addColorStop(0.58, rgba(col(b.belly), 0.9));
    g.addColorStop(1, rgba(col(b.belly), 0.85));
    ctx.fillStyle = g;
    ctx.fillRect(origin.x - S * 1.2, origin.y - S * 1.2, S * 2.4, S * 2.4);
    // Färgfält
    for (const p of b.patches) patch(ctx, p, T, TP, S, col, headC, hr);
    // Korn
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = grainPattern(ctx, 13, st.scale);
    ctx.fillRect(origin.x - S * 1.2, origin.y - S * 1.2, S * 2.4, S * 2.4);
    ctx.restore();
  }
  // Konturen: kroppen och huvudets övre båge (inte där de möts)
  ink(ctx, body, st, seed + 20, { closed: true, w: 1.0 });
  const headArc = TP(circlePts(headC, hr, 40).filter((p) => !(p.x > headC.x + hr * 0.2 && p.y > headC.y - hr * 0.1)));
  // Rita om huvudet ovanpå så att halsen inte syns som en linje
  if (st.mode !== "line") {
    ctx.save();
    pathOf(ctx, head);
    ctx.clip();
    ctx.globalCompositeOperation = "multiply";
    const capPatch = b.patches.find((p) => p.kind === "cap");
    ctx.restore();
  }
  ink(ctx, headArc.slice(0, -1), st, seed + 21, { w: 1.0 });

  // ---------- vinge
  const wingKeys = [V(-0.16, -0.18), V(0.1, -0.24), V(0.42, -0.12), V(0.56, 0.0), V(0.4, 0.06), V(0.12, 0.12), V(-0.12, 0.08)];
  const wing = spline(TP(wingKeys), 6, true);
  wash(ctx, wing, col(b.wing), st, seed + 30, { edge: 4, base: T(V(-0.1, -0.05)), baseR: S * 0.4, baseAlpha: 0.3 });
  // Fjädrar: korta bågar längs vingens bakkant
  for (let k = 0; k < 5; k++) {
    const x0 = 0.05 + k * 0.1;
    ink(ctx, TP([V(x0, 0.08 - k * 0.012), V(x0 + 0.12, -0.02 - k * 0.012)]), st, seed + 31 + k, { w: 0.55, alpha: 0.7 });
  }
  if (b.bar && st.mode !== "line") {
    const bar = spline(TP([V(-0.12, -0.13), V(0.1, -0.18), V(0.13, -0.165), V(-0.1, -0.11)]), 5, true);
    ctx.save();
    ctx.fillStyle = rgba(col(b.bar), 0.9);
    pathOf(ctx, bar);
    ctx.fill();
    if (b.bar2) {
      const bar2 = spline(TP([V(0.0, -0.04), V(0.22, -0.085), V(0.245, -0.065), V(0.02, -0.012)]), 5, true);
      ctx.fillStyle = rgba(col(b.bar2), 0.9);
      pathOf(ctx, bar2);
      ctx.fill();
    }
    ctx.restore();
  }
  ink(ctx, wing, st, seed + 32, { closed: true, w: 0.85 });

  // ---------- näbb och öga
  const bk = b.beak;
  const bBase = V(-0.34 - hr * 0.92, -0.2 + 0.01);
  const beak = TP([V(bBase.x + 0.02, bBase.y - bk.h * 0.55), V(bBase.x - bk.len, bBase.y + (bk.thick ? 0.01 : 0.004)), V(bBase.x + 0.02, bBase.y + bk.h * 0.5)]);
  const beakS = bk.thick ? spline(beak, 5, true) : beak;
  wash(ctx, beakS, col(bk.color), st, seed + 40, { edge: 2, alpha: 0.7, grain: false });
  ink(ctx, beakS, st, seed + 41, { closed: true, w: 0.85 });
  ink(ctx, TP([V(bBase.x + 0.01, bBase.y + 0.004), V(bBase.x - bk.len * 0.8, bBase.y + 0.006)]), st, seed + 42, { w: 0.5, alpha: 0.6 });
  const eye = T(V(-0.4, -0.23));
  const er = S * 0.032;
  ctx.save();
  ctx.fillStyle = st.mode === "line" && st.lineColor ? st.lineColor : "#141210";
  ctx.beginPath();
  ctx.arc(eye.x, eye.y, er, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.arc(eye.x - er * 0.3 * s, eye.y - er * 0.35, er * 0.3, 0, Math.PI * 2);
  ctx.fill();
  if (b.eyeRing) {
    // Koltrastens gula ögonring.
    ctx.strokeStyle = st.mode === "line" ? st.lineColor ?? st.ink : col(b.eyeRing);
    ctx.lineWidth = st.mode === "line" ? Math.max(1, er * 0.22) : er * 0.5;
    ctx.beginPath();
    ctx.arc(eye.x, eye.y, er * 1.45, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function patch(ctx, p, T, TP, S, col, headC, hr) {
  const fill = (pts, a = 0.92) => {
    // over: fältet målas ovanpå (blågrå hjässa på brun grund) i stället för att multipliceras.
    if (p.over) {
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.fillStyle = rgba(col(p.color), a);
    pathOf(ctx, spline(TP(pts), 6, true));
    ctx.fill();
    if (p.over) ctx.restore();
  };
  const lighten = (pts) => {
    // Vita fält: rita med source-over så att de blir ljusa på mörk grund
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = rgba(col(p.color), 0.95);
    pathOf(ctx, spline(TP(pts), 6, true));
    ctx.fill();
    ctx.restore();
  };
  const hx = headC.x, hy = headC.y;
  switch (p.kind) {
    case "cap":
      fill([V(hx - hr * 1.05, hy - hr * 0.05), V(hx - hr * 0.5, hy - hr * 1.05), V(hx + hr * 0.6, hy - hr * 1.0), V(hx + hr * 1.15, hy - hr * 0.3), V(hx + hr * 0.6, hy - hr * 0.05), V(hx - hr * 0.3, hy - hr * 0.25)]);
      break;
    case "bib":
      fill([V(hx - hr * 1.05, hy + hr * 0.1), V(hx - hr * 0.2, hy + hr * 0.35), V(hx + hr * 0.4, hy + hr * 1.1), V(hx - hr * 0.1, hy + hr * 1.6), V(hx - hr * 0.9, hy + hr * 1.2), V(hx - hr * 1.2, hy + hr * 0.5)]);
      break;
    case "stripe":
      fill([V(-0.34, 0.0), V(-0.24, 0.02), V(-0.06, 0.26), V(0.06, 0.34), V(-0.02, 0.36), V(-0.2, 0.2), V(-0.38, 0.06)]);
      break;
    case "cheek":
      lighten([V(hx - hr * 0.6, hy + hr * 0.05), V(hx + hr * 0.1, hy - hr * 0.05), V(hx + hr * 0.75, hy + hr * 0.2), V(hx + hr * 0.3, hy + hr * 0.6), V(hx - hr * 0.5, hy + hr * 0.45)]);
      break;
    case "face":
      lighten([V(hx - hr * 1.0, hy - hr * 0.2), V(hx + hr * 0.6, hy - hr * 0.5), V(hx + hr * 1.0, hy + hr * 0.3), V(hx + hr * 0.2, hy + hr * 0.9), V(hx - hr * 0.9, hy + hr * 0.6)]);
      break;
    case "eyestripe":
      fill([V(hx - hr * 1.0, hy - hr * 0.12), V(hx + hr * 1.0, hy - hr * 0.05), V(hx + hr * 1.05, hy + hr * 0.12), V(hx - hr * 0.95, hy + hr * 0.08)]);
      break;
    case "collar":
      fill([V(hx + hr * 0.7, hy - hr * 0.1), V(hx + hr * 1.15, hy + hr * 0.4), V(hx + hr * 0.5, hy + hr * 1.0), V(hx - hr * 0.6, hy + hr * 1.05), V(hx - hr * 0.5, hy + hr * 0.85), V(hx + hr * 0.4, hy + hr * 0.75), V(hx + hr * 0.85, hy + hr * 0.35)]);
      break;
    case "cheekRed":
      fill([V(hx - hr * 0.7, hy + hr * 0.15), V(hx + hr * 0.5, hy - hr * 0.1), V(hx + hr * 1.1, hy + hr * 0.5), V(hx + hr * 0.4, hy + hr * 1.3), V(hx - hr * 0.6, hy + hr * 1.1)], 0.85);
      break;
    case "chin":
      fill([V(hx - hr * 1.05, hy + hr * 0.05), V(hx - hr * 0.55, hy + hr * 0.25), V(hx - hr * 0.6, hy + hr * 0.6), V(hx - hr * 1.05, hy + hr * 0.45)]);
      break;
    case "vent":
      lighten([V(0.1, 0.18), V(0.38, 0.08), V(0.44, 0.0), V(0.3, 0.2), V(0.1, 0.3)]);
      break;
    case "breast":
      fill([V(hx - hr * 1.02, hy - hr * 0.3), V(hx - hr * 0.1, hy - hr * 0.5), V(hx + hr * 0.25, hy + hr * 0.4), V(-0.2, 0.1), V(-0.34, 0.18), V(-0.48, 0.02), V(-0.54, -0.12)], 0.9);
      break;
    case "gloss":
      // Svag glans längs ryggen på en svart fågel.
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = rgba(col(p.color), 0.28);
      pathOf(ctx, spline(TP([V(-0.16, -0.3), V(0.12, -0.27), V(0.34, -0.17), V(0.3, -0.13), V(0.08, -0.21), V(-0.14, -0.25)]), 6, true));
      ctx.fill();
      ctx.restore();
      break;
    case "nape":
      fill([V(hx + hr * 0.4, hy - hr * 0.85), V(-0.12, -0.34), V(0.02, -0.3), V(-0.04, -0.2), V(hx + hr * 0.9, hy + hr * 0.2), V(hx + hr * 0.6, hy - hr * 0.3)]);
      break;
    case "rump":
      fill([V(0.3, -0.16), V(0.44, -0.06), V(0.42, 0.02), V(0.32, -0.04)], 0.85);
      break;
    case "border":
      fill([V(hx + hr * 0.25, hy - hr * 0.55), V(hx + hr * 0.75, hy + hr * 0.35), V(-0.12, 0.14), V(-0.16, 0.18), V(hx + hr * 0.55, hy + hr * 0.45), V(hx + hr * 0.1, hy - hr * 0.4)], 0.6);
      break;
  }
}

