import { describe, expect, it } from "vitest";
import { SPECIES, SPECIES_LANGS, resolveSpecies, speciesLangFor } from "./species";
import { factRows, formatMonths, formatRange, monthLetters, monthRuns, speciesTextFor } from "./format";
import { FIGURE_BOX } from "./bbox";
import { figureKey } from "./figure";
import { iconItems } from "./render-species";
import { SPECIES as FLOWER_FNS } from "./draw/flowers";
import { BIRDS } from "./draw/birds";
import { FISH } from "./draw/fish";

describe("arterna", () => {
  it("har unika id och namn, familj och rolig fakta på alla sex språk", () => {
    expect(new Set(SPECIES.map((s) => s.id)).size).toBe(SPECIES.length);
    for (const s of SPECIES) {
      for (const lang of SPECIES_LANGS) {
        expect(s.names[lang]?.trim(), `${s.id} ${lang}`).toBeTruthy();
        expect(s.family[lang]?.trim(), `${s.id} ${lang}`).toBeTruthy();
        expect(s.fun[lang]?.trim(), `${s.id} ${lang}`).toBeTruthy();
        for (const k of ["habitat", "food", "color"] as const) {
          if (s[k]) expect(s[k]![lang]?.trim(), `${s.id} ${k} ${lang}`).toBeTruthy();
        }
      }
      expect(s.sources.length, s.id).toBeGreaterThan(0);
      expect(s.figureCm, s.id).toBeGreaterThan(0);
    }
  });

  it("har 5–6 faktarutor som alla har ett värde", () => {
    for (const s of SPECIES) {
      expect(s.facts.length, s.id).toBeGreaterThanOrEqual(5);
      expect(s.facts.length, s.id).toBeLessThanOrEqual(6);
      for (const lang of SPECIES_LANGS) expect(factRows(s, lang).length, `${s.id} ${lang}`).toBe(s.facts.length);
    }
  });

  it("har giltiga månader och mått", () => {
    for (const s of SPECIES) {
      expect(s.months.length, s.id).toBeGreaterThan(0);
      for (const m of s.months) expect(m >= 1 && m <= 12, `${s.id} ${m}`).toBe(true);
      for (const k of ["height", "shoulder", "length", "wingspan", "weight"] as const) {
        const r = s[k];
        if (!r) continue;
        expect(r.max, `${s.id} ${k}`).toBeGreaterThan(0);
        if (r.min !== undefined) expect(r.min, `${s.id} ${k}`).toBeLessThanOrEqual(r.max);
      }
    }
  });

  it("har en ritning och en uppmätt yta för varje art", () => {
    for (const s of SPECIES) {
      if (s.group === "flower") {
        expect(FLOWER_FNS[s.id], s.id).toBeTypeOf("function");
        expect(FIGURE_BOX[`${s.id}:pressed`], s.id).toBeDefined();
        expect(FIGURE_BOX[s.id]?.focus, s.id).toBeDefined();
      }
      // Kattugglan har en egen ritning (framifrån); övriga fåglar ritas från BIRDS.
      if (s.group === "bird" && s.id !== "kattuggla") expect(BIRDS[s.id as keyof typeof BIRDS], s.id).toBeDefined();
      if (s.group === "fish") expect(FISH[s.id as keyof typeof FISH], s.id).toBeDefined();
      expect(FIGURE_BOX[figureKey(s, "color", "main")], s.id).toBeDefined();
      expect(FIGURE_BOX[figureKey(s, "color", "alt")], s.id).toBeDefined();
    }
  });

  it("ger barnstilen tre ikonfakta för varje art", () => {
    for (const s of SPECIES) for (const lang of SPECIES_LANGS) expect(iconItems(s, lang), `${s.id} ${lang}`).toHaveLength(3);
  });

  it("faller tillbaka på standardarten och engelska", () => {
    expect(resolveSpecies("finns-inte").id).toBe("igelkott");
    expect(speciesLangFor("de-AT")).toBe("de");
    expect(speciesLangFor("nb")).toBe("en");
  });
});

