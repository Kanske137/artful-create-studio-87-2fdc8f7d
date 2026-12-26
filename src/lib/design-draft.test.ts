// Fortsätt där du slutade: bara kundens eget arbete sparas, fotona skrivs en
// gång, och tavlan kommer tillbaka hel, även om mallen har ändrats.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { useEditorStore } from "@/stores/editorStore";
import { useRaceStore } from "@/stores/raceStore";
import { applyBirdsSeed } from "@/lib/nature/seed-birds";
import { applyRaceSeed } from "@/lib/race/seed-template";
import { templateSchema, type Template } from "@/lib/template-schema";
import type { ProductConfig } from "@/lib/product-config";
import type { RaceRoute } from "@/lib/race/types";
import { deleteDraft, loadDraft, ownWork, pruneDrafts, restoreDraft, setDraftBackend, watchDraft, type DesignDraft, type DraftBackend, type DraftFile } from "./design-draft";

const base = (): Template =>
  templateSchema.parse({
    version: 1,
    publishedAt: null,
    productOptions: { poster: { enabled: true, allowedSizes: ["30x40", "50x70"], allowedFrames: ["Ingen", "Ek"] } },
    orientations: ["portrait", "landscape"],
    defaultLayout: { portrait: { aspect: "3:4", background: { color: "#FFFFFF" }, layers: [] }, landscape: { aspect: "4:3", background: { color: "#FFFFFF" }, layers: [] } },
    sizeOverrides: {},
    extraLayouts: [],
    contentVariants: [],
  });

function open(template: Template, handle = "fagelplansch") {
  const config = { id: "t", shopify_handle: handle, template_slug: handle, title: handle, product_type: "posters", layouts: {}, map_styles: [], text_config: { fonts: ["Inter"], maxChars: 80, defaultFont: "Inter" }, sizes: [], gelato_sku_map: {}, template } as unknown as ProductConfig;
  useRaceStore.getState().reset();
  useEditorStore.setState({ config: null, template: null, layoutId: null, layerValues: {}, layerTransforms: {}, hiddenLayerIds: {}, photoSources: {}, aiPhotoSources: {}, aiPhotoResults: {}, photoAiResults: {}, multiFacePortraits: {}, size: null, variant: null, orientation: "portrait" });
  act(() => useEditorStore.getState().setConfig(config));
}

let mem: Map<string, { draft: DesignDraft; files: DraftFile[] }>;
let writes: Array<{ key: string; files: number | null }>;
const memory: DraftBackend = {
  read: async (key) => structuredClone(mem.get(key)) ?? null,
  write: async (draft, files) => {
    writes.push({ key: draft.key, files: files?.length ?? null });
    mem.set(draft.key, { draft: structuredClone(draft), files: files ?? mem.get(draft.key)?.files ?? [] });
  },
  remove: async (key) => void mem.delete(key),
  list: async () => [...mem.values()].map((x) => ({ key: x.draft.key, savedAt: x.draft.savedAt })),
};

// Fördröjningen, och sedan läsningen av fotona (FileReader går på riktig tid).
const settle = async () => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2000);
  });
  for (let i = 0; i < 5; i++) await act(async () => void (await new Promise((r) => setImmediate(r))));
  await act(async () => void (await vi.advanceTimersByTimeAsync(50)));
};
const touch = () => window.dispatchEvent(new Event("pointerdown"));
const firstText = () => useEditorStore.getState().templateLayers().find((l) => l.type === "text")!;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  mem = new Map();
  writes = [];
  setDraftBackend(memory);
  if (!URL.createObjectURL) (URL as unknown as { createObjectURL: () => string }).createObjectURL = () => "blob:x";
  open(applyBirdsSeed(base()));
});
afterEach(() => {
  setDraftBackend(null);
  vi.useRealTimers();
});

describe("kundens eget arbete", () => {
  it("är tomt för mallens exempel, även efter byte av stil och storlek", () => {
    expect(ownWork()).toBe("");
    act(() => {
      const st = useEditorStore.getState();
      st.setLayoutId(st.template!.extraLayouts[0]!.id);
      st.setSize("50x70");
      st.setOrientation("landscape");
    });
    expect(ownWork()).toBe("");
  });

  it("räknar text, val i panelen och foton", () => {
    act(() => useEditorStore.getState().setLayerText(firstText().id, "Fåglarna hos Lisa"));
    expect(ownWork()).toContain("Fåglarna hos Lisa");
    open(applyBirdsSeed(base()));
    const birds = useEditorStore.getState().templateLayers().find((l) => l.type === "birds")!;
    act(() => useEditorStore.getState().setBirds([birds.id], [{ species: "domherre" }]));
    expect(ownWork()).toContain("domherre");
  });

  it("räknar inte ett förvalt lopp förrän kunden har valt", () => {
    open(applyRaceSeed(base()), "lopartavla");
    const route = { coords: [[18, 59], [18.1, 59.1]], distanceKm: 10 } as unknown as RaceRoute;
    useRaceStore.setState({ route, raceId: "midnattsloppet", source: "catalog", autoSelected: true });
    expect(ownWork()).toBe("");
    useRaceStore.setState({ autoSelected: false });
    expect(ownWork()).toContain("midnattsloppet");
  });
});

