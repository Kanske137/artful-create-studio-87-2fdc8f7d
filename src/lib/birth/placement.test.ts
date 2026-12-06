// Födelsetavlans textplacering: "över" speglar barnen och textblocket, så
// rutan för barnen blir lika stor och raderna kommer i rätt ordning;
// justeringen sätts på alla textrader.
import { describe, expect, it } from "vitest";
import type { Template, TemplateLayer } from "@/lib/template-schema";
import { applyFlowLayout } from "@/lib/flow-layout";
import { applyBirthSeed, BIRTH_LAYER_IDS } from "./seed-template";
import { placeBirthLayout } from "./placement";
import { birthLayoutForFront, birthLayoutForLayers, composeBirthLayers, frontSizeCm } from "./layout";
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

describe("barn och text centreras som en grupp när formatet har plats över", () => {
  type Detail = "ingen" | "mossa";
  const kid = (lengthCm: number, detail: Detail = "ingen") => ({
    children: [{ look: { ...DEFAULT_LOOK, detail }, lengthCm }],
  });
  const onlyScaleHidden = (id: string) => id === BIRTH_LAYER_IDS.scale;
  const flowed = (v: "under" | "over", isHidden: (id: string) => boolean = hidden) => {
    const p = placeBirthLayout(block.layers, block.flow, { v, h: "right" });
    return applyFlowLayout(p.layers, p.flow, isHidden).filter((l) => !isHidden(l.id));
  };
  const compose = (ls: TemplateLayer[], input: ReturnType<typeof kid>, size: string) => {
    const { wCm, hCm } = frontSizeCm(size, "portrait");
    return { ls: composeBirthLayers(ls, input, wCm, hCm, "#FFFFFF"), wCm, hCm };
  };
  const texts = (ls: TemplateLayer[]) => ls.filter((l) => l.type === "text");

  it("56 cm på 70×100 med texten över: texten följer med ner och gruppen står i mitten", () => {
    const before = flowed("over", onlyScaleHidden);
    const { ls, wCm, hCm } = compose(before, kid(56), "70x100");
    const fig = byId(ls, BIRTH_LAYER_IDS.figure);
    const t = texts(ls);
    const textTop = Math.min(...t.map((l) => l.yPct));
    const textBottomCm = (Math.max(...t.map((l) => l.yPct + l.hPct)) / 100) * hCm;
    const layout = birthLayoutForFront(ls, kid(56), wCm, hCm, "#FFFFFF")!;
    expect(layout.tooLong).toEqual([]);
    // Lika stort avstånd mellan text och hjässa som när barnet fyller formatet…
    const p = layout.placements[0]!;
    const hat = (p.fig.headroom / 1000) * p.lengthCm;
    expect(Math.min(p.crownCm - textBottomCm - 1, p.crownCm - hat - textBottomCm - 0.3)).toBeCloseTo(0, 6);
    // …och den lediga höjden delas ovanför och under gruppen (45 / 55).
    const topFree = textTop - 2.5;
    const bottomFree = 96.5 - (fig.yPct + fig.hPct);
    expect(topFree).toBeGreaterThan(8);
    expect(topFree / (topFree + bottomFree)).toBeCloseTo(0.45, 6);
    // Bilden i meddelandet: tidigare stod texten 2,5 % från överkanten och barnet nedtill.
    expect(byId(before, BIRTH_LAYER_IDS.names).yPct).toBeCloseTo(2.5, 6);
  });

  it("51 cm på 50×70 med texten under: barnen flyttar ner och texten upp mot mitten", () => {
    const before = flowed("under");
    const { ls, wCm, hCm } = compose(before, kid(51), "50x70");
    const fig = byId(ls, BIRTH_LAYER_IDS.figure);
    const layout = birthLayoutForFront(ls, kid(51), wCm, hCm, "#FFFFFF")!;
    expect(layout.tooLong).toEqual([]);
    const p = layout.placements[0]!;
    const hat = (p.fig.headroom / 1000) * p.lengthCm;
    // Håret når precis figurrutans överkant.
    expect(p.crownCm - hat).toBeCloseTo((fig.yPct / 100) * hCm, 6);
    const topFree = fig.yPct - 2.5;
    const bottomFree = 96.5 - Math.max(...texts(ls).map((l) => l.yPct + l.hPct));
    expect(topFree).toBeGreaterThan(2);
    expect(topFree / (topFree + bottomFree)).toBeCloseTo(0.45, 6);
    // Avståndet mellan hälarna och namnet är detsamma som före.
    const gap = (ls2: TemplateLayer[]) => byId(ls2, BIRTH_LAYER_IDS.names).yPct - (byId(ls2, BIRTH_LAYER_IDS.figure).yPct + byId(ls2, BIRTH_LAYER_IDS.figure).hPct);
    expect(gap(ls)).toBeCloseTo(gap(before), 6);
  });

  it("fyller barnen formatet, eller ryms inte, flyttas ingenting", () => {
    const before = flowed("under");
    expect(compose(before, kid(60), "50x70").ls).toEqual(before);
    // Mössan sticker upp i marginalen: ingen plats över.
    expect(compose(before, kid(54, "mossa"), "50x70").ls).toEqual(before);
    // Nästan fullt: högst några millimeter.
    const nearly = byId(compose(before, kid(57), "50x70").ls, BIRTH_LAYER_IDS.figure);
    expect(nearly.yPct - 2.5).toBeLessThan(0.5);
  });

  it("dolda rader räknas inte och flyttas inte", () => {
    const p = placeBirthLayout(block.layers, block.flow, { v: "over", h: "right" });
    const all = applyFlowLayout(p.layers, p.flow, hidden);
    const { wCm, hCm } = frontSizeCm("70x100", "portrait");
    const ls = composeBirthLayers(all, kid(50), wCm, hCm, "#FFFFFF", hidden);
    for (const id of [BIRTH_LAYER_IDS.custom, BIRTH_LAYER_IDS.scale]) expect(byId(ls, id)).toEqual(byId(all, id));
    expect(byId(ls, BIRTH_LAYER_IDS.names).yPct).toBeGreaterThan(byId(all, BIRTH_LAYER_IDS.names).yPct + 5);
  });
});