describe("texterna", () => {
  const s = (id: string) => resolveSpecies(id);

  it("skriver mått med språkets decimaltecken och 'upp till'", () => {
    expect(formatRange({ min: 12.5, max: 14, unit: "cm" }, "sv")).toBe("12,5–14\u00A0cm");
    expect(formatRange({ min: 12.5, max: 14, unit: "cm" }, "en")).toBe("12.5–14\u00A0cm");
    expect(formatRange({ max: 10, unit: "m" }, "de")).toBe("bis zu 10\u00A0m");
    expect(formatRange({ min: 0.5, max: 1.2, unit: "kg" }, "fr")).toBe("0,5–1,2\u00A0kg");
  });

  it("skriver månader som perioder, också över årsskiftet", () => {
    expect(monthRuns([11, 12, 1, 2])).toEqual([[11, 2]]);
    expect(monthRuns([3, 4, 5, 7, 8, 9])).toEqual([[3, 5], [7, 9]]);
    expect(formatMonths([5, 6], "sv")).toBe("maj–juni");
    expect(formatMonths([5, 6], "en")).toBe("May–June");
    expect(formatMonths([5, 6], "fi")).toBe("touko–kesäkuu");
    expect(formatMonths([3, 4, 5, 7, 8, 9], "sv")).toBe("mars–maj, juli–september");
    expect(formatMonths([11, 12, 1], "de")).toBe("November–Januar");
  });

  it("ger månadsradens bokstäver på språket", () => {
    expect(monthLetters("sv").join("")).toBe("JFMAMJJASOND");
    expect(monthLetters("fi").join("")).toBe("THMHTKHESLMJ");
  });

  it("fyller i platshållarna", () => {
    expect(speciesTextFor("[[name]] · [[latin]]", s("gullviva"), "sv")).toBe("Gullviva · Primula veris");
    expect(speciesTextFor("[[group]] · [[family]]", s("talgoxe"), "en")).toBe("Birds · Tits");
    expect(speciesTextFor("[[when]]", s("gadda"), "fr")).toBe("Frai mars–juin");
    expect(speciesTextFor("[[size]]", s("pafageloga"), "sv")).toBe("Vingbredd 52–63\u00A0mm");
    expect(speciesTextFor("[[size]]", s("jarnek"), "en")).toBe("Height up to 10\u00A0m");
    expect(speciesTextFor("[[okänd]]", s("gadda"), "sv")).toBe("[[okänd]]");
  });

  it("skriver vem som beskrev arten", () => {
    const rows = (id: string, lang: "sv" | "en") => factRows(s(id), lang).find((r) => r.key === "described")?.value;
    expect(rows("linnea", "sv")).toBe("Linné, 1753");
    expect(rows("linnea", "en")).toBe("Linnaeus, 1753");
    expect(rows("prastkrage", "sv")).toBe("Lamarck, 1779");
    expect(rows("blasippa", "sv")).toBe("Schreber, 1771");
    expect(rows("falthare", "en")).toBe("Pallas, 1778");
  });

  it("skriver mankhöjd, ungarnas månader och vintern för de nya däggdjuren", () => {
    const row = (id: string, key: string, lang: "sv" | "de") => factRows(s(id), lang).find((r) => r.key === key);
    expect(row("alg", "shoulder", "sv")).toEqual({ key: "shoulder", label: "Mankhöjd", value: "1,7–2,3\u00A0m" });
    expect(row("radjur", "months", "de")?.label).toBe("Nachwuchs");
    expect(row("radjur", "months", "sv")?.value).toBe("Maj–juni");
    expect(row("ekorre", "winter", "sv")?.value).toBe("Går inte i ide");
    expect(speciesTextFor("[[when]]", s("ekorre"), "sv")).toBe("Ungar föds mars–april, juli–augusti");
  });
});
