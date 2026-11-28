import { describe, expect, it } from "vitest";
import {
  WAVE_SAMPLES,
  generateWaveSamples,
  hashString,
  resampleWave,
  waveSeedKey,
} from "./waveform";
import {
  cleanLyrics,
  displayTitle,
  flattenLyrics,
  formatSongDuration,
  parseLrc,
  parseSongDuration,
} from "./lyrics";
import { heartPolygon, layoutSpiral, layoutTextInShape, mergeNarrowGaps, scanSegments } from "./layout-lyrics";
import { catalogCountry } from "./api";

// Fejkad mätning: varje tecken är 55 % av teckenstorleken (vid 100 px).
const measure = (s: string) => Array.from(s).length * 55;

describe("stiliserad ljudvåg", () => {
  it("är deterministisk för samma låt", () => {
    const key = waveSeedKey("Can't Help Falling in Love", "Elvis Presley", 181);
    expect(generateWaveSamples(key, 181)).toEqual(generateWaveSamples(key, 181));
  });

  it("ger olika vågor för olika låtar", () => {
    const a = generateWaveSamples(waveSeedKey("Låt A", "Artist", 200), 200);
    const b = generateWaveSamples(waveSeedKey("Låt B", "Artist", 200), 200);
    expect(a).not.toEqual(b);
  });

  it("normaliserar nyckeln (versaler, accenter, mellanslag)", () => {
    expect(waveSeedKey("  KÄNN ingen sorg ", "Håkan  Hellström", 228.4)).toBe(
      waveSeedKey("känn ingen sorg", "hakan hellstrom", 228),
    );
  });

  it("håller sig mellan 0 och 1 och når toppen", () => {
    const s = generateWaveSamples(waveSeedKey("x", "y", 240), 240);
    expect(s).toHaveLength(WAVE_SAMPLES);
    expect(Math.min(...s)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...s)).toBeCloseTo(1, 5);
  });

  it("följer refrängen när det finns tidsatt text", () => {
    const lines = [
      { t: 10, text: "vers ett" },
      { t: 20, text: "vers två" },
      { t: 60, text: "refräng" },
      { t: 64, text: "refräng igen" },
      { t: 120, text: "refräng" },
      { t: 124, text: "refräng igen" },
    ];
    const s = generateWaveSamples("k", 180, lines);
    const avg = (a: number, b: number) => {
      const from = Math.floor((a / 180) * s.length);
      const to = Math.floor((b / 180) * s.length);
      const part = s.slice(from, to);
      return part.reduce((x, y) => x + y, 0) / part.length;
    };
    // Refrängpartiet (60–68 s) ska vara starkare än det instrumentala (30–55 s).
    expect(avg(60, 68)).toBeGreaterThan(avg(30, 55));
  });

  it("samplar ner till valt antal staplar", () => {
    const s = generateWaveSamples("k", 200);
    expect(resampleWave(s, 90)).toHaveLength(90);
    expect(resampleWave([], 10)).toEqual(new Array(10).fill(0));
  });

  it("hashen är stabil", () => {
    expect(hashString("arthena")).toBe(hashString("arthena"));
    expect(hashString("a")).not.toBe(hashString("b"));
  });
});

