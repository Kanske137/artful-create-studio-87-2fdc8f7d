import { describe, expect, it } from "vitest";
import { HOUSE_EXAMPLE, swapExamples } from "./example-swaps";
import { markExampleTexts } from "./example-texts";
import { localizeTemplate } from "./template-i18n";
import { TEMPLATE_STRINGS } from "@/i18n/template-strings";
import type { Template, TemplateLayer } from "./template-schema";

const SB = "https://x.supabase.co/storage/v1/object/public/ai-references";
const text = (id: string, value: string, spans?: object[]) => ({ id, name: id, type: "text", locks: {}, defaults: { text: value, font: "Cinzel", spans } });
const mall = (layers: object[]): Template =>
  ({ defaultLayout: { portrait: { layers }, landscape: { layers } }, extraLayouts: [{ id: "a", name: "A", defaultLayout: { portrait: { layers }, landscape: { layers: [] } } }], productOptions: {} }) as unknown as Template;
const lager = (t: Template) => t.extraLayouts[0].defaultLayout.portrait.layers as TemplateLayer[];

describe("exempel som inte passade", () => {
  it("visar ett hus i husposterns alla stilar", () => {
    const [l] = lager(swapExamples(mall([{ id: "hus", type: "aiPhoto", defaults: { demoResultUrl: `${SB}/demo-rb-hus.png` } }])));
    expect(l.type === "aiPhoto" && l.defaults.demoResultUrl).toBe(HOUSE_EXAMPLE);
  });

  it("visar ett par på jubileumspostern", () => {
    const [l] = lager(swapExamples(mall([{ id: "foto", type: "photo", defaults: { placeholderUrl: `${SB}/demo-jubileum.jpg` } }])));
    expect(l.type === "photo" && l.defaults.placeholderUrl).toBe(`${SB}/demo-personlig.jpg`);
  });

  it("rör inte andra bilder och texter", () => {
    const t = mall([{ id: "foto", type: "photo", defaults: { placeholderUrl: `${SB}/demo-familj.jpg` } }, text("title", "SKUGGAN")]);
    expect(swapExamples(t)).toBe(t);
  });

  it("byter namnet på renässansporträttet, med stilen kvar och fortfarande märkt som exempel", () => {
    const t = markExampleTexts(swapExamples(mall([text("name", "LORENZO"), text("title", "Il Nobile", [{ start: 0, end: 9, italic: true }])])));
    const [name, title] = lager(t);
    expect(name.type === "text" && [name.defaults.text, name.defaults.exampleText]).toEqual(["ANDREA", true]);
    expect(title.type === "text" && [title.defaults.text, title.defaults.spans]).toEqual(["Nobilis", [{ start: 0, end: 7, italic: true }]]);
  });

  it("har filmtiteln på en rad på alla språk", () => {
    const t = swapExamples(mall([text("title", "PROTOKOLL MIDNATT")]));
    for (const lang of ["sv", "en", "da", "fi", "de", "fr"]) {
      const [l] = lager(localizeTemplate(t, lang, TEMPLATE_STRINGS));
      expect(l.type === "text" ? l.defaults.text.length : 99, lang).toBeLessThanOrEqual(14);
    }
  });
});
