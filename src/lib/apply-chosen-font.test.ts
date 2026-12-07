import { describe, expect, it } from "vitest";
import { applyChosenFont, resolveSpans } from "./text-typography";

describe("applyChosenFont", () => {
  const spans = [{ start: 0, end: 9, font: "Montserrat", bold: true }];

  it("låter kundens typsnitt ersätta mallens span-typsnitt", () => {
    const segs = applyChosenFont(resolveSpans("STOCKHOLM", spans), "Playfair Display", "Montserrat");
    expect(segs.every((s) => s.font === undefined || s.font === "Playfair Display")).toBe(true);
    expect(segs[0].bold).toBe(true);
  });

  it("behåller mallens blandade typsnitt när kunden inte valt något eget", () => {
    const segs = applyChosenFont(resolveSpans("STOCKHOLM", spans), "Montserrat", "Montserrat");
    expect(segs[0].font).toBe("Montserrat");
    expect(applyChosenFont(resolveSpans("STOCKHOLM", spans), undefined, "Montserrat")[0].font).toBe("Montserrat");
  });
});
