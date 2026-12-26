// Anatomipanelen: handens kön visas med båda valen (det förvalda markerat), och
// ögonfärgen kan vara en egen färg som följer med mellan stilarna.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import i18n from "@/i18n";
import { AnatomySection } from "./AnatomySection";
import { useEditorStore } from "@/stores/editorStore";
import type { ProductConfig } from "@/lib/product-config";
import type { Template } from "@/lib/template-schema";
import { ANATOMY_SEEDS } from "@/lib/anatomy/seed-anatomy";
import { anatomyState } from "@/lib/anatomy/apply";

vi.mock("@/lib/analytics", async (original) => ({ ...(await original<typeof import("@/lib/analytics")>()), track: vi.fn() }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLDivElement | null = null;
function render() {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(<AnatomySection />));
}
const byText = (text: string) => Array.from(host!.querySelectorAll<HTMLButtonElement>("button")).filter((b) => b.textContent?.trim() === text);
const click = (el: HTMLElement) => act(() => el.click());
const setInput = (el: HTMLInputElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  act(() => {
    setter.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
};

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

function load(template: Template, layoutName?: string) {
  const config = { id: "t", shopify_handle: "t", template_slug: "t", title: "t", product_type: "posters", layouts: {}, map_styles: [], text_config: { fonts: ["Inter"], maxChars: 40, defaultFont: "Inter" }, sizes: [], gelato_sku_map: {}, template } as unknown as ProductConfig;
  useEditorStore.setState({ config: null, template: null, layoutId: null, layerValues: {} });
  act(() => useEditorStore.getState().setConfig(config));
  if (layoutName) {
    const l = useEditorStore.getState().template!.extraLayouts.find((x) => x.name === layoutName)!;
    act(() => useEditorStore.getState().setLayoutId(l.id));
  }
}
const people = () => {
  const s = useEditorStore.getState();
  return anatomyState(s.templateLayers(), s.layerValues, "sv")!.merged.people;
};

beforeEach(async () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  await i18n.changeLanguage("sv");
});
afterEach(() => {
  if (root) act(() => root!.unmount());
  host?.remove();
  root = host = null;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("röntgenhandens kön", () => {
  it("visar båda valen med det förvalda markerat, och går att byta fram och tillbaka", () => {
    load(ANATOMY_SEEDS.xray.apply(base));
    render();
    const all = Array.from(host!.querySelectorAll<HTMLElement>('[role="radio"]'));
    expect(all.length).toBeGreaterThanOrEqual(2);
    expect(all.length % 2).toBe(0);
    // Exakt ett val är markerat per person, även innan kunden har valt.
    const groups = Array.from(host!.querySelectorAll('[role="radiogroup"]'));
    for (const g of groups) expect(g.querySelectorAll('[aria-checked="true"]')).toHaveLength(1);
    const [male, female] = Array.from(groups[0]!.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
    click(female!);
    expect(people()[0]!.female).toBe(true);
    click(male!);
    expect(people()[0]!.female).toBe(false);
    expect(male!.getAttribute("aria-checked")).toBe("true");
  });

  it("säger pojke och flicka om barn, man och kvinna om vuxna", () => {
    load(ANATOMY_SEEDS.xray.apply(base));
    act(() => {
      const s = useEditorStore.getState();
      const ids = s.templateLayers().filter((l) => l.type === "anatomy").map((l) => l.id);
      s.setAnatomy(ids, { people: [{ name: "Ali", age: 9 }] });
    });
    render();
    expect(byText("Pojke")).toHaveLength(1);
    expect(byText("Flicka")).toHaveLength(1);
    const age = host!.querySelector<HTMLInputElement>('input[aria-label="Ålder"]')!;
    setInput(age, "41");
    expect(byText("Pojke")).toHaveLength(0);
    expect(byText("Man")).toHaveLength(1);
    expect(byText("Kvinna")).toHaveLength(1);
    // Förvalt är man, precis som handen på tavlan ritas.
    expect(byText("Man")[0]!.getAttribute("aria-checked")).toBe("true");
  });
});

describe("egen ögonfärg", () => {
  it("öppnar paletten med den valda färgen och sparar en egen ton", () => {
    vi.useFakeTimers();
    load(ANATOMY_SEEDS.iris.apply(base));
    render();
    expect(host!.querySelector('[role="slider"]')).toBeNull();
    click(byText("Egen färg")[0]!);
    expect(people()[0]!.eyeHex).toMatch(/^#[0-9A-F]{6}$/i);
    const tone = host!.querySelector<HTMLButtonElement>('button[aria-label="#A9C7DB"]')!;
    click(tone);
    act(() => void vi.advanceTimersByTime(200));
    expect(people()[0]).toMatchObject({ eyeHex: "#A9C7DB", eye: "blue" });
    // Piltangenterna finjusterar i färgfältet.
    const field = host!.querySelector<HTMLElement>('[role="slider"]')!;
    act(() => void field.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
    act(() => void vi.advanceTimersByTime(200));
    expect(people()[0]!.eyeHex).not.toBe("#A9C7DB");
    // En färdig färg tar bort den egna.
    click(byText("Bruna")[0]!);
    expect(people()[0]!.eyeHex).toBeUndefined();
    expect(people()[0]!.eye).toBe("brown");
  });
});
