// Loppkatalogen. Metadata här; banorna ligger i public/races/<id>-<år>.json
// (kompakt format: Google encoded polyline + höjd i hela meter) och laddas
// först när kunden väljer loppet, så editorn blir inte tyngre.
//
// Lägga till ett lopp: hämta arrangörens officiella GPX/KML/KMZ med
// tools/route-extract.mjs (körs i webbläsaren på arrangörens sida), spara med
// tools/save-course.mjs och lägg till en `courses`-rad nedan.
// src/lib/race/courses.test.ts kontrollerar varje banfil.
// Ett lopp utan banor visas inte i väljaren.
import { boundsOf } from "./geo";
import type { LngLat, RaceCategory, RaceRoute } from "./types";

export interface RaceCourse {
  /** Första året banan gäller (banor ändras mellan år). */
  year: number;
  /** Filnamn i public/races/. */
  file: string;
}

export interface RaceDef {
  id: string;
  name: string;
  city: string;
  country: string;
  category: RaceCategory;
  /** Officiell distans. */
  distanceKm: number;
  /** Extra sökord i väljaren. */
  aliases?: string[];
  /** Ungefärligt antal deltagare. Används bara för att sortera väljaren
   *  (största loppen först); visas aldrig för kunden. */
  size?: number;
  courses: RaceCourse[];
}

