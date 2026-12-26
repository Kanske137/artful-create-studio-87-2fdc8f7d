// Fåglarnas teckning: varje fågel ritas i färg, linjeteckning och vintage, åt
// båda hållen, och håller sig inom sin uppmätta ruta (bbox.ts), som layouterna
// räknar med.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { FIGURE_BOX } from "../bbox";
import { GARDEN_BIRDS } from "../garden-birds";
import { recorder } from "../recorder.testutil";
import { BIRDS, drawBird } from "./birds";
import { makeStyle } from "./flowers";
import { darkness, inside, quill } from "./plumage";

beforeAll(() => {
  // Ingen riktig duk i testmiljön: akvarellens korn hoppas över.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

describe.each(GARDEN_BIRDS.map((b) => b.id))("%s", (id) => {
  it("ritas inom sin ruta i alla färglägen", () => {
    const S = 200;
    const [x0, y0, x1, y1] = FIGURE_BOX[id]!.body;
    for (const mode of ["color", "line", "vintage"] as const) {
      for (const flip of [false, true]) {
        const { ctx, points } = recorder();
        drawBird(ctx, { id, x: 0, y: 0, size: S, st: makeStyle(mode, { scale: S / 190 }), seed: 11, flip });
        expect(points.length, mode).toBeGreaterThan(200);
        const [l, r] = flip ? [-x1, -x0] : [x0, x1];
        const outside = points.filter(([x, y]) => x < l * S - 3 || x > r * S + 3 || y < y0 * S - 3 || y > y1 * S + 3);
        expect(outside.slice(0, 5), `${mode} ${flip ? "spegelvänd" : ""}`).toEqual([]);
      }
    }
  });

  it("har en egen kontur med näbben längst fram och ögat i huvudet", () => {
    const b = BIRDS[id]!;
    expect(b.top[0]![0]).toBeLessThan(b.head.c[0] - b.head.r * 0.8);
    expect(b.top[0]![1]).toBeLessThan(b.bottom[0]![1]);
    const [u, v] = b.eye?.at ?? [-0.33, -0.14];
    expect(Math.hypot(u, v)).toBeLessThan(0.6);
    // Fötterna står på kvisten.
    for (const leg of [b.legs.near, b.legs.far]) expect(Math.abs(leg[1][1])).toBeLessThan(0.02);
  });
});

describe("verktygen", () => {
  it("mäter mörker och punkter i ytor", () => {
    expect(darkness("#000000")).toBeCloseTo(1);
    expect(darkness("#FFFFFF")).toBeCloseTo(0);
    const q = quill({ x: 0, y: 0 }, { x: 1, y: 0 }, 0.3);
    expect(inside({ x: 0.5, y: 0 }, q)).toBe(true);
    expect(inside({ x: 0.5, y: 0.4 }, q)).toBe(false);
  });
});
