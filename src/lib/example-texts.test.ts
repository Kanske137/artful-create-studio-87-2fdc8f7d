// Mallens exempel får aldrig tryckas av misstag (24 dec 2026): namn, datum och
// andra uppgifter måste bytas, tas bort eller bekräftas i alla mallar. En kund
// som bara väljer datum och plats på stjärnhimlen ska kunna beställa, och
// canvas i stjärnhimlarna visar stjärnorna i stället för en platshållare.
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import i18n from "@/i18n";
import type { ProductConfig } from "@/lib/product-config";
import type { Template, TemplateLayer } from "@/lib/template-schema";
import { useEditorStore } from "@/stores/editorStore";
import { ANATOMY_SEEDS } from "@/lib/anatomy/seed-anatomy";
import { applyChemLoveSeed, applyPeriodicSeed } from "@/lib/elements/seed-template";
import { applyAbcSeed, applyLetterPosterSeed, applyNameBoardSeed } from "@/lib/kids/seed-template";
import { applyMoleculeSeed } from "@/lib/molecules/seed-template";
import { applyBirdsSeed } from "@/lib/nature/seed-birds";
import { applyCatchSeed } from "@/lib/nature/seed-catch";
import { applyFlowersSeed } from "@/lib/nature/seed-flowers";
import { applyLandskapSeed } from "@/lib/nature/seed-landskap";
import { applySpeciesSeed } from "@/lib/nature/seed-template";
import { PLACE_SEEDS } from "@/lib/places/seed-places";
import { applyRaceSeed } from "@/lib/race/seed-template";
import { applySportSeed, SPORT_SEEDS, type SportSeedKey } from "@/lib/sport/seed-templates";
import { useRaceStore } from "@/stores/raceStore";
import { isExampleText, markExampleTexts } from "./example-texts";
import { canConfirmOrderBlock } from "./order-block";
import { getActiveLayoutBlock } from "./template-schema";
import { resolveTemplate } from "./template-migrate";

vi.mock("@/lib/analytics", () => ({ track: vi.fn(), trackIfInteracted: vi.fn(), ensureSession: vi.fn() }));

const base: Template = {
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
};

const SEEDS: Record<string, () => Template> = {
  ...Object.fromEntries((Object.keys(SPORT_SEEDS) as SportSeedKey[]).map((k) => [k, () => applySportSeed(base, k)])),
  ...Object.fromEntries(Object.entries(ANATOMY_SEEDS).map(([k, v]) => [k, () => v.apply(base)])),
  periodic: () => applyPeriodicSeed(base),
  chemLove: () => applyChemLoveSeed(base),
  letter: () => applyLetterPosterSeed(base),
  nameBoard: () => applyNameBoardSeed(base),
  abc: () => applyAbcSeed(base),
  molecule: () => applyMoleculeSeed(base),
  species: () => applySpeciesSeed(base),
  flowers: () => applyFlowersSeed(base),
  landskap: () => applyLandskapSeed(base),
  catch: () => applyCatchSeed(base),
  birds: () => applyBirdsSeed(base),
};

/** Rubriker, etiketter och värden i startmallarna som får tryckas som de är.
 *  Ny text i en startmall hamnar i det här testet: lägg den här om den passar
 *  alla kunder, annars i example-texts.ts (eller flagga raden i mallen). */
