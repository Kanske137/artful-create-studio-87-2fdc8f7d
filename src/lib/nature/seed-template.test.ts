import { describe, expect, it } from "vitest";
import { templateSchema, type Template, type TemplateLayer } from "@/lib/template-schema";
import { TEMPLATE_STRINGS, SAME_IN_ALL_LANGUAGES } from "@/i18n/template-strings";
import { collectTranslatableStrings, localizeTemplate, TRANSLATION_LOCALES } from "@/lib/template-i18n";
import { applySpeciesSeed, SPECIES_LAYER_IDS, SPECIES_STYLES } from "./seed-template";
import { applySpeciesChoices, shownSpeciesId, withSpeciesAltTexts } from "./apply";
import { SPECIES_TOKENS } from "./format";
import { resolveTemplate } from "@/lib/template-migrate";
import type { ProductConfig } from "@/lib/product-config";

const base = (): Template => ({
  version: 1,
  publishedAt: null,
  productOptions: { poster: { enabled: true, allowedSizes: ["30x40"], allowedFrames: ["Ingen"] } },
  orientations: ["portrait", "landscape"],
  defaultLayout: {
    portrait: { aspect: "3:4", background: { color: "#FFFFFF" }, layers: [] },
    landscape: { aspect: "4:3", background: { color: "#FFFFFF" }, layers: [] },
  },
  sizeOverrides: {},
  extraLayouts: [],
  contentVariants: [],
});

const allLayouts = (t: Template) => [t.defaultLayout, ...t.extraLayouts.map((l) => l.defaultLayout)];
type SpeciesLayer = Extract<TemplateLayer, { type: "species" }>;
type TextLayer = Extract<TemplateLayer, { type: "text" }>;
const TOKEN = /\[\[[a-z]+\]\]/g;
const tokens = (s: string) => (s.match(TOKEN) ?? []).sort().join(",");

