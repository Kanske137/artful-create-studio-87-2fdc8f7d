// Födelsetavlans kundpanel: namn och längd hamnar på tavlan, raden "Ritad i
// skala 1:1" är avstängd tills kunden slår på den, tvillingar fungerar och
// beställningsspärren följer namn, längd och om barnen ryms i 1:1.
import { describe, expect, it, beforeEach } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import "@/i18n";
import i18n from "@/i18n";
import { BirthDetailsSection, BirthLookSection, BirthPoseSection } from "./BirthSection";
import { useBirthTextSync } from "@/lib/birth/editor-actions";
import { useEditorStore } from "@/stores/editorStore";
import { useBirthStore } from "@/stores/birthStore";
import { applyBirthSeed, BIRTH_EXAMPLE_DETAILS, BIRTH_LAYER_IDS } from "@/lib/birth/seed-template";
import type { Template } from "@/lib/template-schema";
import type { ProductConfig } from "@/lib/product-config";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLDivElement | null = null;
function render(ui: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(ui));
}
function cleanup() {
  if (root) act(() => root!.unmount());
  host?.remove();
  root = null;
  host = null;
}
function typeInto(el: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  act(() => {
    setter.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
const input = (id: string) => document.getElementById(id) as HTMLInputElement;
function button(text: string): HTMLElement {
  const b = Array.from(document.body.querySelectorAll<HTMLElement>("button")).find(
    (x) => x.textContent?.trim() === text || x.getAttribute("aria-label") === text,
  );
  if (!b) throw new Error(`knapp saknas: ${text}`);
  return b;
}

const baseTemplate: Template = {
  version: 1,
  publishedAt: null,
  productOptions: { poster: { enabled: true, allowedSizes: ["30x40", "40x50", "50x70", "70x100"], allowedFrames: ["Ingen"] } },
  orientations: ["portrait", "landscape"],
  defaultLayout: {
    portrait: { aspect: "3:4", background: { color: "#FFFFFF" }, layers: [] },
    landscape: { aspect: "4:3", background: { color: "#FFFFFF" }, layers: [] },
  },
  sizeOverrides: {},
  extraLayouts: [],
  contentVariants: [],
};

function loadBirthTemplate() {
  const config = {
    id: "test",
    shopify_handle: "fodelsetavla",
    template_slug: "fodelsetavla",
    title: "Födelsetavla",
    product_type: "posters",
    layouts: {},
    map_styles: [],
    text_config: { fonts: ["Inter"], maxChars: 40, defaultFont: "Inter" },
    sizes: [],
    gelato_sku_map: {},
    template: applyBirthSeed(baseTemplate),
  } as unknown as ProductConfig;
  useEditorStore.setState({ config: null, template: null, layoutId: null });
  act(() => useEditorStore.getState().setConfig(config));
  act(() => useEditorStore.setState({ size: "50x70" }));
}

/** Panelen + synk-hooken (som EditorPage kör). */
function Harness() {
  useBirthTextSync();
  return (
    <>
      <BirthDetailsSection />
      <BirthPoseSection />
    </>
  );
}

const st = () => useEditorStore.getState();
const textOf = (id: string) => {
  const v = st().layerValues[id];
  return v?.kind === "text" ? v.overrideText : undefined;
};

describe("Födelsetavlans kundpanel", () => {
  beforeEach(async () => {
    cleanup();
    await i18n.changeLanguage("sv");
    useBirthStore.getState().reset();
    loadBirthTemplate();
  });

  it("spärrar beställning tills barnet har namn och längd", () => {
    render(<Harness />);
    expect(st().orderBlockReason()).toBe("birth");
    expect(st().orderBlockDetails()?.section).toBe("barn");
    typeInto(input("birth-name"), "Saga");
    expect(st().orderBlockReason()).toBe("birth");
    typeInto(input("birth-length"), "51");
    expect(st().orderBlockReason()).toBeNull();
  });

  it("skriver namn och uppgifter på tavlan, exempeltexten tills något är ifyllt", () => {
    render(<Harness />);
    expect(textOf(BIRTH_LAYER_IDS.details) ?? BIRTH_EXAMPLE_DETAILS).toBe(BIRTH_EXAMPLE_DETAILS);
    typeInto(input("birth-name"), "Saga");
    typeInto(input("birth-length"), "50,5");
    typeInto(input("birth-weight"), "3480");
    typeInto(input("birth-date"), "2026-12-18");
    typeInto(input("birth-time"), "07:45");
    typeInto(input("birth-place"), "Örebro");
    expect(textOf(BIRTH_LAYER_IDS.names)).toBe("Saga");
    expect(textOf(BIRTH_LAYER_IDS.details)?.replace(/\u00a0/g, " ")).toBe(
      "18 december 2026 · kl. 07.45\n3 480 g · 50,5 cm\nÖrebro",
    );
    expect(useBirthStore.getState().children[0]!.lengthCm).toBe(50.5);
  });

  it("raden Ritad i skala 1:1 är avstängd som standard och kan slås på och av", () => {
    render(<Harness />);
    const toggle = document.getElementById("birth-scale-line")!;
    expect(st().hiddenLayerIds[BIRTH_LAYER_IDS.scale]).toBe(true);
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    act(() => toggle.click());
    expect(st().hiddenLayerIds[BIRTH_LAYER_IDS.scale]).toBeUndefined();
    expect(document.getElementById("birth-scale-line")!.getAttribute("aria-checked")).toBe("true");
    act(() => document.getElementById("birth-scale-line")!.click());
    expect(st().hiddenLayerIds[BIRTH_LAYER_IDS.scale]).toBe(true);
  });

  it("tvillingar: två barn i det första barnets pose, vända mot varandra, båda namnen på tavlan", () => {
    render(<Harness />);
    typeInto(input("birth-name"), "Saga");
    typeInto(input("birth-length"), "48");
    act(() => button("2 barn").click());
    const kids = useBirthStore.getState().children;
    expect(kids).toHaveLength(2);
    expect(kids.map((c) => c.pose)).toEqual(["sover", "sover"]);
    expect(kids.map((c) => c.gaze)).toEqual(["right", "left"]);
    expect(st().orderBlockReason()).toBe("birth");
    typeInto(input("birth-name"), "Elis");
    typeInto(input("birth-length"), "49");
    expect(textOf(BIRTH_LAYER_IDS.names)).toBe("Saga & Elis");
    // Två sovande barn på sidan ryms bredvid varandra på 50×70.
    expect(st().orderBlockReason()).toBeNull();
    // Med utsträckta armar gör de inte det: panelen föreslår ett större format
    // i stället för att byta pose åt kunden.
    act(() => {
      useBirthStore.getState().updateChild(0, { pose: "stracker", lengthCm: 52 });
      useBirthStore.getState().updateChild(1, { pose: "stracker", lengthCm: 52 });
    });
    expect(st().orderBlockReason()).toBe("birthFit");
    act(() => button("Byt till 70×100 så ryms allt i 1:1").click());
    expect(st().size).toBe("70x100");
    expect(st().orderBlockReason()).toBeNull();
    // Inlindade tvillingar ryms på 50×70.
    act(() => useEditorStore.setState({ size: "50x70" }));
    act(() => {
      useBirthStore.getState().updateChild(0, { pose: "inlindad" });
      useBirthStore.getState().updateChild(1, { pose: "inlindad" });
    });
    expect(st().orderBlockReason()).toBeNull();
  });

  it("spärrar när barnen inte ryms i 1:1 och föreslår ett format där de ryms", () => {
    render(<Harness />);
    typeInto(input("birth-name"), "Saga");
    typeInto(input("birth-length"), "60");
    expect(st().orderBlockReason()).toBe("birthFit");
    expect(document.body.textContent).toContain("Högst 57 cm ryms");
    expect(document.body.textContent).toContain("Ryms i 1:1 på 70×100.");
    act(() => button("Byt till 70×100 så ryms allt i 1:1").click());
    expect(st().size).toBe("70x100");
    expect(st().orderBlockReason()).toBeNull();
    typeInto(input("birth-length"), "35");
    expect(document.body.textContent).toContain("Ryms i 1:1 på 40×50 · 50×70 · 70×100.");
  });

  it("på ett större format centreras barnen och texten, men passformen räknas som förut", () => {
    render(<Harness />);
    typeInto(input("birth-name"), "Alva");
    typeInto(input("birth-length"), "55");
    act(() => button("Över, höger").click());
    act(() => useEditorStore.setState({ size: "70x100" }));
    const shown = st().templateLayers();
    const fit = st().birthFitLayers();
    const y = (ls: typeof shown, id: string) => ls.find((l) => l.id === id)!.yPct;
    // Visningen och trycket: texten flyttar ner mot barnet…
    expect(y(shown, BIRTH_LAYER_IDS.names)).toBeGreaterThan(y(fit, BIRTH_LAYER_IDS.names) + 5);
    // …medan formatlistan och spärren räknar på mallens rutor.
    expect(y(fit, BIRTH_LAYER_IDS.names)).toBeCloseTo(2.5, 6);
    expect(st().orderBlockReason()).toBeNull();
    expect(document.body.textContent).toContain("Ryms i 1:1 på 50×70 · 70×100.");
  });

  it("utseendet följer stilen: linjens färg och akvarellens färg i linjestilarna, hudton och hårfärg i de tecknade", () => {
    render(
      <>
        <BirthLookSection />
        <BirthPoseSection />
      </>,
    );
    const headings = () => Array.from(document.body.querySelectorAll("h3")).map((h) => h.textContent);
    const style = (id: string | null) => act(() => st().setLayoutId(id));
    // Linje – vit är standard: linjens färg, inga hudtoner, barnet från sidan.
    expect(headings()).toEqual(["Linjens färg", "Hår", "Ögon", "Detalj", "Pose", "Tittar åt"]);
    expect(button("Svart").getAttribute("aria-pressed")).toBe("true");
    expect(() => button("Rakt fram")).toThrow();
    expect(button("Vänster").getAttribute("aria-pressed")).toBe("true");
    act(() => button("Lera").click());
    expect(useBirthStore.getState().children[0]!.ink).toBe("lera");
    // Akvarellen målar barnet i en hudton, och mössan får en egen färg.
    style("birth-akvarell-hud");
    act(() => button("Mössa").click());
    expect(headings()).toEqual(["Hudton", "Linjens färg", "Hår", "Ögon", "Detalj", "Detaljens färg", "Pose", "Tittar åt"]);
    expect(button("Ljus").getAttribute("aria-pressed")).toBe("true");
    act(() => button("Brun").click());
    style("birth-akvarell-salvia");
    expect(headings()[0]).toBe("Akvarellens färg");
    // De tecknade barnen har kvar sina val.
    style("birth-sand");
    expect(headings()).toEqual(["Hudton", "Hår", "Hårfärg", "Ögon", "Detalj", "Detaljens färg", "Pose", "Tittar åt"]);
    expect(() => button("Rakt fram")).not.toThrow();
  });

  it("egen rad syns bara när kunden skrivit något", () => {
    render(<Harness />);
    expect(st().hiddenLayerIds[BIRTH_LAYER_IDS.custom]).toBe(true);
    typeInto(input("birth-custom"), "Välkommen hem");
    expect(st().hiddenLayerIds[BIRTH_LAYER_IDS.custom]).toBeUndefined();
    expect(textOf(BIRTH_LAYER_IDS.custom)).toBe("Välkommen hem");
    typeInto(input("birth-custom"), "");
    expect(st().hiddenLayerIds[BIRTH_LAYER_IDS.custom]).toBe(true);
  });

  it("textplaceringen väljs med fasta knappar och flyttar raderna", () => {
    render(<Harness />);
    act(() => button("Över, mitten").click());
    expect(useBirthStore.getState().placement).toEqual({ v: "over", h: "center" });
    const layers = st().templateLayers();
    const fig = layers.find((l) => l.id === BIRTH_LAYER_IDS.figure)!;
    const names = layers.find((l) => l.id === BIRTH_LAYER_IDS.names)!;
    expect(names.yPct).toBeLessThan(fig.yPct);
    expect(names.type === "text" && names.defaults.align).toBe("center");
  });
});
