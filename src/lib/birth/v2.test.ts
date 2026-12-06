// Födelsetavlan version 2: liggande barn i 1:1, Hand i hand, posen Sträcker,
// tre och fyra barn, och natthimlens stjärnor.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  birthBabyEllipses,
  birthLayoutForFront,
  composeBirthLayers,
  drawBirthFront,
  isHandInHand,
  layoutBirth,
  lookToFigure,
} from "./layout";
import { birthSky, crescentPoints } from "./sky";
import { birthNamesText, birthDetailsText } from "./text";
import { DEFAULT_LOOK, type BirthLook, type BirthRenderInput } from "./types";
import { birthGazeFor, birthRenderInput, isBirthHandInHand, useBirthStore } from "@/stores/birthStore";

// ---------------------------------------------------------------- mätande canvas (som i birth.test.ts)

type M = [number, number, number, number, number, number];
const mul = (m: M, n: M): M => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];

class FakePath2D {
  constructor(public d: string) {}
}

function anchors(d: string): [number, number][] {
  const out: [number, number][] = [];
  const re = /([MLCQ])([^MLCQZa]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) {
    const nums = (m[2]!.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    if (nums.length >= 2) out.push([nums[nums.length - 2]!, nums[nums.length - 1]!]);
  }
  return out;
}

function measuringCtx() {
  let m: M = [1, 0, 0, 1, 0, 0];
  const stack: M[] = [];
  const box = { minY: Infinity, maxY: -Infinity, minX: Infinity, maxX: -Infinity };
  const hit = (p: FakePath2D) => {
    for (const [x, y] of anchors(p.d)) {
      const X = m[0] * x + m[2] * y + m[4];
      const Y = m[1] * x + m[3] * y + m[5];
      box.minY = Math.min(box.minY, Y);
      box.maxY = Math.max(box.maxY, Y);
      box.minX = Math.min(box.minX, X);
      box.maxX = Math.max(box.maxX, X);
    }
  };
  const ctx = {
    save: () => stack.push(m),
    restore: () => {
      m = stack.pop() ?? [1, 0, 0, 1, 0, 0];
    },
    translate: (x: number, y: number) => {
      m = mul(m, [1, 0, 0, 1, x, y]);
    },
    scale: (x: number, y: number) => {
      m = mul(m, [x, 0, 0, y, 0, 0]);
    },
    rotate: (a: number) => {
      m = mul(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]);
    },
    transform: (a: number, b: number, c: number, d: number, e: number, f: number) => {
      m = mul(m, [a, b, c, d, e, f]);
    },
    fill: hit,
    stroke: hit,
    createPattern: () => null,
  } as unknown as CanvasRenderingContext2D;
  return { ctx, box };
}

const realPath2D = (globalThis as { Path2D?: unknown }).Path2D;
beforeAll(() => {
  (globalThis as { Path2D?: unknown }).Path2D = FakePath2D;
});
afterAll(() => {
  (globalThis as { Path2D?: unknown }).Path2D = realPath2D;
});

const PX_PER_CM = 48;
const MM = PX_PER_CM / 10;
const look = (patch: Partial<BirthLook> = {}): BirthLook => ({ ...DEFAULT_LOOK, hair: "ingen", ...patch });
// Liggande 50×70: framsidan 70 bred och 50 hög, figurrutan över hela bredden.
const LBOX = { xPct: 3, yPct: 3.5, wPct: 94, hPct: 72 };

function drawn(layout: ReturnType<typeof layoutBirth>, w: number, h: number) {
  const { ctx, box } = measuringCtx();
  drawBirthFront(ctx, layout, w, h, { x: 0, y: 0, w: w * PX_PER_CM, h: h * PX_PER_CM });
  return box;
}

