// Platser: startmallen Örebro tavla (åtta stilar), kundens val, översättningarna,
// platshållarna, de uppmätta modellerna och att motiv, noter, mått och texter
// aldrig hamnar utanför lagrets ruta, på alla språk, i båda riktningarna och
// i flera storlekar.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { templateSchema, type PlaceDefaults, type Template, type TemplateLayer } from "@/lib/template-schema";
import { TEMPLATE_STRINGS, SAME_IN_ALL_LANGUAGES } from "@/i18n/template-strings";
import { collectTranslatableStrings, localizeTemplate, TRANSLATION_LOCALES } from "@/lib/template-i18n";
import { SPECIES_LANGS } from "@/lib/nature/species";
import { recorder } from "@/lib/nature/recorder.testutil";
import { rng } from "@/lib/kids/colors";
import { applyPlaceChoices, hasPlaceFields, placeFields, placeState, placeSummary, withPlaceChoice } from "./apply";
import { LOOKS } from "./draw/kit";
import type { Stage } from "./draw/nature";
import { SLOTT, SLOTT_VIEW, slottCamera } from "./draw/slott";
import { SVAMPEN, svampenRadius } from "./draw/svampen";
import { PLACE_IDS, PLACES, placeFromParam, placeTextFor, type PlaceId } from "./places";
import { compose, drawPlaceLayer, shownEvents, shownPlace } from "./render-place";
import { drawMotif, MOTIF_BOX } from "./scene";
import { PLACE_LAYER_IDS, PLACE_SEEDS } from "./seed-places";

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
type PlaceLayer = Extract<TemplateLayer, { type: "place" }>;
const ORIENT: O[] = ["portrait", "landscape"];
const template = () => templateSchema.parse(PLACE_SEEDS.placeOrebro.apply(base()));
const blocks = (t: Template) => [t.defaultLayout, ...t.extraLayouts.map((l) => l.defaultLayout)];
const names = (t: Template) => [t.defaultLayoutName!, ...t.extraLayouts.map((l) => l.name)];
const TOKEN = /\[\[[a-z]+\]\]/g;
const tokens = (s: string) => (s.match(TOKEN) ?? []).sort().join(",");
const placeOf = (layers: TemplateLayer[]) => layers.find((l): l is PlaceLayer => l.type === "place")!;
const layout = (name: string, o: O = "portrait") => {
  const t = template();
  return blocks(t)[names(t).indexOf(name)]![o].layers;
};

