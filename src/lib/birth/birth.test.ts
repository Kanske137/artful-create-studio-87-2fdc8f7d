// Födelsetavlan: barnet ritas i skala 1:1 i tryckfilen (högst 2 mm fel),
// placeras rätt i figurlagret och texterna skrivs rätt på alla språk.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { drawBirthFront, frontSizeCm, layoutBirth, lookToFigure } from "./layout";
import { figureDrawing } from "./figure";
import {
  birthDetailsText,
  birthNamesText,
  formatBirthDate,
  formatBirthTime,
  formatLength,
  formatWeight,
  parseLengthInput,
  parseWeightInput,
} from "./text";
import { DEFAULT_LOOK, type BirthLook } from "./types";

// ---------------------------------------------------------------- en mätande canvas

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

/** Banornas ankarpunkter (slutpunkten i varje M/L/C/Q-kommando). */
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

/** Ett 2D-sammanhang som bara räknar ut var figurens punkter hamnar i pixlar. */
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

// Startmallens figurruta (stående 50×70): hälarna på 84 % = 58,8 cm.
const BOX = { xPct: 2, yPct: 2, wPct: 96, hPct: 82 };
const PX_PER_CM = 48; // tryckfilens upplösning (template-snapshot, hires)
const MM = PX_PER_CM / 10;
const look = (patch: Partial<BirthLook> = {}): BirthLook => ({ ...DEFAULT_LOOK, hair: "ingen", ...patch });

function printBox(children: { look: BirthLook; lengthCm: number }[], frontW = 50, frontH = 70) {
  const layout = layoutBirth({ children }, BOX, frontW, frontH, "mjuk", "#F3ECE2");
  const { ctx, box } = measuringCtx();
  drawBirthFront(ctx, layout, frontW, frontH, { x: 0, y: 0, w: frontW * PX_PER_CM, h: frontH * PX_PER_CM });
  return { layout, box };
}

describe("födelsetavlan i skala 1:1", () => {
  it.each(["sover", "gosar"] as const)("%s: 51 cm blir 51 cm i tryckfilen (±2 mm)", (pose) => {
    const { box, layout } = printBox([{ look: look({ pose }), lengthCm: 51 }]);
    const heelPx = layout.heelCm * PX_PER_CM;
    expect(layout.heelCm).toBeCloseTo(58.8, 6);
    expect(Math.abs(box.maxY - heelPx)).toBeLessThanOrEqual(2 * MM);
    expect(Math.abs(box.minY - (heelPx - 51 * PX_PER_CM))).toBeLessThanOrEqual(2 * MM);
    expect(Math.abs(box.maxY - box.minY - 510 * MM)).toBeLessThanOrEqual(2 * MM);
  });

  it.each([45, 50, 56])("längden %i cm följer med exakt", (L) => {
    const { box } = printBox([{ look: look(), lengthCm: L }]);
    expect(Math.abs(box.maxY - box.minY - L * 10 * MM)).toBeLessThanOrEqual(2 * MM);
  });

  it("inlindad: hälen står på linjen och figuren är lika lång", () => {
    const { box, layout } = printBox([{ look: look({ pose: "inlindad" }), lengthCm: 49 }]);
    expect(Math.abs(box.maxY - layout.heelCm * PX_PER_CM)).toBeLessThanOrEqual(2 * MM);
  });

  it("samma centimeter på ett större format (figuren skalas inte med tavlan)", () => {
    const { box } = printBox([{ look: look(), lengthCm: 51 }], 70, 100);
    expect(Math.abs(box.maxY - box.minY - 510 * MM)).toBeLessThanOrEqual(2 * MM);
  });

  it("vänd huvud påverkar inte längden", () => {
    const { box } = printBox([{ look: look({ gaze: "right" }), lengthCm: 50 }]);
    expect(Math.abs(box.maxY - box.minY - 500 * MM)).toBeLessThanOrEqual(2 * MM);
  });
});