describe("liggande barn i skala 1:1", () => {
  it("inlindad: hälen står på hällinjen (huvan sticker ut förbi hjässan, som stående)", () => {
    const layout = layoutBirth({ children: [{ look: look({ pose: "inlindad" }), lengthCm: 49 }] }, LBOX, 70, 50, "mjuk", "#FFF", { lying: true });
    const box = drawn(layout, 70, 50);
    expect(Math.abs(box.maxX - layout.heelCm * PX_PER_CM)).toBeLessThanOrEqual(2 * MM);
  });

  it.each(["sover", "gosar"] as const)("%s: 51 cm blir 51 cm i bredd i tryckfilen (±2 mm)", (pose) => {
    const layout = layoutBirth({ children: [{ look: look({ pose }), lengthCm: 51 }] }, LBOX, 70, 50, "mjuk", "#FFF", { lying: true });
    expect(layout.lying).toBe(true);
    const box = drawn(layout, 70, 50);
    expect(Math.abs(box.maxX - box.minX - 510 * MM)).toBeLessThanOrEqual(2 * MM);
    // hälarna i linje till höger, på den uträknade hällinjen
    expect(Math.abs(box.maxX - layout.heelCm * PX_PER_CM)).toBeLessThanOrEqual(2 * MM);
    // och inom tavlan
    expect(box.minX).toBeGreaterThan(0);
    expect(box.maxX).toBeLessThan(70 * PX_PER_CM);
  });

  it("längden centreras i rutans bredd och barnet i rutans höjd", () => {
    const layout = layoutBirth({ children: [{ look: look(), lengthCm: 50 }] }, LBOX, 70, 50, "mjuk", "#FFF", { lying: true });
    const box = drawn(layout, 70, 50);
    const boxL = (LBOX.xPct / 100) * 70;
    const boxR = ((LBOX.xPct + LBOX.wPct) / 100) * 70;
    const left = box.minX / PX_PER_CM - boxL;
    const right = boxR - box.maxX / PX_PER_CM;
    expect(Math.abs(left - right)).toBeLessThan(1.5);
    const boxT = (LBOX.yPct / 100) * 50;
    const boxB = ((LBOX.yPct + LBOX.hPct) / 100) * 50;
    const midY = (box.minY + box.maxY) / 2 / PX_PER_CM;
    expect(Math.abs(midY - (boxT + boxB) / 2)).toBeLessThan(1);
  });

  it("för långt barn spärras och största längden räknas på rutans bredd", () => {
    const short = layoutBirth({ children: [{ look: look(), lengthCm: 51 }] }, LBOX, 50, 40, "mjuk", "#FFF", { lying: true });
    expect(short.tooLong).toEqual([0]);
    expect(short.maxLengthCm).toBe(47);
    const ok = layoutBirth({ children: [{ look: look(), lengthCm: 51 }] }, LBOX, 70, 50, "mjuk", "#FFF", { lying: true });
    expect(ok.tooLong).toEqual([]);
    expect(ok.maxLengthCm).toBe(65.5);
  });

  it("två barn ligger ovanför varandra; tre eller fyra står bredvid varandra", () => {
    const two = layoutBirth(
      { children: [{ look: look({ pose: "gosar" }), lengthCm: 50 }, { look: look({ pose: "gosar" }), lengthCm: 48 }] },
      LBOX, 100, 70, "mjuk", "#FFF", { lying: true },
    );
    expect(two.lying).toBe(true);
    expect(two.tooWide).toBe(false);
    const three = layoutBirth(
      { children: [1, 2, 3].map(() => ({ look: look({ pose: "gosar" }), lengthCm: 50 })) },
      LBOX, 100, 70, "mjuk", "#FFF", { lying: true },
    );
    expect(three.lying).toBe(false);
  });

  it("liggande och centrerad grupp: rutan krymper runt barnen och texten följer med", () => {
    const layers = [
      { id: "f", type: "baby", xPct: 3, yPct: 3.5, wPct: 94, hPct: 75, zIndex: 5, defaults: { style: "mjuk", lying: true } },
      { id: "n", type: "text", xPct: 13, yPct: 79, wPct: 74, hPct: 7, zIndex: 10, defaults: { birthField: "names" } },
      { id: "d", type: "text", xPct: 13, yPct: 86.5, wPct: 74, hPct: 6.7, zIndex: 11, defaults: { birthField: "details" } },
    ];
    const input: BirthRenderInput = { children: [{ look: look(), lengthCm: 50 }] };
    const out = composeBirthLayers(layers, input, 70, 50, "#FFF");
    const fig = out.find((l) => l.id === "f")!;
    const names = out.find((l) => l.id === "n")!;
    expect(fig.hPct).toBeLessThan(75);
    // namnet ligger kvar direkt under figurrutan
    expect(names.yPct - (fig.yPct + fig.hPct)).toBeCloseTo(79 - 78.5, 6);
    // barnet ryms i den nya rutan med luft upptill och nertill
    const layout = birthLayoutForFront(out, input, 70, 50, "#FFF")!;
    const [e] = birthBabyEllipses(layout, 50);
    expect(e!.cy - e!.ry).toBeGreaterThanOrEqual((fig.yPct / 100) * 50 - 1e-6);
    expect(e!.cy + e!.ry).toBeLessThanOrEqual(((fig.yPct + fig.hPct) / 100) * 50 + 1e-6);
  });
});