describe("sparningen", () => {
  it("börjar efter första trycket och väntar tills kunden har pausat", async () => {
    const saved = vi.fn();
    const w = watchDraft("fagelplansch", saved);
    // Djuplänk eller annat som händer av sig självt sparas inte.
    act(() => useEditorStore.getState().setLayerText(firstText().id, "Från en länk"));
    await settle();
    expect(writes).toHaveLength(0);
    touch();
    act(() => useEditorStore.getState().setSize("50x70"));
    await settle();
    expect(writes).toHaveLength(0);
    act(() => useEditorStore.getState().setLayerText(firstText().id, "Mormors fåglar"));
    act(() => useEditorStore.getState().setLayerText(firstText().id, "Mormors fåglar i Leksand"));
    await settle();
    expect(writes).toHaveLength(1);
    expect(saved).toHaveBeenCalledTimes(1);
    // Oförändrad tavla sparas inte om.
    act(() => useEditorStore.setState({ shopifyVariantId: "x" }));
    await settle();
    expect(writes).toHaveLength(1);
    w.stop();
  });

  it("skriver fotona bara när de har ändrats", async () => {
    const w = watchDraft("k");
    touch();
    const photo = new File([new Uint8Array([1, 2, 3])], "jag.jpg", { type: "image/jpeg" });
    act(() => useEditorStore.setState({ photoSources: { p: { file: photo, previewUrl: "blob:x", hash: "h", originalUrl: null } } }));
    await settle();
    act(() => useEditorStore.getState().setLayerText(firstText().id, "Ny rubrik"));
    await settle();
    expect(writes.map((x) => x.files)).toEqual([1, null]);
    expect(mem.get("k")!.files[0]).toMatchObject({ slot: "photo", layerId: "p", name: "jag.jpg", hash: "h" });
    w.stop();
  });

  it("sparar direkt när telefonen gömmer sidan", async () => {
    const w = watchDraft("k");
    touch();
    act(() => useEditorStore.getState().setLayerText(firstText().id, "Hastigt"));
    window.dispatchEvent(new Event("pagehide"));
    await act(async () => void (await vi.advanceTimersByTimeAsync(0)));
    expect(writes).toHaveLength(1);
    w.stop();
  });

  it("börjar om från tavlan när den har lagts i varukorgen", async () => {
    const w = watchDraft("k");
    touch();
    act(() => useEditorStore.getState().setLayerText(firstText().id, "Klar"));
    await settle();
    await deleteDraft("k");
    w.rebase();
    act(() => useEditorStore.setState({ shopifyVariantId: "y" }));
    await settle();
    expect(mem.size).toBe(0);
    act(() => useEditorStore.getState().setLayerText(firstText().id, "En till"));
    await settle();
    expect(mem.size).toBe(1);
    w.stop();
  });
});

describe("återställningen", () => {
  it("ger tillbaka stil, storlek, ram, text och val", async () => {
    const w = watchDraft("k");
    touch();
    act(() => {
      const st = useEditorStore.getState();
      st.setLayoutId(st.template!.extraLayouts[0]!.id);
      st.setSize("50x70");
      st.setVariant("Ek");
      st.setBirds(st.templateLayers().filter((l) => l.type === "birds").map((l) => l.id), [{ species: "blames", name: "Lisa" }]);
      st.setLayerText(firstText().id, "Lisas fåglar");
    });
    const want = useEditorStore.getState();
    const photo = new File([new Uint8Array([9])], "a.png", { type: "image/png" });
    act(() => useEditorStore.setState({ photoSources: { [firstText().id]: { file: photo, previewUrl: "blob:x", hash: "h", originalUrl: "https://x/y.png" } } }));
    await settle();
    w.stop();

    open(applyBirdsSeed(base()));
    const hit = (await loadDraft("k"))!;
    expect(hit.draft.state.template).toBeNull();
    act(() => restoreDraft(hit));
    const s = useEditorStore.getState();
    expect([s.layoutId, s.size, s.variant]).toEqual([want.layoutId, "50x70", "Ek"]);
    expect(ownWork()).toContain("Lisas fåglar");
    expect(ownWork()).toContain("blames");
    expect(Object.values(s.photoSources)[0]).toMatchObject({ hash: "h", originalUrl: "https://x/y.png" });
    expect(Object.values(s.photoSources)[0]!.file.name).toBe("a.png");
  });

  it("hoppar över lager, stilar och storlekar som inte längre finns", async () => {
    const w = watchDraft("k");
    touch();
    act(() => useEditorStore.getState().setLayerText(firstText().id, "Kvar"));
    await settle();
    w.stop();
    const stored = mem.get("k")!;
    stored.draft.state.layoutId = "borttagen";
    stored.draft.state.size = "13x18";
    stored.draft.state.layerValues = { ...stored.draft.state.layerValues, spoke: { kind: "text", text: "Spöke", overrideText: "Spöke", font: "Inter", fontSizePt: null, visible: true } };
    open(applyBirdsSeed(base()));
    const before = useEditorStore.getState();
    act(() => restoreDraft(stored));
    const s = useEditorStore.getState();
    expect(s.layoutId).toBe(before.layoutId);
    expect(s.size).toBe(before.size);
    expect(s.layerValues.spoke).toBeUndefined();
    expect(ownWork()).toContain("Kvar");
  });

  it("glömmer tavlor som är äldre än 30 dagar och behåller sex", async () => {
    const make = (key: string, ageDays: number) => mem.set(key, { draft: { key, v: 1, savedAt: Date.now() - ageDays * 86_400_000, productType: "posters", link: "", state: {}, race: null } as unknown as DesignDraft, files: [] });
    make("gammal", 31);
    expect(await loadDraft("gammal")).toBeNull();
    for (let i = 0; i < 8; i++) make(`n${i}`, i);
    make("mycket-gammal", 40);
    await pruneDrafts();
    expect([...mem.keys()].sort()).toEqual(["n0", "n1", "n2", "n3", "n4", "n5"]);
  });
});
