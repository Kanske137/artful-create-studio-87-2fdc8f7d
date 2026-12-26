// Blommorna får aldrig klippas av vid lagrets kant: breda blad, höga huvuden och
// yviga grenar flyttas eller krymps tills de ryms, för alla landskap och
// månader, alla stilar och alla antal personer.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { templateSchema, type Template, type TemplateLayer } from "@/lib/template-schema";
import { applyFlowersSeed } from "./seed-flowers";
import { applyLandskapSeed } from "./seed-landskap";
import { LANDSKAP } from "./landskap";
import { drawFlowersLayer } from "./render-flowers";
import { drawWithin, fitWithin, reachOf } from "./reach";

type FlowersLayer = Extract<TemplateLayer, { type: "flowers" }>;

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

const base = (): Template =>
  templateSchema.parse({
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
  });

function flowerLayers(t: Template): Array<{ style: string; layer: FlowersLayer }> {
  return [{ name: t.defaultLayoutName ?? "", defaultLayout: t.defaultLayout }, ...t.extraLayouts].map((x) => ({
    style: x.name,
    layer: x.defaultLayout.portrait.layers.find((l): l is FlowersLayer => l.type === "flowers")!,
  }));
}

describe("mätningen", () => {
  it("följer flyttning, vridning och skala och räknar med linjens bredd", () => {
    expect(
      reachOf((c) => {
        c.translate(10, 20);
        c.scale(2, 2);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(5, 5);
        c.lineWidth = 1;
        c.stroke();
      }),
    ).toEqual([9, 19, 21, 31]);
  });

  it("räknar inte det som klipps bort, och ger null när inget ritas", () => {
    expect(
      reachOf((c) => {
        c.save();
        c.beginPath();
        c.rect(0, 0, 10, 10);
        c.clip();
        c.fillRect(-50, -50, 200, 200);
        c.restore();
      }),
    ).toEqual([0, 0, 10, 10]);
    expect(reachOf(() => undefined)).toBeNull();
  });

  it("flyttar först, krymper bara när det behövs och låter foten stå kvar", () => {
    const area = { x: 0, y: 0, w: 100, h: 100 };
    expect(fitWithin([10, 10, 90, 90], area)).toBeNull();
    expect(fitWithin([-20, 10, 60, 90], area)).toEqual({ scale: 1, dx: 20, dy: 0 });
    const f = fitWithin([-50, 20, 150, 90], area)!;
    expect(f.scale).toBe(0.5);
    expect(90 * f.scale + f.dy).toBeCloseTo(90);
    expect(-50 * f.scale + f.dx).toBeCloseTo(0);
  });

  it("ritar med samma flyttning på den riktiga duken", () => {
    const area = { x: 0, y: 0, w: 100, h: 100 };
    const draw = (c: CanvasRenderingContext2D) => c.fillRect(-30, 0, 60, 60);
    expect(reachOf((c) => drawWithin(c, area, draw))).toEqual([0, 0, 60, 60]);
  });
});

describe("blommorna ryms alltid i lagret", () => {
  const W = 1200;
  const H = 1600;
  const check = (style: string, layer: FlowersLayer, people: FlowersLayer["defaults"]["people"], bad: string[]) => {
    const r = { x: (layer.xPct / 100) * W, y: (layer.yPct / 100) * H, w: (layer.wPct / 100) * W, h: (layer.hPct / 100) * H };
    const b = reachOf((c) => drawFlowersLayer(c, r, { ...layer.defaults, people }, { lang: "sv", shortPx: W }))!;
    const out = [r.x - b[0], r.y - b[1], b[2] - r.x - r.w, b[3] - r.y - r.h].map((v) => Math.round(v));
    // Tuschlinjens halva bredd och vågen i handen får nå ett par pixlar utanför.
    if (Math.max(...out) > 3) bad.push(`${style}: ${people.map((p) => p.region ?? p.month).join("+")} → ${out.join(", ")}`);
  };

  it("landskapsblommor: alla landskap, ensamma, i par och på rad", () => {
    const bad: string[] = [];
    for (const { style, layer } of flowerLayers(applyLandskapSeed(base()))) {
      LANDSKAP.forEach((l, i) => {
        for (let n = 1; n <= layer.defaults.maxPeople; n++) {
          check(style, layer, Array.from({ length: n }, () => ({ name: "Karin", month: 1, region: l.id })), bad);
        }
        if (layer.defaults.maxPeople > 1) {
          const next = LANDSKAP[(i + 7) % LANDSKAP.length]!;
          check(style, layer, [{ name: "Karin", month: 1, region: l.id }, { name: "Anna", month: 1, region: next.id }], bad);
        }
      });
    }
    expect(bad).toEqual([]);
  }, 60000);

  it("födelseblommor: alla månader och alla antal", () => {
    const bad: string[] = [];
    for (const { style, layer } of flowerLayers(applyFlowersSeed(base()))) {
      for (let m = 1; m <= 12; m++) {
        for (let n = 1; n <= layer.defaults.maxPeople; n++) {
          check(style, layer, Array.from({ length: n }, (_, i) => ({ name: "Karin", month: i % 2 ? (m % 12) + 1 : m })), bad);
        }
      }
    }
    expect(bad).toEqual([]);
  }, 60000);
});
