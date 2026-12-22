// Atrappduk för tester: ritar inget, men räknar ut var varje text hamnar.
// Mäter text med en enkel teckenbredd och följer translate/rotate/scale.
type M = [number, number, number, number, number, number];
const mul = (a: M, b: M): M => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
];

export interface Hit {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Atrappduk: ritar inget, men räknar ut var varje text hamnar. `points`
 *  samlar ändpunkterna för linjer och kurvor och kanterna på cirklar
 *  (inte fillRect, som ofta fyller en klippt yta). Punkter utanför en
 *  klippning (clip) räknas inte, eftersom de inte syns. */
export function recorder() {
  const hits: Hit[] = [];
  const points: Array<[number, number]> = [];
  let m: M = [1, 0, 0, 1, 0, 0];
  type Box = [number, number, number, number];
  let clipBox: Box | null = null;
  let pathPts: Array<[number, number]> = [];
  const tp = (x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const pt = (x: number, y: number) => {
    const q = tp(x, y);
    pathPts.push(q);
    if (clipBox && (q[0] < clipBox[0] - 0.01 || q[0] > clipBox[2] + 0.01 || q[1] < clipBox[1] - 0.01 || q[1] > clipBox[3] + 0.01)) return;
    points.push(q);
  };
  const stack: Array<{ m: M; font: string; align: string; baseline: string; clip: Box | null }> = [];
  const state = { font: "10px sans-serif", textAlign: "start", textBaseline: "alphabetic" };
  const px = () => Number(/(\d+(?:\.\d+)?)px/.exec(state.font)?.[1] ?? 10);
  const width = (t: string) => [...t].length * px() * 0.56;
  const noop = () => undefined;
  const grad = { addColorStop: noop };
  const target: Record<string, unknown> = {
    save: () => stack.push({ m, font: state.font, align: state.textAlign, baseline: state.textBaseline, clip: clipBox }),
    restore: () => {
      const s = stack.pop();
      if (s) {
        m = s.m;
        state.font = s.font;
        state.textAlign = s.align;
        state.textBaseline = s.baseline;
        clipBox = s.clip;
      }
    },
    beginPath: () => {
      pathPts = [];
    },
    rect: (x: number, y: number, w: number, h: number) => {
      for (const [u, v] of [
        [x, y],
        [x + w, y],
        [x, y + h],
        [x + w, y + h],
      ] as const)
        pathPts.push(tp(u, v));
    },
    clip: () => {
      if (!pathPts.length) return;
      const xs = pathPts.map((q) => q[0]);
      const ys = pathPts.map((q) => q[1]);
      const b: Box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      clipBox = clipBox ? [Math.max(clipBox[0], b[0]), Math.max(clipBox[1], b[1]), Math.min(clipBox[2], b[2]), Math.min(clipBox[3], b[3])] : b;
    },
    translate: (x: number, y: number) => (m = mul(m, [1, 0, 0, 1, x, y])),
    rotate: (a: number) => (m = mul(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0])),
    scale: (x: number, y: number) => (m = mul(m, [x, 0, 0, y, 0, 0])),
    measureText: (t: string) => ({ width: width(t) }),
    fillText: (t: string, x: number, y: number) => {
      const w = width(t);
      const a = state.textAlign;
      const lx = a === "center" ? x - w / 2 : a === "right" || a === "end" ? x - w : x;
      const p = px();
      const [top, bottom] = state.textBaseline === "middle" ? [y - p * 0.5, y + p * 0.5] : state.textBaseline === "top" ? [y, y + p * 1.15] : [y - p * 0.9, y + p * 0.25];
      const pts = [
        [lx, top],
        [lx + w, top],
        [lx, bottom],
        [lx + w, bottom],
      ].map(([u, v]) => [m[0] * u! + m[2] * v! + m[4], m[1] * u! + m[3] * v! + m[5]]);
      hits.push({
        text: t,
        x0: Math.min(...pts.map((q) => q[0]!)),
        x1: Math.max(...pts.map((q) => q[0]!)),
        y0: Math.min(...pts.map((q) => q[1]!)),
        y1: Math.max(...pts.map((q) => q[1]!)),
      });
    },
    moveTo: (x: number, y: number) => pt(x, y),
    lineTo: (x: number, y: number) => pt(x, y),
    quadraticCurveTo: (_cx: number, _cy: number, x: number, y: number) => pt(x, y),
    bezierCurveTo: (_a: number, _b: number, _c: number, _d: number, x: number, y: number) => pt(x, y),
    arc: (x: number, y: number, r: number) => {
      pt(x - r, y - r);
      pt(x + r, y + r);
    },
    ellipse: (x: number, y: number, rx: number, ry: number) => {
      const r = Math.max(rx, ry);
      pt(x - r, y - r);
      pt(x + r, y + r);
    },
    strokeRect: (x: number, y: number, w: number, h: number) => {
      pt(x, y);
      pt(x + w, y + h);
    },
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    createPattern: () => null,
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  };
  const ctx = new Proxy(target, {
    get: (t, k: string) => (k in t ? t[k] : k in state ? state[k as keyof typeof state] : noop),
    set: (t, k: string, v) => {
      if (k in state) state[k as keyof typeof state] = v;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, hits, points };
}