describe("Hand i hand och Sträcker", () => {
  const pair = (L1: number, L2: number): BirthRenderInput => ({
    children: [
      { look: look({ pose: "handihand", gaze: "right" }), lengthCm: L1 },
      { look: look({ pose: "handihand", gaze: "left" }), lengthCm: L2 },
    ],
  });

  it("två barn i posen håller varandra i handen: handflatorna ligger över varandra", () => {
    const input = pair(50, 52);
    expect(isHandInHand(input)).toBe(true);
    const l = layoutBirth(input, { xPct: 3, yPct: 2.5, wPct: 94, hPct: 82 }, 70, 100, "mjuk", "#FFF");
    expect(l.tooWide).toBe(false);
    const [a, b] = l.placements;
    const handA = a!.cxCm + (a!.fig.reach![0] / 1000) * a!.lengthCm;
    const handB = b!.cxCm + (b!.fig.reach![0] / 1000) * b!.lengthCm;
    // vänstra barnets hand sträcks åt höger, högra barnets åt vänster
    expect(a!.fig.reach![0]).toBeGreaterThan(0);
    expect(b!.fig.reach![0]).toBeLessThan(0);
    // handflatornas mittpunkter knappt en centimeter isär
    expect(handB - handA).toBeGreaterThan(0.3);
    expect(handB - handA).toBeLessThan(1.5);
    // och i samma höjd: det kortare barnet flyttas upp så att händerna möts
    const yA = a!.crownCm + (a!.fig.reach![1] / 1000) * a!.lengthCm;
    const yB = b!.crownCm + (b!.fig.reach![1] / 1000) * b!.lengthCm;
    expect(yA).toBeCloseTo(yB, 6);
    // det längre barnet står kvar på hällinjen, det kortare ovanför den
    expect(b!.crownCm + b!.lengthCm).toBeCloseTo(l.heelCm, 6);
    expect(a!.crownCm + a!.lengthCm).toBeLessThan(l.heelCm);
    expect(a!.crownCm).toBeGreaterThan(b!.crownCm);
  });

  it("Hand i hand ryms på 50×70 men tar mer plats än två inlindade", () => {
    const l = layoutBirth(pair(50, 50), { xPct: 3, yPct: 2.5, wPct: 94, hPct: 82 }, 50, 70, "mjuk", "#FFF");
    const swaddled = layoutBirth(
      { children: [{ look: look({ pose: "inlindad", gaze: "right" }), lengthCm: 50 }, { look: look({ pose: "inlindad", gaze: "left" }), lengthCm: 50 }] },
      { xPct: 3, yPct: 2.5, wPct: 94, hPct: 82 }, 50, 70, "mjuk", "#FFF",
    );
    expect(swaddled.tooWide).toBe(false);
    const span = (x: typeof l) => {
      const e = birthBabyEllipses(x, 70);
      return Math.max(...e.map((v) => v.cx + v.rx)) - Math.min(...e.map((v) => v.cx - v.rx));
    };
    expect(span(l)).toBeGreaterThan(span(swaddled));
  });

  it("Sträcker: armen åt höger, och åt vänster när barnet tittar åt vänster; längden är exakt", () => {
    const right = lookToFigure(look({ pose: "stracker", gaze: "right" }));
    const left = lookToFigure(look({ pose: "stracker", gaze: "left" }));
    expect(right.pose).toBe("stracker");
    expect(right.facing).toBe("right");
    expect(left.facing).toBe("left");
    const layout = layoutBirth({ children: [{ look: look({ pose: "stracker", gaze: "left" }), lengthCm: 51 }] }, { xPct: 2, yPct: 2, wPct: 96, hPct: 82 }, 50, 70, "mjuk", "#FFF");
    const box = drawn(layout, 50, 70);
    expect(Math.abs(box.maxY - box.minY - 510 * MM)).toBeLessThanOrEqual(2 * MM);
    expect(layout.placements[0]!.fig.reach![0]).toBeLessThan(0);
  });
});