describe("Faktaplansch (startmall)", () => {
  const t = templateSchema.parse(applySpeciesSeed(base()));

  it("är en giltig stående mall med åtta stilar", () => {
    expect(allLayouts(t)).toHaveLength(8);
    expect(t.orientations).toEqual(["portrait"]);
    expect(t.defaultLayoutName).toBe("Faktaplansch");
    expect(t.extraLayouts.map((l) => l.name)).toEqual(SPECIES_STYLES.slice(1).map((s) => s.name));
  });

  it("har artbilden med samma id först i varje stil, och alla artlager är låsta", () => {
    for (const block of allLayouts(t)) {
      const sp = block.portrait.layers.filter((l): l is SpeciesLayer => l.type === "species");
      expect(sp.length).toBeGreaterThan(0);
      expect(sp[0]!.id).toBe(SPECIES_LAYER_IDS.figure);
      for (const l of sp) expect(l.locks.content, l.id).toBe(true);
    }
  });

  it("håller text och artlager inom 8 % säkerhetsmarginal", () => {
    for (const block of allLayouts(t)) {
      for (const l of block.portrait.layers) {
        if (l.type !== "text" && l.type !== "species") continue;
        expect(l.xPct, l.id).toBeGreaterThanOrEqual(8);
        expect(l.yPct, l.id).toBeGreaterThanOrEqual(8);
        expect(l.xPct + l.wPct, l.id).toBeLessThanOrEqual(92.0001);
        expect(l.yPct + l.hPct, l.id).toBeLessThanOrEqual(92.0001);
      }
    }
  });

  it("delar lager-id mellan stilar bara när fältet betyder samma sak", () => {
    const meaning = new Map<string, string>();
    for (const l of allLayouts(t).flatMap((b) => b.portrait.layers)) {
      const key = `${l.type}:${l.name}`;
      expect(meaning.get(l.id) ?? key, l.id).toBe(key);
      meaning.set(l.id, key);
    }
  });

  it("låser texterna som fylls från artvalet och använder bara kända platshållare", () => {
    const known = new Set(SPECIES_TOKENS.map((k) => `[[${k}]]`));
    for (const l of allLayouts(t).flatMap((b) => b.portrait.layers)) {
      if (l.type !== "text") continue;
      const found = l.defaults.text.match(TOKEN) ?? [];
      if (!l.defaults.speciesText) {
        expect(found, l.id).toEqual([]);
        continue;
      }
      expect(found.length, l.id).toBeGreaterThan(0);
      for (const tok of found) expect(known.has(tok), tok).toBe(true);
      expect(l.locks.content, l.id).toBe(true);
    }
  });

  it("låter kunden skriva egna rader i varje stil", () => {
    for (const block of allLayouts(t)) {
      const own = block.portrait.layers.filter((l) => l.type === "text" && !l.locks.content);
      expect(own.length).toBeGreaterThan(0);
    }
  });

  it("har översättning för alla texter kunden ser", () => {
    for (const lang of TRANSLATION_LOCALES) {
      const missing = collectTranslatableStrings(t)
        .map((x) => x.source)
        .filter((x) => TEMPLATE_STRINGS[lang]![x] === undefined && !SAME_IN_ALL_LANGUAGES.has(x));
      expect(missing, lang).toEqual([]);
    }
  });

  it("behåller platshållarna i alla språk", () => {
    for (const lang of TRANSLATION_LOCALES) {
      const loc = localizeTemplate(t, lang, TEMPLATE_STRINGS);
      allLayouts(t).forEach((block, i) => {
        const after = allLayouts(loc)[i]!.portrait.layers;
        for (const l of block.portrait.layers) {
          if (l.type !== "text" || !l.defaults.speciesText) continue;
          const tl = after.find((x): x is TextLayer => x.id === l.id && x.type === "text")!;
          expect(tokens(tl.defaults.text), `${lang} ${l.id}`).toBe(tokens(l.defaults.text));
        }
      });
    }
  });

  it("översätter stilnamnen", () => {
    expect(localizeTemplate(t, "en", TEMPLATE_STRINGS).defaultLayoutName).toBe("Fact poster");
    expect(localizeTemplate(t, "de", TEMPLATE_STRINGS).defaultLayoutName).toBe("Steckbrief");
  });
});

