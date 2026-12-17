import { describe, expect, it } from "vitest";
import { templateSchema, type Template, type TemplateLayer } from "@/lib/template-schema";
import { TEMPLATE_STRINGS, SAME_IN_ALL_LANGUAGES } from "@/i18n/template-strings";
import { collectTranslatableStrings, localizeTemplate, TRANSLATION_LOCALES } from "@/lib/template-i18n";
import { applyMoleculeSeed, MOLECULE_LAYER_IDS, MOLECULE_STYLES } from "./seed-template";
import { applyMoleculeChoices, moleculeTextFor } from "./apply";
import { MOLECULE_NAMES, moleculeLangFor } from "./names";
import { MOLECULES } from "./data";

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
type MoleculeLayer = Extract<TemplateLayer, { type: "molecule" }>;
type TextLayer = Extract<TemplateLayer, { type: "text" }>;
const TOKEN = /\[\[[a-z]+\]\]/g;
const tokens = (s: string) => (s.match(TOKEN) ?? []).sort().join(",");

describe("Molekyltavla (startmall)", () => {
  const t = templateSchema.parse(applyMoleculeSeed(base()));

  it("är en giltig stående mall med åtta stilar", () => {
    expect(allLayouts(t)).toHaveLength(8);
    expect(t.orientations).toEqual(["portrait"]);
    expect(t.defaultLayoutName).toBe("Molekylen");
    expect(t.extraLayouts.map((l) => l.name)).toEqual(MOLECULE_STYLES.slice(1).map((s) => s.name));
  });

  it("har ett molekyllager med samma id i varje stil", () => {
    for (const block of allLayouts(t)) {
      const mols = block.portrait.layers.filter((l): l is MoleculeLayer => l.type === "molecule");
      expect(mols).toHaveLength(1);
      expect(mols[0]!.id).toBe(MOLECULE_LAYER_IDS.molecule);
      expect(mols[0]!.locks.content).toBe(true);
    }
  });

  it("håller all text inom 8 % säkerhetsmarginal", () => {
    for (const block of allLayouts(t)) {
      for (const l of block.portrait.layers) {
        if (l.type !== "text") continue;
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

  it("låser texterna som fylls från molekylvalet och använder bara kända platshållare", () => {
    const known = new Set(["[[name]]", "[[secondname]]", "[[formula]]", "[[secondformula]]", "[[mw]]", "[[element]]", "[[symbol]]", "[[z]]", "[[weight]]"]);
    for (const l of allLayouts(t).flatMap((b) => b.portrait.layers)) {
      if (l.type !== "text") continue;
      const found = l.defaults.text.match(TOKEN) ?? [];
      if (!l.defaults.moleculeText) {
        expect(found, l.id).toEqual([]);
        continue;
      }
      expect(found.length, l.id).toBeGreaterThan(0);
      for (const tok of found) expect(known.has(tok), tok).toBe(true);
      expect(l.locks.content, l.id).toBe(true);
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
          if (l.type !== "text" || !l.defaults.moleculeText) continue;
          const tl = after.find((x): x is TextLayer => x.id === l.id && x.type === "text")!;
          expect(tokens(tl.defaults.text), `${lang} ${l.id}`).toBe(tokens(l.defaults.text));
        }
      });
    }
  });

  it("översätter stilnamnen till danska", () => {
    const da = localizeTemplate(t, "da", TEMPLATE_STRINGS);
    expect(da.defaultLayoutName).toBe("Molekylet");
  });
});

describe("kundens molekylval", () => {
  const t = templateSchema.parse(applyMoleculeSeed(base()));
  const layout = (name: string) => allLayouts(t)[MOLECULE_STYLES.findIndex((s) => s.name === name)]!.portrait.layers;
  const textOf = (layers: TemplateLayer[], id: string) => {
    const l = layers.find((x) => x.id === id);
    return l && l.type === "text" ? l.defaults.text : undefined;
  };
  const id = MOLECULE_LAYER_IDS.molecule;

  it("fyller namn och formel från mallens molekyl utan val", () => {
    const out = applyMoleculeChoices(layout("Molekylen"), undefined, "sv");
    expect(textOf(out, MOLECULE_LAYER_IDS.title)).toBe("Koffein");
    expect(textOf(out, MOLECULE_LAYER_IDS.formula)).toBe("C₈H₁₀N₄O₂");
  });

  it("byter molekyl och skriver namnet på kundens språk", () => {
    const v = { [id]: { kind: "molecule" as const, molecule: "teobromin" } };
    expect(textOf(applyMoleculeChoices(layout("Molekylen"), v, "sv"), MOLECULE_LAYER_IDS.title)).toBe("Teobromin");
    expect(textOf(applyMoleculeChoices(layout("Molekylen"), v, "en"), MOLECULE_LAYER_IDS.title)).toBe("Theobromine");
    const ritning = applyMoleculeChoices(layout("Ritning"), { [id]: { kind: "molecule" as const, molecule: "dopamin" } }, "sv");
    expect(textOf(ritning, MOLECULE_LAYER_IDS.formula)).toBe("C₈H₁₁NO₂ · 153,18 g/mol");
    const ritningEn = applyMoleculeChoices(layout("Ritning"), { [id]: { kind: "molecule" as const, molecule: "dopamin" } }, "en");
    expect(textOf(ritningEn, MOLECULE_LAYER_IDS.formula)).toBe("C₈H₁₁NO₂ · 153.18 g/mol");
  });

  it("byter båda molekylerna i Vi två", () => {
    const v = { [id]: { kind: "molecule" as const, molecule: "oxytocin", molecule2: "koffein" } };
    const out = applyMoleculeChoices(layout("Vi två"), v, "fr");
    expect(textOf(out, MOLECULE_LAYER_IDS.title)).toBe("Ocytocine");
    expect(textOf(out, MOLECULE_LAYER_IDS.title2)).toBe("Caféine");
    const mol = out.find((l): l is MoleculeLayer => l.type === "molecule")!;
    expect([mol.defaults.molecule, mol.defaults.molecule2, mol.defaults.layout]).toEqual(["oxytocin", "koffein", "pair"]);
  });

  it("visar grundämnets symbol, atomnummer och atomvikt i Atomen", () => {
    expect(textOf(applyMoleculeChoices(layout("Atomen"), undefined, "sv"), MOLECULE_LAYER_IDS.facts)).toBe("O · ATOMNUMMER 8 · 15,999");
    const he = applyMoleculeChoices(layout("Atomen"), { [id]: { kind: "molecule" as const, element: 2 } }, "sv");
    expect(textOf(he, MOLECULE_LAYER_IDS.facts)).toBe("He · ATOMNUMMER 2 · 4,0026");
  });

  it("visar masstal inom hakparentes för ämnen utan standardatomvikt", () => {
    const d = layout("Atomen").find((l): l is MoleculeLayer => l.type === "molecule")!.defaults;
    expect(moleculeTextFor("[[symbol]] [[weight]]", { ...d, element: 118 }, "sv")).toBe("Og [294]");
    expect(moleculeTextFor("[[element]]", { ...d, element: 8 }, "de")).toBe("Sauerstoff");
    expect(moleculeTextFor("[[element]]", { ...d, element: 8 }, "sv")).toBe("Syre");
  });

  it("ignorerar val när mallen inte låter kunden välja", () => {
    const layers = layout("Molekylen").map((l) =>
      l.type === "molecule" ? ({ ...l, defaults: { ...l.defaults, customerChoices: false } } as TemplateLayer) : l,
    );
    const out = applyMoleculeChoices(layers, { [id]: { kind: "molecule" as const, molecule: "vatten" } }, "sv");
    expect(textOf(out, MOLECULE_LAYER_IDS.title)).toBe("Koffein");
  });
});

describe("molekylnamnen", () => {
  it("finns för alla molekyler på alla sex språk", () => {
    for (const m of MOLECULES) {
      for (const lang of ["sv", "en", "da", "fi", "de", "fr"] as const) {
        expect(MOLECULE_NAMES[m.id]?.[lang], `${m.id} ${lang}`).toBeTruthy();
      }
    }
  });

  it("väljer språk från kundens locale", () => {
    expect(moleculeLangFor("sv-SE")).toBe("sv");
    expect(moleculeLangFor("de")).toBe("de");
    expect(moleculeLangFor("nb")).toBe("da");
    expect(moleculeLangFor("es")).toBe("en");
  });
});