describe("tre och fyra barn", () => {
  it("fyra gosande barn ryms bredvid varandra på liggande 70×100, fyra sovande gör det inte", () => {
    const four = (pose: BirthLook["pose"]) =>
      layoutBirth({ children: [0, 1, 2, 3].map(() => ({ look: look({ pose }), lengthCm: 50 })) }, LBOX, 100, 70, "mjuk", "#FFF", { lying: true });
    expect(four("gosar").lying).toBe(false);
    expect(four("gosar").tooWide).toBe(false);
    expect(four("sover").tooWide).toBe(true);
  });

  it("namn och uppgifter för tre syskon", () => {
    const kids = [
      { name: "Alva", dateISO: "2021-05-02", time: "", weightG: 3400, lengthCm: 50 },
      { name: "Elis", dateISO: "2023-09-14", time: "", weightG: 3600, lengthCm: 52 },
      { name: "Maja", dateISO: "2026-03-12", time: "04:12", weightG: 3480, lengthCm: 51 },
    ];
    expect(birthNamesText(kids)).toBe("Alva, Elis & Maja");
    expect(birthDetailsText(kids, "", "sv").replace(/\u00a0/g, " ")).toBe(
      "Alva · 2 maj 2021 · 3 400 g · 50 cm\nElis · 14 september 2023 · 3 600 g · 52 cm\nMaja · 12 mars 2026 · kl. 04.12 · 3 480 g · 51 cm",
    );
  });
});

describe("barnens tillstånd", () => {
  beforeEach(() => useBirthStore.getState().reset());

  it("fler barn får egna färger, samma datum och tittar mot varandra", () => {
    const s = useBirthStore.getState();
    s.updateChild(0, { name: "Alva", dateISO: "2026-03-12", lengthCm: 50 });
    s.setCount(3);
    let kids = useBirthStore.getState().children;
    expect(kids).toHaveLength(3);
    expect(kids.map((c) => c.gaze)).toEqual(["right", "center", "left"]);
    // Syskonen får det första barnets pose (Sover som standard).
    expect(kids.map((c) => c.pose)).toEqual(["sover", "sover", "sover"]);
    expect(new Set(kids.map((c) => c.cloth)).size).toBe(3);
    expect(kids[2]!.dateISO).toBe("2026-03-12");
    expect(kids[0]!.name).toBe("Alva");
    // Högst tre barn (7 dec 2026): fyra begränsas till tre.
    useBirthStore.getState().setCount(4);
    kids = useBirthStore.getState().children;
    expect(kids).toHaveLength(3);
    useBirthStore.getState().setCount(2);
    kids = useBirthStore.getState().children;
    expect(kids).toHaveLength(2);
    expect(kids[0]!.name).toBe("Alva");
    expect(birthGazeFor(0, 1)).toBe("center");
  });

  it("fler barn följer det första barnets pose och ändrar inte poser som kunden redan valt", () => {
    const s = useBirthStore.getState();
    s.updateChild(0, { pose: "gosar" });
    s.setCount(2);
    expect(useBirthStore.getState().children.map((c) => c.pose)).toEqual(["gosar", "gosar"]);
    useBirthStore.getState().updateChild(1, { pose: "stracker" });
    useBirthStore.getState().setCount(3);
    expect(useBirthStore.getState().children.map((c) => c.pose)).toEqual(["gosar", "stracker", "gosar"]);
    useBirthStore.getState().reset();
    useBirthStore.getState().setCount(2);
    expect(useBirthStore.getState().children.map((c) => c.pose)).toEqual(["sover", "sover"]);
  });

  it("Hand i hand slås på för två barn och ger tillbaka poserna när det stängs av", () => {
    const s = useBirthStore.getState();
    s.setCount(2);
    s.updateChild(0, { pose: "gosar" });
    s.updateChild(1, { pose: "inlindad" });
    useBirthStore.getState().setHandInHand(true);
    let kids = useBirthStore.getState().children;
    expect(isBirthHandInHand(kids)).toBe(true);
    expect(kids.map((c) => c.gaze)).toEqual(["right", "left"]);
    expect(isHandInHand(birthRenderInput({ children: kids }))).toBe(true);
    // poseBefore hör inte till utseendet som ritas
    expect("poseBefore" in birthRenderInput({ children: kids }).children[0]!.look).toBe(false);
    useBirthStore.getState().setHandInHand(false);
    kids = useBirthStore.getState().children;
    expect(kids.map((c) => c.pose)).toEqual(["gosar", "inlindad"]);
    expect(kids.every((c) => c.poseBefore === undefined)).toBe(true);
  });

  it("Hand i hand stängs av när antalet barn ändras och går inte att slå på för ett barn", () => {
    const s = useBirthStore.getState();
    s.setHandInHand(true);
    expect(isBirthHandInHand(useBirthStore.getState().children)).toBe(false);
    s.setCount(2);
    useBirthStore.getState().setHandInHand(true);
    useBirthStore.getState().setCount(3);
    expect(useBirthStore.getState().children.some((c) => c.pose === "handihand")).toBe(false);
  });
});

