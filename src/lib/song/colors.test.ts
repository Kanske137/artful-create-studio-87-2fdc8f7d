import { describe, expect, it } from "vitest";
import { contrastRatio, ensureContrast, songColorPatches } from "./colors";
import { applySongSeed, SONG_LAYER_IDS } from "./seed-template";
import { templateSchema, type Template } from "@/lib/template-schema";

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
const vinyl = tpl.extraLayouts.find((l) => l.id === "song-vinyl")!.defaultLayout.portrait.layers;
const mirror = tpl.defaultLayout.portrait.layers;

describe("låttavlornas färger", () => {
  it("räknar kontrast som WCAG", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 0);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
  });

  it("behåller läsbar färg och byter annars till ljus eller mörk", () => {
    expect(ensureContrast("#1E1E1E", "#F4F1EA")).toBe("#1E1E1E");
    expect(ensureContrast("#1E1E1E", "#0E0E0E")).toBe("#F5F1E8");
    expect(ensureContrast("#FFFFFF", "#FFFFFF")).toBe("#1E1E1E");
  });

  it("gör texterna ljusa på mörk bakgrund och lämnar ljusa stilar orörda", () => {
    expect(songColorPatches(mirror, mirror, "#F4F1EA", null)).toEqual([]);
    const dark = songColorPatches(mirror, mirror, "#0E0E0E", null);
    const title = dark.find((p) => p.id === SONG_LAYER_IDS.title)!;
    expect(title.patch.color).toBe("#F5F1E8");
    expect(dark.find((p) => p.id === SONG_LAYER_IDS.wave)!.patch.color).toBe("#F5F1E8");
  });

  it("motivfärgen färgar vinylskivans etikett och hålet följer bakgrunden", () => {
    const p = songColorPatches(vinyl, vinyl, "#F3E3E0", "#B4535E").find((x) => x.id === SONG_LAYER_IDS.lyrics)!;
    expect(p.patch).toMatchObject({ discColor: "#B4535E", holeColor: "#F3E3E0" });
  });

  it("Stilens färg återställer från mallens original", () => {
    const changed = vinyl.map((l) =>
      l.id === SONG_LAYER_IDS.lyrics ? ({ ...l, defaults: { ...l.defaults, discColor: "#B4535E" } } as typeof l) : l,
    );
    const p = songColorPatches(vinyl, changed, "#F4F1EA", null).find((x) => x.id === SONG_LAYER_IDS.lyrics)!;
    expect(p.patch.discColor).toBe("#1C1C1C");
  });
});
