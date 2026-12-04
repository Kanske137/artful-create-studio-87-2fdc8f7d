import { describe, expect, it } from "vitest";
import { pickRequestedFrame } from "./frame-request";
import type { SizeDef } from "./product-config";

const sizes: SizeDef[] = [
  { size: "13x18", variants: [{ name: "Ingen" }, { name: "Vit" }, { name: "Svart" }, { name: "Ek" }, { name: "Valnöt" }] },
  { size: "30x40", variants: [{ name: "Ingen" }, { name: "Svart" }, { name: "Hängare Ek" }] },
] as unknown as SizeDef[];

const base = { productType: "posters", size: "30x40", currentVariant: "Ingen", sizes };

describe("ram från varukorgen", () => {
  it("väljer ramen för en poster utan ram", () => {
    expect(pickRequestedFrame({ ...base, frame: "Svart" })).toBe("Svart");
  });
  it("bara ramar som storleken har", () => {
    expect(pickRequestedFrame({ ...base, frame: "Ek" })).toBeNull();
    expect(pickRequestedFrame({ ...base, size: "13x18", frame: "Ek" })).toBe("Ek");
  });
  it("aldrig hängare, okända värden eller tomt", () => {
    expect(pickRequestedFrame({ ...base, frame: "Hängare Ek" })).toBeNull();
    expect(pickRequestedFrame({ ...base, frame: "<script>" })).toBeNull();
    expect(pickRequestedFrame({ ...base, frame: null })).toBeNull();
  });
  it("rör inte canvas eller en design som redan har ram eller hängare", () => {
    expect(pickRequestedFrame({ ...base, productType: "canvas", frame: "Svart" })).toBeNull();
    expect(pickRequestedFrame({ ...base, currentVariant: "Vit", frame: "Svart" })).toBeNull();
    expect(pickRequestedFrame({ ...base, currentVariant: "Hängare Ek", frame: "Svart" })).toBeNull();
  });
});
