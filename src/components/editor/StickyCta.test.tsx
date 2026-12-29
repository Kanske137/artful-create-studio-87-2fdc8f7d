// Väntan på tryckfilen ska synas i text, inte bara som en snurra
// (granskningen 2 dec, punkt 12).
import { describe, expect, it } from "vitest";
import { act } from "react";
import { createRoot } from "react-dom/client";
import "@/i18n";
import { StickyCta } from "@/components/editor/StickyCta";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mount(ui: React.ReactElement) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => root.render(ui));
  return {
    host,
    unmount: () => {
      act(() => root.unmount());
      host.remove();
    },
  };
}

describe("StickyCta under förberedelse av tryckfilen", () => {
  it("visar texten medan knappen laddar", () => {
    const { host, unmount } = mount(
      <StickyCta price="189 kr" loading loadingText="Förbereder din tavla för tryck…" onOrder={() => {}} />,
    );
    const el = host.querySelector('[data-testid="cta-loading-text"]');
    expect(el?.textContent).toBe("Förbereder din tavla för tryck…");
    expect(el?.getAttribute("role")).toBe("status");
    unmount();
  });

  it("visar ingen text när knappen inte laddar", () => {
    const { host, unmount } = mount(
      <StickyCta price="189 kr" loadingText="Förbereder din tavla för tryck…" onOrder={() => {}} />,
    );
    expect(host.querySelector('[data-testid="cta-loading-text"]')).toBeNull();
    unmount();
  });
});
