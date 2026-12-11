import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import i18n from "@/i18n";
import { AiPhotoSection } from "./AiPhotoSection";
import { useEditorStore } from "@/stores/editorStore";
import { aiPhotoLayerSchema, defaultLocks, type AiStylePreset, type TemplateLayer } from "@/lib/template-schema";
import { isAiPhotoOriginal } from "@/lib/ai-photo-original";
import { track } from "@/lib/analytics";

// Historik och förloppsrutan hämtar från servern; de testas inte här.
vi.mock("./PreviousResults", () => ({
  PreviousResults: () => null,
  PreviousUploads: () => null,
  invalidatePreviousResults: () => {},
}));
vi.mock("./AiProgress", () => ({ AiProgress: () => null }));
vi.mock("@/lib/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/analytics")>()),
  track: vi.fn(),
}));

const uploads: Array<{ blob: Blob; ext: string }> = [];
vi.mock("@/lib/upload-preview", () => ({
  uploadCartPreview: vi.fn(async () => "https://example.com/preview.jpg"),
  uploadPrintFileBlob: vi.fn(async (blob: Blob, id: string, ext: string) => {
    uploads.push({ blob, ext });
    return `https://example.supabase.co/storage/v1/object/public/print-files/${id}.${ext}`;
  }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const LAYER = "konst";
type AiPhotoLayer = Extract<TemplateLayer, { type: "aiPhoto" }>;

// Foto till konst: removeBackground med helbild, flera stilar.
const layer = aiPhotoLayerSchema.parse({
  id: LAYER,
  name: "Konst",
  type: "aiPhoto",
  xPct: 0,
  yPct: 0,
  wPct: 100,
  hPct: 100,
  zIndex: 1,
  locks: defaultLocks(),
  defaults: { shape: "rect", fit: "cover", subjectKind: "removeBackground", wholeImage: true },
}) as AiPhotoLayer;

const presets: AiStylePreset[] = [
  { id: "oil", label: "Olja", prompt: "oil", enabled: true },
  { id: "sketch", label: "Skiss", prompt: "sketch", enabled: true },
];

let root: Root | null = null;
let host: HTMLDivElement | null = null;
function render() {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(<AiPhotoSection layer={layer} aiStylePresets={presets} />));
}
const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const styleTiles = () => Array.from(document.body.querySelectorAll<HTMLButtonElement>("button[aria-pressed]"));
const originalTile = () => document.body.querySelector<HTMLButtonElement>("[data-testid='ai-photo-original']")!;
function buttonContaining(text: string): HTMLButtonElement | null {
  return (
    Array.from(document.body.querySelectorAll<HTMLButtonElement>("button")).find((b) =>
      b.textContent?.includes(text),
    ) ?? null
  );
}
const photo = (name: string, type: string) => new File([new Uint8Array([1, 2, 3])], name, { type });
function setSource(file: File) {
  act(() => {
    useEditorStore.setState({
      aiPhotoSources: { [LAYER]: { file, previewUrl: "blob:foto", hash: "hash-1", uploadedUrl: null } },
      aiPhotoResults: {},
      aiPhotoOriginalUrls: {},
    });
  });
}

describe("AiPhotoSection – Originalfoto i Foto till konst", () => {
  beforeEach(() => {
    uploads.length = 0;
    vi.mocked(track).mockClear();
    useEditorStore.setState({ aiPhotoSources: {}, aiPhotoResults: {}, aiPhotoOriginalUrls: {} });
  });
  afterEach(() => {
    if (root) act(() => root!.unmount());
    host?.remove();
    root = null;
    host = null;
  });

  it("visar Originalfoto som sista ruta, med första stilen förvald", () => {
    render();
    const tiles = styleTiles();
    expect(tiles).toHaveLength(3);
    expect(tiles[2]).toBe(originalTile());
    expect(tiles[2].textContent).toContain(i18n.t("aiStyle.original"));
    expect(tiles[2].getAttribute("aria-pressed")).toBe("false");
    expect(tiles[0].getAttribute("aria-pressed")).toBe("true");
    expect(buttonContaining(i18n.t("aiPhoto.create"))).not.toBeNull();
  });

  it("trycker fotot utan AI: full upplösning, ingen Skapa nu-knapp", async () => {
    const file = photo("foto.jpg", "image/jpeg");
    setSource(file);
    render();
    act(() => originalTile().click());
    await flush();

    expect(uploads).toHaveLength(1);
    expect(uploads[0].blob).toBe(file); // originalfilen, inte förhandsvisningens förminskning
    expect(uploads[0].ext).toBe("jpg");
    const st = useEditorStore.getState();
    expect(st.aiPhotoResults[LAYER]).toMatch(/print-files\/original-.+\.jpg$/);
    expect(st.aiPhotoOriginalUrls[LAYER]).toBe(st.aiPhotoResults[LAYER]);
    expect(isAiPhotoOriginal(LAYER, st.aiPhotoResults, st.aiPhotoOriginalUrls)).toBe(true);
    expect(originalTile().getAttribute("aria-pressed")).toBe("true");
    expect(buttonContaining(i18n.t("aiPhoto.create"))).toBeNull();
    expect(document.body.textContent).toContain(i18n.t("aiPhoto.originalHint"));
    expect(track).toHaveBeenCalledWith("ai_style_original", { layerId: LAYER });
  });

  it("byter mellan AI-stil och originalfoto utan ny uppladdning", async () => {
    setSource(photo("foto.jpg", "image/jpeg"));
    render();
    act(() => originalTile().click());
    await flush();
    const url = useEditorStore.getState().aiPhotoResults[LAYER];

    act(() => buttonContaining("Olja")!.click());
    expect(buttonContaining("Olja")!.getAttribute("aria-pressed")).toBe("true");
    expect(buttonContaining(i18n.t("aiPhoto.create"))).not.toBeNull();

    act(() => originalTile().click());
    await flush();
    expect(uploads).toHaveLength(1);
    expect(useEditorStore.getState().aiPhotoResults[LAYER]).toBe(url);
  });

  it("ett nytt foto medan Originalfoto är valt används direkt", async () => {
    setSource(photo("foto.jpg", "image/jpeg"));
    render();
    act(() => originalTile().click());
    await flush();

    const next = photo("nytt.png", "image/png");
    act(() => useEditorStore.getState().setAiPhotoSource(LAYER, next, "blob:nytt"));
    await flush();

    expect(uploads).toHaveLength(2);
    expect(uploads[1].blob).toBe(next);
    expect(uploads[1].ext).toBe("png");
    const st = useEditorStore.getState();
    expect(st.aiPhotoResults[LAYER]).toMatch(/\.png$/);
    expect(isAiPhotoOriginal(LAYER, st.aiPhotoResults, st.aiPhotoOriginalUrls)).toBe(true);
  });

  it("en återöppnad design med originalfoto har Originalfoto valt", async () => {
    setSource(photo("foto.jpg", "image/jpeg"));
    const url = "https://example.supabase.co/storage/v1/object/public/print-files/original-1.jpg";
    act(() => useEditorStore.setState({ aiPhotoResults: { [LAYER]: url }, aiPhotoOriginalUrls: { [LAYER]: url } }));
    render();
    await flush();
    expect(originalTile().getAttribute("aria-pressed")).toBe("true");
    expect(buttonContaining(i18n.t("aiPhoto.create"))).toBeNull();
    expect(uploads).toHaveLength(0);
  });
});
