// Exempelorterna: ingen mall utom platserna visar Örebro, på något språk.
import { describe, expect, it } from "vitest";
import { swapExamples } from "@/lib/example-swaps";
import { EXAMPLE_TOWNS, localizeTemplate } from "@/lib/template-i18n";
import { TEMPLATE_STRINGS } from "@/i18n/template-strings";
import { templateSchema, type Template } from "@/lib/template-schema";
import { ANATOMY_SEEDS } from "@/lib/anatomy/seed-anatomy";
import { PLACE_SEEDS } from "@/lib/places/seed-places";
import { applyBirdsSeed } from "@/lib/nature/seed-birds";
import { applyCatchSeed } from "@/lib/nature/seed-catch";
import { applyFlowersSeed } from "@/lib/nature/seed-flowers";
import { applyLandskapSeed } from "@/lib/nature/seed-landskap";
import { applySpeciesSeed } from "@/lib/nature/seed-template";
import { applyAbcSeed, applyLetterPosterSeed, applyNameBoardSeed } from "@/lib/kids/seed-template";
import { applyMoleculeSeed } from "@/lib/molecules/seed-template";
import { applyChemLoveSeed, applyPeriodicSeed } from "@/lib/elements/seed-template";

const base = (): Template =>
  templateSchema.parse({ version: 1, publishedAt: null, productOptions: { poster: { enabled: true, allowedSizes: ["30x40"], allowedFrames: ["Ingen"] } }, orientations: ["portrait", "landscape"], defaultLayout: { portrait: { aspect: "3:4", background: { color: "#FFFFFF" }, layers: [] }, landscape: { aspect: "4:3", background: { color: "#FFFFFF" }, layers: [] } }, sizeOverrides: {}, extraLayouts: [], contentVariants: [] });

const SEEDS: Array<[string, (b: Template) => Template]> = [
  ...Object.entries(ANATOMY_SEEDS).map(([k, s]) => [k, s.apply] as [string, (b: Template) => Template]),
  ["fåglar", applyBirdsSeed],
  ["fångst", applyCatchSeed],
  ["födelseblommor", applyFlowersSeed],
  ["landskap", applyLandskapSeed],
  ["arter", applySpeciesSeed],
  ["bokstav", applyLetterPosterSeed],
  ["namn", applyNameBoardSeed],
  ["abc", applyAbcSeed],
  ["molekyl", applyMoleculeSeed],
  ["periodiska", applyPeriodicSeed],
  ["kemi", applyChemLoveSeed],
];
const LANGS = ["sv", "en", "da", "fi", "de", "fr"];

describe("exempelorterna", () => {
  it.each(SEEDS)("%s visar inte Örebro på något språk", (_name, apply) => {
    for (const lang of LANGS) expect(JSON.stringify(localizeTemplate(apply(base()), lang, TEMPLATE_STRINGS)), lang).not.toMatch(/rebro/i);
  });

  it.each(SEEDS)("%s visar inte heller Närke, Hjälmaren eller Ånnaboda", (_name, apply) => {
    for (const lang of LANGS) {
      const text = JSON.stringify(localizeTemplate(apply(base()), lang, TEMPLATE_STRINGS));
      expect(text, lang).not.toMatch(/Närke|"narke"|Hjälmaren|Ånnaboda|Askersund/);
    }
  });

  it("byter landskapet och fiskevattnet i mallar som redan är publicerade", () => {
    const old = applyLandskapSeed(base());
    const people = (t: Template) => [t.defaultLayout, ...t.extraLayouts.map((x) => x.defaultLayout)].flatMap((b) => b.portrait.layers).flatMap((l) => (l.type === "flowers" ? [l.defaults.people.map((p) => p.region)] : []));
    const was = structuredClone(old);
    const single = was.defaultLayout.portrait.layers.find((l) => l.type === "flowers")!;
    if (single.type !== "flowers") throw new Error("blommor saknas");
    single.defaults.people = [{ name: "", month: 1, region: "narke" }];
    expect(people(swapExamples(was))[0]).toEqual(["smaland"]);
    // Ett landskap som mallen har valt med ett eget namn rörs inte.
    single.defaults.people = [{ name: "Örebro", month: 1, region: "narke" }];
    expect(people(swapExamples(was))[0]).toEqual(["narke"]);
    const fish = applyCatchSeed(base());
    const before = JSON.parse(JSON.stringify(fish).replace(/"Mälaren"/g, `"Hjälmaren"`).replace(/"Siljan"/g, `"Ånnaboda"`)) as Template;
    expect(JSON.stringify(before)).toContain("Hjälmaren");
    expect(swapExamples(before)).toEqual(fish);
    expect(swapExamples(fish)).toBe(fish);
  });

  it("låter platserna behålla sin ort", () => {
    const place = PLACE_SEEDS.placeOrebro.apply(base());
    expect(localizeTemplate(place, "sv", TEMPLATE_STRINGS)).toBe(place);
    expect(JSON.stringify(localizeTemplate(place, "de", TEMPLATE_STRINGS))).toContain("Örebro 2027  ·  Blatt 1/1");
  });

  it("har samma texter på alla språk och nämner aldrig Örebro", () => {
    const keys = Object.keys(EXAMPLE_TOWNS.sv!);
    for (const lang of LANGS) {
      expect(Object.keys(EXAMPLE_TOWNS[lang]!), lang).toEqual(keys);
      for (const v of Object.values(EXAMPLE_TOWNS[lang]!)) expect(v, lang).not.toMatch(/rebro/i);
    }
  });
});
