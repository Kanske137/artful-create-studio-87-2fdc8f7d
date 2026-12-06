// Födelsetavlan: natthimmel – dekorativa stjärnor och en måne bakom barnen.
//
// Stjärnorna är ett mönster, inte himlen en viss natt. De slumpas med ett
// fast frö per format, så editorn, stilbilderna och tryckfilen visar samma
// himmel. Storlekarna räknas i centimeter: en stjärna blir lika stor på alla
// format, och större format får fler stjärnor i stället för större.
//
// Fältet räknas fram för hela framsidan utan hänsyn till text och barn, och
// sedan tas de stjärnor bort som hamnar för nära texten, barnen eller kanten.
// Då står stjärnorna kvar på samma plats när kunden flyttar texten eller byter
// pose, och bara de som skulle krocka försvinner.

export interface RectCm {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** En ellips i cm (används runt barnen, så att hörnen av deras ruta får stjärnor). */
export interface EllipseCm {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface Star {
  x: number;
  y: number;
  /** Radie i cm (prick) eller spetsarnas längd (gnistra). */
  r: number;
  kind: "dot" | "sparkle";
  alpha: number;
}

export interface Moon {
  x: number;
  y: number;
  r: number;
}

export interface Sky {
  stars: Star[];
  moon: Moon | null;
}

const DOTS_PER_CM2 = 0.03;
const SPARKLES_PER_CM2 = 0.0035;
/** Ingen stjärna närmare kanten än så här (ramens fals täcker 3,5 mm). */
const EDGE_CM = 1.4;
/** Luft runt texten. */
const TEXT_PAD_CM = 0.8;
/** Luft runt barnens ellips. */
const BABY_PAD_CM = 0.5;

/** Litet, snabbt och deterministiskt slumptal (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Field {
  stars: Star[];
  moon: Moon;
  moonAlt: Moon;
}

const fieldCache = new Map<string, Field>();

/** Hela stjärnfältet för ett format (utan hänsyn till text och barn). */
function field(frontWcm: number, frontHcm: number): Field {
  const key = `${frontWcm.toFixed(2)}x${frontHcm.toFixed(2)}`;
  const hit = fieldCache.get(key);
  if (hit) return hit;
  const W = frontWcm;
  const H = frontHcm;
  const rand = rng(Math.round(W * 100) * 7919 + Math.round(H * 100) * 104729 + 17);
  const stars: Star[] = [];
  const near = (x: number, y: number, r: number, sep: number) =>
    stars.some((s) => {
      const d = sep + s.r + r;
      return (s.x - x) ** 2 + (s.y - y) ** 2 < d * d;
    });
  // Varje försök drar alltid lika många tal, så att fältet inte beror på
  // vilka försök som underkänns.
  const throwStars = (kind: Star["kind"], count: number, rMin: number, rMax: number, sep: number, aMin: number, aMax: number) => {
    const tries = count * 12;
    let placed = 0;
    for (let i = 0; i < tries && placed < count; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const u = rand();
      const a = rand();
      const r = rMin + (rMax - rMin) * u * u;
      if (near(x, y, r, sep)) continue;
      stars.push({ x, y, r, kind, alpha: aMin + (aMax - aMin) * a });
      placed++;
    }
  };
  const area = W * H;
  throwStars("sparkle", Math.round(area * SPARKLES_PER_CM2), 0.26, 0.55, 3.2, 0.85, 1);
  throwStars("dot", Math.round(area * DOTS_PER_CM2), 0.045, 0.12, 1.15, 0.45, 0.95);
  // Månen: uppe till höger, annars uppe till vänster.
  const r = Math.max(0.9, Math.min(2.4, Math.min(W, H) * 0.032));
  const inset = EDGE_CM + 1.6 * r;
  const f: Field = { stars, moon: { x: W - inset, y: inset, r }, moonAlt: { x: inset, y: inset, r } };
  fieldCache.set(key, f);
  if (fieldCache.size > 16) fieldCache.delete(fieldCache.keys().next().value!);
  return f;
}

function hitsRect(x: number, y: number, r: number, rects: readonly RectCm[], pad: number): boolean {
  return rects.some((a) => x + r > a.x - pad && x - r < a.x + a.w + pad && y + r > a.y - pad && y - r < a.y + a.h + pad);
}

function hitsEllipse(x: number, y: number, r: number, ellipses: readonly EllipseCm[], pad: number): boolean {
  return ellipses.some((e) => {
    const rx = e.rx + pad + r;
    const ry = e.ry + pad + r;
    return ((x - e.cx) / rx) ** 2 + ((y - e.cy) / ry) ** 2 < 1;
  });
}

/** Himlen för en framsida: stjärnor och måne utanför texten, barnen och kanten. */
export function birthSky(frontWcm: number, frontHcm: number, text: readonly RectCm[], babies: readonly EllipseCm[]): Sky {
  const f = field(frontWcm, frontHcm);
  const inside = (x: number, y: number, r: number) =>
    x - r >= EDGE_CM && y - r >= EDGE_CM && x + r <= frontWcm - EDGE_CM && y + r <= frontHcm - EDGE_CM;
  const free = (x: number, y: number, r: number) =>
    inside(x, y, r) && !hitsRect(x, y, r, text, TEXT_PAD_CM) && !hitsEllipse(x, y, r, babies, BABY_PAD_CM);
  const moon = [f.moon, f.moonAlt].find((m) => free(m.x, m.y, m.r * 1.3)) ?? null;
  const stars = f.stars.filter((s) => {
    if (!free(s.x, s.y, s.r)) return false;
    if (moon && (s.x - moon.x) ** 2 + (s.y - moon.y) ** 2 < (moon.r * 1.7 + s.r) ** 2) return false;
    return true;
  });
  return { stars, moon };
}

/** Gnistrans kontur: fyra spetsar med inåtsvängda sidor, centrerad i 0,0. */
export function sparklePath(r: number): string {
  const c = 0.16 * r;
  const f = (n: number) => n.toFixed(4);
  return (
    `M0,${f(-r)} Q${f(c)},${f(-c)} ${f(r)},0 Q${f(c)},${f(c)} 0,${f(r)} ` +
    `Q${f(-c)},${f(c)} ${f(-r)},0 Q${f(-c)},${f(-c)} 0,${f(-r)} Z`
  );
}

/** Månskärans kontur som polygon (cm, centrerad i 0,0): månen minus en
 *  förskjuten cirkel, så att skäran öppnar sig uppåt till höger. */
export function crescentPoints(r: number, steps = 40): Array<[number, number]> {
  const TAU = Math.PI * 2;
  const wrap = (a: number) => ((a % TAU) + TAU) % TAU;
  const dx = 0.42 * r;
  const dy = -0.3 * r;
  const rb = 0.9 * r;
  const d = Math.hypot(dx, dy);
  // Cirklarnas skärningspunkter.
  const a = (r * r - rb * rb + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r * r - a * a));
  const ux = dx / d;
  const uy = dy / d;
  const i1: [number, number] = [a * ux - h * uy, a * uy + h * ux];
  const i2: [number, number] = [a * ux + h * uy, a * uy - h * ux];
  /** Båge från p till q runt `center`, åt det håll som går förbi riktningen `via`. */
  const arc = (center: [number, number], radius: number, p: [number, number], q: [number, number], via: number) => {
    const a1 = Math.atan2(p[1] - center[1], p[0] - center[0]);
    const a2 = Math.atan2(q[1] - center[1], q[0] - center[0]);
    const ccw = wrap(a2 - a1);
    const sweep = wrap(via - a1) < ccw ? ccw : ccw - TAU;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= steps; i++) {
      const t = a1 + (sweep * i) / steps;
      pts.push([center[0] + radius * Math.cos(t), center[1] + radius * Math.sin(t)]);
    }
    return pts;
  };
  // Ytterkanten på månen bort från den förskjutna cirkeln, sedan innerkanten
  // tillbaka längs den förskjutna cirkeln (den del som ligger inne i månen).
  const outer = arc([0, 0], r, i1, i2, Math.atan2(-dy, -dx));
  const inner = arc([dx, dy], rb, i2, i1, Math.atan2(-dy, -dx));
  return [...outer, ...inner.slice(1, -1)];
}

