// Texterna i artlagret får aldrig hamna utanför lagrets ruta, och bilden ska
// alltid rymmas i sin ruta. Duken är en atrapp som mäter text med en enkel
// teckenbredd och följer translate/rotate/scale.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { speciesDefaultsSchema, type SpeciesDefaults, type TemplateLayer } from "@/lib/template-schema";
import { drawSpeciesLayer } from "./render-species";
import { placeFigure, type FigureMode, type FigureVariant } from "./figure";
import { SPECIES, SPECIES_LANGS } from "./species";
import { SPECIES_STYLES } from "./seed-template";

type M = [number, number, number, number, number, number];
const mul = (a: M, b: M): M => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
];

interface Hit {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Atrappduk: ritar inget, men räknar ut var varje text hamnar. */
function recorder() {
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

type SpeciesLayer = Extract<TemplateLayer, { type: "species" }>;
const seedLayers = SPECIES_STYLES.flatMap((s) => s.layers.filter((l): l is SpeciesLayer => l.type === "species").map((l) => ({ style: s.name, layer: l })));

// Framsidor: 30×40 cm som i förhandsvisningen (600 px) och i tryck (3543 px), samt 13×18 cm.
const FRONTS = [
  { w: 600, h: 800, mm: 300 },
  { w: 3543, h: 4724, mm: 300 },
  { w: 1535, h: 2126, mm: 130 },
];

beforeAll(() => {
  // Ingen riktig duk i testmiljön: akvarellens korn hoppas över.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

describe("artlagrets texter", () => {
  it("hamnar inom lagrets ruta för alla arter, språk, stilar och storlekar", () => {
    let checked = 0;
    for (const { style, layer } of seedLayers) {
      // Bilden, kortet och valvet har ingen text (utom linjal och måttstreck).
      const d0 = layer.defaults;
      if (d0.layout === "card" || d0.layout === "arch" || (d0.layout === "figure" && !d0.ruler && !d0.sizeBar)) continue;
      for (const f of FRONTS) {
        const rect = { x: (layer.xPct / 100) * f.w, y: (layer.yPct / 100) * f.h, w: (layer.wPct / 100) * f.w, h: (layer.hPct / 100) * f.h };
        const shortPx = Math.min(f.w, f.h);
        for (const s of SPECIES) {
          if (layer.defaults.groups && !layer.defaults.groups.includes(s.group)) continue;
          const d: SpeciesDefaults = { ...layer.defaults, species: s.id };
          for (const lang of SPECIES_LANGS) {
            const { ctx, hits } = recorder();
            drawSpeciesLayer(ctx, rect, d, { lang, shortPx, pxPerMm: shortPx / f.mm });
            for (const h of hits) {
              const where = `${style} ${layer.id} ${s.id} ${lang} ${f.w}px "${h.text}"`;
              const tol = 0.5;
              expect(h.x0, where).toBeGreaterThanOrEqual(rect.x - tol);
              expect(h.y0, where).toBeGreaterThanOrEqual(rect.y - tol);
              expect(h.x1, where).toBeLessThanOrEqual(rect.x + rect.w + tol);
              expect(h.y1, where).toBeLessThanOrEqual(rect.y + rect.h + tol);
              checked++;
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  }, 180000);

  it("ritar faktarutor med etiketter och värden", () => {
    const { ctx, hits } = recorder();
    const d = speciesDefaultsSchema.parse({ layout: "facts", species: "igelkott" });
    drawSpeciesLayer(ctx, { x: 0, y: 0, w: 600, h: 150 }, d, { lang: "sv", shortPx: 900 });
    const text = hits.map((h) => h.text).join("|");
    expect(text).toContain("Maskar, sniglar");
    expect(text).toContain("L");
  });

  it("ritar linjalen med skala när tavlans storlek är känd", () => {
    const { ctx, hits } = recorder();
    const d = speciesDefaultsSchema.parse({ layout: "figure", species: "talgoxe", scaleMode: "true", ruler: true });
    drawSpeciesLayer(ctx, { x: 48, y: 200, w: 504, h: 360 }, d, { lang: "sv", shortPx: 600, pxPerMm: 2 });
    expect(hits.map((h) => h.text).join("")).toContain("15 cm");
  });
});

describe("bildens placering", () => {
  const modes: Array<[FigureMode, FigureVariant]> = [["color", "main"], ["line", "alt"], ["pressed", "main"]];
  it("rymmer bilden i rutan, också i verklig storlek", () => {
    for (const s of SPECIES) {
      for (const [mode, variant] of modes) {
        if (mode === "pressed" && s.group !== "flower") continue;
        for (const box of [{ x: 10, y: 20, w: 400, h: 300 }, { x: 0, y: 0, w: 90, h: 500 }, { x: 5, y: 5, w: 1000, h: 120 }]) {
          for (const pxPerMm of [undefined, 2, 12]) {
            const p = placeFigure(s, box, mode, variant, { scaleMode: pxPerMm ? "true" : "fit", pxPerMm, valign: "bottom" });
            const where = `${s.id} ${mode} ${variant} ${box.w}x${box.h} ${pxPerMm}`;
            expect(p.rect.x, where).toBeGreaterThanOrEqual(box.x - 1e-6);
            expect(p.rect.y, where).toBeGreaterThanOrEqual(box.y - 1e-6);
            expect(p.rect.x + p.rect.w, where).toBeLessThanOrEqual(box.x + box.w + 1e-6);
            expect(p.rect.y + p.rect.h, where).toBeLessThanOrEqual(box.y + box.h + 1e-6);
          }
        }
      }
    }
  });

  it("väljer 1:1 när arten får plats och annars en mindre skala", () => {
    const talgoxe = SPECIES.find((s) => s.id === "talgoxe")!;
    const gadda = SPECIES.find((s) => s.id === "gadda")!;
    // 30×40 cm i 600 px: 2 px/mm, rutan 252 × 180 mm.
    const box = { x: 0, y: 0, w: 504, h: 360 };
    expect(placeFigure(talgoxe, box, "color", "main", { scaleMode: "true", pxPerMm: 2 }).scaleN).toBe(1);
    expect(placeFigure(gadda, box, "color", "main", { scaleMode: "true", pxPerMm: 2 }).scaleN).toBe(5);
  });
});