describe("placering i figurlagret", () => {
  it("ett barn centreras och ryms upp till 57 cm", () => {
    const l = layoutBirth({ children: [{ look: look(), lengthCm: 51 }] }, BOX, 50, 70, "mjuk", "#FFFFFF");
    expect(l.placements[0]!.cxCm).toBeCloseTo(25, 6);
    expect(l.placements[0]!.crownCm).toBeCloseTo(7.8, 6);
    expect(l.maxLengthCm).toBe(57);
    expect(l.tooLong).toEqual([]);
    expect(l.tooWide).toBe(false);
  });

  it("för långt barn spärras, liksom en pompommössa som når kanten", () => {
    expect(layoutBirth({ children: [{ look: look(), lengthCm: 58 }] }, BOX, 50, 70, "mjuk", "#FFF").tooLong).toEqual([0]);
    const hat = look({ detail: "mossa" });
    expect(layoutBirth({ children: [{ look: hat, lengthCm: 50 }] }, BOX, 50, 70, "mjuk", "#FFF").tooLong).toEqual([]);
    expect(layoutBirth({ children: [{ look: hat, lengthCm: 57 }] }, BOX, 50, 70, "mjuk", "#FFF").tooLong).toEqual([0]);
  });

  it("tvillingar: inlindade ryms bredvid varandra, två med armarna uppåt gör det inte", () => {
    const swaddled = layoutBirth(
      { children: [{ look: look({ pose: "inlindad", gaze: "right" }), lengthCm: 50 }, { look: look({ pose: "inlindad", gaze: "left" }), lengthCm: 52 }] },
      BOX, 50, 70, "mjuk", "#FFF",
    );
    expect(swaddled.tooWide).toBe(false);
    const [a, b] = swaddled.placements;
    expect(a!.cxCm).toBeLessThan(25);
    expect(b!.cxCm).toBeGreaterThan(25);
    // båda står på samma hällinje
    expect(a!.crownCm + a!.lengthCm).toBeCloseTo(b!.crownCm + b!.lengthCm, 6);
    const sleeping = layoutBirth(
      { children: [{ look: look(), lengthCm: 50 }, { look: look(), lengthCm: 50 }] },
      BOX, 50, 70, "mjuk", "#FFF",
    );
    expect(sleeping.tooWide).toBe(true);
  });

  it("formatet tolkas med rätt orientering", () => {
    expect(frontSizeCm("50x70", "portrait")).toEqual({ wCm: 50, hCm: 70 });
    expect(frontSizeCm("70x50", "portrait")).toEqual({ wCm: 50, hCm: 70 });
    expect(frontSizeCm("50x70", "landscape")).toEqual({ wCm: 70, hCm: 50 });
  });

  it("figurens bredd följer posen (sover bredast, inlindad smalast)", () => {
    const w = (pose: BirthLook["pose"]) => {
      const f = figureDrawing(lookToFigure(look({ pose })), "mjuk", "#FFF");
      return f.maxx - f.minx;
    };
    expect(w("sover")).toBeGreaterThan(w("gosar"));
    expect(w("gosar")).toBeGreaterThan(w("inlindad"));
  });
});

describe("texterna på tavlan", () => {
  const alva = { name: "Alva", dateISO: "2026-03-12", time: "04:12", weightG: 3480, lengthCm: 51 };

  it("svenska", () => {
    expect(birthNamesText([alva])).toBe("Alva");
    expect(birthDetailsText([alva], "Örebro", "sv").replace(/\u00a0/g, " ")).toBe(
      "12 mars 2026 · kl. 04.12\n3 480 g · 51 cm\nÖrebro",
    );
  });

  it("danska, finska, engelska och tyska", () => {
    const n = (s: string) => s.replace(/\u00a0/g, " ");
    expect(n(birthDetailsText([alva], "", "da"))).toBe("12. marts 2026 · kl. 04.12\n3.480 g · 51 cm");
    expect(n(birthDetailsText([alva], "", "fi"))).toBe("12. maaliskuuta 2026 · klo 4.12\n3 480 g · 51 cm");
    expect(n(birthDetailsText([alva], "", "en"))).toBe("12 March 2026 · 04:12\n3,480 g · 51 cm");
    expect(n(birthDetailsText([alva], "", "de"))).toBe("12. März 2026 · 04:12 Uhr\n3.480 g · 51 cm");
  });

  it("tomma fält hoppas över", () => {
    expect(birthDetailsText([{ name: "Alva", dateISO: "", time: "", weightG: null, lengthCm: 50.5 }], "", "sv")).toBe("50,5 cm");
  });

  it("tvillingar: gemensamt datum och en rad per barn", () => {
    const elis = { name: "Elis", dateISO: "2026-03-12", time: "04:31", weightG: 3260, lengthCm: 50 };
    expect(birthNamesText([alva, elis])).toBe("Alva & Elis");
    expect(birthDetailsText([alva, elis], "", "sv").replace(/\u00a0/g, " ")).toBe(
      "12 mars 2026\nAlva · kl. 04.12 · 3 480 g · 51 cm\nElis · kl. 04.31 · 3 260 g · 50 cm",
    );
    const late = { ...elis, dateISO: "2026-03-13", time: "00:05" };
    expect(birthDetailsText([alva, late], "Lund", "sv").replace(/\u00a0/g, " ")).toBe(
      "Lund\nAlva · 12 mars 2026 · kl. 04.12 · 3 480 g · 51 cm\nElis · 13 mars 2026 · kl. 00.05 · 3 260 g · 50 cm",
    );
  });

  it("tolkar kundens inmatning", () => {
    expect(parseLengthInput("50,5")).toBe(50.5);
    expect(parseLengthInput("51 cm")).toBe(51);
    expect(parseLengthInput("")).toBeNull();
    expect(parseWeightInput("3 480")).toBe(3480);
    expect(parseWeightInput("3,48 kg")).toBe(3480);
    expect(parseWeightInput("3,48")).toBe(3480);
    expect(formatWeight(3480, "sv").replace(/\u00a0/g, " ")).toBe("3 480 g");
    expect(formatLength(50.5, "en")).toBe("50.5 cm");
    expect(formatBirthDate("2026-13-01", "sv")).toBe("");
    expect(formatBirthTime("25:00", "sv")).toBe("");
  });
});