export const RACE_CATALOG: RaceDef[] = [
  { id: "stockholm-marathon", name: "Stockholm Marathon", city: "Stockholm", country: "Sverige", category: "marathon", distanceKm: 42.195, aliases: ["maraton stockholm"], size: 20000, courses: [{ year: 2026, file: "stockholm-marathon-2026.json" }] },
  { id: "goteborgsvarvet", name: "Göteborgsvarvet", city: "Göteborg", country: "Sverige", category: "half", distanceKm: 21.0975, aliases: ["varvet"], size: 45000, courses: [{ year: 2026, file: "goteborgsvarvet-2026.json" }] },
  { id: "stockholm-halvmarathon", name: "Stockholm Halvmarathon", city: "Stockholm", country: "Sverige", category: "half", distanceKm: 21.0975, aliases: ["halvmaraton stockholm"], size: 18000, courses: [{ year: 2026, file: "stockholm-halvmarathon-2026.json" }] },
  { id: "lidingoloppet-30", name: "Lidingöloppet", city: "Lidingö", country: "Sverige", category: "trail", distanceKm: 30, aliases: ["lidingö"], size: 6000, courses: [{ year: 2026, file: "lidingoloppet-30-2026.json" }] },
  { id: "midnattsloppet-stockholm", name: "Midnattsloppet", city: "Stockholm", country: "Sverige", category: "10k", distanceKm: 10, size: 25000, courses: [{ year: 2026, file: "midnattsloppet-stockholm-2026.json" }] },
  { id: "tjejmilen", name: "Tjejmilen", city: "Stockholm", country: "Sverige", category: "10k", distanceKm: 10, size: 25000, courses: [] },
  { id: "ultravasan-90", name: "Ultravasan 90", city: "Sälen–Mora", country: "Sverige", category: "ultra", distanceKm: 92, aliases: ["vasaloppet", "ultravasan"], size: 1500, courses: [{ year: 2026, file: "ultravasan-90-2026.json" }] },
  { id: "midnattsloppet-goteborg", name: "Midnattsloppet", city: "Göteborg", country: "Sverige", category: "10k", distanceKm: 10, aliases: ["midnattsloppet göteborg"], size: 8000, courses: [{ year: 2026, file: "midnattsloppet-goteborg-2026.json" }] },
  { id: "midnattsloppet-malmo", name: "Midnattsloppet", city: "Malmö", country: "Sverige", category: "10k", distanceKm: 10, aliases: ["midnattsloppet malmö"], size: 8000, courses: [{ year: 2026, file: "midnattsloppet-malmo-2026.json" }] },
  { id: "ultravasan-45", name: "Ultravasan 45", city: "Oxberg–Mora", country: "Sverige", category: "ultra", distanceKm: 45, aliases: ["vasaloppet", "ultravasan"], size: 2000, courses: [{ year: 2026, file: "ultravasan-45-2026.json" }] },
  { id: "trailvasan-30", name: "Trailvasan 30", city: "Oxberg–Mora", country: "Sverige", category: "trail", distanceKm: 30, aliases: ["vasaloppet", "trailvasan"], size: 2000, courses: [{ year: 2026, file: "trailvasan-30-2026.json" }] },
  { id: "helsingborg-marathon", name: "Helsingborg Marathon", city: "Helsingborg", country: "Sverige", category: "marathon", distanceKm: 42.195, aliases: ["hbgm", "maraton helsingborg"], size: 2000, courses: [{ year: 2026, file: "helsingborg-marathon-2026.json" }] },
  { id: "helsingborg-halvmarathon", name: "Helsingborg Half Marathon", city: "Helsingborg", country: "Sverige", category: "half", distanceKm: 21.0975, aliases: ["hbgm", "halvmaraton helsingborg"], size: 4000, courses: [{ year: 2026, file: "helsingborg-halvmarathon-2026.json" }] },
  { id: "premiarhalvan", name: "Premiärhalvan", city: "Stockholm", country: "Sverige", category: "half", distanceKm: 21.0975, aliases: ["adidas premiärhalvan", "djurgården"], size: 5000, courses: [{ year: 2026, file: "premiarhalvan-2026.json" }] },
  { id: "premiarmilen", name: "Premiärmilen", city: "Stockholm", country: "Sverige", category: "10k", distanceKm: 10, aliases: ["adidas premiärmilen", "norra djurgården"], size: 6000, courses: [{ year: 2025, file: "premiarmilen-2025.json" }] },
  { id: "uppsala-marathon", name: "Uppsala Marathon", city: "Uppsala", country: "Sverige", category: "marathon", distanceKm: 42.195, aliases: ["maraton uppsala"], size: 2000, courses: [{ year: 2026, file: "uppsala-marathon-2026.json" }] },
  { id: "uppsala-halvmarathon", name: "Uppsala Halvmarathon", city: "Uppsala", country: "Sverige", category: "half", distanceKm: 21.0975, aliases: ["halvmaraton uppsala", "uppsala marathon"], size: 3000, courses: [{ year: 2026, file: "uppsala-halvmarathon-2026.json" }] },
  { id: "fjallmaraton-45", name: "Fjällmaraton", city: "Årefjällen", country: "Sverige", category: "trail", distanceKm: 45, aliases: ["kia fjällmaraton", "fjällmaraton 45", "åre", "vålådalen"], size: 800, courses: [{ year: 2026, file: "fjallmaraton-45-2026.json" }] },
  { id: "fjallmaraton-27", name: "Fjällmaraton 27K", city: "Årefjällen", country: "Sverige", category: "trail", distanceKm: 27, aliases: ["salomon 27k", "fjällmaraton", "ottsjö", "åre"], size: 1000, courses: [{ year: 2026, file: "fjallmaraton-27-2026.json" }] },
  { id: "malmo-marathon", name: "Malmö Marathon", city: "Malmö", country: "Sverige", category: "marathon", distanceKm: 42.195, aliases: ["maraton malmö", "ribersborg"], size: 2000, courses: [{ year: 2026, file: "malmo-marathon-2026.json" }] },
  { id: "malmo-the-half", name: "Malmö Marathon The Half", city: "Malmö", country: "Sverige", category: "half", distanceKm: 21.0975, aliases: ["halvmaraton malmö", "the half"], size: 3000, courses: [{ year: 2026, file: "malmo-the-half-2026.json" }] },
  { id: "lidingoloppet-15", name: "Lidingöloppet 15", city: "Lidingö", country: "Sverige", category: "trail", distanceKm: 15, aliases: ["lidingöloppet", "tcs lidingöloppet 15 km"], size: 3000, courses: [{ year: 2026, file: "lidingoloppet-15-2026.json" }] },
  { id: "hasselbyloppet", name: "Hässelbyloppet", city: "Stockholm", country: "Sverige", category: "10k", distanceKm: 10, aliases: ["hässelby", "vällingby"], size: 3000, courses: [{ year: 2026, file: "hasselbyloppet-2026.json" }] },
  { id: "varvetmilen-goteborg", name: "Varvetmilen", city: "Göteborg", country: "Sverige", category: "10k", distanceKm: 10, aliases: ["varvetmilen göteborg", "göteborgsvarvet"], size: 10000, courses: [{ year: 2026, file: "varvetmilen-goteborg-2026.json" }] },
  { id: "varvetmilen-malmo", name: "Varvetmilen", city: "Malmö", country: "Sverige", category: "10k", distanceKm: 10, aliases: ["varvetmilen malmö"], size: 5000, courses: [{ year: 2026, file: "varvetmilen-malmo-2026.json" }] },
  { id: "varvetmilen-jonkoping", name: "Varvetmilen", city: "Jönköping", country: "Sverige", category: "10k", distanceKm: 10, aliases: ["varvetmilen jönköping"], size: 4000, courses: [{ year: 2026, file: "varvetmilen-jonkoping-2026.json" }] },
  { id: "goteborg-marathon", name: "Göteborg Marathon", city: "Göteborg", country: "Sverige", category: "marathon", distanceKm: 42.195, aliases: ["göteborgs maraton", "maraton göteborg", "solvikingarna", "slottsskogsvallen"], size: 1500, courses: [{ year: 2026, file: "goteborg-marathon-2026.json" }] },
  { id: "goteborg-marathon-halvmaraton", name: "Göteborg Marathon Halvmaraton", city: "Göteborg", country: "Sverige", category: "half", distanceKm: 21.0975, aliases: ["göteborg marathon", "halvmaraton göteborg", "solvikingarna"], size: 2000, courses: [{ year: 2026, file: "goteborg-marathon-halvmaraton-2026.json" }] },
  { id: "jonkoping-marathon", name: "Jönköping Marathon", city: "Jönköping", country: "Sverige", category: "marathon", distanceKm: 42.195, aliases: ["maraton jönköping", "vättern"], size: 800, courses: [{ year: 2026, file: "jonkoping-marathon-2026.json" }] },
  { id: "jonkoping-halvmarathon", name: "Jönköping Halvmarathon", city: "Jönköping", country: "Sverige", category: "half", distanceKm: 21.0975, aliases: ["jönköping marathon", "halvmaraton jönköping", "jönköping half marathon"], size: 1500, courses: [{ year: 2026, file: "jonkoping-halvmarathon-2026.json" }] },
  { id: "hostrusket-marathon", name: "Höstrusket", city: "Stockholm", country: "Sverige", category: "marathon", distanceKm: 42.195, aliases: ["höstrusket maraton", "norra djurgården", "lill-jansskogen", "hostrusket"], size: 1000, courses: [{ year: 2026, file: "hostrusket-marathon-2026.json" }] },
  { id: "hostrusket-halvmaraton", name: "Höstrusket Halvmaraton", city: "Stockholm", country: "Sverige", category: "half", distanceKm: 21.0975, aliases: ["höstrusket", "norra djurgården", "lill-jansskogen", "hostrusket"], size: 1500, courses: [{ year: 2026, file: "hostrusket-halvmaraton-2026.json" }] },
  { id: "a-stadsloppet", name: "Å-stadsloppet", city: "Örebro", country: "Sverige", category: "half", distanceKm: 21.0975, aliases: ["åstadsloppet", "a-stadsloppet", "halvmaraton örebro", "svartån", "wadköping"], size: 1500, courses: [{ year: 2026, file: "a-stadsloppet-2026.json" }] },
  { id: "6-sjoar-marathon", name: "6 sjöar", city: "Uppsala", country: "Sverige", category: "marathon", distanceKm: 42.195, aliases: ["sex sjöar", "6 sjöar maraton", "6 lakes", "fjällnora"], size: 200, courses: [{ year: 2026, file: "6-sjoar-marathon-2026.json" }] },
  { id: "6-sjoar-halvmarathon", name: "6 sjöar Halvmarathon", city: "Uppsala", country: "Sverige", category: "half", distanceKm: 21.0975, aliases: ["sex sjöar", "6 sjöar", "6 lakes"], size: 300, courses: [{ year: 2023, file: "6-sjoar-halvmarathon-2023.json" }] },
  { id: "lackovarvet", name: "Läckövarvet", city: "Lidköping", country: "Sverige", category: "half", distanceKm: 21.0975, aliases: ["läckö", "halvmaraton lidköping"], size: 800, courses: [{ year: 2026, file: "lackovarvet-2026.json" }] },
  { id: "strangnas-halvmaraton", name: "Strängnäs Halvmaraton", city: "Strängnäs", country: "Sverige", category: "half", distanceKm: 21.0975, aliases: ["halvmaraton strängnäs"], size: 500, courses: [{ year: 2025, file: "strangnas-halvmaraton-2025.json" }] },
  { id: "kustmaran", name: "Kustmaran", city: "Kristianopel", country: "Sverige", category: "marathon", distanceKm: 42.195, aliases: ["kustmaran kristianopel", "blekinge maraton"], size: 200, courses: [{ year: 2026, file: "kustmaran-2026.json" }] },
  { id: "kustmaran-halvmaraton", name: "Kustmaran Halvmaran", city: "Kristianopel", country: "Sverige", category: "half", distanceKm: 21.0975, aliases: ["kustmaran", "halvmaran kristianopel"], size: 300, courses: [{ year: 2026, file: "kustmaran-halvmaraton-2026.json" }] },
  { id: "berlin-marathon", name: "Berlin Marathon", city: "Berlin", country: "Tyskland", category: "marathon", distanceKm: 42.195, aliases: ["bmw berlin-marathon", "generali berlin-marathon", "berlin maraton"], size: 50000, courses: [{ year: 2026, file: "berlin-marathon-2026.json" }] },
  { id: "berlin-halvmarathon", name: "Berlin Half Marathon", city: "Berlin", country: "Tyskland", category: "half", distanceKm: 21.0975, aliases: ["generali berliner halbmarathon", "berlin halvmaraton"], size: 38000, courses: [{ year: 2026, file: "berlin-halvmarathon-2026.json" }] },
  { id: "copenhagen-marathon", name: "Copenhagen Marathon", city: "Köpenhamn", country: "Danmark", category: "marathon", distanceKm: 42.195, aliases: ["københavn marathon", "köpenhamn maraton", "cph marathon"], size: 15000, courses: [{ year: 2025, file: "copenhagen-marathon-2025.json" }] },
  { id: "copenhagen-half", name: "Copenhagen Half Marathon", city: "Köpenhamn", country: "Danmark", category: "half", distanceKm: 21.0975, aliases: ["cph half", "köpenhamn halvmaraton", "københavn halvmaraton"], size: 25000, courses: [{ year: 2026, file: "copenhagen-half-2026.json" }] },
  { id: "london-marathon", name: "London Marathon", city: "London", country: "Storbritannien", category: "marathon", distanceKm: 42.195, aliases: ["tcs london marathon", "london maraton"], size: 56000, courses: [{ year: 2026, file: "london-marathon-2026.json" }] },
  { id: "new-york-city-marathon", name: "New York City Marathon", city: "New York", country: "USA", category: "marathon", distanceKm: 42.195, aliases: ["tcs new york city marathon", "nyc marathon", "new york maraton"], size: 55000, courses: [{ year: 2026, file: "new-york-city-marathon-2026.json" }] },
  { id: "oslo-maraton", name: "Oslo Maraton", city: "Oslo", country: "Norge", category: "marathon", distanceKm: 42.195, aliases: ["dnb oslo maraton", "oslo marathon"], size: 4000, courses: [{ year: 2026, file: "oslo-maraton-2026.json" }] },
  { id: "helsinki-city-marathon", name: "Helsinki City Marathon", city: "Helsingfors", country: "Finland", category: "marathon", distanceKm: 42.195, aliases: ["helsingfors maraton", "helsinki marathon", "helsingin maraton"], size: 5000, courses: [{ year: 2026, file: "helsinki-city-marathon-2026.json" }] },
  { id: "helsinki-city-half", name: "Helsinki City Half", city: "Helsingfors", country: "Finland", category: "half", distanceKm: 21.0975, aliases: ["helsinki city run", "op uusimaa helsinki city run", "helsingfors halvmaraton", "helsingin puolimaraton", "helsinki half marathon"], size: 9000, courses: [{ year: 2026, file: "helsinki-city-half-2026.json" }] },
  { id: "hca-marathon", name: "H.C. Andersen Marathon", city: "Odense", country: "Danmark", category: "marathon", distanceKm: 42.195, aliases: ["hca marathon", "odense marathon", "odense maraton"], size: 2500, courses: [{ year: 2026, file: "hca-marathon-2026.json" }] },
  { id: "hamburg-marathon", name: "Hamburg Marathon", city: "Hamburg", country: "Tyskland", category: "marathon", distanceKm: 42.195, aliases: ["haspa marathon hamburg", "marathon hamburg", "hamburg maraton"], size: 18000, courses: [{ year: 2026, file: "hamburg-marathon-2026.json" }] },
  { id: "hamburg-halbmarathon", name: "Hamburg Halbmarathon", city: "Hamburg", country: "Tyskland", category: "half", distanceKm: 21.0975, aliases: ["haspa marathon hamburg halbmarathon", "hamburg half marathon", "hamburg halvmaraton"], size: 15000, courses: [{ year: 2026, file: "hamburg-halbmarathon-2026.json" }] },
  { id: "frankfurt-marathon", name: "Frankfurt Marathon", city: "Frankfurt", country: "Tyskland", category: "marathon", distanceKm: 42.195, aliases: ["mainova frankfurt marathon", "frankfurt maraton"], size: 14000, courses: [{ year: 2026, file: "frankfurt-marathon-2026.json" }] },
  { id: "koln-marathon", name: "Köln Marathon", city: "Köln", country: "Tyskland", category: "marathon", distanceKm: 42.195, aliases: ["generali köln marathon", "cologne marathon", "koeln marathon", "köln maraton"], size: 7000, courses: [{ year: 2024, file: "koln-marathon-2024.json" }] },
  { id: "koln-halbmarathon", name: "Köln Halbmarathon", city: "Köln", country: "Tyskland", category: "half", distanceKm: 21.0975, aliases: ["generali köln halbmarathon", "cologne half marathon", "koeln halbmarathon", "köln halvmaraton"], size: 15000, courses: [{ year: 2024, file: "koln-halbmarathon-2024.json" }] },
  { id: "munchen-marathon", name: "München Marathon", city: "München", country: "Tyskland", category: "marathon", distanceKm: 42.195, aliases: ["marathon münchen", "munich marathon", "muenchen marathon", "münchen maraton"], size: 10000, courses: [{ year: 2026, file: "munchen-marathon-2026.json" }] },
  { id: "munchen-halbmarathon", name: "München Halbmarathon", city: "München", country: "Tyskland", category: "half", distanceKm: 21.0975, aliases: ["marathon münchen halbmarathon", "munich half marathon", "muenchen halbmarathon", "münchen halvmaraton"], size: 18000, courses: [{ year: 2026, file: "munchen-halbmarathon-2026.json" }] },
  { id: "oslo-halvmaraton", name: "Oslo Halvmaraton", city: "Oslo", country: "Norge", category: "half", distanceKm: 21.0975, aliases: ["oslo half marathon", "dnb oslo maraton"], size: 10000, courses: [{ year: 2026, file: "oslo-halvmaraton-2026.json" }] },
  { id: "valencia-marathon", name: "Valencia Marathon", city: "Valencia", country: "Spanien", category: "marathon", distanceKm: 42.195, aliases: ["maratón valencia", "valencia maraton"], size: 35000, courses: [{ year: 2025, file: "valencia-marathon-2025.json" }] },
  { id: "barcelona-marathon", name: "Barcelona Marathon", city: "Barcelona", country: "Spanien", category: "marathon", distanceKm: 42.195, aliases: ["zurich marató barcelona", "barcelona maraton"], size: 20000, courses: [{ year: 2026, file: "barcelona-marathon-2026.json" }] },
  { id: "sevilla-marathon", name: "Sevilla Marathon", city: "Sevilla", country: "Spanien", category: "marathon", distanceKm: 42.195, aliases: ["zurich maratón de sevilla", "seville marathon", "sevilla maraton"], size: 13000, courses: [{ year: 2026, file: "sevilla-marathon-2026.json" }] },
];

