// Djurens teckning: varje djur ritas i färg, linjeteckning och vintage, åt båda
// hållen, utan trasiga tal, och håller sig inom sin uppmätta ruta (bbox.ts).
import { beforeAll, describe, expect, it, vi } from "vitest";
import { FIGURE_BOX } from "../bbox";
import { lengthSpan } from "../figure";
import { recorder } from "../recorder.testutil";
import { SPECIES } from "../species";
import { makeStyle } from "./flowers";
import { drawFox, drawHare, drawMoose, drawOwl, drawRoeDeer, drawSquirrel } from "./mammals";

beforeAll(() => {
  // Ingen riktig duk i testmiljön: akvarellens korn hoppas över.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

const DRAW = { rav: drawFox, radjur: drawRoeDeer, alg: drawMoose, falthare: drawHare, ekorre: drawSquirrel, kattuggla: drawOwl };

describe.each(Object.keys(DRAW) as Array<keyof typeof DRAW>)("%s", (id) => {
  it("ritas inom sin ruta i alla färglägen", () => {
    const S = 200;
    const [x0, y0, x1, y1] = FIGURE_BOX[id]!.body;
    for (const mode of ["color", "line", "vintage"] as const) {
      for (const flip of [false, true]) {
        const { ctx, points } = recorder();
        DRAW[id](ctx, { x: 0, y: 0, size: S, st: makeStyle(mode, { scale: S / 190 }), seed: 32, flip });
        expect(points.length, mode).toBeGreaterThan(200);
        expect(points.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)), mode).toBe(true);
        const [l, r] = flip ? [-x1, -x0] : [x0, x1];
        const outside = points.filter(([x, y]) => x < l * S - 4 || x > r * S + 4 || y < y0 * S - 4 || y > y1 * S + 4);
        expect(outside.slice(0, 5), `${mode} ${flip ? "spegelvänd" : ""}`).toEqual([]);
      }
    }
  });
});

describe("måttlinjen", () => {
  it("mäter räven från nos till bak, utan svansen", () => {
    const fox = SPECIES.find((s) => s.id === "rav")!;
    const { body } = FIGURE_BOX.rav!;
    const [a, b] = lengthSpan(fox, body);
    expect(a).toBeCloseTo(body[0] + 0.035, 1);
    expect(b).toBeLessThan(body[2] - 0.4);
    // Hela figuren med svans är figureCm: kroppen ska då hamna inom artens längd.
    const cm = ((b - a) / (body[2] - body[0])) * fox.figureCm;
    expect(cm).toBeGreaterThan(fox.length!.min);
    expect(cm).toBeLessThan(fox.length!.max);
  });

  it("ger rådjur och älg en mankhöjd inom artens mått", () => {
    for (const [id, withers] of [["radjur", 72.8 / 105], ["alg", 197.4 / 230]] as const) {
      const s = SPECIES.find((x) => x.id === id)!;
      const { body } = FIGURE_BOX[id]!;
      const cm = (withers / (body[2] - body[0])) * s.figureCm;
      const k = s.shoulder!.unit === "m" ? 100 : 1;
      expect(cm, id).toBeGreaterThan(s.shoulder!.min * k);
      expect(cm, id).toBeLessThan(s.shoulder!.max * k);
    }
  });
});
