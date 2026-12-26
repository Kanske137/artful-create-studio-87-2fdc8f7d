// Ett val i en produktpanel ska synas direkt: listan visar det nya valet, och
// tavlan ritas om. (Tavlan med landskapsblomma tappade landskapet när valet
// sparades, så listan hoppade tillbaka till mallens landskap.)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import i18n from "@/i18n";
import type { ProductConfig } from "@/lib/product-config";
import { getAllLayouts, type Template } from "@/lib/template-schema";
import { applyCustomerChoices } from "@/lib/customer-choices";
import { useEditorStore } from "@/stores/editorStore";
import { ANATOMY_SEEDS } from "@/lib/anatomy/seed-anatomy";
import { applyMoleculeSeed } from "@/lib/molecules/seed-template";
import { applyBirdsSeed } from "@/lib/nature/seed-birds";
import { applyCatchSeed } from "@/lib/nature/seed-catch";
import { applyFlowersSeed } from "@/lib/nature/seed-flowers";
import { applyLandskapSeed } from "@/lib/nature/seed-landskap";
import { applySpeciesSeed } from "@/lib/nature/seed-template";
import { AnatomySection } from "./AnatomySection";
import { BirdsSection } from "./BirdsSection";
import { CatchSection } from "./CatchSection";
import { FlowersSection } from "./FlowersSection";
import { MoleculeSection } from "./MoleculeSection";
import { SpeciesSection } from "./SpeciesSection";

vi.mock("@/lib/analytics", async (original) => ({ ...(await original<typeof import("@/lib/analytics")>()), track: vi.fn() }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const base = {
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
} as unknown as Template;

const PRODUCTS: Array<[string, () => Template, ComponentType]> = [
  ["landskapsblommor", () => applyLandskapSeed(base), FlowersSection],
  ["födelseblommor", () => applyFlowersSeed(base), FlowersSection],
  ["fågelplansch", () => applyBirdsSeed(base), BirdsSection],
  ["fisktavla", () => applyCatchSeed(base), CatchSection],
  ["faktaplansch", () => applySpeciesSeed(base), SpeciesSection],
  ["molekyltavla", () => applyMoleculeSeed(base), MoleculeSection],
  ...Object.entries(ANATOMY_SEEDS).map(([k, v]): [string, () => Template, ComponentType] => [`anatomi ${k}`, () => v.apply(base), AnatomySection]),
];

/** Produkter vars panel har listor (övriga har knappar): så många ska provas. */
const LISTS: Record<string, number> = { landskapsblommor: 6, födelseblommor: 8 };

let root: Root | null = null;
let host: HTMLDivElement | null = null;
const st = () => useEditorStore.getState();
const setSelect = (el: HTMLSelectElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")!.set!;
  act(() => {
    setter.call(el, value);
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
};
/** Det tavlan ritar: lagren med kundens val. */
const drawn = () => JSON.stringify(applyCustomerChoices(st().templateLayers(), st().layerValues, "sv"));

beforeEach(async () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  await i18n.changeLanguage("sv");
});
afterEach(() => {
  if (root) act(() => root!.unmount());
  host?.remove();
  root = host = null;
  vi.unstubAllGlobals();
});

describe("valen i panelerna", () => {
  it.each(PRODUCTS)("%s: varje lista behåller det kunden väljer och tavlan ändras", (_name, seed, Section) => {
    const template = seed();
    const config = { id: "t", shopify_handle: "t", template_slug: "t", title: "t", product_type: "posters", layouts: {}, map_styles: [], text_config: { fonts: ["Inter"], maxChars: 40, defaultFont: "Inter" }, sizes: [], gelato_sku_map: {}, template } as unknown as ProductConfig;
    useEditorStore.setState({ config: null, template: null, layoutId: null, layerValues: {} });
    act(() => st().setConfig(config));
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    const bad: string[] = [];
    let tested = 0;
    for (const layout of getAllLayouts(st().template!)) {
      act(() => st().setLayoutId(layout.id));
      act(() => root!.render(<Section key={layout.id} />));
      const n = host.querySelectorAll("select").length;
      for (let i = 0; i < n; i++) {
        const el = host.querySelectorAll("select")[i]!;
        const options = Array.from(el.options).filter((o) => !o.disabled && o.value !== el.value);
        if (!options.length) continue;
        const value = options[Math.floor(options.length / 2)]!.value;
        const before = drawn();
        setSelect(el, value);
        tested++;
        const now = host.querySelectorAll("select")[i];
        if (now?.value !== value) bad.push(`${layout.name}, lista ${i + 1}: valde ${value} men listan visar ${now?.value}`);
        else if (drawn() === before) bad.push(`${layout.name}, lista ${i + 1}: ${value} ändrar inte tavlan`);
      }
    }
    expect(bad).toEqual([]);
    expect(tested, "antal provade listor").toBeGreaterThanOrEqual(LISTS[_name] ?? 0);
  });

  it("landskapet följer med när kunden byter stil", () => {
    const config = { id: "t", shopify_handle: "t", template_slug: "t", title: "t", product_type: "posters", layouts: {}, map_styles: [], text_config: { fonts: ["Inter"], maxChars: 40, defaultFont: "Inter" }, sizes: [], gelato_sku_map: {}, template: applyLandskapSeed(base) } as unknown as ProductConfig;
    useEditorStore.setState({ config: null, template: null, layoutId: null, layerValues: {} });
    act(() => st().setConfig(config));
    const layer = st().templateLayers().find((l) => l.type === "flowers")!;
    act(() => st().setFlowersPeople([layer.id], [{ name: "", month: 1, region: "skane" }]));
    for (const l of getAllLayouts(st().template!)) {
      act(() => st().setLayoutId(l.id));
      expect(drawn(), l.name).toContain('"region":"skane"');
    }
  });
});