export const RACE_CATEGORY_LABELS: Record<RaceCategory | "all", { sv: string; en: string }> = {
  all: { sv: "Alla", en: "All" },
  marathon: { sv: "Maraton", en: "Marathon" },
  half: { sv: "Halvmaraton", en: "Half marathon" },
  "10k": { sv: "10 km", en: "10K" },
  "5k": { sv: "5 km", en: "5K" },
  trail: { sv: "Terräng", en: "Trail" },
  ultra: { sv: "Ultra", en: "Ultra" },
  other: { sv: "Övrigt", en: "Other" },
};

// ---------- kundens land ----------
// Katalogen skrivs på svenska. Kunden ser ortnamnen på sitt språk, loppen i
// sitt eget land först, och exempelloppet kommer från sitt eget land.

/** Katalogens landsnamn → ISO-landskod (Shopifys country). */
const COUNTRY_CODE: Record<string, string> = {
  Sverige: "SE",
  Danmark: "DK",
  Finland: "FI",
  Tyskland: "DE",
  Norge: "NO",
  Storbritannien: "GB",
  USA: "US",
  Spanien: "ES",
};

export function raceCountryCode(race: Pick<RaceDef, "country">): string | null {
  return COUNTRY_CODE[race.country] ?? null;
}

/** Ortnamn som skrivs olika på kundens språk. Saknas språket: svenskan. */
const CITY_NAMES: Record<string, Partial<Record<string, string>>> = {
  Köpenhamn: { en: "Copenhagen", da: "København", fi: "Kööpenhamina", de: "Kopenhagen", fr: "Copenhague" },
  Helsingfors: { en: "Helsinki", da: "Helsinki", fi: "Helsinki", de: "Helsinki", fr: "Helsinki" },
  Göteborg: { en: "Gothenburg" },
  Sevilla: { en: "Seville", fr: "Séville" },
  Köln: { en: "Cologne", fi: "Köln", fr: "Cologne" },
  München: { en: "Munich", da: "München", fi: "München", fr: "Munich" },
};