/** Ritar himlen i en 2D-canvas där `frontPx` är framsidans ruta i pixlar. */
export function drawBirthSky(
  ctx: CanvasRenderingContext2D,
  sky: Sky,
  color: string,
  frontWcm: number,
  frontHcm: number,
  frontPx: { x: number; y: number; w: number; h: number },
): void {
  const kx = frontPx.w / frontWcm;
  const ky = frontPx.h / frontHcm;
  ctx.save();
  ctx.fillStyle = color;
  for (const s of sky.stars) {
    ctx.globalAlpha = s.alpha;
    const x = frontPx.x + s.x * kx;
    const y = frontPx.y + s.y * ky;
    if (s.kind === "dot") {
      ctx.beginPath();
      ctx.arc(x, y, s.r * kx, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(kx, ky);
      ctx.fill(new Path2D(sparklePath(s.r)));
      ctx.restore();
    }
  }
  if (sky.moon) {
    ctx.globalAlpha = 1;
    const pts = crescentPoints(sky.moon.r);
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      const x = frontPx.x + (sky.moon!.x + px) * kx;
      const y = frontPx.y + (sky.moon!.y + py) * ky;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Samma himmel som SVG i mm (tester och tumnaglar). */
export function birthSkySvg(sky: Sky, color: string): string {
  const mm = (cm: number) => (cm * 10).toFixed(2);
  let out = `<g fill="${color}">`;
  for (const s of sky.stars) {
    out +=
      s.kind === "dot"
        ? `<circle cx="${mm(s.x)}" cy="${mm(s.y)}" r="${mm(s.r)}" fill-opacity="${s.alpha.toFixed(2)}"/>`
        : `<path transform="translate(${mm(s.x)} ${mm(s.y)}) scale(10)" d="${sparklePath(s.r)}" fill-opacity="${s.alpha.toFixed(2)}"/>`;
  }
  if (sky.moon) {
    const pts = crescentPoints(sky.moon.r)
      .map(([x, y]) => `${mm(sky.moon!.x + x)},${mm(sky.moon!.y + y)}`)
      .join(" ");
    out += `<polygon points="${pts}"/>`;
  }
  return `${out}</g>`;
}
