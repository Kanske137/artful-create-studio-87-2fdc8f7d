import { describe, expect, it } from "vitest";
import { orientationForChildCount } from "./orientation";

const both = ["portrait", "landscape"];

describe("orientering när antalet barn ändras", () => {
  it("tre barn gör liggande till förval", () => {
    expect(orientationForChildCount({ prevCount: 2, nextCount: 3, orientation: "portrait", allowed: both, autoLandscape: false }))
      .toEqual({ orientation: "landscape", autoLandscape: true });
  });
  it("tillbaka till färre barn återgår till stående om vi bytte själva", () => {
    expect(orientationForChildCount({ prevCount: 3, nextCount: 2, orientation: "landscape", allowed: both, autoLandscape: true }))
      .toEqual({ orientation: "portrait", autoLandscape: false });
  });
  it("kundens eget byte till stående vid tre barn lämnas orört", () => {
    expect(orientationForChildCount({ prevCount: 3, nextCount: 1, orientation: "portrait", allowed: both, autoLandscape: true }))
      .toEqual({ orientation: "portrait", autoLandscape: false });
  });
  it("kunden som redan valt liggande påverkas inte", () => {
    expect(orientationForChildCount({ prevCount: 1, nextCount: 3, orientation: "landscape", allowed: both, autoLandscape: false }))
      .toEqual({ orientation: "landscape", autoLandscape: false });
    expect(orientationForChildCount({ prevCount: 3, nextCount: 2, orientation: "landscape", allowed: both, autoLandscape: false }))
      .toEqual({ orientation: "landscape", autoLandscape: false });
  });
  it("mallar utan liggande format behåller stående", () => {
    expect(orientationForChildCount({ prevCount: 1, nextCount: 3, orientation: "portrait", allowed: ["portrait"], autoLandscape: false }))
      .toEqual({ orientation: "portrait", autoLandscape: false });
  });
  it("ett och två barn ändrar inget", () => {
    expect(orientationForChildCount({ prevCount: 1, nextCount: 2, orientation: "portrait", allowed: both, autoLandscape: false }))
      .toEqual({ orientation: "portrait", autoLandscape: false });
  });
});
