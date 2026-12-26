// Raderna som hör ihop med kundens val följer det, på alla språk, i mallar som
// redan är publicerade: samma väg som i editorn (setConfig → panelens val →
// det som ritas). Kundens egen text rörs aldrig, och en rad som är ifylld med
// kundens egna uppgifter spärrar inte beställningen som ett exempel.
import { beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import type { ProductConfig } from "@/lib/product-config";
import { getAllLayouts, templateSchema, type Template } from "@/lib/template-schema";
import { TEMPLATE_STRINGS } from "@/i18n/template-strings";
import { ANATOMY_SEEDS } from "@/lib/anatomy/seed-anatomy";
import { applyMoleculeSeed } from "@/lib/molecules/seed-template";
import { MOLECULES } from "@/lib/molecules/data";
import { MOLECULE_LINES } from "@/lib/molecules/lines";
import { useEditorStore } from "@/stores/editorStore";
import { CHOICE_TEXT_KEYS, markChoiceTexts, MOTIF_LINES, MOTIF_TITLES, withChoiceTexts, type ChoiceTextKey } from "./choice-texts";
import { applyCustomerChoices } from "./customer-choices";
import type { AnatomyChoice } from "./anatomy/apply";

vi.mock("@/lib/analytics", () => ({ track: vi.fn(), trackIfInteracted: vi.fn(), ensureSession: vi.fn() }));

const LANGS = ["sv", "en", "da", "fi", "de", "fr"] as const;
type Lang = (typeof LANGS)[number];
const base: Template = templateSchema.parse({ version: 1, publishedAt: null, productOptions: { poster: { enabled: true, allowedSizes: ["30x40"], allowedFrames: ["Ingen"] } }, orientations: ["portrait", "landscape"], defaultLayout: { portrait: { aspect: "3:4", background: { color: "#FFFFFF" }, layers: [] }, landscape: { aspect: "4:3", background: { color: "#FFFFFF" }, layers: [] } }, sizeOverrides: {}, extraLayouts: [], contentVariants: [] });

const st = () => useEditorStore.getState();
async function open(template: Template, svStyle: string, lang: Lang) {
  await i18n.changeLanguage(lang);
  const config = { id: "t", shopify_handle: "t", template_slug: "t", title: "t", product_type: "posters", layouts: {}, map_styles: [], text_config: { fonts: ["Inter"], maxChars: 40, defaultFont: "Inter" }, sizes: [], gelato_sku_map: {}, template } as unknown as ProductConfig;
  useEditorStore.setState({ config: null, template: null, layoutId: null, layerValues: {}, confirmedExamples: {} });
  st().setConfig(config);
  const i = getAllLayouts(template).findIndex((l) => l.name === svStyle);
  if (i < 0) throw new Error(`stilen ${svStyle} saknas`);
  st().setLayoutId(getAllLayouts(st().template!)[i]!.id);
}
/** Texterna som tavlan visar. */
const shown = () => applyCustomerChoices(st().templateLayers(), st().layerValues, i18n.language).flatMap((l) => (l.type === "text" ? [l.defaults.text] : []));
const anatomyId = () => st().templateLayers().find((l) => l.type === "anatomy")!.id;
const moleculeId = () => st().templateLayers().find((l) => l.type === "molecule")!.id;
const choose = (c: AnatomyChoice) => st().setAnatomy([anatomyId()], c);

beforeEach(async () => {
  await i18n.changeLanguage("sv");
});

describe("märkningen", () => {
  it("hittar varje sorts rad i startmallarna", () => {
    const found = new Set<string>();
    const all = [...Object.values(ANATOMY_SEEDS).map((s) => s.apply(base)), applyMoleculeSeed(base)];
    for (const t of all.map(markChoiceTexts)) {
      for (const b of [t.defaultLayout, ...t.extraLayouts.map((x) => x.defaultLayout)]) {
        for (const l of [...b.portrait.layers, ...b.landscape.layers]) if (l.type === "text" && l.defaults.choiceText) found.add(l.defaults.choiceText);
      }
    }
    expect([...found].sort()).toEqual([...CHOICE_TEXT_KEYS].sort());
  });

  it("rör inte mallar utan sådana rader", () => {
    expect(markChoiceTexts(base)).toBe(base);
  });

  it("har motivets ord i mallarnas översättningar, så att bytet alltid träffar", () => {
    for (const lang of LANGS.filter((l) => l !== "sv")) {
      const dict = TEMPLATE_STRINGS[lang]!;
      expect(dict["Med hjärtat på rätt ställe"], lang).toBe(MOTIF_LINES.heart![lang]);
      expect(MOTIF_TITLES.lungs.map((x) => x[lang]), lang).toContain(dict["Specialist i lungmedicin"]);
      expect(dict["Specialist i neurologi  ·  Örebro 2027"], lang).toMatch(new RegExp(MOTIF_TITLES.brain.map((x) => x[lang]).join("|")));
    }
  });
});

describe("röntgenhanden", () => {
  const xray = ANATOMY_SEEDS.xray.apply(base);

  it("visar förnamnet och åldern som kunden skrev, på alla språk", async () => {
    const years: Record<Lang, string> = { sv: "9 år", en: "9 years", da: "9 år", fi: "9 vuotta", de: "9 Jahre", fr: "9 ans" };
    for (const lang of LANGS) {
      for (const style of ["Handen", "Liggande med text"]) {
        await open(xray, style, lang);
        choose({ people: [{ name: "Charlotte Berg", age: 9, female: true }] });
        expect(shown(), `${lang} ${style}`).toContain("Charlotte");
        expect(shown(), `${lang} ${style}`).toContain(years[lang]);
      }
    }
  });

  it("låter mallens namn och ålder stå tills kunden har skrivit egna", async () => {
    await open(xray, "Handen", "sv");
    expect(shown()).toEqual(expect.arrayContaining(["Elsa", "Sju år och tre månader"]));
    choose({ people: [{ name: "Elsa Lindgren", age: 7, female: true }] });
    expect(shown()).toEqual(expect.arrayContaining(["Elsa", "Sju år och tre månader"]));
  });

  it("spärrar inte på namnet när det är kundens", async () => {
    await open(xray, "Handen", "sv");
    const targets = () => (st().orderBlockDetails()?.targets ?? []).map((t) => t.label);
    expect(targets()).toEqual(expect.arrayContaining(["Namn", "Egen rad"]));
    choose({ people: [{ name: "Charlotte Berg", age: 9, female: true }] });
    expect(st().orderBlockDetails()).toBeNull();
  });

  it("rör aldrig kundens egen text", async () => {
    await open(xray, "Handen", "sv");
    const line = st().templateLayers().find((l) => l.type === "text" && l.defaults.choiceText === "hand-age")!;
    st().setLayerText(line.id, "Vår modiga tjej");
    choose({ people: [{ name: "Charlotte Berg", age: 9, female: true }] });
    const v = st().layerValues[line.id];
    expect(v?.kind === "text" && v.overrideText).toBe("Vår modiga tjej");
  });

  it("räknar om åldrarna i pappans och barnets rad", async () => {
    const want: Record<Lang, string> = { sv: "Pappa Erik 41 år  ·  Elsa 5 månader", en: "Dad Erik, 41  ·  Elsa, 5 months", da: "Far Erik 41 år  ·  Elsa 5 måneder", fi: "Isä Erik 41 v  ·  Elsa 5 kuukautta", de: "Papa Erik, 41  ·  Elsa, 5 Monate", fr: "Papa Erik, 41 ans  ·  Elsa, 5 mois" };
    for (const lang of LANGS) {
      await open(xray, "Hej, lilla du", lang);
      const names = shown().find((t) => /Erik|·/.test(t))!;
      choose({ people: [{ name: "Erik", age: 41 }, { name: "Elsa", age: 5 / 12, ageUnit: "months" }] });
      const now = shown().find((t) => t.includes("41"))!;
      // Barnets namn är det på kundens marknad (Elsa → Emma), så jämför utan namnen.
      const bare = (s: string) => s.replace(/\p{Lu}\p{L}+/gu, "X");
      expect(bare(now).startsWith(bare(want[lang])), `${lang}: ${names} → ${now}`).toBe(true);
    }
  });
});

describe("motivet", () => {
  const plate = ANATOMY_SEEDS.anatomyPlate.apply(base);

  it("byter medaljongens rad", async () => {
    for (const lang of LANGS) {
      await open(plate, "Medaljong", lang);
      expect(shown(), lang).toContain(MOTIF_LINES.heart![lang]);
      for (const motif of ["brain", "lungs"] as const) {
        choose({ motif });
        expect(shown(), `${lang} ${motif}`).toContain(MOTIF_LINES[motif]![lang]);
        expect(shown(), `${lang} ${motif}`).not.toContain(MOTIF_LINES.heart![lang]);
      }
    }
  });

  it("byter specialiteten och behåller orten, året och den tyska formen", async () => {
    await open(plate, "Skolplansch", "sv");
    choose({ motif: "heart" });
    expect(shown().join("|")).toMatch(/Specialist i kardiologi {2}· {2}\p{L}+ 2027/u);
    choose({ motif: "teeth" });
    expect(shown().join("|")).toContain("Legitimerad tandläkare");
    await open(plate, "Skolplansch", "de");
    choose({ motif: "heart" });
    expect(shown().join("|")).toContain("Fachärztin für Kardiologie");
    await open(plate, "Ritning", "de");
    choose({ motif: "teeth" });
    expect(shown().join("|")).toContain("Zahnarzt");
  });

  it("byter läkarexamen mot tandläkarexamen under tänderna", async () => {
    const exam = ANATOMY_SEEDS.academic.apply(base);
    await open(exam, "Examen", "sv");
    choose({ motif: "lungs" });
    expect(shown()).toContain("Läkarexamen");
    choose({ motif: "teeth" });
    expect(shown()).toContain("Tandläkarexamen");
  });

  it("byter rubriken när pappas hjärna blir ett hjärta och tvärtom", async () => {
    const own = ANATOMY_SEEDS.ownWords.apply(base);
    await open(own, "Pappas hjärna", "sv");
    choose({ motif: "heart" });
    expect(shown()).toEqual(expect.arrayContaining(["Pappas hjärta", "Med plats för oss alla"]));
    await open(own, "Mammas hjärta", "sv");
    choose({ motif: "brain" });
    expect(shown()).toEqual(expect.arrayContaining(["Mammas hjärna", "Ett tvärsnitt av allt hon tänker på"]));
  });
});

describe("molekylen", () => {
  const mol = applyMoleculeSeed(base);

  it("har en vardagsrad för varje molekyl på alla språk", () => {
    for (const m of MOLECULES) for (const lang of LANGS) expect(MOLECULE_LINES[m.id]?.[lang], `${m.id} ${lang}`).toBeTruthy();
    expect(Object.keys(MOLECULE_LINES).sort()).toEqual(MOLECULES.map((m) => m.id).sort());
  });

  it("byter kaffet mot den valda molekylens rad", async () => {
    for (const lang of LANGS) {
      for (const style of ["Molekylen", "Akvarell", "Kulor och pinnar"]) {
        await open(mol, style, lang);
        st().setMoleculeChoice(moleculeId(), { molecule: "vanillin" });
        expect(shown(), `${lang} ${style}`).toContain(MOLECULE_LINES.vanillin![lang]);
        expect(shown().join("|"), `${lang} ${style}`).not.toMatch(/kaffe|coffee|kahvi|café|choco|suklaa|1987/i);
      }
    }
  });

  it("byter syret mot det valda grundämnet", async () => {
    await open(mol, "Atomen", "sv");
    expect(shown()).toContain("Du är mitt syre");
    st().setMoleculeChoice(moleculeId(), { element: 79 });
    expect(shown()).toContain("Du är mitt guld");
    st().setMoleculeChoice(moleculeId(), { element: 6 });
    expect(shown()).toContain("Du är mitt grundämne");
  });
});

describe("textpanelen", () => {
  it("visar samma rad som tavlan", async () => {
    await open(ANATOMY_SEEDS.anatomyPlate.apply(base), "Medaljong", "sv");
    choose({ motif: "brain" });
    const panel = withChoiceTexts(st().templateLayers(), st().layerValues, "sv");
    const line = panel.find((l) => l.type === "text" && l.defaults.choiceText === ("motif-line" satisfies ChoiceTextKey));
    expect(line?.type === "text" && line.defaults.text).toBe("Med huvudet på skaft");
  });
});
