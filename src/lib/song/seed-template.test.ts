// Låttavlornas startmall: giltig mall, båda lägena finns, lager-id delas
// mellan stilarna, allt inom säkerhetsmarginalen och allt kunden ser är
// översatt till en, da, fi, de och fr.
import { describe, expect, it } from "vitest";
import { templateSchema, type Template, type TemplateLayer } from "@/lib/template-schema";
import { collectTranslatableStrings, localizeTemplate } from "@/lib/template-i18n";
import { SAME_IN_ALL_LANGUAGES, TEMPLATE_STRINGS } from "@/i18n/template-strings";
import { applySongSeed, SONG_LAYER_IDS, SONG_STYLE_KEYS } from "./seed-template";
import {
  SONG_LYRICS_HANDLE,
  SONG_MASTER_HANDLE,
  defaultModeForHandle,
  layoutIdsForMode,
  productHandleForMode,
  songModeOfLayout,
} from "./products";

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

const tpl = templateSchema.parse(applySongSeed(base));

function blocks(t: Template) {
  return [
    { id: "default", name: t.defaultLayoutName!, block: t.defaultLayout },
    ...t.extraLayouts.map((x) => ({ id: x.id, name: x.name, block: x.defaultLayout })),
  ];
}

describe("låttavlans startmall", () => {
  it("är en giltig mall med låtläget påslaget", () => {
    expect(tpl.productOptions.songOptions?.enabled).toBe(true);
    expect(blocks(tpl)).toHaveLength(SONG_STYLE_KEYS.wave.length + SONG_STYLE_KEYS.lyrics.length);
  });

  it("har ljudvågsstilar först (Standard) och låttextstilar efter", () => {
    const wave = layoutIdsForMode(tpl, "posters", "wave");
    const lyrics = layoutIdsForMode(tpl, "posters", "lyrics");
    expect(wave[0]).toBe("default");
    expect(wave).toHaveLength(SONG_STYLE_KEYS.wave.length);
    expect(lyrics).toHaveLength(SONG_STYLE_KEYS.lyrics.length);
    expect(songModeOfLayout(tpl, "posters", lyrics[0])).toBe("lyrics");
  });

  it("delar lager-id mellan alla stilar och båda orienteringarna", () => {
    const shared = [SONG_LAYER_IDS.title, SONG_LAYER_IDS.artist, SONG_LAYER_IDS.names, SONG_LAYER_IDS.date, SONG_LAYER_IDS.custom];
    for (const b of blocks(tpl)) {
      for (const o of ["portrait", "landscape"] as const) {
        const got = b.block[o].layers.map((l) => l.id);
        for (const id of shared) expect(got, `${b.name} ${o}`).toContain(id);
        expect(got.filter((id) => id === SONG_LAYER_IDS.wave || id === SONG_LAYER_IDS.lyrics), `${b.name} ${o}`).toHaveLength(1);
      }
    }
  });

  it("titel och artist styrs från låtpanelen, kundens rader går att skriva och dölja", () => {
    for (const b of blocks(tpl)) {
      for (const l of b.block.portrait.layers) {
        if (l.type !== "text") continue;
        if (l.id === SONG_LAYER_IDS.title || l.id === SONG_LAYER_IDS.artist) {
          expect(l.defaults.songField, l.id).toBeDefined();
          expect(l.locks.content).toBe(true);
        } else {
          expect(l.defaults.songField, l.id).toBeUndefined();
          expect(l.locks.content).toBe(false);
          expect(l.locks.visibility).toBe(false);
        }
      }
    }
  });

  it("håller allt inom 8 % säkerhetsmarginal", () => {
    const inside = (l: TemplateLayer) =>
      l.xPct >= 8 - 1e-6 && l.yPct >= 7 - 1e-6 && l.xPct + l.wPct <= 92 + 1e-6 && l.yPct + l.hPct <= 92 + 1e-6;
    for (const b of blocks(tpl)) {
      for (const o of ["portrait", "landscape"] as const) {
        for (const l of b.block[o].layers) expect(inside(l), `${b.name} ${o} ${l.id}`).toBe(true);
      }
    }
  });

  it("lagren krockar inte med varandra", () => {
    const overlap = (a: TemplateLayer, b: TemplateLayer) =>
      a.xPct < b.xPct + b.wPct - 1e-6 &&
      b.xPct < a.xPct + a.wPct - 1e-6 &&
      a.yPct < b.yPct + b.hPct - 1e-6 &&
      b.yPct < a.yPct + a.hPct - 1e-6;
    for (const b of blocks(tpl)) {
      for (const o of ["portrait", "landscape"] as const) {
        const ls = b.block[o].layers;
        for (let i = 0; i < ls.length; i++)
          for (let j = i + 1; j < ls.length; j++)
            expect(overlap(ls[i]!, ls[j]!), `${b.name} ${o}: ${ls[i]!.id} × ${ls[j]!.id}`).toBe(false);
      }
    }
  });

  it.each(["en", "da", "fi", "de", "fr"] as const)("allt kunden ser finns på %s", (lang) => {
    const dict = TEMPLATE_STRINGS[lang]!;
    const missing = collectTranslatableStrings(tpl)
      .map((s) => s.source)
      .filter((s) => dict[s] === undefined && !SAME_IN_ALL_LANGUAGES.has(s));
    expect(missing).toEqual([]);
    const local = localizeTemplate(tpl, lang, TEMPLATE_STRINGS);
    expect(local.defaultLayoutName).not.toBe(tpl.defaultLayoutName);
  });
});

describe("låttavlans produkter", () => {
  it("läget väljer produkt och produkten väljer startläge", () => {
    expect(productHandleForMode("wave")).toBe(SONG_MASTER_HANDLE);
    expect(productHandleForMode("lyrics")).toBe(SONG_LYRICS_HANDLE);
    expect(defaultModeForHandle(SONG_LYRICS_HANDLE)).toBe("lyrics");
    expect(defaultModeForHandle(SONG_MASTER_HANDLE)).toBe("wave");
    expect(defaultModeForHandle(null)).toBe("wave");
  });
});