const FINE_AS_IS = new Set([
  "1",
  "10",
  "105 × 68 m",
  "11",
  "180 km",
  "2",
  "226 km",
  "3",
  "3 km",
  "3,8 km",
  "30 km",
  "315 km",
  "4",
  "42,2 km",
  "438",
  "5",
  "6",
  "64",
  "7",
  "78",
  "8",
  "82",
  "86",
  "87",
  "89",
  "9",
  "90 km",
  "90+2'  Slutsignal",
  "91",
  "Akademisk avhandling",
  "Analys av ett namn",
  "Bästa laget, bästa kompisarna",
  "Collectio anatomica",
  "Dagen vi träffades",
  "Dexter",
  "Ditt första hjärtslag",
  "Dribbling",
  "Drömelvan",
  "Du gör mig lycklig",
  "Du är mitt syre",
  "Där vi står varannan söndag",
  "Där våra rötter möts",
  "En dag att minnas",
  "Ett tvärsnitt av allt han tänker på",
  "Familjen",
  "Familjens herbarium",
  "Familjens händer",
  "Familjens ögon",
  "Fart",
  "Fyra lopp, fyra årstider",
  "Fysik",
  "Fångad och släppt",
  "Fångstbevis",
  "Försvar",
  "Grundämnen",
  "Grundämnenas periodiska system",
  "Gräs",
  "Guldbröllop",
  "Hand PA  ·  vänster",
  "Hej, lilla du",
  "Hemligheten bakom vänsterfoten",
  "Här växte jag upp",
  "Invigd",
  "Ja!",
  "Kapacitet",
  "Lidingöloppet",
  "Mamma",
  "Mammas bukett",
  "Mammas hjärta",
  "Matcher",
  "Med hjärtat på rätt ställe",
  "Med plats för oss alla",
  "Medalj",
  "Men först kaffe",
  "Min första cup",
  "Mina arenor",
  "Mormors pressade blommor",
  "Mormors trädgård",
  "MÅL I SERIEN",
  "Mål",
  "Mått",
  "Pappa",
  "Pappas hjärna",
  "Passning",
  "Personligt rekord",
  "Rawr betyder jag älskar dig",
  "Salus aegroti suprema lex",
  "Sammansatt av",
  "Silverbröllop",
  "Sinister",
  "Skott",
  "Svenska fåglar",
  "Sälen – Mora · 90 km",
  "Säsonger",
  "Tab. I — ett namn i det periodiska systemet",
  "Tab. II — Vid fågelbordet",
  "Tab. IV",
  "Tab. VII",
  "Tack för alla skjutsar till träningen",
  "Triathlon · Långdistans",
  "Tränaren: \"Omöjlig att stoppa\"",
  "Två blickar, en riktning",
  "Underlag",
  "Vansbrosimningen",
  "Vasaloppet",
  "Vi blommar tillsammans",
  "Vi har kemi",
  "Vi sitter på samma gren",
  "Välkommen till världen",
  "Världens bästa pappa",
  "Vätternrundan",
  "Vår molekyl",
  "Våra födelseblommor",
  "Våra hjärtan slår i samma takt",
  "Våra rötter",
  "av",
  "choklad gör allt bättre",
  "kommer att offentligen försvaras",
  "som åkte Vasaloppet",
  "Årets genombrott",
]);

const st = () => useEditorStore.getState();
const load = (handle: string, template: Template, productType = "posters") => {
  useEditorStore.setState({ config: null, template: null, layoutId: null, orientation: "portrait", photoSources: {}, confirmedExamples: {} });
  st().setConfig({
    id: handle,
    shopify_handle: handle,
    template_slug: handle,
    title: handle,
    product_type: productType,
    layouts: {},
    map_styles: [],
    text_config: { fonts: ["Inter"], maxChars: 160, defaultFont: "Inter" },
    sizes: [],
    gelato_sku_map: {},
    template,
  } as unknown as ProductConfig);
};
const reason = () => st().orderBlockReason();
const fields = () => st().orderBlockDetails()?.targets.map((x) => x.labelKey ?? x.label) ?? [];
const layouts = (t: Template) => ["default", ...t.extraLayouts.map((x) => x.id)];

const locks = (o: Partial<TemplateLayer["locks"]> = {}) => ({ position: true, style: true, shape: true, visibility: true, size: true, move: true, content: false, font: true, ...o });
const rect = { xPct: 8, yPct: 70, wPct: 84, hPct: 10, rotation: 0 };
const text = (id: string, name: string, value: string, extra: Record<string, unknown> = {}) =>
  ({ id, name, type: "text", ...rect, zIndex: 4, locks: locks(), defaults: { font: "Inter", text: value, align: "center", color: "#111111", fontSizePt: 20, ...extra } }) as unknown as TemplateLayer;
const withLayers = (layers: TemplateLayer[], extra: Partial<Template> = {}): Template => ({
  ...base,
  defaultLayout: {
    portrait: { aspect: "3:4", background: { color: "#FFFFFF" }, layers },
    landscape: { aspect: "4:3", background: { color: "#FFFFFF" }, layers },
  },
  ...extra,
});