describe("kundens artval", () => {
  const t = templateSchema.parse(applySpeciesSeed(base()));
  const layout = (name: string) => allLayouts(t)[SPECIES_STYLES.findIndex((s) => s.name === name)]!.portrait.layers;
  const textOf = (layers: TemplateLayer[], id: string) => {
    const l = layers.find((x) => x.id === id);
    return l && l.type === "text" ? l.defaults.text : undefined;
  };
  const choice = (layers: TemplateLayer[], species: string) =>
    Object.fromEntries(layers.filter((l) => l.type === "species").map((l) => [l.id, { kind: "species" as const, species }]));

  it("fyller namn och fakta från mallens art utan val", () => {
    const out = applySpeciesChoices(layout("Faktaplansch"), undefined, "sv");
    expect(textOf(out, SPECIES_LAYER_IDS.title)).toBe("Igelkott");
    expect(textOf(out, SPECIES_LAYER_IDS.latin)).toBe("Erinaceus europaeus");
    expect(textOf(out, SPECIES_LAYER_IDS.kicker)).toBe("Däggdjur  ·  Igelkottar");
  });

  it("byter art i alla artlager och skriver texterna på kundens språk", () => {
    const l = layout("Faktaplansch");
    const out = applySpeciesChoices(l, choice(l, "gullviva"), "de");
    expect(textOf(out, SPECIES_LAYER_IDS.title)).toBe("Echte Schlüsselblume");
    expect(textOf(out, SPECIES_LAYER_IDS.kicker)).toBe("Pflanzen  ·  Primelgewächse");
    for (const x of out) if (x.type === "species") expect(x.defaults.species, x.id).toBe("gullviva");
    const fg = layout("Fältguide");
    expect(textOf(applySpeciesChoices(fg, choice(fg, "gadda"), "sv"), SPECIES_LAYER_IDS.when)).toBe("Leker mars–juni");
    expect(textOf(applySpeciesChoices(fg, choice(fg, "gullviva"), "fi"), SPECIES_LAYER_IDS.when)).toBe("Kukkii touko–kesäkuu");
  });

  it("visar bara växter på herbariearket", () => {
    const h = layout("Herbarieark");
    expect(shownSpeciesId(h, choice(h, "igelkott"))).toBe("blaklint");
    expect(shownSpeciesId(h, choice(h, "linnea"))).toBe("linnea");
    const out = applySpeciesChoices(h, choice(h, "linnea"), "sv");
    expect(textOf(out, SPECIES_LAYER_IDS.valueName)).toBe("Linnea");
    expect(textOf(out, SPECIES_LAYER_IDS.valueFamily)).toBe("Kaprifolväxter");
  });

  it("struntar i okända arter från gamla val", () => {
    const l = layout("Minimal");
    expect(shownSpeciesId(l, choice(l, "drake"))).toBe("gadda");
  });

  it("byter en egen rad som bara passar stilens art mot artneutral text", () => {
    const l = layout("Faktaplansch");
    expect(textOf(applySpeciesChoices(l, undefined, "sv"), SPECIES_LAYER_IDS.line)).toBe("Stugans igelkott · sommaren 2026");
    expect(textOf(applySpeciesChoices(l, choice(l, "igelkott"), "sv"), SPECIES_LAYER_IDS.line)).toBe("Stugans igelkott · sommaren 2026");
    expect(textOf(applySpeciesChoices(l, choice(l, "rav"), "sv"), SPECIES_LAYER_IDS.line)).toBe("Sommaren vid stugan · 2026");
    expect(textOf(withSpeciesAltTexts(l, choice(l, "rav")), SPECIES_LAYER_IDS.line)).toBe("Sommaren vid stugan · 2026");
    const m = layout("Minimal");
    expect(textOf(applySpeciesChoices(m, choice(m, "gadda"), "sv"), SPECIES_LAYER_IDS.line)).toBe("Eriks första gädda");
    expect(textOf(applySpeciesChoices(m, choice(m, "alg"), "sv"), SPECIES_LAYER_IDS.line)).toBe("Eriks favorit");
    // Rader som passar alla arter har ingen reservtext.
    const fg = layout("Fältguide");
    expect(textOf(applySpeciesChoices(fg, choice(fg, "rav"), "sv"), SPECIES_LAYER_IDS.line)).toBe("Mormors äng i Närke");
  });

  it("ger äldre sparade mallar reservtexten när de laddas", () => {
    const raw = JSON.parse(JSON.stringify(t), (k, v) => (k === "speciesAltText" ? undefined : v));
    expect(JSON.stringify(raw)).not.toContain("speciesAltText");
    const loaded = resolveTemplate({} as ProductConfig, raw).template;
    const line = loaded.defaultLayout.portrait.layers.find((x) => x.id === SPECIES_LAYER_IDS.line);
    expect(line?.type === "text" && line.defaults.speciesAltText).toBe("Sommaren vid stugan · 2026");
    const fg = allLayouts(loaded)[SPECIES_STYLES.findIndex((x) => x.name === "Fältguide")]!.portrait.layers;
    const fgLine = fg.find((x) => x.id === SPECIES_LAYER_IDS.line);
    expect(fgLine?.type === "text" && fgLine.defaults.speciesAltText).toBeFalsy();
  });

  it("översätter den artneutrala raden till kundens språk", () => {
    const en = localizeTemplate(t, "en", TEMPLATE_STRINGS);
    const l = allLayouts(en)[0]!.portrait.layers;
    expect(textOf(applySpeciesChoices(l, choice(l, "rav"), "en"), SPECIES_LAYER_IDS.line)).toBe("Summer at the cabin · 2026");
    expect(textOf(applySpeciesChoices(l, undefined, "en"), SPECIES_LAYER_IDS.line)).toBe("The cabin hedgehog · summer 2026");
  });
});
