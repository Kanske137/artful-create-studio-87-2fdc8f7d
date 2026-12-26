// Anatomi: startmallarna (sex produkter, 21 stilar), kundens val, översättningarna,
// platshållarna och att motiv, etiketter och texter i anatomilagret aldrig
// hamnar utanför lagrets ruta, på alla språk, storlekar och antal personer.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { templateSchema, type AnatomyDefaults, type AnatomyPerson, type Template, type TemplateLayer } from "@/lib/template-schema";
import { TEMPLATE_STRINGS, SAME_IN_ALL_LANGUAGES } from "@/i18n/template-strings";
import { collectTranslatableStrings, localizeTemplate, TRANSLATION_LOCALES } from "@/lib/template-i18n";
import { SPECIES_LANGS } from "@/lib/nature/species";
import { recorder } from "@/lib/nature/recorder.testutil";
import { ANATOMY_LAYER_IDS, ANATOMY_SEEDS, type AnatomySeedKey } from "./seed-anatomy";
import { anatomyFields, anatomyState, anatomySummary, applyAnatomyChoices, hasAnatomyFields, withChoice } from "./apply";
import { ageFrom, ageIn, ageLabel, ANATOMY_MOTIFS, anatomyTextFor, MOTIF_LABELS, MOTIF_TEXT, motifFromParam, OWN_ANCHORS, OWN_DEFAULTS, ownLabelsFor } from "./labels";
import { drawAnatomyLayer, shownMotif, shownPeople } from "./render-anatomy";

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

type O = "portrait" | "landscape";
type TextLayer = Extract<TemplateLayer, { type: "text" }>;
type AnatomyLayer = Extract<TemplateLayer, { type: "anatomy" }>;
const KEYS = Object.keys(ANATOMY_SEEDS) as AnatomySeedKey[];
const template = (k: AnatomySeedKey) => templateSchema.parse(ANATOMY_SEEDS[k].apply(base()));
const blocks = (t: Template) => [t.defaultLayout, ...t.extraLayouts.map((l) => l.defaultLayout)];
const names = (t: Template) => [t.defaultLayoutName, ...t.extraLayouts.map((l) => l.name)];
const TOKEN = /\[\[[a-z]+\]\]/g;
const tokens = (s: string) => (s.match(TOKEN) ?? []).sort().join(",");
const anatomyOf = (layers: TemplateLayer[]) => layers.find((l): l is AnatomyLayer => l.type === "anatomy")!;
const layout = (k: AnatomySeedKey, name: string, o: O = "portrait") => {
  const t = template(k);
  return blocks(t)[names(t).indexOf(name)]![o].layers;
};

