import { describe, expect, it } from "vitest";
import { ALPHABETS, alphabetHits, firstLetter, kidsLangFor, nameLetters, parseSiblings, parseTraits, splitAt, toAlphabet } from "./alphabet";
import { suggestTrait, traitsFor } from "./traits";

describe("alfabet", () => {
  it("har rätt bokstäver per språk", () => {
    expect(ALPHABETS.sv).toHaveLength(29);
    expect(ALPHABETS.sv.slice(-3)).toEqual(["Å", "Ä", "Ö"]);
    expect(ALPHABETS.da.slice(-3)).toEqual(["Æ", "Ø", "Å"]);
    expect(ALPHABETS.de.slice(-3)).toEqual(["Ä", "Ö", "Ü"]);
    expect(ALPHABETS.en).toHaveLength(26);
  });

  it("väljer alfabet efter butikens språk", () => {
    expect(kidsLangFor("sv")).toBe("sv");
    expect(kidsLangFor("da-DK")).toBe("da");
    expect(kidsLangFor("nb")).toBe("da");
    expect(kidsLangFor("es")).toBe("en");
  });

  it("översätter bokstäver till alfabetet", () => {
    expect(toAlphabet("é", "sv")).toBe("E");
    expect(toAlphabet("ø", "sv")).toBe("Ö");
    expect(toAlphabet("ö", "da")).toBe("Ø");
    expect(toAlphabet("ä", "en")).toBe("A");
    expect(toAlphabet("ü", "de")).toBe("Ü");
  });

  it("tar namnets bokstäver och första bokstav", () => {
    expect(nameLetters("Anna-Karin Lind", "sv")).toEqual(["A", "N", "N", "A", "K", "A", "R", "I", "N"]);
    expect(firstLetter("  åsa", "sv")).toBe("Å");
    expect(firstLetter("", "sv", "E")).toBe("E");
    expect(firstLetter("3 maj", "sv", "E")).toBe("M");
    expect([...alphabetHits("Zoë", "sv")]).toEqual(["Z", "O", "E"]);
  });

  it("delar långa namn vid bindestrecket, annars på mitten", () => {
    expect(splitAt("Åsa-Lisa", "sv", 7)).toBe(3);
    expect(splitAt("Anna-Karin Lind", "sv", 9)).toBe(4);
    expect(splitAt("Ann-Charlotte Lind", "sv", 12)).toBe(3);
    expect(splitAt("Alexander", "sv", 9)).toBe(5);
    expect(splitAt("Jean-Baptistebertrand", "fr", 12)).toBe(4);
  });

  it("läser syskonrader", () => {
    expect(parseSiblings("Alva 2019\n\nNils 3 maj 2022\nAnna-Karin\nOtto 2026\nIda 2027", "sv")).toEqual([
      { name: "Alva", detail: "2019", letter: "A" },
      { name: "Nils", detail: "3 maj 2022", letter: "N" },
      { name: "Anna-Karin", detail: "", letter: "A" },
      { name: "Otto", detail: "2026", letter: "O" },
    ]);
  });

  it("läser egna egenskaper", () => {
    expect(parseTraits("Nyfiken\nIdérik")).toEqual(["Nyfiken", "Idérik"]);
    expect(parseTraits("Nyfiken, Idérik, Lekfull")).toEqual(["Nyfiken", "Idérik", "Lekfull"]);
    expect(parseTraits("")).toEqual([]);
  });
});

describe("egenskaper", () => {
  it("föreslår ord per bokstav och språk", () => {
    expect(["N", "I", "L", "S"].map((l) => suggestTrait(l, "sv"))).toEqual(["Nyfiken", "Idérik", "Lekfull", "Snäll"]);
    expect(suggestTrait("Ø", "da")).toBe("Ømhjertet");
    expect(suggestTrait("Q", "sv")).toBe("");
  });

  it("använder kundens ord först och varierar upprepade bokstäver", () => {
    expect(traitsFor(["A", "N", "N", "A"], ["", "Nöjd"], "sv")).toEqual(["Ambitiös", "Nöjd", "Nöjd", "Artig"]);
  });
});