export function localCityName(city: string, locale: string | null | undefined): string {
  const base = (locale ?? "sv").toLowerCase().split(/[-_]/)[0] ?? "sv";
  return CITY_NAMES[city]?.[base] ?? city;
}

/** Loppet med ortnamnet på kundens språk (för väljaren och tavlans ortrad). */
export function localizeRace(race: RaceDef, locale: string | null | undefined): RaceDef {
  const city = localCityName(race.city, locale);
  // Det svenska namnet finns kvar som sökord.
  return city === race.city ? race : { ...race, city, aliases: [...(race.aliases ?? []), race.city] };
}

/** Landskod när Shopify inte skickat något land: språkets hemland. */
export function countryForLocale(locale: string | null | undefined): string | null {
  const base = (locale ?? "").toLowerCase().split(/[-_]/)[0];
  return ({ sv: "SE", da: "DK", fi: "FI", de: "DE", fr: "FR" } as Record<string, string>)[base ?? ""] ?? null;
}

/** Lopp med bana: kundens eget land först, sedan största först (lika stora:
 *  i katalogordning). Utan land: största först. */
export function availableRaces(country?: string | null | readonly (string | null | undefined)[]): RaceDef[] {
  // Flera länder: det första väger tyngst (Shopify-landet, sedan språkets land).
  const homes = (Array.isArray(country) ? country : [country])
    .map((c) => (c ?? "").toUpperCase())
    .filter((c) => c !== "");
  const rank = (r: RaceDef) => {
    const i = homes.indexOf(raceCountryCode(r) ?? "");
    return i < 0 ? 0 : homes.length - i;
  };
  return RACE_CATALOG.filter((r) => r.courses.length > 0)
    .map((r, i) => ({ r, i, own: rank(r) }))
    .sort((a, b) => b.own - a.own || (b.r.size ?? 0) - (a.r.size ?? 0) || a.i - b.i)
    .map(({ r }) => r);
}

