// Typsnitten i katalogen måste också laddas. Cinzel stod i sex mallar men fanns
// varken här eller i index.html, så namnen ritades med reservtypsnittet.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FONT_FAMILIES, googleFontsHref } from "./font-catalog";

describe("typsnitten", () => {
  it("laddas alla i index.html", () => {
    expect(readFileSync("index.html", "utf8")).toContain(`href="${googleFontsHref()}"`);
  });

  it("har Cinzel, som de kungliga porträtten och filmtitlarna använder", () => {
    expect(FONT_FAMILIES).toContain("Cinzel");
  });
});
