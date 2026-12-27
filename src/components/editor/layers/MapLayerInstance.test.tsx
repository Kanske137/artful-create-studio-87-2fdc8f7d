import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MapLayerInstance } from "./MapLayerInstance";

vi.mock("@/lib/load-mapbox", () => ({ loadMapbox: () => new Promise(() => undefined) }));

describe("kartans yta", () => {
  // Kartbibliotekets css har .mapboxgl-map { position: relative } och laddas efter
  // vår egen. Med läget i en klass blev kartan noll pixlar hög och syntes inte.
  it("har läget i style, så att kartbibliotekets css inte kan ta bort höjden", () => {
    const html = renderToStaticMarkup(
      <MapLayerInstance layerId="karta" shape="circle" styleId="light-v11" center={[18.06, 59.33]} zoom={12} showLabels={false} interactive />,
    );
    const box = html.match(/<div data-testid="map-container"[^>]*>/)?.[0] ?? "";
    expect(box).toMatch(/position:\s*absolute/);
    expect(box).toMatch(/inset:\s*0/);
  });
});