describe("låttext", () => {
  it("tolkar LRC med flera tider per rad", () => {
    const lines = parseLrc("[00:17.03] Rad ett\n[01:04.75][02:01.85] Refräng\nutan tid");
    expect(lines.map((l) => l.text)).toEqual(["Rad ett", "Refräng", "Refräng"]);
    expect(lines[1]!.t).toBeCloseTo(64.75, 2);
  });

  it("städar avsnittsetiketter och tomrader", () => {
    expect(cleanLyrics("[Chorus]\nEtt\n\n\n\nTvå  tre\n\n")).toBe("Ett\n\nTvå tre");
  });

  it("plattar texten till en rad för spiralen", () => {
    expect(flattenLyrics("Ett\n\nTvå\nTre")).toBe("Ett Två Tre");
  });

  it("tar bort teknikversioner ur titeln men behåller liveversioner", () => {
    expect(displayTitle("Can't Help Falling In Love - Remastered 2011")).toBe("Can't Help Falling In Love");
    expect(displayTitle("Perfect (feat. Beyoncé)")).toBe("Perfect");
    expect(displayTitle("Song (Mono)")).toBe("Song");
    expect(displayTitle("Känn ingen sorg för mig Göteborg (Live)")).toBe("Känn ingen sorg för mig Göteborg (Live)");
  });

  it("formaterar och tolkar låtlängd", () => {
    expect(formatSongDuration(185)).toBe("3:05");
    expect(formatSongDuration(null)).toBe("");
    expect(parseSongDuration("3:05")).toBe(185);
    expect(parseSongDuration("185")).toBe(185);
    expect(parseSongDuration("3:75")).toBeNull();
  });

  it("väljer katalogland", () => {
    expect(catalogCountry("dk")).toBe("DK");
    expect(catalogCountry(null)).toBe("SE");
    expect(catalogCountry("Sverige")).toBe("SE");
  });
});

describe("textlayout", () => {
  it("spiralen får plats mellan ytterkant och mittcirkel", () => {
    const text = "Det här är en påhittad text som ska bilda en vinylskiva. ".repeat(20).trim();
    const res = layoutSpiral(text, {
      cx: 500,
      cy: 500,
      outerR: 480,
      innerR: 150,
      measure,
      minFontPx: 4,
      maxFontPx: 60,
    });
    expect(res.complete).toBe(true);
    expect(res.glyphs.length).toBe(Array.from(text).length);
    for (const g of res.glyphs) {
      const r = Math.hypot(g.x - 500, g.y - 500);
      expect(r).toBeLessThanOrEqual(480);
      expect(r).toBeGreaterThan(150);
    }
  });

  it("en kort text stannar på största tillåtna storlek", () => {
    const res = layoutSpiral("Kort", { cx: 0, cy: 0, outerR: 400, innerR: 100, measure, minFontPx: 4, maxFontPx: 30 });
    expect(res.fontPx).toBe(30);
  });

  it("hjärtat ger två segment upptill och ett nedtill", () => {
    const poly = heartPolygon({ x: 0, y: 0, w: 320, h: 300 });
    const ys = poly.map((p) => p[1]);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    expect(scanSegments(poly, top + (bottom - top) * 0.08)).toHaveLength(2);
    expect(scanSegments(poly, top + (bottom - top) * 0.7)).toHaveLength(1);
  });

  it("segment med smal skåra slås ihop så att ord inte flyter ihop", () => {
    const merged = mergeNarrowGaps([{ x0: 60, x1: 100 }, { x0: 0, x1: 50 }, { x0: 200, x1: 260 }], 10);
    expect(merged).toEqual([{ x0: 0, x1: 100 }, { x0: 200, x1: 260 }]);
    const res = layoutTextInShape("aa bb cc dd ee ff gg hh", {
      top: 0,
      bottom: 40,
      segmentsAt: () => [{ x0: 0, x1: 60 }, { x0: 64, x1: 124 }],
      measure,
      minFontPx: 10,
      maxFontPx: 10,
    });
    expect(res.lines[0]!.segments).toHaveLength(1);
  });

  it("texten ryms i blocket och krymper vid behov", () => {
    const text = "ord ".repeat(300).trim();
    const res = layoutTextInShape(text, {
      top: 0,
      bottom: 300,
      segmentsAt: () => [{ x0: 0, x1: 300 }],
      measure,
      minFontPx: 2,
      maxFontPx: 40,
    });
    expect(res.complete).toBe(true);
    expect(res.fontPx).toBeLessThan(40);
    const placed = res.lines.flatMap((l) => l.segments.map((s) => s.text)).join(" ");
    expect(placed).toBe(text);
  });
});
