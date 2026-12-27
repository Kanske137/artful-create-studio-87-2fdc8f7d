import { describe, expect, it } from "vitest";
import { fixLayouts } from "./layout-fixes";
import type { Template } from "./template-schema";

const lager = (rutor: Record<string, [number, number, number, number]>) => Object.entries(rutor).map(([id, [xPct, yPct, wPct, hPct]]) => ({ id, xPct, yPct, wPct, hPct }));
const mall = (rutor: Record<string, [number, number, number, number]>): Template =>
  ({ defaultLayout: { portrait: { layers: [] }, landscape: { layers: [] } }, extraLayouts: [{ id: "a", name: "A", defaultLayout: { portrait: { layers: lager(rutor) }, landscape: { layers: [] } } }] }) as unknown as Template;
const ruta = (t: Template, id: string) => {
  const l = t.extraLayouts[0].defaultLayout.portrait.layers.find((x) => x.id === id)!;
  return [l.xPct, l.yPct, l.wPct, l.hPct];
};

describe("raka layouter", () => {
  const trippel = { title: [5, 6, 90, 4], photo1: [8, 14, 84, 27], photo2: [6, 42, 88, 27], photo3: [6, 71, 88, 21] } as Record<string, [number, number, number, number]>;

  it("ger kollagets tre foton samma bredd, höjd och mellanrum", () => {
    const t = fixLayouts(mall(trippel));
    const [a, b, c] = ["photo1", "photo2", "photo3"].map((id) => ruta(t, id));
    expect([a[0], a[2], a[3]]).toEqual([b[0], b[2], b[3]]);
    expect([b[0], b[2], b[3]]).toEqual([c[0], c[2], c[3]]);
    expect(b[1] - (a[1] + a[3])).toBeCloseTo(c[1] - (b[1] + b[3]), 5);
  });

  it("flyttar linjen ut ur familjetavlans överrubrik", () => {
    const t = fixLayouts(mall({ eyebrow: [8, 8, 84, 3], line1: [6, 10, 88, 0.3], photo: [8, 14, 84, 64] }));
    expect(ruta(t, "line1")[1]).toBeGreaterThan(11);
    expect(ruta(t, "eyebrow")).toEqual([8, 8, 84, 3]);
  });

  it("ställer helbildernas centrerade texter mitt på tavlan", () => {
    const t = mall({ namn: [10, 80, 85, 7] });
    const l = t.extraLayouts[0].defaultLayout.portrait.layers[0];
    Object.assign(l, { type: "text", defaults: { align: "center" } });
    const [x, , w] = ruta(fixLayouts(t), "namn");
    expect(x + w / 2).toBe(50);
    Object.assign(l, { defaults: { align: "left" } });
    expect(fixLayouts(t)).toBe(t);
  });

  it("rör inte en layout som har ändrats i admin", () => {
    const egen = mall({ ...trippel, photo2: [6, 43, 88, 27] });
    expect(fixLayouts(egen)).toBe(egen);
  });

  it("ger text på ljusgrön botten en färg som går att läsa, men rör inte text på fotot", () => {
    const t = mall({ hus: [8, 14, 84, 66], pafoto: [10, 60, 80, 5], adress: [5, 82, 90, 5], linje: [35, 90, 30, 0.3] });
    const o = t.extraLayouts[0].defaultLayout.portrait;
    Object.assign(o, { background: { color: "#C8D4C0" } });
    const typ = { hus: "aiPhoto", linje: "line" } as Record<string, string>;
    for (const l of o.layers) Object.assign(l, { type: typ[l.id] ?? "text", defaults: { color: "#FFFFFF" } });
    const farg = (x: Template) => Object.fromEntries(x.extraLayouts[0].defaultLayout.portrait.layers.map((l) => [l.id, (l.defaults as { color?: string }).color]));
    expect(farg(fixLayouts(t))).toMatchObject({ adress: "#33443A", linje: "#33443A", pafoto: "#FFFFFF" });
    Object.assign(o, { background: { color: "#1F3A33" } });
    expect(fixLayouts(t)).toBe(t);
  });
});