describe("isExampleText", () => {
  it("känner igen uppgifter om kunden i de äldre mallarna", () => {
    for (const s of [
      "BUDDY", "2024", "Familjen Andersson", "Tillsammans 2024", "Est. 2018", "Stockholm 2024", "ROSIE", "Vår första bil",
      "GÖTEBORG · 1987", "ICON", "EDITION · 2024", "KAPTEN ALEXANDER", "SUPER-BELLA", "MMXXIV", "Anna & Erik", "12 juni 2024",
      "[[city]] · 12 juni 2024", "15.10.2024", "kl. 14:32  ·  3 450 g  ·  51 cm", "1999 — 2024", "Storgatan 12", "SEDAN 2018",
      "[[city]] · 2019", "En sommar i skärgården", "JULI 2024", "1:12:45", "15.00", "7 år",
    ]) {
      expect(isExampleText(s), s).toBe(true);
    }
    expect(isExampleText("25", "years")).toBe(true);
    expect(isExampleText("9", "fk-number")).toBe(true);
  });

  it("låter rubriker, titlar, recept och kartans egna texter vara", () => {
    for (const s of [
      "Bästa vän", "PORTRÄTT", "FAMILJ", "Hans Majestät", "Rex Tenebrarum", "VÄKTERSKAN", "Staden behöver en hjälte.",
      "ARTHENA COMICS  ·  NR 1", "EN KÄRLEKSSAGA", "För alltid och en dag", "VÅR BRÖLLOPSDAG", "VÄLKOMMEN TILL VÄRLDEN", "Våra minnen",
      "[[city]]", "[[city]]\n[[date]]\n[[coords]]", "APEROL SPRITZ", "6 CL APEROL  ·  9 CL PROSECCO  ·  3 CL SODAVATTEN", "90 km", "105 × 68 m", "9",
    ]) {
      expect(isExampleText(s), s).toBe(false);
    }
  });
});

describe("startmallarna", () => {
  for (const [key, seed] of Object.entries(SEEDS)) {
    it(`${key}: varje text som kunden kan ändra är antingen exempel eller godkänd`, () => {
      const t = seed();
      const unknown = new Set<string>();
      for (const id of layouts(t)) {
        const block = getActiveLayoutBlock(t, "posters", id);
        for (const l of [...block.portrait.layers, ...block.landscape.layers]) {
          if (l.type !== "text" || l.locks.content || l.defaults.sumTimesOf?.length || !l.defaults.text.trim()) continue;
          if (!isExampleText(l.defaults.text, l.id) && !FINE_AS_IS.has(l.defaults.text)) unknown.add(`${l.id}: ${l.defaults.text}`);
        }
      }
      expect([...unknown]).toEqual([]);
    });
  }

  it("platserna flaggar sina exempel själva, så att ”Hemma i Örebro” får stå kvar", () => {
    const t = PLACE_SEEDS.placeOrebro.apply(base);
    expect(markExampleTexts(t)).toBe(t);
  });
});

describe("beställningsspärren i alla startmallar och stilar", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("sv");
  });

  for (const [key, seed] of Object.entries(SEEDS)) {
    it(`${key}: exemplen spärrar tills de bytts eller bekräftats`, () => {
      const t = seed();
      for (const id of layouts(t)) {
        load(key, t);
        st().setLayoutId(id);
        // Foton (fotbollskortet, lagtavlan) krävs före texterna.
        if (/^photo/.test(reason() ?? "")) continue;
        // Matchens stjärnhimmel visar matchdagen.
        if (reason() === "starDate") {
          for (const x of st().orderBlockDetails()!.targets) st().patchStarmapLayer(x.layerId, { dateISO: "2026-05-30" });
        }
        // Stilar med bara allmänna texter ("Du gör mig lycklig") kräver ett eget val.
        if (reason() === "customize") {
          st().confirmExamples();
          expect(reason(), id).toBeNull();
          continue;
        }
        expect(reason(), id).toBe("exampleTexts");
        const texts = st().orderBlockDetails()!.targets.filter((x) => x.section === "text");
        for (const x of texts) st().setLayerText(x.layerId, "Vår egen text");
        expect(st().orderBlockDetails()?.targets.filter((x) => x.section === "text") ?? [], id).toEqual([]);
        // Namnlistorna (blommor, fångst, fåglar, anatomi) bekräftas.
        st().confirmExamples();
        expect(reason(), id).toBeNull();
      }
    });
  }
});

