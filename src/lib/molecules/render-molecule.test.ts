import { describe, expect, it } from "vitest";
import { MOLECULES } from "./data";
import { drawMolecule, drawMoleculeLayer, type Box, type MolStyle } from "./render-molecule";
import { MOLECULE_STYLES } from "./seed-template";

/** Låtsas-canvas som mäter text som 0,62 × teckenstorlek per tecken och
 *  samlar ihop allt som ritas: streck, kulor och text. */
function recorder() {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const hit = (x0: number, x1: number, y0: number, y1: number) => {
    minX = Math.min(minX, x0);
    maxX = Math.max(maxX, x1);
    minY = Math.min(minY, y0);
    maxY = Math.max(maxY, y1);
  };
  const size = (font: string) => Number(/([\d.]+)px/.exec(font)?.[1] ?? 10);
  const ctx = {
    font: "10px sans-serif",
    textAlign: "left" as CanvasTextAlign,
    textBaseline: "alphabetic" as CanvasTextBaseline,
    fillStyle: "#000",
    strokeStyle: "#000",
    lineWidth: 1,
    lineCap: "butt",
    lineJoin: "miter",
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    moveTo(x: number, y: number) {
      hit(x - this.lineWidth / 2, x + this.lineWidth / 2, y - this.lineWidth / 2, y + this.lineWidth / 2);
    },
    lineTo(x: number, y: number) {
      hit(x - this.lineWidth / 2, x + this.lineWidth / 2, y - this.lineWidth / 2, y + this.lineWidth / 2);
    },
    bezierCurveTo() {},
    stroke() {},
    fill() {},
    arc(x: number, y: number, r: number) {
      hit(x - r, x + r, y - r, y + r);
    },
    measureText(text: string) {
      return { width: [...text].length * 0.62 * size(this.font) } as TextMetrics;
    },
    fillText(text: string, x: number, y: number) {
      const w = [...text].length * 0.62 * size(this.font);
      const left = this.textAlign === "center" ? x - w / 2 : x;
      const half = size(this.font) * 0.45;
      hit(left, left + w, y - half, y + half);
    },
  };
  // Övriga canvasanrop (gradienter, ellipser …) gör inget här.
  const proxy = new Proxy(ctx, {
    get(target, key) {
      if (key in target) return (target as Record<string | symbol, unknown>)[key];
      return () => ({ addColorStop() {} });
    },
  });
  return { ctx: proxy as unknown as CanvasRenderingContext2D, extent: () => ({ minX, maxX, minY, maxY }) };
}

const style = (mode: MolStyle["mode"]): MolStyle => ({ mode, line: "#000", label: "#000", labelFont: "Montserrat" });
const BOXES: Box[] = [
  { x: 100, y: 50, w: 400, h: 300 },
  { x: 0, y: 0, w: 300, h: 520 },
  { x: 20, y: 20, w: 640, h: 180 },
  { x: 10, y: 10, w: 160, h: 160 },
];

describe("drawMolecule", () => {
  for (const mode of ["skeletal", "ballstick"] as const) {
    it(`håller alla ${MOLECULES.length} molekyler med etiketter inom rutan (${mode})`, () => {
      for (const mol of MOLECULES) {
        for (const box of BOXES) {
          for (const rotate of [0, 90]) {
            const { ctx, extent } = recorder();
            drawMolecule(ctx, mol, box, { ...style(mode), rotate });
            const e = extent();
            const where = `${mol.id} ${mode} ${rotate}° ${box.w}x${box.h}`;
            expect(e.minX, where).toBeGreaterThanOrEqual(box.x - 0.5);
            expect(e.maxX, where).toBeLessThanOrEqual(box.x + box.w + 0.5);
            expect(e.minY, where).toBeGreaterThanOrEqual(box.y - 0.5);
            expect(e.maxY, where).toBeLessThanOrEqual(box.y + box.h + 0.5);
          }
        }
      }
    });
  }

  it("håller varje stils molekyllager inom lagret, även med andra molekyler", () => {
    for (const st of MOLECULE_STYLES) {
      const layer = st.layers.find((l) => l.type === "molecule");
      if (!layer || layer.type !== "molecule") continue;
      // Stående 3:4; akvarellens färgfläckar är dekor och räknas inte här.
      const rect = { x: 0, y: 0, w: 600 * (layer.wPct / 100), h: 800 * (layer.hPct / 100) };
      for (const mol of MOLECULES) {
        const { ctx, extent } = recorder();
        drawMoleculeLayer(ctx, rect, { ...layer.defaults, molecule: mol.id, molecule2: mol.id, wash: undefined });
        const e = extent();
        if (e.minX === Infinity) continue;
        const where = `${st.name} ${mol.id}`;
        expect(e.minX, where).toBeGreaterThanOrEqual(-0.5);
        expect(e.maxX, where).toBeLessThanOrEqual(rect.w + 0.5);
        expect(e.minY, where).toBeGreaterThanOrEqual(-0.5);
        expect(e.maxY, where).toBeLessThanOrEqual(rect.h + 0.5);
      }
    }
  });
});