/** Senaste banan som gällde ett visst år (eller den nyaste). */
export function courseFor(race: RaceDef, year?: number | null): RaceCourse | null {
  const sorted = [...race.courses].sort((a, b) => b.year - a.year);
  if (!sorted.length) return null;
  if (!year) return sorted[0]!;
  return sorted.find((c) => c.year <= year) ?? sorted[sorted.length - 1]!;
}

/** Kategori utifrån distans (används för GPX och kundvagnsprodukt). */
export function categoryForDistance(km: number): RaceCategory {
  if (km >= 41.5 && km <= 43.5) return "marathon";
  if (km >= 20.6 && km <= 21.6) return "half";
  if (km >= 9.5 && km <= 10.6) return "10k";
  if (km >= 4.7 && km <= 5.3) return "5k";
  if (km > 43.5) return "ultra";
  return "other";
}

// ---------- produkter ----------
// Tre Shopify-produkter delar EN mall (lopartavla, produkten Löpartavla). Kundvagnen får alltid den
// produkt som matchar det valda loppets kategori — samma mönster som
// drinktavlorna.

export const RACE_MASTER_HANDLE = "lopartavla";

/** Produkter som läser sin layout från huvudmallen. */
export const RACE_TEMPLATE_ALIASES: Record<string, string> = {
  maratontavla: RACE_MASTER_HANDLE,
  halvmaratontavla: RACE_MASTER_HANDLE,
};

