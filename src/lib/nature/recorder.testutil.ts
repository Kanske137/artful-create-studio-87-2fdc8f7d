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

/** Atrappduk: ritar inget, men räknar ut var varje text hamnar. */
export function recorder() {
  const hits: Hit[] = [];
  let m: M = [1, 0, 0, 1, 0, 0];
  const stack: Array<{ m: M; font: string; align: string; baseline: string }> = [];
  const state = { font: "10px sans-serif", textAlign: "start", textBaseline: "alphabetic" };
  const px = () => Number(/(\d+(?:\.\d+)?)px/.exec(state.font)?.[1] ?? 10);
  const width = (t: string) => [...t].length * px() * 0.56;
  const noop = () => undefined;
  const grad = { addColorStop: noop };
  const target: Record<string, unknown> = {
    save: () => stack.push({ m, font: state.font, align: state.textAlign, baseline: state.textBaseline }),
    restore: () => {
      const s = stack.pop();
      if (s) {
        m = s.m;
        state.font = s.font;
        state.textAlign = s.align;
        state.textBaseline = s.baseline;
      }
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
  return { ctx, hits };
}