beforeAll(() => {
  // Ingen riktig duk i testmiljön: uttoningar och papperskorn hoppas över.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

describe("anatomins startmallar", () => {
  it("har sex produkter med de godkända stilarna", () => {
    expect(KEYS.map((k) => names(template(k)))).toEqual([
      ["Äkta färger", "Skolplansch", "Anatomibok", "Ritning", "Medaljong", "Tandkarta", "Samling"],
      ["Handen", "Familjens händer", "Hej, lilla du", "Liggande med text"],
      ["Ett öga", "Två blickar", "Familjens ögon"],
      ["Hjärtslag", "Första hjärtslaget"],
      ["Mammas hjärta", "Pappas hjärna"],
      ["Examen", "Spikbladet", "Doktorshatten"],
      ["Spikbladet", "Doktorshatten", "Examen"],
    ]);
    expect(template("xray").orientations).toEqual(["portrait", "landscape"]);
    for (const k of KEYS.filter((x) => x !== "xray")) expect(template(k).orientations, k).toEqual(["portrait"]);
    // Bebisen och den liggande filmen börjar liggande.
    const xray = template("xray");
    expect(xray.extraLayouts.map((l) => l.preferredOrientation ?? null)).toEqual([null, "landscape", "landscape"]);
  });

  it("har ett låst anatomilager med samma id i varje stil", () => {
    for (const k of KEYS) {
      const t = template(k);
      for (const b of blocks(t)) {
        for (const o of t.orientations) {
          const al = b[o].layers.filter((l) => l.type === "anatomy");
          expect(al.map((l) => l.id), k).toEqual([ANATOMY_LAYER_IDS.anatomy]);
          expect(al[0]!.locks.content).toBe(true);
        }
      }
    }
  });

  it("håller text och motiv inom säkerhetsmarginalen", () => {
    for (const k of KEYS) {
      const t = template(k);
      for (const b of blocks(t)) {
        for (const o of t.orientations) {
          for (const l of b[o].layers) {
            if (l.type === "backdrop" || l.type === "shape") continue;
            // Den liggande filmen går ut till kanten (handen hålls innanför, se nedan).
            if (l.type === "anatomy" && l.defaults.filmFill) continue;
            const msg = `${k} ${o} ${l.id}`;
            expect(l.xPct, msg).toBeGreaterThanOrEqual(4);
            expect(l.yPct, msg).toBeGreaterThanOrEqual(5);
            expect(l.xPct + l.wPct, msg).toBeLessThanOrEqual(96);
            expect(l.yPct + l.hPct, msg).toBeLessThanOrEqual(94);
          }
        }
      }
    }
  });

  it("låser texterna som fylls från motivet och låter kunden skriva egna rader", () => {
    for (const k of KEYS) {
      const t = template(k);
      for (const b of blocks(t)) {
        const texts = b.portrait.layers.filter((l): l is TextLayer => l.type === "text");
        for (const l of texts) {
          if (l.defaults.text.match(TOKEN)) {
            expect(l.defaults.anatomyText, `${k} ${l.id}`).toBe(true);
            expect(l.locks.content, `${k} ${l.id}`).toBe(true);
          }
        }
        expect(texts.filter((l) => !l.locks.content).length, k).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("har översättning för alla texter kunden ser", () => {
    for (const k of KEYS) {
      for (const lang of TRANSLATION_LOCALES) {
        const missing = collectTranslatableStrings(template(k))
          .map((x) => x.source)
          .filter((x) => TEMPLATE_STRINGS[lang]![x] === undefined && !SAME_IN_ALL_LANGUAGES.has(x));
        expect(missing, `${k} ${lang}`).toEqual([]);
      }
    }
  });

  it("behåller platshållarna i alla språk", () => {
    for (const k of KEYS) {
      const t = template(k);
      for (const lang of TRANSLATION_LOCALES) {
        const loc = localizeTemplate(t, lang, TEMPLATE_STRINGS);
        blocks(t).forEach((b, i) => {
          const after = blocks(loc)[i]!.portrait.layers;
          for (const l of b.portrait.layers) {
            if (l.type !== "text" || !l.defaults.anatomyText) continue;
            const tl = after.find((x): x is TextLayer => x.id === l.id && x.type === "text")!;
            expect(tokens(tl.defaults.text), `${k} ${lang} ${l.id}`).toBe(tokens(l.defaults.text));
          }
        });
      }
    }
  });

  it("visar anatomipanelen bara när stilen har något att välja", () => {
    const has = (k: AnatomySeedKey) => blocks(template(k)).map((b) => hasAnatomyFields(anatomyOf(b.portrait.layers).defaults));
    expect(has("anatomyPlate")).toEqual([true, true, true, true, true, false, false]);
    expect(has("xray")).toEqual([true, true, true, true]);
    expect(has("iris")).toEqual([true, true, true]);
    expect(has("heartbeat")).toEqual([true, true]);
    expect(has("ownWords")).toEqual([true, true]);
    expect(has("academic")).toEqual([true, false, false]);
    expect(has("disputation")).toEqual([false, false, true]);
  });
});

describe("kundens val", () => {
  const plate = () => anatomyOf(layout("anatomyPlate", "Äkta färger")).defaults;

  it("byter motiv bara till stilens motiv och namnen bara där kunden får välja", () => {
    const d = plate();
    expect(withChoice(d, { motif: "brain" }).motif).toBe("brain");
    expect(withChoice(d, { motif: "iris" }).motif).toBe("heart");
    expect(withChoice(d, { labels: "latin" }).labels).toBe("latin");
    const ritning = anatomyOf(layout("anatomyPlate", "Ritning")).defaults;
    expect(withChoice(ritning, { labels: "latin" }).labels).toBe("none");
    // Egna ord går inte att välja bort till latin.
    const own = anatomyOf(layout("ownWords", "Pappas hjärna")).defaults;
    expect(withChoice(own, { labels: "latin" }).labels).toBe("own");
    expect(withChoice(own, { ownLabels: Array.from({ length: 14 }, (_, i) => `R${i}`) }).ownLabels).toHaveLength(10);
  });

  it("håller pulsen och antalet personer inom gränserna", () => {
    const ecg = anatomyOf(layout("heartbeat", "Hjärtslag")).defaults;
    expect(withChoice(ecg, { bpm: 5 }).bpm).toBe(30);
    expect(withChoice(ecg, { bpm: 400 }).bpm).toBe(220);
    expect(withChoice(ecg, { bpm: 71.6 }).bpm).toBe(72);
    const fam = anatomyOf(layout("xray", "Familjens händer")).defaults;
    const eight: AnatomyPerson[] = Array.from({ length: 8 }, (_, i) => ({ name: `P${i}`, age: 10 + i }));
    expect(withChoice(fam, { people: eight }).people).toHaveLength(6);
    expect(shownPeople(withChoice(fam, { people: eight }))).toHaveLength(6);
    // Bebisen och föräldern: alltid två händer.
    const reach = anatomyOf(layout("xray", "Hej, lilla du", "landscape")).defaults;
    expect(shownPeople(withChoice(reach, { people: [{ age: 30 }] }))).toHaveLength(2);
  });

  it("låter kransen vara utan motiv bara på Examen", () => {
    const ex = anatomyOf(layout("academic", "Examen")).defaults;
    expect(withChoice(ex, { noMotif: true }).noMotif).toBe(true);
    expect(withChoice(plate(), { noMotif: true }).noMotif).toBe(false);
  });

  it("fyller rubrikerna från motivet på alla språk", () => {
    const layers = layout("anatomyPlate", "Skolplansch");
    const text = (ls: TemplateLayer[], id: string) => (ls.find((l) => l.id === id) as TextLayer).defaults.text;
    const v = { [ANATOMY_LAYER_IDS.anatomy]: { kind: "anatomy" as const, choice: { motif: "hand" as const } } };
    expect(text(applyAnatomyChoices(layers, undefined, "sv"), ANATOMY_LAYER_IDS.heading)).toBe("Cerebrum");
    expect(text(applyAnatomyChoices(layers, v, "sv"), ANATOMY_LAYER_IDS.heading)).toBe("Ossa manus");
    expect(text(applyAnatomyChoices(layers, v, "de"), ANATOMY_LAYER_IDS.sub)).toBe("Facies dorsalis");
    const color = layout("anatomyPlate", "Äkta färger");
    expect(text(applyAnatomyChoices(color, v, "fr"), ANATOMY_LAYER_IDS.sub)).toBe(MOTIF_TEXT.hand.view.fr);
    expect(anatomyTextFor("[[bpm]] / [[motif]]", "heart", 72, "en")).toBe("72 / The heart");
  });

  it("visar mallens exempelnamn på kundens marknad tills kunden skriver egna", () => {
    const one = anatomyOf(layout("xray", "Handen")).defaults;
    expect(withChoice(one, undefined, "sv").people[0]!.name).toBe("Elsa Lindgren");
    expect(withChoice(one, undefined, "da").people[0]!.name).toBe("Emma Lindgren");
    expect(withChoice(one, undefined, "de").people[0]!.name).toBe("Hanna Lindgren");
    expect(withChoice(one, { people: [{ name: "Elsa", age: 5 }] }, "da").people[0]!.name).toBe("Elsa");
  });

  it("visar bara fälten som stilen använder", () => {
    const f = (k: AnatomySeedKey, name: string, o: O = "portrait") => anatomyFields(anatomyOf(layout(k, name, o)).defaults);
    expect(f("anatomyPlate", "Äkta färger")).toMatchObject({ labels: true, own: 0, ring: false, people: null, bpm: false });
    expect(f("anatomyPlate", "Medaljong")).toMatchObject({ motifs: ["heart", "brain", "lungs"], labels: false, ring: true });
    expect(f("anatomyPlate", "Samling").motifs).toEqual([]);
    expect(f("xray", "Handen").people).toEqual({ max: 1, fixed: true, name: true, age: true, eye: false });
    expect(f("xray", "Familjens händer").people).toMatchObject({ max: 6, fixed: false, name: true });
    expect(f("xray", "Hej, lilla du").people).toMatchObject({ max: 2, fixed: true, name: false, age: true });
    expect(f("xray", "Liggande med text").people).toMatchObject({ max: 1, name: false, age: true });
    expect(f("iris", "Två blickar").people).toMatchObject({ max: 2, fixed: true, name: false, eye: true });
    expect(f("iris", "Familjens ögon").people).toMatchObject({ max: 6, fixed: false, name: true, eye: true });
    expect(f("heartbeat", "Första hjärtslaget").bpm).toBe(true);
    expect(f("ownWords", "Mammas hjärta").own).toBe(OWN_ANCHORS.heart!.length);
    expect(f("academic", "Examen")).toMatchObject({ noMotif: true, people: null });
  });

  it("sammanfattar valen i kundvagnen", () => {
    const fam = anatomyOf(layout("xray", "Familjens händer")).defaults;
    expect(anatomySummary(withChoice(fam, { people: [{ name: "Erik", age: 38 }, { name: "Elsa", age: 2 / 52, ageUnit: "weeks" }] }), "sv")).toBe("Erik 38 år, Elsa 2 veckor");
    const ecg = anatomyOf(layout("heartbeat", "Första hjärtslaget")).defaults;
    expect(anatomySummary(ecg, "de")).toBe("158 Schläge/min");
    const own = anatomyOf(layout("ownWords", "Pappas hjärna")).defaults;
    expect(anatomySummary(withChoice(own, { ownLabels: ["Golf", "", "Kaffe"] }), "sv")).toBe("Hjärnan · Golf / Kaffe");
  });
});

describe("etiketter, åldrar och djuplänkar", () => {
  it("har namn på alla språk för etiketterna och motiven", () => {
    for (const defs of Object.values(MOTIF_LABELS)) {
      for (const def of defs!) for (const l of [...SPECIES_LANGS, "la"] as const) expect(def.names[l], `${def.at} ${l}`).toBeTruthy();
    }
    for (const m of ANATOMY_MOTIFS) for (const l of SPECIES_LANGS) expect(MOTIF_TEXT[m].name[l] && MOTIF_TEXT[m].view[l], `${m} ${l}`).toBeTruthy();
    for (const [m, langs] of Object.entries(OWN_DEFAULTS)) {
      for (const l of SPECIES_LANGS) expect(langs![l], `${m} ${l}`).toHaveLength(OWN_ANCHORS[m as keyof typeof OWN_ANCHORS]!.length);
    }
  });

  it("fyller egna etiketter med exemplen tills kunden skriver", () => {
    expect(ownLabelsFor("brain", [], "sv")).toEqual(OWN_DEFAULTS.brain!.sv);
    expect(ownLabelsFor("brain", ["Golf"], "sv")).toEqual(["Golf", "", "", "", "", "", ""]);
  });

  it("skriver åldern i veckor, månader eller år", () => {
    expect(ageLabel(2 / 52, "sv")).toBe("2 veckor");
    expect(ageLabel(0.5, "sv")).toBe("6 månader");
    expect(ageLabel(7, "fr")).toBe("7 ans");
    expect(ageLabel(1, "de")).toBe("1 Jahr");
    expect(ageLabel(12 / 52, "sv", "weeks")).toBe("12 veckor");
    expect(ageLabel(18 / 12, "en", "months")).toBe("18 months");
    for (const u of ["weeks", "months", "years"] as const) for (const v of [1, 3, 12, 20]) expect(ageIn(ageFrom(v, u), u)).toBe(v);
  });

  it("läser motivet i djuplänken", () => {
    expect(motifFromParam("hjärta")).toBe("heart");
    expect(motifFromParam("Hjarna")).toBe("brain");
    expect(motifFromParam("ÖGA")).toBe("iris");
    expect(motifFromParam("lungs")).toBe("lungs");
    expect(motifFromParam("fot")).toBeNull();
  });

  it("räknar ut motivet som visas", () => {
    const ex = anatomyOf(layout("academic", "Examen")).defaults;
    expect(shownMotif(withChoice(ex, { motif: "teeth" }))).toBe("teeth");
  });
});

describe("anatomilagret", () => {
  const FRONTS: Record<O, Array<{ w: number; h: number }>> = {
    portrait: [
      { w: 600, h: 800 },
      { w: 3543, h: 4724 },
    ],
    landscape: [
      { w: 800, h: 600 },
      { w: 4724, h: 3543 },
    ],
  };
  const LONG = ["Charlotte-Amalie Vilhelmina", "Jean-Baptiste", "Maximiliana", "Anne-Charlotte", "Noé", "Inès-Marguerite"];
  const EYES = ["blue", "green", "brown", "hazel", "gray", "blue"] as const;

  /** Varianter av lagret att rita: motiv, namn, personer och puls. */
  function variants(d: AnatomyDefaults): Array<{ tag: string; d: AnatomyDefaults }> {
    const out: Array<{ tag: string; d: AnatomyDefaults }> = [{ tag: "mall", d }];
    const f = anatomyFields(d);
    for (const m of f.motifs) {
      out.push({ tag: m, d: { ...d, motif: m, noMotif: false } });
      if (f.labels) for (const labels of ["latin", "local", "none"] as const) out.push({ tag: `${m} ${labels}`, d: { ...d, motif: m, labels } });
    }
    if (f.noMotif) out.push({ tag: "utan motiv", d: { ...d, noMotif: true } });
    if (f.own) {
      const long = Array.from({ length: f.own }, (_, i) => (i % 2 ? "Var är fjärrkontrollen just nu?" : "Söndagsmiddagar med hela släkten"));
      out.push({ tag: "egna långa", d: { ...d, ownLabels: long } });
      if (d.motifs.length) for (const m of d.motifs) out.push({ tag: `egna ${m}`, d: { ...d, motif: m, ownLabels: long } });
    }
    if (f.ring) out.push({ tag: "lång ring", d: { ...d, ringTop: "[[latin]]  ·  Charlotte-Amalie Vilhelmina Lindgren  ·  MMXXVII", ringBottom: "Universitetssjukhuset Örebro  ·  2027" } });
    if (f.bpm) for (const bpm of [30, 64, 158, 220]) out.push({ tag: `${bpm} bpm`, d: { ...d, bpm } });
    if (f.people) {
      const max = f.people.max;
      for (let n = 1; n <= max; n++) {
        const people: AnatomyPerson[] = Array.from({ length: n }, (_, i) => ({ name: LONG[i]!, age: [38, 0.02, 9, 70, 0.5, 15][i]!, female: i % 2 === 1, eye: EYES[i], ...(i % 2 ? { eyeHex: "#7F8B55", eyeName: "Havsgrön med bärnsten i" } : {}) }));
        out.push({ tag: `${n} personer`, d: { ...d, people } });
      }
    }
    return out;
  }

  // En kontroll per produkt (och stil), så att ingen enskild kontroll blir för lång.
  const CASES = KEYS.flatMap((k) => names(template(k)).map((style, bi) => ({ k, style, bi })));
  it.each(CASES)("hamnar inom lagrets ruta: $k / $style (alla språk, storlekar och antal)", ({ k, bi }) => {
    let checked = 0;
    // Samlas och jämförs på slutet: tusentals punkter per ritning.
    const bad: string[] = [];
    const t = template(k);
    const b = blocks(t)[bi]!;
    for (const o of t.orientations) {
      const layer = anatomyOf(b[o].layers);
      for (const f of FRONTS[o]) {
        const rect = { x: (layer.xPct / 100) * f.w, y: (layer.yPct / 100) * f.h, w: (layer.wPct / 100) * f.w, h: (layer.hPct / 100) * f.h };
        const shortPx = Math.min(f.w, f.h);
        const tol = Math.max(0.5, rect.w * 0.004);
        for (const v of variants(layer.defaults)) {
          for (const lang of SPECIES_LANGS) {
            const { ctx, hits, points } = recorder();
            drawAnatomyLayer(ctx, rect, v.d, { lang, shortPx });
            const where = `${o} ${f.w}px ${v.tag} ${lang}`;
            for (const h of hits) {
              checked++;
              if (h.x0 < rect.x - 0.5 || h.x1 > rect.x + rect.w + 0.5 || h.y0 < rect.y - 0.5 || h.y1 > rect.y + rect.h + 0.5) bad.push(`${where} "${h.text}"`);
            }
            let out = 0;
            for (const [x, y] of points) if (x < rect.x - tol || x > rect.x + rect.w + tol || y < rect.y - tol || y > rect.y + rect.h + tol) out++;
            if (out) bad.push(`${where}: ${out} punkter utanför`);
            checked += points.length ? 1 : 0;
          }
        }
      }
    }
    expect(bad.slice(0, 20)).toEqual([]);
    expect(checked).toBeGreaterThan(10);
  }, 120_000);

  it("håller handen innanför tryckets marginal när filmen går ut till kanten", () => {
    for (const o of ["portrait", "landscape"] as const) {
      const layer = anatomyOf(layout("xray", "Liggande med text", o));
      for (const f of FRONTS[o]) {
        const rect = { x: (layer.xPct / 100) * f.w, y: (layer.yPct / 100) * f.h, w: (layer.wPct / 100) * f.w, h: (layer.hPct / 100) * f.h };
        const shortPx = Math.min(f.w, f.h);
        const { ctx, points, hits } = recorder();
        drawAnatomyLayer(ctx, rect, layer.defaults, { lang: "sv", shortPx });
        for (const [x, y] of points) {
          expect(y, `${o} ${f.w}`).toBeGreaterThanOrEqual(f.h * 0.05 - 1);
          expect(x, `${o} ${f.w}`).toBeGreaterThanOrEqual(f.w * 0.04 - 1);
        }
        for (const h of hits) {
          expect(h.y0).toBeGreaterThanOrEqual(f.h * 0.05 - 1);
          expect(h.x0).toBeGreaterThanOrEqual(f.w * 0.04 - 1);
        }
      }
    }
  });

  it("använder stilens personer, tills kunden väljer egna", () => {
    const layers = layout("iris", "Familjens ögon");
    const state = anatomyState(layers, undefined, "sv")!;
    expect(shownPeople(state.merged).map((p) => p.name)).toEqual(["Erik", "Sara", "Elsa", "Noah"]);
    const v = { [ANATOMY_LAYER_IDS.anatomy]: { kind: "anatomy" as const, choice: { people: [{ name: "Ali", eye: "brown" as const }] } } };
    expect(shownPeople(anatomyState(layers, v, "sv")!.merged).map((p) => p.name)).toEqual(["Ali"]);
  });
});
