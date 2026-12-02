import { describe, expect, it } from "vitest";
import {
  availableRaces,
  countryForLocale,
  defaultRaceFor,
  localCityName,
  localizeRace,
  raceCountryCode,
  RACE_DEFAULT_RACE_BY_COUNTRY,
  raceFromParam,
} from "./catalog";

describe("lopptavlan i kundens land", () => {
  it("visar ett exempellopp från kundens land", () => {
    expect(defaultRaceFor("maratontavla", "DK")?.id).toBe("copenhagen-marathon");
    expect(defaultRaceFor("halvmaratontavla", "DK")?.id).toBe("copenhagen-half");
    expect(defaultRaceFor("maratontavla", "FI")?.id).toBe("helsinki-city-marathon");
    expect(defaultRaceFor("maratontavla", "DE")?.id).toBe("berlin-marathon");
    expect(defaultRaceFor("halvmaratontavla", "de")?.id).toBe("berlin-halvmarathon");
  });

  it("faller tillbaka på det svenska exemplet", () => {
    expect(defaultRaceFor("maratontavla", "SE")?.id).toBe("stockholm-marathon");
    expect(defaultRaceFor("maratontavla", "NL")?.id).toBe("stockholm-marathon");
    expect(defaultRaceFor("halvmaratontavla", "GB")?.id).toBe("goteborgsvarvet");
    expect(defaultRaceFor("maratontavla", null)?.id).toBe("stockholm-marathon");
    expect(defaultRaceFor("vasaloppstavla", "DK")).toBeNull();
  });

  it("har bara exempellopp som finns i katalogen och passar produkten", () => {
    const cat = { maratontavla: "marathon", halvmaratontavla: "half" } as Record<string, string>;
    for (const [country, byHandle] of Object.entries(RACE_DEFAULT_RACE_BY_COUNTRY)) {
      for (const [handle, id] of Object.entries(byHandle)) {
        const race = raceFromParam(id);
        expect(race, `${country}/${handle}: ${id}`).not.toBeNull();
        expect(raceCountryCode(race!), id).toBe(country);
        if (cat[handle]) expect(race!.category, id).toBe(cat[handle]);
      }
    }
  });

  it("sorterar kundens eget land först", () => {
    const dk = availableRaces("DK");
    const firstOther = dk.findIndex((r) => raceCountryCode(r) !== "DK");
    expect(firstOther).toBeGreaterThan(0);
    expect(dk.slice(0, firstOther).every((r) => r.country === "Danmark")).toBe(true);
    expect(availableRaces("SE")[0]!.country).toBe("Sverige");
    expect(availableRaces().length).toBe(dk.length);
  });

  it("skriver ortnamnen på kundens språk och behåller det svenska som sökord", () => {
    expect(localCityName("Köpenhamn", "da")).toBe("København");
    expect(localCityName("Köpenhamn", "de-DE")).toBe("Kopenhagen");
    expect(localCityName("Helsingfors", "fi")).toBe("Helsinki");
    expect(localCityName("Göteborg", "en")).toBe("Gothenburg");
    expect(localCityName("Stockholm", "da")).toBe("Stockholm");
    const cph = localizeRace(raceFromParam("copenhagen-marathon")!, "da");
    expect(cph.city).toBe("København");
    expect(cph.aliases).toContain("Köpenhamn");
    const sthlm = raceFromParam("stockholm-marathon")!;
    expect(localizeRace(sthlm, "sv")).toBe(sthlm);
  });

  it("härleder landet ur språket när Shopify inte skickat något", () => {
    expect(countryForLocale("da")).toBe("DK");
    expect(countryForLocale("fi-FI")).toBe("FI");
    expect(countryForLocale("de")).toBe("DE");
    expect(countryForLocale("en")).toBeNull();
  });
});

describe("defaultRaceFor med flera länder", () => {
  it("går vidare till språkets land när Shopify-landet saknar eget lopp", () => {
    expect(defaultRaceFor("maratontavla", ["AT", "DE"])?.id).toBe("berlin-marathon");
    expect(defaultRaceFor("maratontavla", ["FI", "DE"])?.id).toBe("helsinki-city-marathon");
    expect(defaultRaceFor("maratontavla", [null, null])?.id).toBe(defaultRaceFor("maratontavla")?.id);
  });
});

describe("availableRaces med flera länder", () => {
  it("lägger Shopify-landets lopp först och språkets land därefter", () => {
    const list = availableRaces(["DK", "DE"]);
    const firstDe = list.findIndex((r) => r.country === "Tyskland");
    const lastDk = list.map((r) => r.country).lastIndexOf("Danmark");
    expect(list[0]!.country).toBe("Danmark");
    expect(lastDk).toBeLessThan(firstDe);
  });
});

describe("nya lopp i Finland, Danmark och Tyskland", () => {
  it("finsk halvmaratontavla öppnar med Helsinki City Half", () => {
    expect(defaultRaceFor("halvmaratontavla", "FI")?.id).toBe("helsinki-city-half");
  });
  it("tyska kunder ser tyska lopp först, med de största överst", () => {
    const de = availableRaces("DE").filter((r) => r.country === "Tyskland").map((r) => r.id);
    expect(de).toEqual(expect.arrayContaining(["hamburg-marathon", "frankfurt-marathon", "koln-marathon", "munchen-marathon"]));
    expect(availableRaces("DE").slice(0, de.length).every((r) => r.country === "Tyskland")).toBe(true);
  });
  it("engelska stadsnamn för Köln och München", () => {
    const koln = availableRaces().find((r) => r.id === "koln-marathon")!;
    expect(localizeRace(koln, "en").city).toBe("Cologne");
    expect(localizeRace(koln, "de").city).toBe("Köln");
  });
});