/** Förvalt filter i loppväljaren per produkt. */
export const RACE_DEFAULT_FILTER: Record<string, RaceCategory | "all"> = {
  maratontavla: "marathon",
  halvmaratontavla: "half",
  lopartavla: "all",
};

/** Exempellopp som visas direkt när produktsidan öppnas, så att tavlan inte
 *  är tom. Kunden måste ändå välja lopp eller fylla i något innan beställning
 *  (se raceStore.autoSelected). Övriga lopptavlor: inget exempel. */
export const RACE_DEFAULT_RACE: Record<string, string> = {
  maratontavla: "stockholm-marathon",
  halvmaratontavla: "goteborgsvarvet",
  lopartavla: "midnattsloppet-stockholm",
};

/** Exempellopp i kundens land. Saknas landet eller produkten: svenska
 *  exemplet ovan. Halvmaratontavlan i Finland får ett finskt exempel när ett
 *  finskt halvmaraton finns i katalogen. */
export const RACE_DEFAULT_RACE_BY_COUNTRY: Record<string, Partial<Record<string, string>>> = {
  DK: { maratontavla: "copenhagen-marathon", halvmaratontavla: "copenhagen-half", lopartavla: "copenhagen-half" },
  FI: { maratontavla: "helsinki-city-marathon", halvmaratontavla: "helsinki-city-half", lopartavla: "helsinki-city-half" },
  DE: { maratontavla: "berlin-marathon", halvmaratontavla: "berlin-halvmarathon", lopartavla: "berlin-halvmarathon" },
  NO: { maratontavla: "oslo-maraton", halvmaratontavla: "oslo-halvmaraton", lopartavla: "oslo-halvmaraton" },
  GB: { maratontavla: "london-marathon", lopartavla: "london-marathon" },
  ES: { maratontavla: "valencia-marathon", lopartavla: "valencia-marathon" },
  US: { maratontavla: "new-york-city-marathon", lopartavla: "new-york-city-marathon" },
};

