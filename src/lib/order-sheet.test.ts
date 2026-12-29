// Beställrutan "Vad ska det stå på tavlan?": exempeltexten kan aldrig tryckas av
// misstag, en tom rad döljs och tavlan går att beställa direkt efter svaret.
import { beforeEach, describe, expect, it } from "vitest";
import "@/i18n";
import i18n from "@/i18n";
import { useEditorStore } from "@/stores/editorStore";
import { missingDates } from "@/lib/order-sheet";
import { templateSchema, type Template } from "@/lib/template-schema";
import type { ProductConfig } from "@/lib/product-config";

const locks = { position: false, style: false, shape: false, visibility: false, size: true, move: true, content: false, font: false };
const box = (y: number, h: number) => ({ xPct: 8, yPct: y, wPct: 84, hPct: h, zIndex: 1, locks });
const text = (id: string, name: string, t: string, y: number, extra: Record<string, unknown> = {}) => ({
  id,
  name,
  type: "text",
  ...box(y, 8),
  defaults: { text: t, font: "Inter", fontSizePx: 40, color: "#222222", align: "center", maxChars: 60, ...extra },
});
const photo = { id: "photo", name: "Foto", type: "photo", ...box(4, 60), defaults: { shape: "rect", fit: "cover", placeholderUrl: "https://bild.test/ref.jpg" } };
const sky = {
  id: "sky",
  name: "Himmel",
  type: "starmap",
  ...box(4, 60),
  defaults: { center: [18.0686, 59.3293], dateISO: "2000-01-01", timeHHMM: "22:00", placeName: "Stockholm, Sverige", city: "Stockholm", country: "Sverige", showConstellations: true, showGrid: false, bgColor: "#0B1526", starColor: "#FFFFFF", lineColor: "#C9B27A" },
};

function load(layers: unknown[], freeform = false) {
  const side = { aspect: "3:4", background: { color: "#FFFFFF" }, layers };
  const template: Template = templateSchema.parse({
    version: 1,
    publishedAt: null,
    productOptions: { poster: { enabled: true, allowedSizes: ["30x40"], allowedFrames: ["Ingen"] } },
    orientations: ["portrait", "landscape"],
    defaultLayout: { portrait: side, landscape: { ...side, aspect: "4:3" } },
    sizeOverrides: {},
    extraLayouts: [],
    contentVariants: [],
  });
  const config = {
    id: "test",
    shopify_handle: `test-${Math.random()}`,
    template_slug: "test",
    title: "Test",
    product_type: "posters",
    is_freeform: freeform,
    layouts: {},
    map_styles: [],
    text_config: { fonts: ["Inter"], maxChars: 160, defaultFont: "Inter" },
    sizes: [],
    gelato_sku_map: {},
    template,
  } as unknown as ProductConfig;
  useEditorStore.setState({ config: null, template: null, layoutId: null, photoSources: {}, confirmedExamples: {}, hiddenLayerIds: {}, layerValues: {}, textStash: {} });
  useEditorStore.getState().setConfig(config);
}
const st = () => useEditorStore.getState();
const addPhoto = () => useEditorStore.setState({ photoSources: { photo: { previewUrl: "blob:x", originalUrl: null } } as never });
const shown = (id: string) => {
  const v = st().layerValues[id];
  return v?.kind === "text" && v.visible ? v.text : null;
};
const titleAndLine = [photo, text("title", "Titel", "STOCKHOLM", 70), text("line", "Underrubrik", "Sommaren 2024", 82)];

describe("beställrutan", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("sv");
  });

  it("kommer först när fotot finns", () => {
    load(titleAndLine);
    expect(st().orderBlockReason()).toBe("photo");
    expect(st().orderSheet()).toBeNull();
    addPhoto();
    expect(st().orderSheet()?.texts.map((x) => [x.label, x.example])).toEqual([
      ["Titel", "STOCKHOLM"],
      ["Underrubrik", "Sommaren 2024"],
    ]);
  });

  it("en ifylld rad trycks, en tom rad döljs, och sedan går det att beställa", () => {
    load(titleAndLine);
    addPhoto();
    st().answerOrderSheet({ texts: { title: "  Göteborg " }, dates: {} });
    expect(shown("title")).toBe("Göteborg");
    expect(shown("line")).toBeNull();
    expect(st().orderBlockReason()).toBeNull();
    expect(st().orderSheet()).toBeNull();
  });

  it("allt tomt ger en tavla utan text, aldrig exemplet", () => {
    load(titleAndLine);
    addPhoto();
    st().answerOrderSheet({ texts: {}, dates: {} });
    expect(shown("title")).toBeNull();
    expect(shown("line")).toBeNull();
    expect(st().orderBlockReason()).toBeNull();
  });

  it("kunden får skriva samma sak som exemplet", () => {
    load(titleAndLine);
    addPhoto();
    st().answerOrderSheet({ texts: { title: "STOCKHOLM", line: "Sommaren 2024" }, dates: {} });
    expect(shown("title")).toBe("STOCKHOLM");
    expect(st().orderBlockReason()).toBeNull();
  });

  it("frågar bara efter raderna som är kvar", () => {
    load(titleAndLine);
    addPhoto();
    st().setLayerText("title", "Lund");
    expect(st().orderSheet()?.texts.map((x) => x.layerId)).toEqual(["line"]);
    st().answerOrderSheet({ texts: { line: "2026" }, dates: {} });
    expect(shown("title")).toBe("Lund");
    expect(shown("line")).toBe("2026");
  });

  it("stjärnhimlen kräver datum, och datumraden följer med", () => {
    load([sky, text("names", "Namn", "Emma & Alexander", 66), text("date", "Datum", "[[date]]", 80, { linkedMapLayerId: "sky", linkedTokens: ["date"] })]);
    const sheet = st().orderSheet()!;
    expect(sheet.dates).toEqual([{ layerId: "sky", label: "Himmel", place: "Stockholm, Sverige", time: "22:00" }]);
    expect(sheet.texts.map((x) => x.layerId)).toEqual(["names"]);
    expect(missingDates(sheet, { texts: {}, dates: {} })).toEqual(["sky"]);
    expect(missingDates(sheet, { texts: {}, dates: { sky: "2019-06-14" } })).toEqual([]);
    st().answerOrderSheet({ texts: { names: "Maja & Omar" }, dates: { sky: "2019-06-14" } });
    expect(shown("names")).toBe("Maja & Omar");
    expect(shown("date")).toContain("2019");
    expect(st().orderBlockReason()).toBeNull();
  });

  it("fri mall: exempeltexten frågas efter när bilden finns", () => {
    load([photo, text("t1", "Rubrik", "Din rubrik", 70)], true);
    expect(st().orderSheet()).toBeNull();
    expect(st().hasDesignContent()).toBe(false);
    expect(st().orderBlockDetails()?.section).toBe("bild");
    addPhoto();
    expect(st().orderSheet()?.texts.map((x) => x.example)).toEqual(["Din rubrik"]);
    st().answerOrderSheet({ texts: { t1: "Din rubrik" }, dates: {} });
    expect(st().hasDesignContent()).toBe(true);
    expect(st().orderSheet()).toBeNull();
  });

  it("många exempelrader fylls i i panelen i stället", () => {
    load([photo, ...["Anna", "Erik", "Elsa", "Noah", "Alva", "Liam"].map((n, i) => text(`n${i}`, `Namn ${i}`, n, 66 + i * 5))]);
    addPhoto();
    expect(st().orderBlockReason()).toBe("exampleTexts");
    expect(st().orderSheet()).toBeNull();
  });
});
