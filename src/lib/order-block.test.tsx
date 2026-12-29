// Beställningsspärren förklarad: orderBlockDetails pekar på rätt flik och
// exakt de fält som behöver ändras, och den gråa knappen går att trycka på
// och visar då förklaringen i stället för att inget händer.
import { describe, expect, it, beforeEach, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import "@/i18n";
import i18n from "@/i18n";
import { useEditorStore } from "@/stores/editorStore";
import { applySportSeed, type SportSeedKey } from "@/lib/sport/seed-templates";
import { OrderBlockNotice } from "@/components/editor/OrderBlockNotice";
import { StickyCta } from "@/components/editor/StickyCta";
import { useOrderBlockStore } from "@/stores/orderBlockStore";
import type { Template } from "@/lib/template-schema";
import type { ProductConfig } from "@/lib/product-config";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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

function load(key: SportSeedKey) {
  const config = {
    id: key,
    shopify_handle: key,
    template_slug: key,
    title: key,
    product_type: "posters",
    layouts: {},
    map_styles: [],
    text_config: { fonts: ["Inter"], maxChars: 160, defaultFont: "Inter" },
    sizes: [],
    gelato_sku_map: {},
    template: applySportSeed(base, key),
  } as unknown as ProductConfig;
  useEditorStore.setState({ config: null, template: null, layoutId: null });
  act(() => useEditorStore.getState().setConfig(config));
}

const st = () => useEditorStore.getState();

describe("orderBlockDetails", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("sv");
  });

  it("fotbollskortet: fotot saknas och fliken Bild pekas ut", () => {
    load("fotbollskort");
    const d = st().orderBlockDetails();
    expect(d?.reason).toBe("photo");
    expect(d?.section).toBe("bild");
    expect(d?.targets.map((x) => x.layerId)).toEqual(["fk-photo"]);
    expect(d?.targets[0]?.label).toBe("Foto");
  });

  it("matchtavlan: listar exemplen och släpper spärren först när alla är bytta", () => {
    load("matchtavla");
    const d = st().orderBlockDetails();
    expect(d?.reason).toBe("exampleTexts");
    expect(d?.section).toBe("text");
    const labels = d!.targets.map((x) => x.label);
    expect(labels).toContain("Hemmalag");
    expect(labels).toContain("Bortalag");
    // Rubriken "En dag att minnas" passar alla matcher.
    expect(labels).not.toContain("Rubrik");
    act(() => st().setLayerText("mt-home", "IFK Byn"));
    expect(st().orderBlockDetails()!.targets.map((x) => x.label)).toEqual(labels.filter((x) => x !== "Hemmalag"));
    act(() => {
      for (const x of st().orderBlockDetails()!.targets) st().setLayerText(x.layerId, "Vår match");
    });
    expect(st().orderBlockDetails()).toBeNull();
  });

  it("fältnamnen följer språket", async () => {
    await i18n.changeLanguage("en");
    load("matchtavla");
    const labels = st().orderBlockDetails()!.targets.map((x) => x.label);
    expect(labels).not.toContain("Hemmalag");
    await i18n.changeLanguage("sv");
  });
});

describe("OrderBlockNotice", () => {
  it("kunden kan svara att exemplen stämmer, och då försvinner rutan", async () => {
    await i18n.changeLanguage("sv");
    load("matchtavla");
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => useOrderBlockStore.getState().show(st().orderBlockDetails()!));
    act(() => root.render(<OrderBlockNotice />));
    expect(host.textContent).toContain("Exempel som står kvar:");
    expect(host.textContent).toContain("Hemmalag");
    const confirm = host.querySelector<HTMLButtonElement>('[data-testid="order-block-confirm"]')!;
    expect(confirm.textContent).toBe("Det stämmer, behåll det så här");
    act(() => confirm.click());
    expect(st().orderBlockReason()).toBeNull();
    expect(host.querySelector('[data-testid="order-block-notice"]')).toBeNull();
    act(() => root.unmount());
    host.remove();
  });
});

describe("StickyCta när beställning är spärrad", () => {
  let root: Root | null = null;
  let host: HTMLDivElement | null = null;
  const render = (ui: React.ReactElement) => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => root!.render(ui));
  };
  const cleanup = () => {
    if (root) act(() => root!.unmount());
    host?.remove();
    root = null;
    host = null;
  };
  const orderButton = () => host!.querySelector<HTMLButtonElement>("button")!;

  beforeEach(() => cleanup());

  it("ser likadan ut när något saknas, går att trycka på och visar vad som saknas", () => {
    const onOrder = vi.fn();
    render(<StickyCta price="189 kr" onOrder={onOrder} />);
    const vanlig = orderButton().className;
    cleanup();
    render(<StickyCta price="189 kr" blocked blockedHint="Ladda upp din bild innan du beställer" onOrder={onOrder} />);
    // En grå knapp ser avstängd ut och kunderna slutar trycka (24–29 dec 2026).
    expect(orderButton().className).toBe(vanlig);
    expect(orderButton().disabled).toBe(false);
    expect(orderButton().getAttribute("aria-disabled")).toBeNull();
    act(() => orderButton().click());
    expect(onOrder).toHaveBeenCalledTimes(1);
    expect(host!.querySelector('[data-testid="cta-block-hint"]')?.className).toContain("text-amber-300");
    cleanup();
  });

  it("visar ingen rad under priset när inget saknas", () => {
    const onOrder = vi.fn();
    render(<StickyCta price="189 kr" blockedHint="Ladda upp din bild" onOrder={onOrder} />);
    act(() => orderButton().click());
    expect(onOrder).toHaveBeenCalledTimes(1);
    expect(host!.querySelector('[data-testid="cta-block-hint"]')).toBeNull();
    cleanup();
  });
});