describe("natthimlen", () => {
  it("samma stjärnor varje gång för samma format, fler på större format", () => {
    const a = birthSky(50, 70, [], []);
    const b = birthSky(50, 70, [], []);
    expect(a).toEqual(b);
    const big = birthSky(70, 100, [], []);
    expect(big.stars.length).toBeGreaterThan(a.stars.length);
    expect(a.stars.length).toBeGreaterThan(60);
    expect(a.moon).not.toBeNull();
  });

  it("stjärnorna håller sig borta från texten, barnen och kanten och står kvar när texten flyttas", () => {
    const text = [{ x: 6.5, y: 58, w: 37, h: 8 }];
    const baby = [{ cx: 25, cy: 33, rx: 12, ry: 25 }];
    const sky = birthSky(50, 70, text, baby);
    for (const s of sky.stars) {
      expect(s.x - s.r).toBeGreaterThanOrEqual(1.4 - 1e-9);
      expect(s.y - s.r).toBeGreaterThanOrEqual(1.4 - 1e-9);
      expect(s.x + s.r).toBeLessThanOrEqual(50 - 1.4 + 1e-9);
      const inText = s.x + s.r > 6.5 - 0.8 && s.x - s.r < 43.5 + 0.8 && s.y + s.r > 58 - 0.8 && s.y - s.r < 66 + 0.8;
      expect(inText).toBe(false);
      expect(((s.x - 25) / (12 + 0.5 + s.r)) ** 2 + ((s.y - 33) / (25 + 0.5 + s.r)) ** 2).toBeGreaterThanOrEqual(1);
    }
    // samma fält: en stjärna som finns utan text finns kvar på samma plats med text
    const free = birthSky(50, 70, [], baby);
    const key = (s: { x: number; y: number }) => `${s.x.toFixed(4)},${s.y.toFixed(4)}`;
    const freeKeys = new Set(free.stars.map(key));
    expect(sky.stars.every((s) => freeKeys.has(key(s)))).toBe(true);
  });

  it("månskäran är en sluten form inom månens radie", () => {
    const pts = crescentPoints(2);
    expect(pts.length).toBeGreaterThan(40);
    for (const [x, y] of pts) expect(Math.hypot(x, y)).toBeLessThanOrEqual(2 + 1e-9);
  });
});
