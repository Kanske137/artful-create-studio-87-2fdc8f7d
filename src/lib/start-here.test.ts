import { describe, expect, it } from "vitest";
import type { LayerValue } from "@/stores/editorStore";
import type { TemplateLayer } from "@/lib/template-schema";
import { startKindFor, titleAtTop } from "./start-here";

const locks = { position: false, style: false, shape: false, visibility: false, size: false, move: false };
const map = { id: "m", type: "map", locks, defaults: { center: [18.06, 59.33], zoom: 12, placeName: "Stockholm, Sverige" } } as unknown as TemplateLayer;
const star = { id: "s", type: "starmap", locks, defaults: { center: [18.06, 59.33], dateISO: "2026-06-14", timeHHMM: "22:00" } } as unknown as TemplateLayer;
const photo = { id: "p", type: "photo", locks, defaults: {} } as unknown as TemplateLayer;
const none = { enabled: false, chosen: false };
const mapValue = (center: [number, number], placeName = "Stockholm, Sverige") => ({ m: { kind: "map", center, zoom: 12, placeName } as LayerValue });
const starValue = (dateISO: string) => ({ s: { kind: "starmap", center: [18.06, 59.33], dateISO, timeHHMM: "22:00" } as LayerValue });

describe("startknappen", () => {
  it("visas på en karta tills kunden har valt plats", () => {
    expect(startKindFor([map], mapValue([18.06, 59.33]), none)).toBe("map");
    expect(startKindFor([map], mapValue([11.97, 57.7]), none)).toBeNull();
    expect(startKindFor([map], mapValue([18.06, 59.33], "Hemma"), none)).toBeNull();
  });

  it("visas på en stjärnhimmel tills kunden har valt datum eller plats", () => {
    expect(startKindFor([star, map], starValue("2026-06-14"), none)).toBe("starmap");
    expect(startKindFor([star], starValue("2019-09-07"), none)).toBeNull();
  });

  it("visas på lopptavlan tills kunden har valt lopp", () => {
    const route = { ...map, defaults: { ...(map as { defaults: object }).defaults, routeStyle: {} } } as unknown as TemplateLayer;
    expect(startKindFor([route], {}, { enabled: true, chosen: false })).toBe("race");
    expect(startKindFor([route], {}, { enabled: true, chosen: true })).toBeNull();
  });

  it("lämnar plats åt fotoknappen och syns inte på mallar utan karta", () => {
    expect(startKindFor([map, photo], mapValue([18.06, 59.33]), none)).toBeNull();
    expect(startKindFor([], {}, none)).toBeNull();
    const locked = { ...map, locks: { ...locks, position: true } } as unknown as TemplateLayer;
    expect(startKindFor([locked], mapValue([18.06, 59.33]), none)).toBeNull();
  });

  it("ställer sig under rubriken när den står överst", () => {
    const text = (yPct: number) => ({ id: "t", type: "text", yPct, locks, defaults: { text: "Anna & Erik" } }) as unknown as TemplateLayer;
    expect(titleAtTop([map, text(6)])).toBe(true);
    expect(titleAtTop([map, text(76)])).toBe(false);
    expect(titleAtTop([map])).toBe(false);
  });
});
