// Regression 14 dec 2026: a customer text longer than the template's default
// text lost its bold/italic/font after the default's length, in the preview and
// in the print file ("VÅR SOMMA" bold + "R I SKÅNE" regular on personlig
// fototavla, "Berlin Ma" bold + "rathon" regular on the German race poster).
import { describe, expect, it } from "vitest";
import { buildEffectiveTextWithSpans } from "./text-typography";
import { remapSpans } from "./template-i18n";
import type { TextSpan } from "./template-schema";

const layer = (text: string, spans: TextSpan[]) => ({ text, spans });

describe("buildEffectiveTextWithSpans, customer text in a non-linked layer", () => {
  it("lets a span over the whole default text cover a longer customer text", () => {
    const d = layer("STOCKHOLM", [{ start: 0, end: 9, bold: true, font: "Montserrat", fontSizePt: 40 }]);
    const out = buildEffectiveTextWithSpans(d, null, "VÅR SOMMAR I SKÅNE");
    expect(out.text).toBe("VÅR SOMMAR I SKÅNE");
    expect(out.spans).toEqual([{ start: 0, end: 18, bold: true, font: "Montserrat", fontSizePt: 40 }]);
  });

  it("keeps the old result for spans that already reached past the text", () => {
    const d = layer("Ditt namn", [{ start: 0, end: 200, bold: true }]);
    expect(buildEffectiveTextWithSpans(d, null, "Linnea Berglund").spans).toEqual([{ start: 0, end: 15, bold: true }]);
  });

  it("covers a shorter customer text too", () => {
    const d = layer("Våra minnen", [{ start: 0, end: 11, italic: true }]);
    expect(buildEffectiveTextWithSpans(d, null, "Ibiza").spans).toEqual([{ start: 0, end: 5, italic: true }]);
  });

  it("covers a customer text on several lines", () => {
    const d = layer("STOCKHOLM", [{ start: 0, end: 9, bold: true }]);
    expect(buildEffectiveTextWithSpans(d, null, "VÅR SOMMAR\nI SKÅNE").spans).toEqual([{ start: 0, end: 18, bold: true }]);
  });

  it("covers the race name in a translated template", () => {
    // Translation ends the whole-text span at the translated default's length.
    const spans = remapSpans([{ start: 0, end: 200, bold: true }], "Ditt lopp", "Votre course");
    expect(spans).toEqual([{ start: 0, end: 12, bold: true }]);
    const out = buildEffectiveTextWithSpans(layer("Votre course", spans!), null, "Stockholm Marathon");
    expect(out.spans).toEqual([{ start: 0, end: 18, bold: true }]);
  });

  it("leaves a span over part of the default text where it was", () => {
    const d = layer("Volvo Amazon 1964", [{ start: 0, end: 12, italic: true }]);
    expect(buildEffectiveTextWithSpans(d, null, "Saab 96 V4 från 1972").spans).toEqual([{ start: 0, end: 12, italic: true }]);
  });

  it("gives no spans for an empty customer text", () => {
    const d = layer("STOCKHOLM", [{ start: 0, end: 9, bold: true }]);
    expect(buildEffectiveTextWithSpans(d, null, "").spans).toBeUndefined();
  });
});
