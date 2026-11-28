// Låttavlans kundpanel: sök och välj låt, titel/artist hamnar på tavlan,
// lägesbytet byter stil, och beställningsspärren följer låt, text och rader.
import { describe, expect, it, beforeEach, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import "@/i18n";
import i18n from "@/i18n";
import type { SongHit } from "@/lib/song/types";

const HIT: SongHit = {
  id: "itunes:1",
  source: "itunes",
  title: "Fly Me to the Moon (2008 Remastered)",
  artist: "Frank Sinatra",
  album: "It Might as Well Be Swing",
  year: 1964,
  durationSec: 148,
};

vi.mock("@/lib/song/api", () => ({
  catalogCountry: () => "SE",
  searchSongs: vi.fn(async () => [HIT]),
  fetchLyrics: vi.fn(async () => ({ plain: "Påhittad rad ett\nPåhittad rad två", synced: null })),
}));

import { SongSection } from "./SongSection";
import { useSongColorSync, useSongTextSync } from "@/lib/song/editor-actions";
import { useEditorStore } from "@/stores/editorStore";
import { useSongStore } from "@/stores/songStore";
import { applySongSeed, SONG_LAYER_IDS } from "@/lib/song/seed-template";
import { layoutIdsForMode, songModeOfLayout } from "@/lib/song/products";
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
async function waitFor(fn: () => void, timeout = 3000) {
  const start = Date.now();
  for (;;) {
    try {
      fn();
      return;
    } catch (e) {
      if (Date.now() - start > timeout) throw e;
      await act(async () => {
        await new Promise((r) => setTimeout(r, 25));
      });
    }
  }
}
function button(text: string): HTMLElement {
  const b = Array.from(document.body.querySelectorAll<HTMLElement>("button")).find((x) =>
    x.textContent?.trim().startsWith(text),
  );
  if (!b) throw new Error(`knapp saknas: ${text}`);
  return b;
}
function typeInto(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, "value")!.set!;
  act(() => {
    setter.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const baseTemplate: Template = {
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

function loadSongTemplate() {
  const config = {
    id: "test",
    shopify_handle: "var-lat",
    template_slug: "var-lat",
    title: "Vår låt",
    product_type: "posters",
    layouts: {},
    map_styles: [],
    text_config: { fonts: ["Inter"], maxChars: 60, defaultFont: "Inter" },
    sizes: [],
    gelato_sku_map: {},
    template: applySongSeed(baseTemplate),
  } as unknown as ProductConfig;
  useEditorStore.setState({ config: null, template: null, layoutId: null });
  act(() => useEditorStore.getState().setConfig(config));
}

/** Panelen + synk-hooken (som EditorPage kör). */
function Harness() {
  useSongTextSync();
  useSongColorSync();
  return <SongSection />;
}

const textOf = (id: string) => {
  const v = useEditorStore.getState().layerValues[id];
  return v?.kind === "text" ? v.overrideText : undefined;
};

describe("Låttavlans kundpanel", () => {
  beforeEach(async () => {
    cleanup();
    await i18n.changeLanguage("sv");
    useSongStore.getState().reset();
    loadSongTemplate();
  });

  it("spärrar beställning tills en låt är vald", () => {
    expect(useEditorStore.getState().orderBlockReason()).toBe("song");
  });

  it("söker, väljer låt och skriver titel och artist på tavlan", async () => {
    render(<Harness />);
    const input = document.body.querySelector<HTMLInputElement>("input[aria-label]")!;
    typeInto(input, "fly me");
    await waitFor(() => button("Fly Me to the Moon"));
    act(() => button("Fly Me to the Moon").click());

    await waitFor(() => expect(useSongStore.getState().lyricsStatus).toBe("ready"));
    expect(useSongStore.getState().song?.id).toBe(HIT.id);
    // "Remastered" tas bort från titeln på tavlan.
    expect(textOf(SONG_LAYER_IDS.title)).toBe("Fly Me to the Moon");
    expect(textOf(SONG_LAYER_IDS.artist)).toBe("Frank Sinatra");

    // Exempelraderna (namn, datum) måste skrivas om eller döljas.
    expect(useEditorStore.getState().orderBlockReason()).toBe("songTexts");
    act(() => {
      useEditorStore.getState().setLayerText(SONG_LAYER_IDS.names, "Sara & Ali");
      useEditorStore.getState().setLayerText(SONG_LAYER_IDS.date, "1 maj 2020");
    });
    expect(useEditorStore.getState().orderBlockReason()).toBeNull();
  });

  it("byter till låttextläget, behåller texterna och kräver låttext", async () => {
    render(<Harness />);
    act(() => {
      useSongStore.getState().setSong(HIT);
      useEditorStore.getState().setLayerText(SONG_LAYER_IDS.names, "Sara & Ali");
      useEditorStore.getState().setLayerText(SONG_LAYER_IDS.date, "1 maj 2020");
    });
    act(() => button("Låttext").click());

    const { template, layoutId } = useEditorStore.getState();
    expect(songModeOfLayout(template!, "posters", layoutId)).toBe("lyrics");
    expect(layoutId).toBe(layoutIdsForMode(template!, "posters", "lyrics")[0]);
    await waitFor(() => expect(textOf(SONG_LAYER_IDS.title)).toBe("Fly Me to the Moon"));
    expect(textOf(SONG_LAYER_IDS.names)).toBe("Sara & Ali");

    expect(useEditorStore.getState().orderBlockReason()).toBe("songLyrics");
    const area = document.body.querySelector<HTMLTextAreaElement>("textarea")!;
    typeInto(area, "Vår egen text");
    expect(useSongStore.getState().lyricsEdited).toBe(true);
    // Texten måste bekräftas som granskad innan beställning.
    expect(useEditorStore.getState().orderBlockReason()).toBe("songLyricsReview");
    const box = document.body.querySelector<HTMLElement>('button[role="checkbox"]')!;
    act(() => box.click());
    expect(useSongStore.getState().lyricsConfirmed).toBe(true);
    expect(useEditorStore.getState().orderBlockReason()).toBeNull();
  });

  it("visar Egen rad när kunden slår på den", () => {
    const st = () => useEditorStore.getState();
    expect(st().hiddenLayerIds[SONG_LAYER_IDS.custom]).toBe(true);
    act(() => st().setLayerTextVisible(SONG_LAYER_IDS.custom, true));
    expect(st().hiddenLayerIds[SONG_LAYER_IDS.custom]).toBeUndefined();
    expect(st().templateLayers().some((l) => l.id === SONG_LAYER_IDS.custom)).toBe(true);
  });

  it("mörk bakgrund ger ljus text, och motivfärgen färgar vågen", async () => {
    render(<Harness />);
    const layer = (id: string) => useEditorStore.getState().templateLayers().find((l) => l.id === id)!;
    act(() => useSongStore.getState().setBackground("#0E0E0E"));
    await waitFor(() => expect(useEditorStore.getState().posterBgColor).toBe("#0E0E0E"));
    await waitFor(() => expect((layer(SONG_LAYER_IDS.title).defaults as { color: string }).color).toBe("#F5F1E8"));
    act(() => useSongStore.getState().setAccent("#C9A227"));
    await waitFor(() => expect((layer(SONG_LAYER_IDS.wave).defaults as { color: string }).color).toBe("#C9A227"));
    // Valen följer med till en annan stil.
    act(() => button("Låttext").click());
    await waitFor(() => expect((layer(SONG_LAYER_IDS.lyrics).defaults as { discColor?: string }).discColor).toBe("#C9A227"));
    expect(useEditorStore.getState().posterBgColor).toBe("#0E0E0E");
  });

  it("låter kunden ange låten själv", async () => {
    render(<Harness />);
    act(() => button("Hittar du inte låten?").click());
    const inputs = document.body.querySelectorAll<HTMLInputElement>("input");
    typeInto(inputs[0]!, "Vår vals");
    typeInto(inputs[1]!, "Mormor");
    typeInto(inputs[2]!, "3:05");
    act(() => button("Använd låten").click());
    expect(useSongStore.getState().song).toMatchObject({ source: "manual", title: "Vår vals", durationSec: 185 });
    await waitFor(() => expect(textOf(SONG_LAYER_IDS.title)).toBe("Vår vals"));
  });
});
