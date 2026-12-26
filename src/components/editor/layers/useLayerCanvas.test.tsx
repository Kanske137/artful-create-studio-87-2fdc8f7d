// Ritade lager på en långsam telefon: motivet visas efter en kort stund även om
// typsnittet inte har kommit, och en inaktuell ritning hamnar aldrig över den nya.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useLayerCanvas } from "./useLayerCanvas";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
const drawn: string[] = [];
const fonts = new Map<string, () => void>();

function View({ style }: { style: string }) {
  const ref = useLayerCanvas(
    () => void drawn.push(style),
    [style],
    () => new Promise<void>((done) => fonts.set(style, done)),
  );
  return <canvas ref={ref} />;
}

beforeEach(() => {
  vi.useFakeTimers();
  drawn.length = 0;
  fonts.clear();
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ clearRect() {} } as never);
  vi.spyOn(HTMLCanvasElement.prototype, "getBoundingClientRect").mockReturnValue({ width: 100, height: 100 } as DOMRect);
  host = document.createElement("div");
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const arrive = (style: string) =>
  act(async () => {
    fonts.get(style)!();
    await Promise.resolve();
  });

describe("useLayerCanvas", () => {
  it("ritar när typsnittet har kommit", async () => {
    act(() => root.render(<View style="a" />));
    expect(drawn).toEqual([]);
    await arrive("a");
    expect(drawn).toEqual(["a"]);
    act(() => void vi.advanceTimersByTime(1000));
    expect(drawn).toEqual(["a"]);
  });

  it("visar motivet med reservtypsnitt om det dröjer, och ritar om sedan", async () => {
    act(() => root.render(<View style="a" />));
    act(() => void vi.advanceTimersByTime(400));
    expect(drawn).toEqual(["a"]);
    await arrive("a");
    expect(drawn).toEqual(["a", "a"]);
  });

  it("kastar en ritning som blivit inaktuell när kunden bytt stil", async () => {
    act(() => root.render(<View style="a" />));
    act(() => root.render(<View style="b" />));
    await arrive("b");
    // Typsnittet till den gamla stilen kommer för sent.
    await arrive("a");
    act(() => void vi.advanceTimersByTime(1000));
    expect(drawn).toEqual(["b"]);
  });
});