describe("kunden kan svara att exemplet stämmer", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("sv");
  });

  const pet = withLayers([
    { id: "photo", name: "Foto", type: "photo", xPct: 10, yPct: 5, wPct: 80, hPct: 60, rotation: 0, zIndex: 1, locks: locks(), defaults: { shape: "rect", fit: "cover" } } as unknown as TemplateLayer,
    text("name", "Namn", "BELLA"),
    text("subtitle", "Underrubrik", "Bästa vän"),
    text("year", "År", "2024"),
  ]);

  it("ett uppladdat foto räcker inte: hundens namn och året måste bytas", () => {
    load("husdjursportratt", pet);
    expect(reason()).toBe("photo");
    useEditorStore.setState({ photoSources: { photo: { url: "blob:x" } } as never });
    expect(reason()).toBe("exampleTexts");
    expect(fields()).toEqual(["Namn", "År"]);
    st().setLayerText("name", "Sixten");
    expect(fields()).toEqual(["År"]);
    // Rader utan av/på-knapp tas bort genom att texten töms.
    st().setLayerText("year", "");
    expect(reason()).toBeNull();
  });

  it("en hund får heta Bella", () => {
    load("husdjursportratt", pet);
    useEditorStore.setState({ photoSources: { photo: { url: "blob:x" } } as never });
    st().confirmExamples();
    expect(reason()).toBeNull();
    // Bekräftelsen gäller det som visades, inte allt som skrivs i fältet sedan.
    st().setLayerText("name", "Sixten");
    st().setLayerText("name", "BELLA");
    expect(reason()).toBeNull();
  });

  it("exemplen känns igen även när mallen visas på danska", async () => {
    await i18n.changeLanguage("da");
    load("matchtavla", applySportSeed(base, "matchtavla"));
    expect(reason()).toBe("exampleTexts");
    expect(st().layerValues["mt-home"]).toMatchObject({ text: "Bøgely IF" });
    await i18n.changeLanguage("sv");
  });
});

describe("löpartavlorna", () => {
  it("”Ditt namn” kan inte tryckas: namnet fylls i eller stängs av", async () => {
    await i18n.changeLanguage("sv");
    load("maratontavla", applyRaceSeed(base));
    useRaceStore.setState({
      route: { points: [], ele: null, distanceKm: 42.2 } as never,
      autoSelected: false,
      fields: { ...useRaceStore.getState().fields, title: "Stockholm Marathon", city: "Stockholm", dateISO: "2026-05-30", runnerName: "", customLine: "" },
    });
    expect(reason()).toBe("exampleTexts");
    expect(st().orderBlockDetails()!.section).toBe("loppinfo");
    expect(fields()).toEqual(["Namn"]);
    // Det finns inget att bekräfta i ett tomt fält.
    expect(canConfirmOrderBlock(st().orderBlockDetails()!)).toBe(false);
    useRaceStore.getState().setField("runnerName", "Ingrid Öst");
    expect(reason()).toBeNull();
    useRaceStore.getState().setField("runnerName", " ");
    expect(reason()).toBe("exampleTexts");
    st().setLayerVisible(st().orderBlockDetails()!.targets[0]!.layerId, false);
    expect(reason()).toBeNull();
    useRaceStore.setState({ route: null });
  });
});

describe("karttavlan", () => {
  const map = { id: "map", name: "Karta", type: "map", xPct: 10, yPct: 5, wPct: 80, hPct: 60, rotation: 0, zIndex: 1, locks: locks({ position: false, style: false }), defaults: { center: [18.0686, 59.3293], zoom: 12, styleId: "light-v11", shape: "rect", showLabels: false, placeName: "Stockholm, Sverige", city: "Stockholm", country: "Sverige" } } as unknown as TemplateLayer;
  const city = text("city", "Ort", "[[city]]", { linkedMapLayerId: "map", linkedTokens: ["city"] });

  it("den som bor i Stockholm kan behålla mallens karta", () => {
    load("karttavla", withLayers([map, city]));
    expect(reason()).toBe("customize");
    st().confirmExamples();
    expect(reason()).toBeNull();
  });

  it("i stilar med flera kartor ska varje karta visa kundens plats", () => {
    load("dar-vi-traffades", withLayers([map, { ...map, id: "map2", name: "Karta 2" } as TemplateLayer, text("t", "Rubrik", "Där vi träffades")]));
    expect(fields()).toEqual(["Karta", "Karta 2"]);
    st().applyPlaceToLayer("map", { placeName: "Örebro, Sverige", city: "Örebro", country: "Sverige", center: [15.2134, 59.2753] } as never);
    expect(fields()).toEqual(["Karta 2"]);
  });
});

