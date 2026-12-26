// Örebro tavla i editorn: kundens val följer med mellan stilarna, och de
// personliga exemplen (familjenamnet, hälsningen, händelsen på tidslinjen,
// datumet i stämpeln) kan aldrig beställas orörda.
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import i18n from "@/i18n";
import type { ProductConfig } from "@/lib/product-config";
import type { Template } from "@/lib/template-schema";
import { useEditorStore } from "@/stores/editorStore";
import { PLACE_LAYER_IDS as ids, PLACE_SEEDS } from "./seed-places";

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
const st = () => useEditorStore.getState();
const load = () => {
  useEditorStore.setState({ config: null, template: null, layoutId: null });
  st().setConfig({
    id: "orebro",
    shopify_handle: "orebro-tavla",
    template_slug: "orebro-tavla",
    title: "Örebro tavla",
    product_type: "posters",
    layouts: {},
    map_styles: [],
    text_config: { fonts: ["Inter"], maxChars: 160, defaultFont: "Inter" },
    sizes: [],
    gelato_sku_map: {},
    template: PLACE_SEEDS.placeOrebro.apply(base),
  } as unknown as ProductConfig);
};
const missing = () => st().orderBlockDetails()?.targets.map((t) => t.labelKey ?? t.label) ?? [];

describe("Örebro tavla: beställningsspärren", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("sv");
    load();
  });

  it("släpper inte igenom exempelnamnet, inte ens när kunden bytt landmärke eller ändrat rubriken", () => {
    expect(st().orderBlockReason()).toBe("exampleTexts");
    st().setPlace([ids.place], { place: "slottet" });
    st().setLayerText(ids.heading, "Vårt slott");
    expect(st().orderBlockReason()).toBe("exampleTexts");
    expect(missing()).toEqual(["Egen rad"]);
    expect(st().orderBlockDetails()!.section).toBe("text");
    st().setLayerText(ids.line, "Familjen Berg  ·  sedan 2019");
    expect(st().orderBlockReason()).toBeNull();
  });

  it("släpper igenom när kunden döljer raden", () => {
    st().setLayerTextVisible(ids.line, false);
    expect(st().orderBlockReason()).toBeNull();
  });

  it("frågar efter händelsen på faktaplanschens tidslinje, eller två tomma fält", () => {
    st().setLayoutId("pl-faktaplansch");
    expect(missing()).toEqual(["place.ownTitle", "Egen rad"]);
    expect(st().orderBlockDetails()!.section).toBe("plats");
    st().setLayerText(ids.line, "Familjen Berg");
    expect(missing()).toEqual(["place.ownTitle"]);
    st().setPlace([ids.place], { ownYear: "", ownText: "" });
    expect(st().orderBlockReason()).toBeNull();
  });

  it("frågar efter vykortets texter och datum, men inte datumet på liggande vykort", () => {
    st().setLayoutId("pl-vykort");
    expect(missing()).toEqual(["place.dateTitle", "Hälsning", "Avsändare", "Till", "Till, rad 2"]);
    st().setOrientation("landscape");
    expect(missing()).toEqual(["Egen rad"]);
  });

  it("tar med landmärket och händelsen när kunden byter stil", () => {
    st().setLayoutId("pl-faktaplansch");
    st().setPlace([ids.place], { place: "slottet", ownYear: "2021", ownText: "Vi flyttar hit" });
    st().setLayoutId("pl-natt");
    st().setLayoutId("pl-faktaplansch");
    const v = st().layerValues[ids.place];
    expect(v).toEqual({ kind: "place", choice: { place: "slottet", ownYear: "2021", ownText: "Vi flyttar hit" } });
  });
});
