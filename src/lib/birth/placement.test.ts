// Födelsetavlans textplacering: "över" speglar barnen och textblocket, så
// rutan för barnen blir lika stor och raderna kommer i rätt ordning;
// justeringen sätts på alla textrader.
import { describe, expect, it } from "vitest";
import type { Template, TemplateLayer } from "@/lib/template-schema";
import { applyFlowLayout } from "@/lib/flow-layout";
import { applyBirthSeed, BIRTH_LAYER_IDS } from "./seed-template";
import { placeBirthLayout } from "./placement";
import { birthLayoutForLayers } from "./layout";
import { DEFAULT_LOOK } from "./types";

const base: Template = {
  version: 1,
  publishedAt: null,
  productOptions: { poster: { enabled: true, allowedSizes: ["50x70"], allowedFrames: ["Ingen"] } },
  orientations: ["portrait"],
  defaultLayout: {
    portrait: { aspect: "3:4", background: { color: "#FFFFFF" }, layers: [] },
    landscape: { aspect: "4:3", background: { color: "#FFFFFF" }, layers: [] },
  },
  sizeOverrides: {},
  extraLayouts: [],
  contentVariants: [],
};
const block = applyBirthSeed(base).defaultLayout.portrait;
// Standardläget: egen rad och skalraden är dolda.
const hidden = (id: string) => id === BIRTH_LAYER_IDS.scale || id === BIRTH_LAYER_IDS.custom;

function placed(v: "under" | "over", h: "left" | "center" | "right") {
  const p = placeBirthLayout(block.layers, block.flow, { v, h });
  return applyFlowLayout(p.layers, p.flow, hidden).filter((l) => !hidden(l.id));
}
const byId = (ls: TemplateLayer[], id: string) => ls.find((l) => l.id === id)!;

describe("textplacering", () => {
  it("under: figurrutan överst och växer ner till namnet", () => {
    const ls = placed("under", "left");
    const fig = byId(ls, BIRTH_LAYER_IDS.figure);
    const names = byId(ls, BIRTH_LAYER_IDS.names);
    expect(fig.yPct).toBeCloseTo(2.5, 6);
    expect(names.yPct).toBeGreaterThan(fig.yPct + fig.hPct);
    const details = byId(ls, BIRTH_LAYER_IDS.details);
    expect(details.yPct + details.hPct).toBeCloseTo(96.5, 6);
  });

  it("över: namn överst, uppgifterna under namnet och barnen nedtill med samma marginaler", () => {
    const ls = placed("over", "center");
    const fig = byId(ls, BIRTH_LAYER_IDS.figure);
    const names = byId(ls, BIRTH_LAYER_IDS.names);
    const details = byId(ls, BIRTH_LAYER_IDS.details);
    expect(names.yPct).toBeCloseTo(2.5, 6);
    expect(details.yPct).toBeGreaterThan(names.yPct);
    expect(details.yPct + details.hPct).toBeLessThan(fig.yPct);
    expect(fig.yPct + fig.hPct).toBeCloseTo(96.5, 6);
  });

  it("justeringen gäller alla textrader", () => {
    for (const h of ["left", "center", "right"] as const) {
      for (const l of placed("under", h)) if (l.type === "text") expect(l.defaults.align, `${h} ${l.id}`).toBe(h);
    }
  });

  it("samma maxlängd med texten över, och mössan får inte gå upp i texten", () => {
    const kid = (lengthCm: number, detail: "ingen" | "mossa" = "ingen") => ({
      children: [{ look: { ...DEFAULT_LOOK, hair: "ingen" as const, detail }, lengthCm }],
    });
    const fit = (v: "under" | "over", input: ReturnType<typeof kid>) =>
      birthLayoutForLayers(placed(v, "left"), input, "50x70", "portrait", "#FFFFFF")!;
    expect(fit("under", kid(51)).maxLengthCm).toBe(57);
    expect(fit("over", kid(51)).maxLengthCm).toBeGreaterThanOrEqual(56.5);
    expect(fit("under", kid(57)).tooLong).toEqual([]);
    expect(fit("under", kid(58)).tooLong).toEqual([0]);
    // Mössan håller 8 mm till kanten under, och luft till texten när den står över.
    expect(fit("under", kid(54, "mossa")).tooLong).toEqual([]);
    expect(fit("under", kid(55, "mossa")).tooLong).toEqual([0]);
    expect(fit("over", kid(53, "mossa")).tooLong).toEqual([]);
    expect(fit("over", kid(54, "mossa")).tooLong).toEqual([0]);
  });
});
