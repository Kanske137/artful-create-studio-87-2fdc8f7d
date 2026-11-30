import { describe, expect, it } from "vitest";
import {
  PLAN,
  chunk,
  isPosterOrHanger,
  parseVariantTitle,
  targetPrice,
} from "../../supabase/functions/_shared/price-plan";

describe("prisplanen (19 nov, Finland 30 nov)", () => {
  it("läser varianttitlar", () => {
    expect(parseVariantTitle("Poster / 30x40 / Hängare Ek")).toEqual({
      type: "Poster",
      size: "30x40",
      variant: "Hängare Ek",
    });
    expect(parseVariantTitle("Default Title")).toBeNull();
  });

  it("sätter förslag B på ramar i Sverige", () => {
    expect(targetPrice("SE", "Poster / 30x40 / Vit")).toBe(649);
    expect(targetPrice("SE", "Poster / 50x70 / Valnöt")).toBe(1099);
    expect(targetPrice("SE", "Poster / 70x100 / Svart")).toBe(1599);
  });

  it("rör inte posters, hängare, metall eller akryl i Sverige", () => {
    expect(targetPrice("SE", "Poster / 30x40 / Ingen")).toBeNull();
    expect(targetPrice("SE", "Poster / 30x40 / Hängare Vit")).toBeNull();
    expect(targetPrice("SE", "Metallposter / 30x40 / Standard")).toBeNull();
    expect(targetPrice("SE", "Plexiglas / 70x100 / Standard")).toBeNull();
  });

  it("sätter nya canvaspriser i alla marknader", () => {
    expect(targetPrice("SE", "Canvas / 30x40 / 2cm")).toBe(379);
    expect(targetPrice("DK", "Canvas / 50x70 / 2cm")).toBe(529);
    expect(targetPrice("FI", "Canvas / 70x100 / 4cm")).toBe(194.95);
  });

  it("rör inte posters och hängare i Danmark", () => {
    expect(targetPrice("DK", "Poster / 50x70 / Ingen")).toBeNull();
    expect(targetPrice("DK", "Poster / 50x70 / Hängare Ek")).toBeNull();
  });

  it("Finland 30 november: alla varianter får pris, jämförpris rensas", () => {
    expect(targetPrice("FI", "Poster / 21x30 / Ingen")).toBe(28.95);
    expect(targetPrice("FI", "Poster / 13x18 / Vit")).toBe(64.95);
    expect(targetPrice("FI", "Poster / 70x100 / Valnöt")).toBe(229.95);
    expect(targetPrice("FI", "Poster / 30x40 / Hängare Svart")).toBe(84.95);
    expect(targetPrice("FI", "Poster / 30x40 / Hängare Ek")).toBe(89.95);
    expect(targetPrice("FI", "Metallposter / 40x50 / Standard")).toBe(99.95);
    expect(targetPrice("FI", "Plexiglas / 70x100 / Standard")).toBe(249.95);
    expect(PLAN.FI.clearCompareAt).toBe(true);
    expect(PLAN.DK.clearCompareAt).toBeUndefined();
  });

  it("Finlands priser slutar på ,95 och stiger med storleken", () => {
    const fi = PLAN.FI;
    const all = [
      ...Object.values(fi.frame).flatMap((r) => Object.values(r)),
      ...Object.values(fi.canvas).flatMap((r) => Object.values(r)),
      ...Object.values(fi.metal).flatMap((r) => Object.values(r)),
      ...Object.values(fi.acrylic).flatMap((r) => Object.values(r)),
      ...Object.values(fi.poster ?? {}),
      ...Object.values(fi.hanger ?? {}).flatMap((r) => Object.values(r)),
    ];
    for (const p of all) expect(Math.round((p % 1) * 100), String(p)).toBe(95);
    const posters = Object.values(fi.poster ?? {});
    for (let i = 1; i < posters.length; i++) expect(posters[i]).toBeGreaterThan(posters[i - 1]);
  });

  it("ek och valnöt kostar aldrig mindre än vit och svart", () => {
    for (const market of ["SE", "DK", "FI"] as const) {
      for (const [size, row] of Object.entries(PLAN[market].frame)) {
        expect(row.Ek, `${market} ${size}`).toBeGreaterThanOrEqual(row.Vit);
      }
    }
  });

  it("4 cm canvas kostar mer än 2 cm", () => {
    for (const market of ["SE", "DK", "FI"] as const) {
      for (const [size, row] of Object.entries(PLAN[market].canvas)) {
        expect(row["4cm"], `${market} ${size}`).toBeGreaterThan(row["2cm"]);
      }
    }
  });

  it("rabatterna gäller bara poster utan ram och poster med hängare", () => {
    expect(isPosterOrHanger("Poster / 13x18 / Ingen")).toBe(true);
    expect(isPosterOrHanger("Poster / 70x100 / Hängare Valnöt")).toBe(true);
    expect(isPosterOrHanger("Poster / 30x40 / Vit")).toBe(false);
    expect(isPosterOrHanger("Canvas / 30x40 / 2cm")).toBe(false);
    expect(isPosterOrHanger("Plexiglas / 30x40 / Standard")).toBe(false);
  });

  it("delar listor i bitar", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});
