import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import i18n from "@/i18n";
import { AiStyleSection } from "./AiStyleSection";
import { useEditorStore } from "@/stores/editorStore";
import { usePendingAiStyleStore } from "@/stores/pendingAiStyleStore";
import type { AiStylePreset } from "@/lib/template-schema";

// Historik och feedback hämtar från servern; de testas inte här.
vi.mock("./PreviousResults", () => ({
  PreviousResults: () => null,
  PreviousUploads: () => null,
  invalidatePreviousResults: () => {},
}));
vi.mock("./GenerationFeedback", () => ({ GenerationFeedback: () => null }));

const LAYER = "photo-1";
const HASH = "hash-1";
const AI_URL = "https://example.com/ai-olja.png";

const presets: AiStylePreset[] = [
  { id: "oil", label: "Olja", prompt: "oil", enabled: true },
  { id: "sketch", label: "Skiss", prompt: "sketch", enabled: true },
];

let root: Root | null = null;
let host: HTMLDivElement | null = null;
function render(ui: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(ui));
}
function buttonContaining(text: string): HTMLButtonElement | null {
  return (
    Array.from(document.body.querySelectorAll<HTMLButtonElement>("button")).find((b) =>
      b.textContent?.includes(text),
    ) ?? null
  );
}

function uploadPhoto() {
  const file = new File([new Uint8Array([1, 2, 3])], "foto.jpg", { type: "image/jpeg" });
  useEditorStore.setState({
    photoSources: { [LAYER]: { file, previewUrl: "blob:foto", hash: HASH, originalUrl: null } },
    photoAiResults: {},
  });
}

describe("AiStyleSection – Originalfoto", () => {
  beforeEach(() => {
    usePendingAiStyleStore.setState({ byLayer: {} });
    uploadPhoto();
  });
  afterEach(() => {
    if (root) act(() => root!.unmount());
    host?.remove();
    root = null;
    host = null;
  });

  it("visar Originalfoto som förvalt val efter uppladdning", () => {
    render(<AiStyleSection presets={presets} layerId={LAYER} />);
    const original = buttonContaining(i18n.t("aiStyle.original"));
    expect(original).not.toBeNull();
    expect(original!.getAttribute("aria-pressed")).toBe("true");
    expect(document.body.textContent).toContain(i18n.t("ai.originalActive"));
    // Kundens eget foto visas i rutan.
    expect(original!.querySelector("img")?.getAttribute("src")).toBe("blob:foto");
  });

  it("går tillbaka till originalfotot från en AI-stil", () => {
    act(() => {
      useEditorStore.getState().addAiResultToCache(HASH, "oil", "Olja", AI_URL);
      useEditorStore.setState({ photoAiResults: { [LAYER]: AI_URL } });
    });
    render(<AiStyleSection presets={presets} layerId={LAYER} />);
    const original = buttonContaining(i18n.t("aiStyle.original"))!;
    const oil = buttonContaining("Olja")!;
    expect(original.getAttribute("aria-pressed")).toBe("false");
    expect(oil.getAttribute("aria-pressed")).toBe("true");
    expect(document.body.textContent).not.toContain(i18n.t("ai.originalActive"));

    act(() => original.click());

    expect(useEditorStore.getState().photoAiResults[LAYER]).toBeUndefined();
    expect(buttonContaining(i18n.t("aiStyle.original"))!.getAttribute("aria-pressed")).toBe("true");
    expect(document.body.textContent).toContain(i18n.t("ai.originalActive"));
  });

  it("visar inget Originalfoto-val när mallen bara har en stil (AI är produkten)", () => {
    act(() => {
      useEditorStore.setState({ photoAiResults: { [LAYER]: AI_URL } });
    });
    render(<AiStyleSection presets={[presets[0]!]} layerId={LAYER} />);
    expect(buttonContaining(i18n.t("aiStyle.original"))).toBeNull();
  });
});
