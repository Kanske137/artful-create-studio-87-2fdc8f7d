// Hur långt en ritning når. Samma ritkod körs först mot en duk som bara räknar
// (inget ritas), och blir ritningen för stor flyttas eller krymps den så att
// den ryms. Annars klipps blommor med breda blad eller höga huvuden av rakt vid
// lagrets kant. Ritkoden är fröstyrd, så mätningen stämmer med det som ritas.
type Ctx = CanvasRenderingContext2D;
type M = [number, number, number, number, number, number];

export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** [vänster, topp, höger, botten] */
export type Reach = [number, number, number, number];

const mul = (a: M, b: M): M => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
];
const EMPTY: Reach = [Infinity, Infinity, -Infinity, -Infinity];
const isEmpty = (b: Reach) => b[0] > b[2] || b[1] > b[3];
const cut = (b: Reach, c: Reach | null): Reach => (c ? [Math.max(b[0], c[0]), Math.max(b[1], c[1]), Math.min(b[2], c[2]), Math.min(b[3], c[3])] : b);
const noop = () => undefined;

/** Ytan som `draw` målar på (fyllda och ritade former, med halva linjebredden),
 *  eller null om inget ritas. Det som ligger utanför en klippning räknas inte. */
export function reachOf(draw: (ctx: Ctx) => void): Reach | null {
  let total: Reach = [...EMPTY];
  let path: Reach = [...EMPTY];
  let m: M = [1, 0, 0, 1, 0, 0];
  let clip: Reach | null = null;
  const stack: Array<{ m: M; clip: Reach | null; lineWidth: number }> = [];
  const point = (x: number, y: number) => {
    const px = m[0] * x + m[2] * y + m[4];
    const py = m[1] * x + m[3] * y + m[5];
    if (px < path[0]) path[0] = px;
    if (py < path[1]) path[1] = py;
    if (px > path[2]) path[2] = px;
    if (py > path[3]) path[3] = py;
  };
  const paint = (b: Reach, pad: number) => {
    if (isEmpty(b)) return;
    const c = cut([b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad], clip);
    if (isEmpty(c)) return;
    total = [Math.min(total[0], c[0]), Math.min(total[1], c[1]), Math.max(total[2], c[2]), Math.max(total[3], c[3])];
  };
  const round = (x: number, y: number, r: number) => {
    point(x - r, y - r);
    point(x + r, y - r);
    point(x - r, y + r);
    point(x + r, y + r);
  };
  const gradient = { addColorStop: noop };
  const target: Record<string, unknown> = {
    lineWidth: 1,
    save: () => stack.push({ m, clip, lineWidth: target.lineWidth as number }),
    restore: () => {
      const s = stack.pop();
      if (!s) return;
      m = s.m;
      clip = s.clip;
      target.lineWidth = s.lineWidth;
    },
    beginPath: () => {
      path = [...EMPTY];
    },
    moveTo: point,
    lineTo: point,
    quadraticCurveTo: (cx: number, cy: number, x: number, y: number) => {
      point(cx, cy);
      point(x, y);
    },
    bezierCurveTo: (ax: number, ay: number, bx: number, by: number, x: number, y: number) => {
      point(ax, ay);
      point(bx, by);
      point(x, y);
    },
    arc: round,
    ellipse: (x: number, y: number, rx: number, ry: number) => round(x, y, Math.max(rx, ry)),
    rect: (x: number, y: number, w: number, h: number) => {
      point(x, y);
      point(x + w, y);
      point(x, y + h);
      point(x + w, y + h);
    },
    clip: () => {
      clip = cut(path, clip);
    },
    fill: () => paint(path, 0),
    stroke: () => paint(path, ((target.lineWidth as number) / 2) * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]))),
    fillRect: (x: number, y: number, w: number, h: number) => {
      const keep = path;
      path = [...EMPTY];
      (target.rect as (x: number, y: number, w: number, h: number) => void)(x, y, w, h);
      paint(path, 0);
      path = keep;
    },
    translate: (x: number, y: number) => {
      m = mul(m, [1, 0, 0, 1, x, y]);
    },
    rotate: (a: number) => {
      m = mul(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]);
    },
    scale: (x: number, y: number) => {
      m = mul(m, [x, 0, 0, y, 0, 0]);
    },
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createPattern: () => null,
    measureText: () => ({ width: 0 }),
  };
  const ctx = new Proxy(target, {
    get: (t, k: string) => (k in t ? t[k] : noop),
    set: (t, k: string, v) => {
      t[k] = v;
      return true;
    },
  }) as unknown as Ctx;
  draw(ctx);
  return isEmpty(total) ? null : total;
}

export interface Fit {
  scale: number;
  dx: number;
  dy: number;
}

/** Den minsta ändringen som får ritningen att rymmas i ytan: först flyttas den,
 *  och räcker inte det krymps den. Foten (underkanten) behåller sin höjd, så att
 *  blommor på rad står kvar på samma linje. null = ritningen ryms redan. */
export function fitWithin(reach: Reach, area: Area): Fit | null {
  const [x0, y0, x1, y1] = reach;
  const right = area.x + area.w;
  const bottom = area.y + area.h;
  const slack = 0.5;
  if (x0 >= area.x - slack && x1 <= right + slack && y0 >= area.y - slack && y1 <= bottom + slack) return null;
  const w = Math.max(1e-6, x1 - x0);
  const h = Math.max(1e-6, y1 - y0);
  const scale = Math.min(1, area.w / w, area.h / h);
  const left = Math.min(Math.max(x0 + ((1 - scale) * w) / 2, area.x), right - scale * w);
  const top = Math.min(Math.max(y1 - scale * h, area.y), bottom - scale * h);
  return { scale, dx: left - scale * x0, dy: top - scale * y0 };
}

/** Ritar `draw` så att allt hamnar i ytan. */
export function drawWithin(ctx: Ctx, area: Area, draw: (ctx: Ctx) => void): void {
  const reach = reachOf(draw);
  const fit = reach && fitWithin(reach, area);
  if (!fit) {
    draw(ctx);
    return;
  }
  ctx.save();
  ctx.translate(fit.dx, fit.dy);
  ctx.scale(fit.scale, fit.scale);
  draw(ctx);
  ctx.restore();
}