describe("namnlistorna", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("sv");
  });

  it("födelseblommor: ett kvarglömt exempelnamn i listan spärrar", () => {
    load("fodelseblommor", SEEDS.flowers!());
    const id = st().templateLayers().find((l) => l.type === "flowers")!.id;
    for (const x of st().orderBlockDetails()!.targets) if (x.section === "text") st().setLayerText(x.layerId, "Familjen Öst");
    expect(fields()).toEqual(["examples.flowers"]);
    st().setFlowersPeople([id], [{ name: "Ingrid", month: 3 }, { name: "Erik", month: 8 }]);
    expect(fields()).toEqual(["examples.flowers"]);
    st().setFlowersPeople([id], [{ name: "Ingrid", month: 3 }, { name: "Bo", month: 8 }]);
    expect(reason()).toBeNull();
  });

  it("fångsten: datum och mått måste vara kundens, men sjön får heta samma", () => {
    load("fisktavla", SEEDS.catch!());
    const layers = st().templateLayers().filter((l) => l.type === "catch");
    for (const x of st().orderBlockDetails()!.targets) if (x.section === "text") st().setLayerText(x.layerId, "En fin dag");
    expect(fields()).toEqual(["examples.catch"]);
    st().setCatch(layers.map((l) => l.id), [{ species: "gadda", weight: 6.2, length: 88, date: "2026-07-02", place: "Vänern" }], "Bo");
    expect(reason()).toBeNull();
  });

  it("anatomi: exempelnamnen är marknadens, och känns igen där också", async () => {
    await i18n.changeLanguage("da");
    load("rontgentavla", ANATOMY_SEEDS.xray.apply(base));
    const family = st().template!.extraLayouts.find((x) => /händer|hænder/i.test(x.name))!;
    st().setLayoutId(family.id);
    expect(fields()).toContain("examples.people");
    await i18n.changeLanguage("sv");
  });
});

describe("stjärnhimlen", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("sv");
  });

  const star = { id: "starmap", name: "Stjärnhimmel", type: "starmap", xPct: 11, yPct: 6.5, wPct: 78, hPct: 55.5, rotation: 0, zIndex: 2, locks: locks({ position: false, style: false, shape: false }), defaults: { center: [18.0686, 59.3293], bgColor: "#0B1830", dateISO: "2000-01-01", showGrid: false, timeHHMM: "22:00", lineColor: "#7E93B8", placeName: "Stockholm", starColor: "#FFFFFF", showConstellations: true } } as unknown as TemplateLayer;
  const caption = text("caption", "Text", "[[city]]\n[[date]]\n[[coords]]", { linkedMapLayerId: "starmap", linkedTokens: ["city", "date", "coordinates"] });
  const poster = withLayers([star, caption]);

  it("kräver kundens datum, och sedan går det att beställa utan att ändra texten", () => {
    load("stjarnhimmelsposter", poster);
    expect(reason()).toBe("starDate");
    expect(st().orderBlockDetails()!.section).toBe("stjarnhimmel");
    st().setLayerText("caption", "Vår natt");
    expect(reason()).toBe("starDate");
    load("stjarnhimmelsposter", poster);
    st().patchStarmapLayer("starmap", { dateISO: "2021-08-14" });
    expect(reason()).toBeNull();
  });

  it("canvas visar stjärnhimlen när mallens canvaslayout är en gammal platshållare", () => {
    const stub = [text("a", "Text 1", "Stjärnhimmel"), text("b", "Text 2", "Funktion kommer snart")];
    const raw = {
      ...poster,
      productOptions: { ...poster.productOptions, canvas: { enabled: true, allowedSizes: ["30x40"], allowedDepths: ["2cm"] } },
      canvasLayout: { portrait: { aspect: "3:4", background: { color: "#0B1830" }, layers: stub }, landscape: { aspect: "4:3", background: { color: "#0B1830" }, layers: stub } },
    };
    const { template } = resolveTemplate({ template_slug: "x" } as unknown as ProductConfig, raw);
    const canvas = getActiveLayoutBlock(template, "canvas", null);
    expect(canvas.portrait.layers.map((l) => l.type)).toEqual(["starmap", "text"]);
    expect(JSON.stringify(canvas)).not.toContain("kommer snart");
  });
});
