import { describe, expect, it } from "vitest";
import {
  ELEMENTS,
  ELEMENT_BY_Z,
  elementLangFor,
  elementName,
  elementsInSpelling,
  formatWeight,
  resolveElement,
  spellWithElements,
} from "./spell";

const symbols = (text: string, choice = 0) =>
  spellWithElements(text, { choice }).tokens.map((t) =>
    t.kind === "element" ? t.element.symbol : t.kind === "letter" ? `(${t.text})` : " ",
  );

describe("grundämnesdata", () => {
  it("har 118 grundämnen med unika nummer, symboler och platser", () => {
    expect(ELEMENTS).toHaveLength(118);
    expect(new Set(ELEMENTS.map((e) => e.z)).size).toBe(118);
    expect(new Set(ELEMENTS.map((e) => e.symbol)).size).toBe(118);
    expect(new Set(ELEMENTS.map((e) => `${e.row}:${e.col}`)).size).toBe(118);
    for (const e of ELEMENTS) {
      expect(e.col).toBeGreaterThanOrEqual(1);
      expect(e.col).toBeLessThanOrEqual(18);
      for (const name of Object.values(e.names)) expect(name.length).toBeGreaterThan(1);
    }
  });

  it("lägger lantanoider och aktinoider på egna rader", () => {
    expect(ELEMENT_BY_Z.get(57)).toMatchObject({ row: 9, col: 3 });
    expect(ELEMENT_BY_Z.get(71)).toMatchObject({ row: 9, col: 17 });
    expect(ELEMENT_BY_Z.get(103)).toMatchObject({ row: 10, col: 17 });
    expect(ELEMENT_BY_Z.get(72)).toMatchObject({ row: 6, col: 4 });
  });
});

describe("spellWithElements", () => {
  it("väljer minst antal rutor när allt går att stava", () => {
    expect(symbols("Carbon")).toEqual(["Ca", "Rb", "O", "N"]);
    const r = spellWithElements("Carbon");
    expect(r.matchedLetters).toBe(6);
    expect(r.totalLetters).toBe(6);
    expect(r.alternatives).toBeGreaterThan(1);
  });

  it("ger egna rutor åt bokstäver utan grundämne", () => {
    expect(symbols("Johan")[0]).toBe("(J)");
    expect(symbols("Åsa")[0]).toBe("(Å)");
    const sara = spellWithElements("Sara");
    expect(sara.totalLetters).toBe(4);
    expect(sara.matchedLetters).toBe(3);
  });

  it("delar på mellanrum och bindestreck", () => {
    expect(symbols("Ines Bo")).toContain(" ");
    expect(symbols("Anna-Lisa")).toContain(" ");
  });

  it("väljer en annan uppdelning med choice", () => {
    const r = spellWithElements("Carbon");
    expect(symbols("Carbon", 1)).not.toEqual(symbols("Carbon", 0));
    expect(spellWithElements("Carbon", { choice: r.alternatives }).choice).toBe(0);
  });

  it("samlar använda grundämnen för markering i hela systemet", () => {
    const set = elementsInSpelling(spellWithElements("Carbon"));
    expect([...set].sort((a, b) => a - b)).toEqual([7, 8, 20, 37]);
  });

  it("klarar tom text", () => {
    expect(spellWithElements("   ").tokens).toEqual([]);
  });
});

describe("resolveElement", () => {
  it("hittar grundämnet i bröllopsdagar och namn", () => {
    expect(resolveElement("Silverbröllop 25 år")?.symbol).toBe("Ag");
    expect(resolveElement("Guldbröllop")?.symbol).toBe("Au");
    expect(resolveElement("Diamantbröllop")?.symbol).toBe("C");
    expect(resolveElement("Tennbröllop")?.symbol).toBe("Sn");
    expect(resolveElement("kvicksilver")?.symbol).toBe("Hg");
    expect(resolveElement("Goldene Hochzeit")?.symbol).toBe("Au");
  });

  it("tar atomnummer och symboler", () => {
    expect(resolveElement("47")?.symbol).toBe("Ag");
    expect(resolveElement("Ag")?.symbol).toBe("Ag");
    expect(resolveElement("119")).toBeNull();
    expect(resolveElement("Hej på dig")).toBeNull();
  });
});

describe("formatering", () => {
  it("skriver namn med stor bokstav på rätt språk", () => {
    const h = ELEMENT_BY_Z.get(1)!;
    expect(elementName(h, "sv")).toBe("Väte");
    expect(elementName(h, "de")).toBe("Wasserstoff");
    expect(elementName(h, "da")).toBe("Brint");
  });

  it("skriver atomvikt med decimalkomma och masstal i hakparentes", () => {
    expect(formatWeight(ELEMENT_BY_Z.get(47)!, "sv")).toBe("107,868");
    expect(formatWeight(ELEMENT_BY_Z.get(47)!, "en")).toBe("107.868");
    expect(formatWeight(ELEMENT_BY_Z.get(43)!, "sv")).toBe("[97]");
  });

  it("väljer språk från butikens språkkod", () => {
    expect(elementLangFor("sv-SE")).toBe("sv");
    expect(elementLangFor("fi")).toBe("fi");
    expect(elementLangFor("nb")).toBe("en");
    expect(elementLangFor(undefined)).toBe("en");
  });
});
