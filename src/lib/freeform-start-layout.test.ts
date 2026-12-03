// Skapa själv med startlayout (granskningen 2 dec, punkt 24): mallens
// exempeltext och tomma bildruta får aldrig beställas som de är.
import { describe, expect, it } from "vitest";
import "@/i18n";
import { useEditorStore } from "@/stores/editorStore";
import type { Template } from "@/lib/template-schema";
import type { ProductConfig } from "@/lib/product-config";

const locks = { position: false, move: false, size: false, shape: false, font: false, content: false, visibility: false, style: false };

function template(withLayers: boolean): Template {
  const layers = withLayers
    ? [
        { id: "start-photo", name: "Bild", type: "photo", xPct: 10, yPct: 8, wPct: 80, hPct: 60, rotation: 0, zIndex: 1, locks, defaults: { shape: "rect", fit: "cover" } },
        { id: "start-title", name: "Rubrik", type: "text", xPct: 10, yPct: 74, wPct: 80, hPct: 9, rotation: 0, zIndex: 2, locks, defaults: { text: "Er rubrik", font: "Inter", fontSizePt: 40, align: "center", valign: "middle", color: "#171717" } },
      ]
    : [];
  return {
    version: 1,
    publishedAt: null,
    productOptions: { poster: { enabled: true, allowedSizes: ["30x40"], allowedFrames: ["Ingen"] } },
    orientations: ["portrait"],
    defaultLayout: {
      portrait: { aspect: "3:4", background: { color: "#FFFFFF" }, layers },
      landscape: { aspect: "4:3", background: { color: "#FFFFFF" }, layers: [] },
    },
    sizeOverrides: {},
    extraLayouts: [],
    contentVariants: [],
  } as unknown as Template;
}

function load(withLayers: boolean) {
  const config = {
    id: "designa-din-egen-tavla",
    shopify_handle: "designa-din-egen-tavla",
    template_slug: "designa-din-egen-tavla",
    title: "Skapa själv",
    product_type: "posters",
    is_freeform: true,
    layouts: {},
    map_styles: [],
    text_config: { fonts: ["Inter"], maxChars: 160, defaultFont: "Inter" },
    sizes: [],
    gelato_sku_map: {},
    template: template(withLayers),
  } as unknown as ProductConfig;
  useEditorStore.setState({ config: null, template: null, layoutId: null });
  useEditorStore.getState().setConfig(config);
}

const st = () => useEditorStore.getState();

describe("Skapa själv: startlayout", () => {
  it("tom yta: inget att beställa", () => {
    load(false);
    expect(st().hasDesignContent()).toBe(false);
  });

  it("orörd startlayout går inte att beställa", () => {
    load(true);
    expect(st().hasDesignContent()).toBe(false);
  });

  it("egen text räcker inte så länge bildrutan är tom", () => {
    load(true);
    st().setLayerText("start-title", "Sommaren 2026");
    expect(st().hasDesignContent()).toBe(false);
  });

  it("egen text och dold bildruta går att beställa", () => {
    load(true);
    st().setLayerText("start-title", "Sommaren 2026");
    useEditorStore.setState({ hiddenLayerIds: { ...st().hiddenLayerIds, "start-photo": true } });
    expect(st().hasDesignContent()).toBe(true);
  });

  it("dold exempeltext och dold bildruta: tomt igen", () => {
    load(true);
    useEditorStore.setState({ hiddenLayerIds: { "start-photo": true, "start-title": true } });
    expect(st().hasDesignContent()).toBe(false);
  });
});
