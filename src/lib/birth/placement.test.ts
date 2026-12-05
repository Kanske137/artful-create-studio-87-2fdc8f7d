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
const hidden = (id: string) => id === BIRTH_LAYER_IDS.scale;

function placed(v: "under" | "over", h: "left" | "center" | "right") {
  const p = placeBirthLayout(block.layers, block.flow, { v, h });
  return applyFlowLayout(p.layers, p.flow, hidden);
}
const byId = (ls: TemplateLayer[], id: string) => ls.find((l) => l.id === id)!;

describe("textplacering", () => {
  it("under till vänster är startmallens egen layout", () => {
    const ls = placed("under", "left");
    expect(byId(ls, BIRTH_LAYER_IDS.figure)).toMatchObject({ yPct: 2, hPct: 82 });
    expect(byId(ls, BIRTH_LAYER_IDS.names).yPct).toBeCloseTo(85.4, 6);
  });

  it("över: barnen nedtill, namn överst och uppgifterna under namnet", () => {
    const ls = placed("over", "center");
    const fig = byId(ls, BIRTH_LAYER_IDS.figure);
    const names = byId(ls, BIRTH_LAYER_IDS.names);
    const details = byId(ls, BIRTH_LAYER_IDS.details);
    expect(fig.yPct).toBeCloseTo(16, 6);
    expect(fig.hPct).toBeCloseTo(82, 6);
    expect(names.yPct).toBeCloseTo(2, 6);
    expect(details.yPct).toBeGreaterThan(names.yPct);
    expect(details.yPct + details.hPct).toBeLessThan(fig.yPct);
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
    expect(fit("over", kid(51)).maxLengthCm).toBe(fit("under", kid(51)).maxLengthCm);
    expect(fit("over", kid(57)).tooLong).toEqual([]);
    expect(fit("over", kid(58)).tooLong).toEqual([0]);
    // Pompommössan har mer luft mellan texten och barnen än mot tavlans kant.
    expect(fit("under", kid(55, "mossa")).tooLong).toEqual([0]);
    expect(fit("over", kid(55, "mossa")).tooLong).toEqual([]);
    expect(fit("over", kid(57, "mossa")).tooLong).toEqual([0]);
  });
});