beforeAll(() => {
  // Ingen riktig duk i testmiljön: papperskornet hoppas över.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

describe("startmallen Örebro tavla", () => {
  it("har de åtta godkända stilarna, stående och liggande", () => {
    const t = template();
    expect(names(t)).toEqual(["Linjer", "Akvarell", "Natt", "Retro", "Tidskrift", "Ritning", "Faktaplansch", "Vykort"]);
    expect(t.orientations).toEqual(["portrait", "landscape"]);
  });

  it("har ett låst platslager med samma id och båda landmärkena i varje stil", () => {
    for (const b of blocks(template()))
      for (const o of ORIENT) {
        const pl = b[o].layers.filter((l): l is PlaceLayer => l.type === "place");
        expect(pl.map((l) => l.id)).toEqual([PLACE_LAYER_IDS.place]);
        expect(pl[0]!.locks.content).toBe(true);
        expect(pl[0]!.defaults.places).toEqual(["svampen", "slottet"]);
        expect(hasPlaceFields(pl[0]!.defaults)).toBe(true);
      }
  });

  it("håller texterna inom säkerhetsmarginalen", () => {
    const t = template();
    blocks(t).forEach((b, i) => {
      for (const o of ORIENT)
        for (const l of b[o].layers) {
          if (l.type !== "text") continue;
          const msg = `${names(t)[i]} ${o} ${l.id}`;
          expect(l.xPct, msg).toBeGreaterThanOrEqual(5);
          expect(l.yPct, msg).toBeGreaterThanOrEqual(4.2);
          expect(l.xPct + l.wPct, msg).toBeLessThanOrEqual(95);
          expect(l.yPct + l.hPct, msg).toBeLessThanOrEqual(95);
        }
    });
  });

  it("låser texterna som fylls från landmärket och låter kunden skriva egna rader", () => {
    const t = template();
    blocks(t).forEach((b, i) => {
      for (const o of ORIENT) {
        const texts = b[o].layers.filter((l): l is TextLayer => l.type === "text");
        for (const l of texts) {
          const msg = `${names(t)[i]} ${o} ${l.id}`;
          expect(!!l.defaults.text.match(TOKEN), msg).toBe(!!l.defaults.placeText);
          if (l.defaults.placeText) expect(l.locks.content, msg).toBe(true);
        }
        expect(texts.filter((l) => !l.locks.content).length, `${names(t)[i]} ${o}`).toBeGreaterThanOrEqual(1);
      }
    });
  });

  it("har översättning för alla texter kunden ser och behåller platshållarna", () => {
    const t = template();
    for (const lang of TRANSLATION_LOCALES) {
      const missing = collectTranslatableStrings(t)
        .map((x) => x.source)
        .filter((x) => TEMPLATE_STRINGS[lang]![x] === undefined && !SAME_IN_ALL_LANGUAGES.has(x));
      expect(missing, lang).toEqual([]);
      const loc = localizeTemplate(t, lang, TEMPLATE_STRINGS);
      blocks(t).forEach((b, i) => {
        for (const o of ORIENT)
          for (const l of b[o].layers) {
            if (l.type !== "text" || !l.defaults.placeText) continue;
            const tl = blocks(loc)[i]![o].layers.find((x): x is TextLayer => x.id === l.id && x.type === "text")!;
            expect(tokens(tl.defaults.text), `${lang} ${l.id}`).toBe(tokens(l.defaults.text));
          }
      });
    }
  });
});

describe("kundens val", () => {
  const V = (choice: Parameters<typeof withPlaceChoice>[1]) => ({ [PLACE_LAYER_IDS.place]: { kind: "place" as const, choice: choice! } });

  it("byter landmärke och fyller rubrikerna på alla språk", () => {
    const layers = layout("Faktaplansch");
    const text = (ls: TemplateLayer[], id: string) => (ls.find((l) => l.id === id) as TextLayer).defaults.text;
    expect(text(applyPlaceChoices(layers, undefined, "sv"), PLACE_LAYER_IDS.heading)).toBe("Svampen");
    const next = applyPlaceChoices(layers, V({ place: "slottet" }), "de");
    expect(text(next, PLACE_LAYER_IDS.heading)).toBe("Schloss Örebro");
    expect(placeOf(next).defaults.place).toBe("slottet");
    for (const id of PLACE_IDS) for (const lang of SPECIES_LANGS) expect(placeTextFor("[[name]][[place]][[type]][[coords]][[years]][[city]][[sheet]]", id, lang)).not.toMatch(TOKEN);
    expect(placeTextFor("[[place]]", "svampen", "sv")).toBe("Svampen, Örebro");
    expect(placeTextFor("[[place]]", "slottet", "sv")).toBe("Örebro slott");
  });

  it("tar bara landmärken som produkten har", () => {
    const d = placeOf(layout("Linjer")).defaults;
    expect(shownPlace(withPlaceChoice({ ...d, places: ["svampen"] }, { place: "slottet" }))).toBe("svampen");
    expect(shownPlace({ place: "slottet", places: ["svampen"] })).toBe("svampen");
    expect(withPlaceChoice({ ...d, customerChoices: false }, { place: "slottet" }).place).toBe("svampen");
  });

  it("lägger kundens händelse på rätt plats på tidslinjen", () => {
    const d = placeOf(layout("Faktaplansch")).defaults;
    const years = (c: Parameters<typeof withPlaceChoice>[1]) => shownEvents(withPlaceChoice(d, c), "sv").map((e) => (e.own ? `*${e.year.sv}` : e.year.sv));
    expect(years(undefined)).toEqual(["1954", "1958", "1971", "1976", "2005", "*2019"]);
    expect(years({ ownYear: "1984", ownText: "Erik föds" })).toEqual(["1954", "1958", "1971", "1976", "*1984", "2005"]);
    expect(years({ place: "slottet", ownYear: "nu", ownText: "Vi" }).at(-1)).toBe("*nu");
    // Två tomma fält: ingen egen händelse.
    expect(years({ ownYear: "", ownText: " " })).toEqual(["1954", "1958", "1971", "1976", "2005"]);
  });

  it("visar bara fälten som stilen använder, och skriver valen i kundvagnen", () => {
    const f = (name: string, o: O = "portrait") => placeFields(placeOf(layout(name, o)).defaults, o === "portrait");
    expect(f("Natt")).toEqual({ places: ["svampen", "slottet"], own: false, date: false });
    expect(f("Faktaplansch").own).toBe(true);
    expect(f("Vykort").date).toBe(true);
    expect(f("Vykort", "landscape").date).toBe(false);
    const facts = placeOf(layout("Faktaplansch")).defaults;
    expect(placeSummary(withPlaceChoice(facts, { place: "slottet", ownYear: "2021", ownText: "Vi flyttar hit" }), "sv")).toBe("Örebro slott · 2021 Vi flyttar hit");
    expect(placeSummary(placeOf(layout("Retro")).defaults, "en")).toBe("Svampen");
    const state = placeState(layout("Vykort"), V({ date: "1.5.26" }))!;
    expect(placeSummary(state.merged, "sv")).toBe("Svampen · 1.5.26");
  });

  it("läser landmärket i djuplänken", () => {
    expect(placeFromParam("orebro-slott")).toBe("slottet");
    expect(placeFromParam("Örebro Slott")).toBe("slottet");
    expect(placeFromParam("svampen")).toBe("svampen");
    expect(placeFromParam("globen")).toBeUndefined();
  });
});

describe("faktan", () => {
  it("finns på alla språk och tidslinjerna går framåt i tiden", () => {
    for (const id of PLACE_IDS) {
      const p = PLACES[id];
      const all = [p.name, p.type, ...p.figures.flatMap((x) => [x.value, x.label]), ...p.notes.map((x) => x.text), ...p.timeline.flatMap((x) => [x.year, x.text]), ...p.cover.flatMap((x) => [x.head, x.text]), ...p.sheet.flatMap((x) => [x.label, x.value])];
      for (const t of all) for (const l of SPECIES_LANGS) expect(t[l]?.trim(), `${id} ${l} ${t.sv}`).toBeTruthy();
      const at = p.timeline.map((e) => e.at);
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
  });
});

describe("de uppmätta modellerna", () => {
  it("Svampen: skaftet rakt till 30 m och hatten 46 m bred", () => {
    expect(svampenRadius(0)).toBeCloseTo(5.29, 1);
    expect(svampenRadius(28)).toBeCloseTo(5.29, 1);
    expect(svampenRadius(SVAMPEN.Z2)).toBeCloseTo(23, 1);
    // Den raka konen, 33,7 grader från horisontalen.
    expect((Math.atan2(44 - 38, svampenRadius(44) - svampenRadius(38)) * 180) / Math.PI).toBeCloseTo(33.7, 0);
  });

  it("Slottet: kameran avbildar kända punkter som i fotografierna", () => {
    expect(Math.hypot(SLOTT.sv.x - SLOTT.nv.x, SLOTT.sv.y - SLOTT.nv.y)).toBeCloseTo(55, 0);
    const K = slottCamera(SLOTT_VIEW, 0);
    // Lodräta linjer förblir lodräta och närmaste tornet blir störst.
    const px = (x: number, y: number, z: number) => K.pt([x, y, z]);
    expect(px(20, 0, 5).x).toBeCloseTo(px(20, 0, 30).x, 6);
    const width = (t: { x: number; y: number }) => px(t.x + 9, t.y, 20).x - px(t.x - 9, t.y, 20).x;
    expect(width(SLOTT.nv)).toBeGreaterThan(width(SLOTT.sv) * 1.2);
    // Speglingen: kameran lika långt under ytan ger samma läge i sidled.
    const M = slottCamera({ ...SLOTT_VIEW, eye: -SLOTT_VIEW.eye }, 0);
    expect(M.pt([20, 0, 12]).x).toBeCloseTo(px(20, 0, 12).x, 6);
  });

  it("ryms i de rutor som sammansättningen räknar med", () => {
    for (const id of PLACE_IDS)
      for (const look of ["line", "wash", "night", "retro"] as const) {
        const { ctx, points } = recorder();
        const st: Stage = { ctx, w: 900, h: 1200, ox: 0, oy: 0, ow: 900, oh: 1200, r: rng(1), px: 2, detail: true };
        // Själva byggnaden, utan kajen och strandkanten vid foten.
        drawMotif(st, id, LOOKS[look], { cx: 0, base: 0, s: 1 }, { base: false });
        const b = MOTIF_BOX[id];
        const xs = points.map((p) => p[0]);
        const ys = points.map((p) => -p[1]);
        expect(Math.min(...xs), `${id} ${look}`).toBeGreaterThan(b.x0 - 0.8);
        expect(Math.max(...xs), `${id} ${look}`).toBeLessThan(b.x1 + 0.8);
        expect(Math.max(...ys), `${id} ${look}`).toBeLessThan(b.y1 + 0.6);
        expect(Math.max(...ys), `${id} ${look}`).toBeGreaterThan(b.y1 - 1.5);
      }
  });
});

describe("platslagret", () => {
  const FRONTS: Record<O, Array<{ w: number; h: number }>> = {
    portrait: [
      { w: 600, h: 800 },
      { w: 1512, h: 2160 },
      { w: 1440, h: 2160 },
      { w: 1728, h: 2160 },
    ],
    landscape: [
      { w: 800, h: 600 },
      { w: 2160, h: 1512 },
      { w: 2160, h: 1440 },
      { w: 2160, h: 1728 },
    ],
  };
  const CASES = names(template()).map((style, i) => ({ style, i }));

  it.each(CASES)("ritar $style inom rutan utan texter ovanpå varandra (alla språk, landmärken och storlekar)", ({ i }) => {
    const bad: string[] = [];
    let checked = 0;
    const b = blocks(template())[i]!;
    for (const o of ORIENT) {
      const layer = placeOf(b[o].layers);
      for (const f of FRONTS[o]) {
        const rect = { x: (layer.xPct / 100) * f.w, y: (layer.yPct / 100) * f.h, w: (layer.wPct / 100) * f.w, h: (layer.hPct / 100) * f.h };
        const shortPx = Math.min(f.w, f.h);
        for (const place of PLACE_IDS)
          for (const lang of SPECIES_LANGS) {
            // Scenerna har inga texter i platslagret: ett språk räcker. Akvarellen
            // tar tid att räkna på: alla språk i 3:4, det längsta i de andra formaten.
            if (layer.defaults.kind === "scene" && lang !== "sv") continue;
            if (layer.defaults.kind === "facts" && f !== FRONTS[o][0] && lang !== "de") continue;
            const own: Partial<PlaceDefaults>[] = layer.defaults.kind === "facts" && lang === "sv" ? [{}, { ownYear: "2003–2027", ownText: "Charlotte-Amalie och Maximilian köper huset vid Hjälmaren" }, { ownYear: "", ownText: "" }] : [{}];
            for (const x of own) {
              const { ctx, hits, points } = recorder();
              drawPlaceLayer(ctx, rect, { ...layer.defaults, ...x, place }, { lang, shortPx });
              const where = `${o} ${f.w}x${f.h} ${place} ${lang}${x.ownText ? " lång" : ""}`;
              for (const h of hits) {
                checked++;
                if (h.x0 < rect.x - 0.5 || h.x1 > rect.x + rect.w + 0.5 || h.y0 < rect.y - 0.5 || h.y1 > rect.y + rect.h + 0.5) bad.push(`${where} "${h.text}" utanför`);
              }
              let out = 0;
              for (const [px, py] of points) if (px < rect.x - 0.6 || px > rect.x + rect.w + 0.6 || py < rect.y - 0.6 || py > rect.y + rect.h + 0.6) out++;
              if (out) bad.push(`${where}: ${out} punkter utanför`);
              checked += points.length ? 1 : 0;
              // Hela rader får inte ligga ovanpå varandra (skuggorna i hälsningen är samma text).
              const rows = hits.filter((h) => [...h.text].length > 2);
              const s = shortPx / 900;
              for (let a = 0; a < rows.length; a++)
                for (let c = a + 1; c < rows.length; c++) {
                  const p = rows[a]!;
                  const q = rows[c]!;
                  if (p.text === q.text) continue;
                  const dx = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0);
                  const dy = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0);
                  if (dx > 2 * s && dy > 5 * s) bad.push(`${where} "${p.text}" ligger på "${q.text}"`);
                }
            }
          }
      }
    }
    expect(bad.slice(0, 20)).toEqual([]);
    expect(checked).toBeGreaterThan(10);
  }, 120_000);

  it("håller landmärket innanför tryckets marginal i scenerna", () => {
    const t = template();
    blocks(t).forEach((b, i) => {
      for (const o of ORIENT) {
        const l = placeOf(b[o].layers);
        const d = l.defaults;
        if (d.kind !== "scene") continue;
        for (const f of FRONTS[o]) {
          const px = Math.min(f.w, f.h) / 900;
          const w = ((l.wPct / 100) * f.w) / px;
          const h = (((l.hPct / 100) * f.h) / px) * (d.band ?? 1);
          for (const id of PLACE_IDS as readonly PlaceId[]) {
            const c = compose(id, w, h, d.top, d.bottom, d.fade);
            const m = MOTIF_BOX[id];
            const x0 = ((l.xPct / 100) * f.w) / px + c.cx + m.x0 * c.s;
            const x1 = ((l.xPct / 100) * f.w) / px + c.cx + m.x1 * c.s;
            const y0 = ((l.yPct / 100) * f.h) / px + c.base - m.y1 * c.s;
            const msg = `${names(t)[i]} ${o} ${id} ${f.w}x${f.h}`;
            expect(x0, msg).toBeGreaterThanOrEqual((f.w / px) * 0.045);
            expect(x1, msg).toBeLessThanOrEqual((f.w / px) * 0.955);
            expect(y0, msg).toBeGreaterThanOrEqual((f.h / px) * 0.045);
          }
        }
      }
    });
  });

  it("fyller canvasens kant och utfallet i de heltäckande scenerna", () => {
    const l = placeOf(layout("Natt"));
    const front = { x: 50, y: 50, w: 600, h: 800 };
    const { ctx, points } = recorder();
    drawPlaceLayer(ctx, front, l.defaults, { lang: "sv", shortPx: 600 }, { x: 0, y: 0, w: 700, h: 900 });
    expect(Math.max(...points.map((p) => p[0]))).toBeGreaterThan(690);
    expect(Math.min(...points.map((p) => p[0]))).toBeLessThan(10);
  });
});