/** Lopp från en djuplänk (?race=<id>), bara om loppet har en ritad bana. */
export function raceFromParam(value: string | null | undefined): RaceDef | null {
  const id = (value ?? "").trim().toLowerCase();
  if (!/^[a-z0-9-]{2,64}$/.test(id)) return null;
  return availableRaces().find((r) => r.id === id) ?? null;
}

/** Exempelloppet för en produkt (i kundens land om det finns), eller null. */
export function defaultRaceFor(
  handle: string | null | undefined,
  country?: string | null | readonly (string | null | undefined)[],
): RaceDef | null {
  const key = handle ?? "";
  if (!RACE_DEFAULT_RACE[key]) return null;
  // Flera länder = i turordning (t.ex. Shopify-landet, sedan språkets land):
  // en österrikisk kund på tyska får Berlin i stället för Stockholm.
  const countries = Array.isArray(country) ? country : [country];
  for (const c of countries) {
    const id = c ? RACE_DEFAULT_RACE_BY_COUNTRY[c.toUpperCase()]?.[key] : undefined;
    const race = id ? raceFromParam(id) : null;
    if (race) return race;
  }
  return raceFromParam(RACE_DEFAULT_RACE[key]);
}

export function productHandleForCategory(category: RaceCategory): string {
  if (category === "marathon") return "maratontavla";
  if (category === "half") return "halvmaratontavla";
  return RACE_MASTER_HANDLE;
}

