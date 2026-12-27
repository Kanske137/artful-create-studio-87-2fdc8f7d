import { describe, expect, it } from "vitest";
import { applyLabelVisibility } from "./map-labels";

const fakeMap = (loaded = true) => {
  const seen: Record<string, unknown> = {};
  return {
    seen,
    // Kartan ritas fortfarande: stilen är läst men allt är inte på plats än.
    isStyleLoaded: () => false,
    getStyle: () => {
      if (!loaded) throw new Error("Style is not done loading");
      return { layers: [{ id: "vatten", type: "fill" }, { id: "stadsdel", type: "symbol" }, { id: "label-vag", type: "line" }, { id: "arthena-route-finish", type: "symbol" }] };
    },
    setLayoutProperty: (id: string, key: string, v: unknown) => {
      seen[id] = `${key}=${v}`;
    },
  };
};

describe("områdesnamn på kartan", () => {
  it("döljs direkt när stilen är läst, utan att vänta på att kartan ritats klart", () => {
    const m = fakeMap();
    applyLabelVisibility(m as never, false);
    expect(m.seen).toEqual({ stadsdel: "visibility=none", "label-vag": "visibility=none" });
  });

  it("visas när kunden slår på dem", () => {
    const m = fakeMap();
    applyLabelVisibility(m as never, true);
    expect(m.seen).toEqual({ stadsdel: "visibility=visible", "label-vag": "visibility=visible" });
  });

  it("tål att stilen laddas just då", () => {
    const m = fakeMap(false);
    expect(() => applyLabelVisibility(m as never, false)).not.toThrow();
    expect(m.seen).toEqual({});
  });
});
