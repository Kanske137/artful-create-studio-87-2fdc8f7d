import { describe, expect, it, beforeEach } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import "@/i18n";
import { RaceDetailsPanel, RacePickerPanel } from "./RaceSection";
import { useEditorStore } from "@/stores/editorStore";
import { useRaceStore } from "@/stores/raceStore";
import { applyRaceSeed, RACE_LAYER_IDS, RACE_ROUTE_LAYER_ID } from "@/lib/race/seed-template";
import type { Template } from "@/lib/template-schema";
import type { ProductConfig } from "@/lib/product-config";
import { availableRaces } from "@/lib/race/catalog";


// Minimal render-hjälp utan @testing-library (saknas i repot).
let root: Root | null = null;
let host: HTMLDivElement | null = null;
function render(ui: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(ui));
  return { container: host };
}
function cleanup() {
  if (root) act(() => root!.unmount());
  host?.remove();
  root = null;
  host = null;
}
function byText(re: RegExp | string, selector = "*"): HTMLElement | null {
  const els = Array.from(document.body.querySelectorAll<HTMLElement>(selector));
  return (
    els.find((e) =>
      e.children.length === 0 && (typeof re === "string" ? e.textContent === re : re.test(e.textContent ?? "")),
    ) ?? null
  );
}
async function waitFor(fn: () => void, timeout = 2000) {
  const start = Date.now();
  for (;;) {
    try {
      fn();
      return;
    } catch (e) {
      if (Date.now() - start > timeout) throw e;
      await act(async () => {
        await new Promise((r) => setTimeout(r, 20));
      });
    }
  }
}
async function changeFile(input: HTMLInputElement, file: File) {
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  await act(async () => {
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
}
function buttonByText(text: string): HTMLElement | null {
  return Array.from(document.body.querySelectorAll<HTMLElement>("button")).find((b) => b.textContent?.trim() === text) ?? null;
}
function click(el: HTMLElement | null) {
  if (!el) throw new Error("element saknas");
  act(() => el.click());
}

function gpxFile(): File {
  const t0 = Date.parse("2026-05-30T10:00:00Z");
  const pts = Array.from({ length: 120 }, (_, i) => {
    const lat = 59.3293 + i * 0.001;
    return `<trkpt lat="${lat}" lon="18.0686"><ele>${12 + (i % 9)}</ele><time>${new Date(t0 + i * 30_000).toISOString()}</time></trkpt>`;
  }).join("");
  const xml = `<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Test</name><trkseg>${pts}</trkseg></trk></gpx>`;
  return new File([xml], "lopp.gpx", { type: "application/gpx+xml" });
}

const baseTemplate: Template = {
  version: 1,
  publishedAt: null,
  productOptions: { poster: { enabled: true, allowedSizes: ["30x40"], allowedFrames: ["Ingen"] } },
  orientations: ["portrait"],
  defaultLayout: {
    portrait: { aspect: "3:4", background: { color: "#FFFFFF" }, layers: [] },
    landscape: { aspect: "4:3", background: { color: "#FFFFFF" }, layers: [] },
  },
  sizeOverrides: {},
  extraLayouts: [],
  contentVariants: [],
};

function loadRaceTemplate() {
  const config = {
    id: "test",
    shopify_handle: "maratontavla",
    template_slug: "maratontavla",
    title: "Maratontavla",
    product_type: "posters",
    layouts: {},
    map_styles: [],
    text_config: { fonts: ["Inter"], maxChars: 24, defaultFont: "Inter" },
    sizes: [],
    gelato_sku_map: {},
    template: applyRaceSeed(baseTemplate),
  } as unknown as ProductConfig;
  useEditorStore.setState({ config: null, template: null });
  act(() => useEditorStore.getState().setConfig(config));
}

describe("Lopptavlans kundpanel", () => {
  beforeEach(() => {
    cleanup();
    useRaceStore.getState().reset();
    loadRaceTemplate();
  });

  /** En bana med höjddata (krävs för att höjdprofilen ska kunna slås på). */
  const withRoute = () =>
    useRaceStore.setState({
      route: { coords: [[18, 59], [18.01, 59.01]], ele: [1, 2], distanceKm: 1.2, bbox: [[18, 59], [18.01, 59.01]] },
    });

  it("startmallen döljer foto, höjdprofil och egen rad från början", () => {
    const hidden = useEditorStore.getState().hiddenLayerIds;
    expect(hidden[RACE_LAYER_IDS.photo]).toBe(true);
    expect(hidden[RACE_LAYER_IDS.custom]).toBe(true);
    expect(hidden[RACE_LAYER_IDS.elevation]).toBe(true);
    expect(hidden[RACE_LAYER_IDS.stats]).toBeUndefined();
  });

  it("visar tio lopp i taget, eget land och största först, och bläddrar framåt och bakåt", () => {
    // Butikens land är Sverige i testet: svenska lopp först, största först.
    const all = availableRaces("SE");
    render(<RacePickerPanel />);
    click(byText("Alla", "button"));
    const names = () =>
      Array.from(document.body.querySelectorAll('[role="option"] span.font-medium')).map((e) => e.textContent);
    expect(names()).toEqual(all.slice(0, 10).map((r) => r.name));
    expect(byText(`1–10 av ${all.length}`)).not.toBeNull();
    // Största först inom de svenska loppen och inom övriga
    const swedish = all.filter((r) => r.country === "Sverige").map((r) => r.size ?? 0);
    expect([...swedish].sort((a, b) => b - a)).toEqual(swedish);
    expect(all.slice(0, swedish.length).every((r) => r.country === "Sverige")).toBe(true);
    // Nästa sida ersätter listan i stället för att bygga på den
    click(buttonByText("Nästa"));
    expect(names()).toEqual(all.slice(10, 20).map((r) => r.name));
    click(buttonByText("Föregående"));
    expect(names()).toEqual(all.slice(0, 10).map((r) => r.name));
  });

  it("spärrar beställning tills ett lopp eller en GPX-fil valts", async () => {
    expect(useEditorStore.getState().orderBlockReason()).toBe("race");
    const { container } = render(<RacePickerPanel />);
    // Maratontavlan förfiltrerar listan på maraton: Stockholm Marathon syns, halvmaran inte.
    expect(byText("Stockholm Marathon", "span")).not.toBeNull();
    expect(byText("Göteborgsvarvet", "span")).toBeNull();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await changeFile(input, gpxFile());
    await waitFor(() => expect(useRaceStore.getState().route).not.toBeNull());
    const s = useRaceStore.getState();
    expect(s.source).toBe("gpx");
    expect(s.fields.dateISO).toBe("2026-05-30");
    expect(s.fields.finishTime).toBe("59:30");
    await waitFor(() => expect(container.textContent).toMatch(/Din rutt: 13,2 km/));
    expect(useEditorStore.getState().orderBlockReason()).not.toBe("race");
  });

  it("felaktig fil ger ett tydligt meddelande", async () => {
    const { container } = render(<RacePickerPanel />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await changeFile(input, new File(["<kml></kml>"], "fel.kml"));
    await waitFor(() => expect(container.querySelector('[role="alert"]')?.textContent).toMatch(/inte vara en GPX-, TCX- eller FIT-fil/));
  });

  it("reglagen döljer lager och flödet flyttar upp det som ligger under", () => {
    const y = (id: string) => useEditorStore.getState().templateLayers().find((l) => l.id === id)!.yPct;
    withRoute();
    render(<RaceDetailsPanel />);
    // Etiketten omsluter reglaget — klick på texten växlar det.
    click(byText("Höjdprofil", "span"));
    expect(useEditorStore.getState().hiddenLayerIds[RACE_LAYER_IDS.elevation]).toBeUndefined();
    const before = y(RACE_LAYER_IDS.elevation);
    click(byText("Statistikrad", "span"));
    expect(useEditorStore.getState().hiddenLayerIds[RACE_LAYER_IDS.stats]).toBe(true);
    expect(y(RACE_LAYER_IDS.elevation)).toBeLessThan(before);
  });

  it("bakgrundsbyte byter färg men behåller kundens av/på-val och ruttlagret", () => {
    withRoute();
    render(<RaceDetailsPanel />);
    click(byText("Höjdprofil", "span"));
    click(byText("Sand", "span"));
    const st = useEditorStore.getState();
    expect(st.layoutId).toBe("race-sand");
    expect(st.posterBgColor?.toUpperCase()).toBe("#F3ECDD");
    expect(st.hiddenLayerIds[RACE_LAYER_IDS.elevation]).toBeUndefined();
    // Samma ruttlager i alla bakgrunder (utsnittet följer med) — utan karta.
    const map = st.templateLayers().find((l) => l.type === "map");
    expect(map?.id).toBe(RACE_ROUTE_LAYER_ID);
    expect(map?.type === "map" && map.defaults.styleId).toBe("blank");
  });

  it("kilometertider kan bara slås på när GPX-filen har tider", async () => {
    const { container } = render(<RaceDetailsPanel />);
    expect(byText("Kilometertider", "span")).toBeNull();
    cleanup();
    const r = render(<RacePickerPanel />);
    const input = r.container.querySelector('input[type="file"]') as HTMLInputElement;
    await changeFile(input, gpxFile());
    await waitFor(() => expect(useRaceStore.getState().splits?.length).toBe(14));
    cleanup();
    render(<RaceDetailsPanel />);
    click(byText("Kilometertider", "span"));
    expect(useEditorStore.getState().hiddenLayerIds[RACE_LAYER_IDS.splits]).toBeUndefined();
    void container;
  });

  it("statistikvärden slås av och på individuellt", () => {
    render(<RaceDetailsPanel />);
    expect(useRaceStore.getState().show.bib).toBe(false);
    click(byText("Startnummer", "span"));
    expect(useRaceStore.getState().show.bib).toBe(true);
  });
});