// ---------- banfiler ----------
// Två format stöds: kompakt banfil (.json, se tools/route-extract.mjs) med
// Google encoded polyline (1e5) + höjd i hela meter, och GeoJSON (.geojson).

function decodeValues(str: string): number[] {
  const out: number[] = [];
  let i = 0;
  while (i < str.length) {
    let shift = 0, result = 0, b: number;
    do {
      b = str.charCodeAt(i++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20 && i < str.length);
    out.push(result & 1 ? ~(result >> 1) : result >> 1);
  }
  return out;
}

export function decodePolyline(str: string): LngLat[] {
  const d = decodeValues(str);
  const out: LngLat[] = [];
  let lat = 0, lng = 0;
  for (let i = 0; i + 1 < d.length; i += 2) {
    lat += d[i]!;
    lng += d[i + 1]!;
    out.push([lng / 1e5, lat / 1e5]);
  }
  return out;
}

export function decodeElevation(str: string): number[] {
  let v = 0;
  return decodeValues(str).map((dv) => (v += dv));
}

interface CompactCourse {
  v: 1;
  poly: string;
  ele?: string | null;
}

/** Tolka en kompakt banfil. */
export function routeFromCompact(json: CompactCourse, distanceKm: number): RaceRoute {
  const coords = decodePolyline(json.poly);
  if (coords.length < 2) throw new Error("Banfilen saknar en giltig linje.");
  const ele = json.ele ? decodeElevation(json.ele) : null;
  return {
    coords,
    ele: ele && ele.length === coords.length ? ele : null,
    distanceKm,
    bbox: boundsOf(coords),
  };
}

interface CourseFeature {
  type: "Feature";
  geometry: { type: "LineString"; coordinates: Array<[number, number] | [number, number, number]> };
}

/** Tolka en banfil (GeoJSON Feature/FeatureCollection med en LineString). */
export function routeFromGeoJson(json: unknown, distanceKm: number): RaceRoute {
  const feat: CourseFeature | undefined =
    (json as { type?: string })?.type === "FeatureCollection"
      ? (json as { features: CourseFeature[] }).features?.[0]
      : (json as CourseFeature);
  const raw = feat?.geometry?.type === "LineString" ? feat.geometry.coordinates : null;
  if (!raw || raw.length < 2) throw new Error("Banfilen saknar en giltig linje.");
  const coords: LngLat[] = raw.map((c) => [c[0], c[1]]);
  const hasEle = raw.every((c) => c.length >= 3 && Number.isFinite(c[2]));
  return {
    coords,
    ele: hasEle ? raw.map((c) => c[2] as number) : null,
    distanceKm,
    bbox: boundsOf(coords),
  };
}

export async function loadCourse(race: RaceDef, year?: number | null): Promise<RaceRoute> {
  const course = courseFor(race, year);
  if (!course) throw new Error(`Ingen bana ritad för ${race.name} ännu.`);
  const res = await fetch(`/races/${course.file}`);
  if (!res.ok) throw new Error(`Kunde inte hämta banan för ${race.name}.`);
  const json = await res.json();
  return json && typeof json.poly === "string"
    ? routeFromCompact(json as CompactCourse, race.distanceKm)
    : routeFromGeoJson(json, race.distanceKm);
}
