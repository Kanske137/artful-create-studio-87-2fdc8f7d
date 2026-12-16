// Regel 14 dec 2026: text får aldrig hamna utanför tryckytan. Fallet som
// hittades: underrubriken på Foto till konst (Krämvit, liggande) ligger i en
// ruta 94–96 % ned på tavlan; en lång text bröts till två rader och den andra
// raden hamnade under tavlans kant.
import { describe, expect, it } from "vitest";
import {
  layoutTextLayer,
  safeRectFor,
  withinMargin,
  type FitPiece,
  type Rect,
  type TextLayoutInput,
} from "./text-fit";

/** Enkel mätning: varje tecken är 0,5 em brett. */
const measure = (text: string, cssFont: string) => {
  const px = Number(/([\d.]+)px/.exec(cssFont)?.[1] ?? 10);
  return [...text].length * px * 0.5;
};

const piece = (text: string, px: number): FitPiece => ({
  text,
  px,
  font: "Inter",
  bold: false,
  italic: false,
  color: "#000000",
  underline: false,
});
const lines = (text: string, px: number) => text.split("\n").map((t) => (t ? [piece(t, px)] : []));

// Tavla 1000 × 750 px (liggande 4:3), 2 px per mm ⇒ 10 px säker marginal.
const front: Rect = { x: 0, y: 0, w: 1000, h: 750 };
const safe = safeRectFor(front, 2);

function input(over: Partial<TextLayoutInput>): TextLayoutInput {
  return {
    lines: lines("Stockholm 2024", 20),
    designLines: lines("Stockholm 2024", 20),
    basePx: 20,
    letterSpacingEm: 0.4,
    lineHeight: 1.15,
    fitWidth: false,
    align: "center",
    valign: "middle",
    // Underrubriken: x 5 %, y 94 %, b 90 %, h 2 %.
    box: { x: 50, y: 705, w: 900, h: 15 },
    safe,
    decoration: null,
    measure,
    ...over,
  };
}

const inside = (r: Rect, outer: Rect) =>
  r.x >= outer.x - 0.01 &&
  r.y >= outer.y - 0.01 &&
  r.x + r.w <= outer.x + outer.w + 0.01 &&
  r.y + r.h <= outer.y + outer.h + 0.01;

describe("layoutTextLayer", () => {
  it("visar mallens egen text i full storlek även när rutan är lägre än en rad", () => {
    const out = layoutTextLayer(input({}));
    expect(out.scale).toBe(1);
    expect(out.lines).toHaveLength(1);
    expect(inside(out.block, safe)).toBe(true);
  });

  it("krymper en lång underrubrik så att den aldrig går utanför tavlan", () => {
    const long = "En söndag för länge sedan i trädgården hos mormor och morfar på landet";
    const out = layoutTextLayer(input({ lines: lines(long, 20) }));
    expect(out.scale).toBeLessThan(1);
    expect(inside(out.block, safe)).toBe(true);
    for (const l of out.lines) expect(inside({ x: l.x, y: l.y, w: l.width, h: l.height }, safe)).toBe(true);
    // Höjden får vara högst en rad av mallens text (inget utrymme att växa på).
    expect(out.block.h).toBeLessThanOrEqual(20 * 1.15 + 0.5);
  });

  it("bryter ett ord som är bredare än rutan och håller det inom rutan", () => {
    const out = layoutTextLayer(
      input({ lines: lines("Donaudampfschifffahrtsgesellschaftskapitän", 40), designLines: lines("Rubrik", 40), box: { x: 400, y: 300, w: 200, h: 120 } }),
    );
    expect(out.block.w).toBeLessThanOrEqual(200 + 0.01);
    expect(inside(out.block, { x: 400, y: 300, w: 200, h: 120 })).toBe(true);
  });

  it("låter kundens text bli lika hög som mallens text med flera rader", () => {
    const design = "Rad ett\nRad två\nRad tre";
    const out = layoutTextLayer(
      input({ lines: lines("Ett\nTvå\nTre", 20), designLines: lines(design, 20), box: { x: 50, y: 300, w: 900, h: 20 } }),
    );
    expect(out.scale).toBe(1);
    expect(out.lines).toHaveLength(3);
  });

  it("flyttar in text vars ruta ligger mot kanten", () => {
    const out = layoutTextLayer(input({ box: { x: 0, y: 740, w: 1000, h: 10 } }));
    expect(inside(out.block, safe)).toBe(true);
  });

  it("krymper en titel med krympning till bredd på en rad", () => {
    const out = layoutTextLayer(
      input({
        fitWidth: true,
        letterSpacingEm: 0,
        lines: lines("FAMILJEN KARLSSON-BERGSTRÖM", 60),
        designLines: lines("FAMILJEN", 60),
        box: { x: 100, y: 100, w: 400, h: 80 },
      }),
    );
    expect(out.lines).toHaveLength(1);
    expect(out.block.w).toBeLessThanOrEqual(400);
    expect(inside(out.block, { x: 100, y: 100 - 40, w: 400, h: 160 })).toBe(true);
  });

  it("håller sidlinjerna och texten inom rutan", () => {
    const out = layoutTextLayer(
      input({
        lines: lines("SOMMAREN VI ALDRIG GLÖMMER I SKÅNE", 20),
        designLines: lines("SOMMAREN 2024", 20),
        box: { x: 100, y: 400, w: 400, h: 30 },
        decoration: { kind: "side-rules", padPx: 6, thickPx: 2, ruleLenPx: null },
      }),
    );
    expect(out.rules).toHaveLength(2);
    for (const r of out.rules) {
      expect(r.x).toBeGreaterThanOrEqual(100 - 0.01);
      expect(r.x + r.w).toBeLessThanOrEqual(500 + 0.01);
    }
    expect(out.block.x).toBeGreaterThan(100);
    expect(out.block.x + out.block.w).toBeLessThan(500);
  });

  it("ritar ramen runt texten och inom den säkra ytan", () => {
    const out = layoutTextLayer(
      input({
        lines: lines("Vårt första hem på Storgatan", 30),
        designLines: lines("Hem", 30),
        box: { x: 300, y: 680, w: 400, h: 40 },
        decoration: { kind: "box", padPx: 5, thickPx: 2, ruleLenPx: null },
      }),
    );
    expect(out.frame).not.toBeNull();
    expect(inside(out.frame!, safe)).toBe(true);
  });

  // Fallet live 16 dec: med vit marginal (ritas överst) täcktes underrubrikens
  // nedre halva i Krämvit liggande, fast texten låg inom tavlans säkra yta.
  it("håller texten ovanför den vita marginalen", () => {
    // Marginal 5 % av kortsidan (750 px) ≈ 38 px; 2 px per mm ⇒ 3 px luft.
    const thick = Math.round(0.05 * 750);
    const marginSafe = withinMargin(safe, front, thick, 2);
    expect(marginSafe.y + marginSafe.h).toBeCloseTo(750 - thick - 3, 5);
    const out = layoutTextLayer(input({ lines: lines("En söndag för länge seda", 20), safe: marginSafe }));
    expect(inside(out.block, marginSafe)).toBe(true);
    expect(out.block.y + out.block.h).toBeLessThanOrEqual(750 - thick);
  });

  it("ändrar inget när marginalen saknas eller är noll", () => {
    expect(withinMargin(safe, front, 0, 2)).toEqual(safe);
  });
});
