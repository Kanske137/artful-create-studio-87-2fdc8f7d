// De tio barnmotiven. Varje motiv ritar bakgrund, bokstäver, djur och
// detaljer i lagrets ruta och anpassar sig efter namnet (bokstäverna),
// språket (alfabetet), formatet (stående/liggande) och kundens val av djur,
// mönster och färg. Namn och datum ligger i vanliga textlager ovanpå.
import { paper, roundRect, grainOver, circle, fillEllipse, type Ctx, type Frame } from "./canvas";
import { KIDS_PALETTES, SCENE, mix, rgba, shade, tint, type KidsPalette } from "./colors";
import {
  bodyTopAt,
  bottomAttach,
  capHeight,
  commonPx,
  drawLetter,
  fitPx,
  hasMarks,
  inkSpan,
  inkWidth,
  peakNear,
  probeLetter,
  topAt,
  type DrawnLetter,
  type KidsPattern,
} from "./letters";
import { PEEK_ANIMALS, SITTING_ANIMALS, drawAnimal, drawPaws, furOf, handPoint, peekChin, type KidsAnimal } from "./animals";
import {
  balloon,
  bee,
  bird,
  bubble,
  bunting,
  butterfly,
  cloud,
  confetti,
  egg,
  fern,
  fish,
  flyingBird,
  footprint,
  grassTuft,
  heart,
  hillFn,
  hills,
  ladybug,
  meadow,
  rainbow,
  seaweed,
  sparkle,
  star,
  sun,
  volcano,
  waves,
} from "./scene";
import { arcText, drawText } from "./text";
import { ALPHABETS, alphabetHits, firstLetter, nameLetters, parseSiblings, parseTraits, splitAt, type KidsLang } from "./alphabet";
import { traitsFor } from "./traits";
import { KIDS_DESIGN_IDS, type KidsDesign } from "./ids";
export { KIDS_DESIGN_IDS, type KidsDesign };


export const NAME_FONT = "Fredoka";
export const DETAIL_FONT = "Quicksand";

export interface KidsScene {
  f: Frame;
  p: KidsPalette;
  pattern: KidsPattern;
  /** Alla bokstäver får mönstret (annars växlar de mönster). */
  onePattern?: boolean;
  /** Alla barns bokstäver får palettens färger (annars har varje barn sin färg). */
  onePalette?: boolean;
  animal: KidsAnimal;
  lang: KidsLang;
  /** Namnfältets text (bokstäverna hämtas härifrån). */
  name: string;
  /** Andra textfältet: syskonrader, egna egenskaper eller hälsningen. */
  list: string;
}

interface DesignChoices {
  animals: KidsAnimal[];
  pattern: boolean;
  /** Bokstäverna växlar mönster om kunden inte väljer ett eget ("Blandat"). */
  mixedPattern?: boolean;
  /** Bokstäverna har olika färger om kunden inte väljer en egen ("Blandade"). */
  mixedPalette?: boolean;
  /** Mönstret som visas som valt när kunden inte har valt (motiv där mallens
   *  mönster inte används som det är). */
  defaultPattern?: KidsPattern;
}

/** Vilka val kunden har i varje motiv. */
export const DESIGN_CHOICES: Record<KidsDesign, DesignChoices> = {
  meadow: { animals: SITTING_ANIMALS, pattern: true },
  sunrise: { animals: SITTING_ANIMALS, pattern: true },
  rainbow: { animals: PEEK_ANIMALS, pattern: true },
  siblings: { animals: SITTING_ANIMALS, pattern: true, mixedPattern: true, mixedPalette: true },
  balloons: { animals: SITTING_ANIMALS, pattern: true },
  nameAnimals: { animals: SITTING_ANIMALS, pattern: true, mixedPattern: true },
  traits: { animals: SITTING_ANIMALS, pattern: false },
  dino: { animals: [], pattern: true },
  abcSea: { animals: [], pattern: true, defaultPattern: "flowers" },
  abcFriends: { animals: [], pattern: true, mixedPattern: true },
};

const GREEN = SCENE.green;

/** Kullarnas grönska med en ton av paletten (t = hur ljus). */
function grass(p: KidsPalette, t: number): string {
  return tint(mix("#A3BC98", p.main, 0.3), t);
}

function pickAnimal(chosen: KidsAnimal, allowed: KidsAnimal[], fallback: KidsAnimal): KidsAnimal {
  return allowed.includes(chosen) ? chosen : fallback;
}

/** Nästa djur i en lista, utan att upprepa det valda. */
function others(chosen: KidsAnimal, pool: KidsAnimal[]): KidsAnimal[] {
  return pool.filter((a) => a !== chosen);
}

const lo = (s: KidsScene) => ({ pxPerMm: s.f.pxPerMm });

/** Storleken som gör att bokstaven (med prickar och ringar) ryms i w × h. */
const letterPx = (ch: string, w: number, h: number) => fitPx(ch, NAME_FONT, 600, w, h);

/** Färgerna för en bokstav som ska synas mot de andra: på blommiga bokstäver
 *  är botten färgad och blommorna ljusa, så att bokstaven syns lika tydligt
 *  som med de andra mönstren. */
function boldLetter(p: KidsPalette, color: string): KidsPalette {
  return { ...p, main: color, second: tint(color, 0.5), soft: tint(color, 0.12), accent: tint(color, 0.62) };
}

// ------------------------------------------------------------ 1. Ängen

function meadowDesign(ctx: Ctx, s: KidsScene): void {
  const { f, p } = s;
  const { W, H } = f;
  paper(ctx, f, p.bg);
  sun(ctx, W * 0.82, H * 0.13, W * 0.06);
  cloud(ctx, W * 0.2, H * 0.12, W * 0.05, "#FFFFFF");
  cloud(ctx, W * 0.6, H * 0.065, W * 0.032, "#FFFFFF");
  const back = hills(ctx, f, [{ y: 0.68, amp: 0.02, freq: 1, phase: 1.2, color: grass(p, 0.42) }], 2)[0]!;
  const letter = firstLetter(s.name, s.lang, "E");
  const L = drawLetter(ctx, letter, { x: W * 0.1, y: H * 0.2, w: W * 0.56, h: H * 0.46 }, { fill: s.pattern, palette: p, seed: 4, ...lo(s) });
  const ink = inkSpan(L);
  const animal = pickAnimal(s.animal, DESIGN_CHOICES.meadow.animals, "nalle");
  const ax = Math.min(ink.right + W * 0.12, W * 0.8);
  drawAnimal(ctx, animal, ax, back(ax) + H * 0.012, H * 0.25, p, lo(s));
  grassTuft(ctx, ink.left + (ink.right - ink.left) * 0.1, ink.bottom + H * 0.006, W * 0.03, GREEN);
  grassTuft(ctx, ink.left + (ink.right - ink.left) * 0.85, ink.bottom + H * 0.006, W * 0.026, GREEN);
  const front = hills(ctx, f, [{ y: 0.79, amp: 0.035, freq: 0.8, phase: 2.6, color: grass(p, 0.62) }], 6)[0]!;
  meadow(ctx, f, back, [W * 0.04, W * 0.93], { seed: 2 });
  meadow(ctx, f, front, [W * 0.06, W * 0.17, W * 0.27, W * 0.73, W * 0.84, W * 0.94], { seed: 3, s: W * 0.026 });
  butterfly(ctx, W * 0.76, H * 0.31, W * 0.05, p.accent, 0.3);
  butterfly(ctx, W * 0.06, H * 0.25, W * 0.04, SCENE.yellow, -0.35);
  bee(ctx, W * 0.88, H * 0.44, W * 0.042, 0.15);
  ladybug(ctx, W * 0.9, front(W * 0.9) + H * 0.012, W * 0.02);
}

// ------------------------------------------------------------ 2. Morgonsolen

/** En låg, platt överkant i bokstavens högra del (t.ex. foten på L). */
function findFoot(L: DrawnLetter): { x: number; y: number } | null {
  const ink = inkSpan(L);
  const w = ink.right - ink.left;
  const h = ink.bottom - ink.top;
  const lowY = ink.top + h * 0.5;
  let best: { a: number; b: number } | null = null;
  let a = -1;
  for (let x = ink.left + w * 0.45; x <= ink.right; x += Math.max(1, w / 120)) {
    const t = topAt(L, x);
    const low = t !== null && t > lowY;
    if (low && a < 0) a = x;
    if ((!low || x + w / 120 > ink.right) && a >= 0) {
      const b = low ? x : x - w / 120;
      if (!best || b - a > best.b - best.a) best = { a, b };
      a = -1;
    }
  }
  if (!best || best.b - best.a < w * 0.2) return null;
  const x = best.a + (best.b - best.a) * 0.6;
  const y = topAt(L, x);
  return y === null ? null : { x, y };
}

function sunriseDesign(ctx: Ctx, s: KidsScene): void {
  const { f, p } = s;
  const { W, H } = f;
  paper(ctx, f, p.bg);
  circle(ctx, W * 0.5, H * 0.4, W * 0.36, rgba("#F3D2BF", 0.75));
  circle(ctx, W * 0.5, H * 0.4, W * 0.27, rgba("#F6DDCE", 0.8));
  cloud(ctx, W * 0.15, H * 0.17, W * 0.05, "#FFFFFF");
  cloud(ctx, W * 0.86, H * 0.27, W * 0.04, "#FFFFFF");
  flyingBird(ctx, W * 0.74, H * 0.1, W * 0.02, rgba(p.ink, 0.7));
  flyingBird(ctx, W * 0.82, H * 0.135, W * 0.015, rgba(p.ink, 0.7));
  const hillColor = mix(grass(p, 0), p.main, 0.3);
  const back = hills(ctx, f, [{ y: 0.64, amp: 0.025, freq: 1.1, phase: 0.3, color: hillColor }], 2)[0]!;
  const letter = firstLetter(s.name, s.lang, "L");
  const L = drawLetter(ctx, letter, { x: W * 0.22, y: H * 0.13, w: W * 0.56, h: H * 0.49 }, { fill: s.pattern, palette: p, seed: 2, ...lo(s) });
  const ink = inkSpan(L);
  const animal = pickAnimal(s.animal, DESIGN_CHOICES.sunrise.animals, "rav");
  const foot = findFoot(L);
  if (foot) drawAnimal(ctx, animal, foot.x, foot.y + 2, H * 0.22, p, lo(s));
  else {
    const ax = Math.min(ink.right + W * 0.04, W * 0.8);
    drawAnimal(ctx, animal, ax, back(ax) + H * 0.014, H * 0.22, p, lo(s));
  }
  const perch = peakNear(L, 0.2, 0.18);
  bird(ctx, perch.x, perch.y - W * 0.022, W * 0.05, "#E3AE98");
  const front = hills(ctx, f, [{ y: 0.72, amp: 0.03, freq: 0.7, phase: 2.0, color: tint(hillColor, 0.62) }], 4)[0]!;
  meadow(ctx, f, back, [W * 0.06, W * 0.86, W * 0.95], { seed: 4, colors: ["#E3AE98", "#F2D49B"] });
  meadow(ctx, f, front, [W * 0.05, W * 0.15, W * 0.85, W * 0.95], { seed: 7, colors: ["#E3AE98", "#F2D49B"] });
}

// ------------------------------------------------------------ 3. Regnbågen

function rainbowDesign(ctx: Ctx, s: KidsScene): void {
  const { f, p } = s;
  const { W, H } = f;
  paper(ctx, f, p.bg);
  const greeting = s.list.trim();
  if (greeting) {
    arcText(ctx, greeting, W / 2, H * 0.745, H * 0.665, {
      font: DETAIL_FONT,
      weight: 700,
      size: H * 0.024,
      color: p.accent,
      spacing: 0.22,
      upper: true,
      locale: s.lang,
      maxAngle: Math.PI * 0.42,
    });
  }
  rainbow(ctx, W / 2, H * 0.7, W * 0.43, [tint(p.accent, 0.25), p.main, "#EBC3A1", "#BFCBB0"], W * 0.055);
  cloud(ctx, W * 0.16, H * 0.68, W * 0.07, "#FFFFFF");
  cloud(ctx, W * 0.84, H * 0.68, W * 0.07, "#FFFFFF");
  const letter = firstLetter(s.name, s.lang, "S");
  const box = { x: W * 0.24, y: H * 0.3, w: W * 0.52, h: H * 0.38 };
  const probe = probeLetter(letter, box);
  const animal = pickAnimal(s.animal, DESIGN_CHOICES.rainbow.animals, "kanin");
  if (hasMarks(probe)) {
    // Å, Ä, Ö …: prickarna eller ringen sitter där djuret skulle titta fram,
    // så djuret sitter i stället framför regnbågens fot.
    const L = drawLetter(ctx, letter, box, { fill: s.pattern, palette: p, seed: 1, ...lo(s) });
    const ink = inkSpan(L);
    const ax = Math.min(ink.right + W * 0.05, W * 0.8);
    drawAnimal(ctx, animal === "giraff" ? "giraff" : animal, ax, H * 0.715, H * 0.17, p, lo(s));
  } else {
    const peak = peakNear(probe, 0.6, 0.3, true);
    const ah = H * 0.26;
    const bottom = peak.y + ah * (0.05 + (100 - peekChin(animal)) / 100);
    drawAnimal(ctx, animal, peak.x, bottom, ah, p, { pose: "peek", ...lo(s) });
    const L = drawLetter(ctx, letter, box, { fill: s.pattern, palette: p, seed: 1, ...lo(s) });
    const edge = bodyTopAt(L, peak.x) ?? L.y;
    drawPaws(ctx, animal, peak.x, edge + H * 0.006, H * 0.18, 0.24);
  }
  const hearts: Array<[number, number, number, string]> = [
    [0.12, 0.3, 0.04, p.accent],
    [0.88, 0.34, 0.032, SCENE.yellow],
    [0.19, 0.45, 0.026, p.main],
    [0.84, 0.5, 0.03, p.accent],
  ];
  for (const [x, y, sz, c] of hearts) heart(ctx, W * x, H * y, W * sz, c);
  for (const [x, y, sz] of [
    [0.27, 0.19, 0.03],
    [0.74, 0.2, 0.024],
    [0.91, 0.6, 0.02],
    [0.08, 0.57, 0.022],
  ] as Array<[number, number, number]>) {
    sparkle(ctx, W * x, H * y, W * sz, SCENE.gold);
  }
}

// ------------------------------------------------------------ 4. Syskon

/** Barnens färger när kunden inte har valt en egen ("Blandade färger"). */
export const SIBLING_PALETTES: KidsPalette[] = [KIDS_PALETTES.rosa, KIDS_PALETTES.dimbla, KIDS_PALETTES.salvia, KIDS_PALETTES.ockra];
const PATTERN_CYCLE: KidsPattern[] = ["flowers", "stripes", "dots", "watercolor"];

/** Mönstren som bokstäverna får i tur och ordning: kundens eget mönster på
 *  alla, annars en blandning som börjar med mallens. */
export function letterPatterns(s: Pick<KidsScene, "pattern" | "onePattern">): KidsPattern[] {
  if (s.onePattern) return [s.pattern];
  const base = s.pattern === "solid" || s.pattern === "balloon" ? "flowers" : s.pattern;
  const i = PATTERN_CYCLE.indexOf(base);
  return [...PATTERN_CYCLE.slice(i), ...PATTERN_CYCLE.slice(0, i)];
}

/** Fyra toner ur samma palett, för motiv med flera bokstäver. */
function toneRow(p: KidsPalette): KidsPalette[] {
  return [
    p,
    { ...p, main: p.accent, second: tint(p.accent, 0.5) },
    { ...p, main: mix(p.second, p.main, 0.25) },
    { ...p, main: mix(p.main, p.ink, 0.1) },
  ];
}

function siblingsDesign(ctx: Ctx, s: KidsScene): void {
  const { f, p } = s;
  const { W, H } = f;
  paper(ctx, f, p.bg);
  // Ett barn per färg, eller kundens färg på alla.
  const kidPals = s.onePalette ? toneRow(p) : SIBLING_PALETTES.map((k) => ({ ...k, bg: p.bg }));
  bunting(
    ctx,
    f.ox - W * 0.02,
    H * 0.03,
    f.ox + f.OW + W * 0.02,
    H * 0.03,
    H * 0.06,
    9,
    s.onePalette ? kidPals.map((k) => k.main) : [KIDS_PALETTES.rosa.main, KIDS_PALETTES.dimbla.main, KIDS_PALETTES.salvia.main, SCENE.yellow],
  );
  const back = hills(ctx, f, [{ y: 0.6, amp: 0.018, freq: 1.2, phase: 0.8, color: "#D3DBC4" }], 2)[0]!;
  let kids = parseSiblings(s.list, s.lang, 4);
  if (!kids.length) kids = [{ name: s.name.trim() || "Alva", detail: "", letter: firstLetter(s.name, s.lang, "A") }];
  const n = kids.length;
  const gap = W * 0.02;
  const cw = Math.min(n === 1 ? W * 0.42 : W * 0.3, (W * 0.9 - (n - 1) * gap) / n);
  const lh = n >= 4 ? H * 0.24 : H * 0.3;
  const x0 = (W - n * cw - (n - 1) * gap) / 2;
  const fills = letterPatterns(s);
  const pool = [s.animal, ...others(s.animal, ["kanin", "nalle", "uggla", "rav", "igelkott", "lejon"])].filter((a) =>
    DESIGN_CHOICES.siblings.animals.includes(a),
  );
  const Ls = kids.map((k, i) => {
    const bx = x0 + i * (cw + gap);
    const bottom = back(bx + cw / 2) + H * 0.01;
    // Bokstaven står på kullen även när bredden bestämmer storleken (M, W).
    return drawLetter(ctx, k.letter, { x: bx, y: bottom - lh, w: cw, h: lh }, {
      fill: fills[i % fills.length],
      palette: kidPals[i % kidPals.length]!,
      seed: i + 3,
      px: letterPx(k.letter, cw, lh),
      ...lo(s),
    });
  });
  const front = hills(ctx, f, [{ y: 0.7, amp: 0.025, freq: 0.9, phase: 2.4, color: "#E4E9D9" }], 5)[0]!;
  const nameSize = n >= 4 ? H * 0.04 : H * 0.05;
  kids.forEach((k, i) => {
    const L = Ls[i]!;
    const ink = inkSpan(L);
    const ax = ink.left + (ink.right - ink.left) * 0.82;
    drawAnimal(ctx, pool[i % pool.length]!, ax, back(ax) + H * 0.035, n >= 4 ? H * 0.11 : H * 0.13, kidPals[i % kidPals.length]!, { ...lo(s), seed: i + 2 });
    const cx = x0 + i * (cw + gap) + cw / 2;
    drawText(ctx, k.name, cx, H * 0.79, { font: NAME_FONT, weight: 600, size: nameSize, color: p.ink, maxW: cw * 0.98 });
    if (k.detail) {
      drawText(ctx, k.detail, cx, H * 0.835, {
        font: DETAIL_FONT,
        weight: 600,
        size: H * 0.02,
        color: rgba(p.ink, 0.75),
        spacing: 0.25,
        maxW: cw * 0.95,
      });
    }
  });
  meadow(ctx, f, front, [W * 0.04, W * 0.96], { seed: 8, colors: [kidPals[0]!.main, SCENE.yellow] });
  heart(ctx, W * 0.5, H * 0.3, W * 0.03, kidPals[0]!.accent);
  butterfly(ctx, W * 0.9, H * 0.28, W * 0.045, kidPals[1]!.main, 0.25);
  butterfly(ctx, W * 0.1, H * 0.3, W * 0.038, SCENE.yellow, -0.3);
}

// ------------------------------------------------------------ 5. Ballongerna

function balloonsDesign(ctx: Ctx, s: KidsScene): void {
  const { f, p } = s;
  const { W, H } = f;
  const letterPal: KidsPalette = { ...p, main: p.accent, second: tint(p.accent, 0.55), accent: shade(p.accent, 0.12) };
  paper(ctx, f, p.bg);
  sun(ctx, W * 0.14, H * 0.09, W * 0.045, SCENE.sun, false);
  for (const [x, y, sz] of [
    [0.84, 0.15, 0.045],
    [0.9, 0.42, 0.04],
    [0.09, 0.38, 0.035],
  ] as Array<[number, number, number]>) {
    cloud(ctx, W * x, H * y, W * sz, "rgba(255,255,255,0.9)");
  }
  flyingBird(ctx, W * 0.1, H * 0.2, W * 0.016, rgba(p.ink, 0.6));
  flyingBird(ctx, W * 0.16, H * 0.23, W * 0.012, rgba(p.ink, 0.6));
  const hillL = { y: 0.8, amp: 0.05, freq: 0.5, phase: 0.0, color: "#DDE6D6" };
  const front = hillFn(f, hillL);
  const letter = firstLetter(s.name, s.lang, "N");
  const box = { x: W * 0.27, y: H * 0.07, w: W * 0.46, h: H * 0.32 };
  const probe = probeLetter(letter, box);
  const at = bottomAttach(probe);
  const animal = pickAnimal(s.animal, DESIGN_CHOICES.balloons.animals, "nalle");
  const ah = H * 0.25;
  const ax = W * 0.5;
  const ab = front(ax) + H * 0.015;
  const hand = handPoint(animal, ax, ab, ah);
  balloon(ctx, W * 0.2, H * 0.36, W * 0.095, "#B9CBB0", hand.x, hand.y);
  balloon(ctx, W * 0.8, H * 0.39, W * 0.09, SCENE.sun, hand.x, hand.y);
  ctx.strokeStyle = rgba(p.ink, 0.55);
  ctx.lineWidth = Math.max(1, W * 0.0024);
  ctx.beginPath();
  ctx.moveTo(at.x, at.y + H * 0.014);
  ctx.bezierCurveTo(at.x + W * 0.1, at.y + H * 0.08, hand.x - W * 0.12, hand.y - H * 0.1, hand.x, hand.y);
  ctx.stroke();
  const fill = s.pattern === "solid" ? "balloon" : s.pattern;
  const L = drawLetter(ctx, letter, box, { fill, palette: letterPal, seed: 6, ...lo(s) });
  ctx.fillStyle = shade(letterPal.main, 0.12);
  ctx.beginPath();
  ctx.moveTo(at.x - W * 0.011, at.y + H * 0.016);
  ctx.lineTo(at.x + W * 0.011, at.y + H * 0.016);
  ctx.lineTo(at.x, at.y - H * 0.002);
  ctx.closePath();
  ctx.fill();
  const perch = peakNear(L, 0.86, 0.14);
  bird(ctx, perch.x, perch.y - W * 0.02, W * 0.05, SCENE.sky);
  hills(ctx, f, [hillL], 3);
  drawAnimal(ctx, animal, ax, ab, ah, p, lo(s));
  circle(ctx, hand.x, hand.y, W * 0.012, shade(furOf(animal), 0.05));
  meadow(ctx, f, front, [W * 0.07, W * 0.18, W * 0.82, W * 0.93], { seed: 6, colors: ["#E3AE98", SCENE.sun] });
}

// ------------------------------------------------------------ 6. Namnet med djur

function nameAnimalsDesign(ctx: Ctx, s: KidsScene): void {
  const { f, p } = s;
  const { W, H } = f;
  paper(ctx, f, p.bg);
  rainbow(ctx, W / 2, H * 0.6, W * 0.47, [tint(p.accent, 0.35), tint(SCENE.yellow, 0.3), tint(p.main, 0.3), tint(SCENE.sky, 0.35)], W * 0.045);
  cloud(ctx, W * 0.07, H * 0.585, W * 0.05, "#FFFFFF");
  cloud(ctx, W * 0.93, H * 0.585, W * 0.05, "#FFFFFF");
  sun(ctx, W * 0.5, H * 0.17, W * 0.05);
  const back = hills(ctx, f, [{ y: 0.62, amp: 0.012, freq: 1, phase: 1.5, color: grass(p, 0.45) }], 2)[0]!;
  let letters = nameLetters(s.name, s.lang, 12);
  if (!letters.length) letters = ["E", "L", "S", "A"];
  const n = letters.length;
  // Upp till sex bokstäver på en rad, annars två rader (den nedre på kullen).
  // Alla är lika höga och står på kullen, med samma luft mellan bokstäverna.
  const split = splitAt(s.name, s.lang, n);
  const rows = n <= 6 ? [letters] : [letters.slice(0, split), letters.slice(split)];
  const cap = capHeight();
  const air = cap * 0.12;
  const rowEm = rows.map((row) => row.reduce((a, ch) => a + inkWidth(ch), 0) + air * (row.length - 1));
  const px = Math.min((H * (rows.length > 1 ? 0.135 : 0.2)) / cap, (W * (rows.length > 1 ? 0.6 : 0.68)) / Math.max(...rowEm));
  const capPx = cap * px;
  const fills = letterPatterns(s);
  const pals = toneRow(p);
  const Ls: DrawnLetter[] = [];
  let k = 0;
  rows.forEach((row, r) => {
    let bx = (W - rowEm[r]! * px) / 2;
    // Raden under får plats med prickar och ringar (Å, Ä, Ö).
    const lift = r < rows.length - 1 ? capPx * (rows[r + 1]!.some((ch) => /[^A-Z]/.test(ch)) ? 1.42 : 1.16) : 0;
    for (const ch of row) {
      const bw = inkWidth(ch) * px;
      const bottom = back(bx + bw / 2) + H * 0.006 - lift;
      Ls.push(
        drawLetter(ctx, ch, { x: bx, y: bottom - capPx, w: bw, h: capPx }, {
          fill: fills[k % fills.length],
          palette: pals[k % pals.length]!,
          seed: k + 7,
          px,
          ...lo(s),
        }),
      );
      bx += bw + air * px;
      k++;
    }
  });
  const lastRow = rows[rows.length - 1]!;
  const lastStart = n - lastRow.length;
  const animal = pickAnimal(s.animal, DESIGN_CHOICES.nameAnimals.animals, "nalle");
  const pool = others(animal, ["uggla", "rav", "kanin", "igelkott", "nalle"]);
  // Ett litet djur (helst ugglan) sitter på bokstaven i mitten, ett på var sida.
  const topAnimal = pool[0]!;
  const leftAnimal = pool[1]!;
  const mid = Ls[Math.floor((rows[0]!.length - 1) / 2)]!;
  const perch = peakNear(mid, 0.5, 0.3, true);
  drawAnimal(ctx, topAnimal, perch.x, perch.y + H * 0.012, Math.min(H * 0.095, capPx * 0.62), p, lo(s));
  const firstInk = inkSpan(Ls[lastStart]!);
  const lastInk = inkSpan(Ls[n - 1]!);
  // Vännerna står bredvid namnet; vid långa namn blir de lite mindre så att de
  // inte skymmer den första eller sista bokstaven.
  const lx = Math.max(W * 0.085, firstInk.left - W * 0.075);
  const rx = Math.min(W * 0.915, lastInk.right + W * 0.075);
  const room = Math.min(firstInk.left - W * 0.02, W * 0.98 - lastInk.right);
  const friend = Math.min(H * 0.14, room * 1.45);
  drawAnimal(ctx, leftAnimal, lx, back(lx) + H * 0.02, friend * 0.93, p, { flip: true, ...lo(s) });
  drawAnimal(ctx, animal, rx, back(rx) + H * 0.02, friend, p, lo(s));
  const front = hills(ctx, f, [{ y: 0.74, amp: 0.03, freq: 0.8, phase: 2.2, color: grass(p, 0.62) }], 5)[0]!;
  meadow(ctx, f, front, [W * 0.05, W * 0.17, W * 0.83, W * 0.95], { seed: 9 });
  butterfly(ctx, W * 0.2, H * 0.3, W * 0.03, p.accent, -0.3);
  butterfly(ctx, W * 0.8, H * 0.27, W * 0.026, SCENE.sky, 0.35);
  bee(ctx, W * 0.66, H * 0.36, W * 0.026, -0.2);
}

// ------------------------------------------------------------ 7. Namnet med egenskaper

function traitsDesign(ctx: Ctx, s: KidsScene): void {
  const { f, p } = s;
  const { W, H } = f;
  paper(ctx, f, p.bg);
  let letters = nameLetters(s.name, s.lang, 10);
  if (!letters.length) letters = ["N", "I", "L", "S"];
  const n = letters.length;
  const tones = [p.main, p.accent, mix(p.main, p.ink, 0.25), mix(p.accent, p.main, 0.5)];
  bunting(ctx, W * 0.06, H * 0.035, W * 0.94, H * 0.035, H * 0.045, n, tones, {
    letters,
    flagH: 0.12,
    patterns: false,
    maxFlagW: W * 0.16,
  });
  const words = traitsFor(letters, parseTraits(s.list), s.lang);
  const top = H * 0.22;
  const avail = H * 0.6;
  const tile = Math.min(H * 0.11, avail / (n * 1.26));
  const gap = tile * 0.26;
  const blockH = n * tile + (n - 1) * gap;
  const y0 = top + (avail - blockH) / 2;
  const x = W * 0.13;
  const icons: Array<(cx: number, cy: number, sz: number) => void> = [
    (cx, cy, sz) => star(ctx, cx, cy, sz * 1.1, SCENE.yellow),
    (cx, cy, sz) => heart(ctx, cx, cy + sz * 0.15, sz * 1.5, p.accent),
    (cx, cy, sz) => {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        fillEllipse(ctx, cx + Math.cos(a) * sz * 0.55, cy + Math.sin(a) * sz * 0.55, sz * 0.45, sz * 0.24, "#FFFFFF", a);
      }
      circle(ctx, cx, cy, sz * 0.3, SCENE.gold);
    },
    (cx, cy, sz) => sun(ctx, cx, cy, sz * 0.55, SCENE.sun, false),
  ];
  const textMax = W * 0.62 - tile * 1.3;
  letters.forEach((ch, i) => {
    const y = y0 + i * (tile + gap);
    ctx.save();
    ctx.translate(x + tile / 2, y + tile / 2);
    ctx.rotate((i % 2 ? 1 : -1) * 0.06);
    roundRect(ctx, -tile / 2, -tile / 2, tile, tile, tile * 0.26);
    ctx.fillStyle = tones[i % tones.length]!;
    ctx.fill();
    grainOver(ctx, -tile / 2, -tile / 2, tile, tile, 0.2, i + 1, f.pxPerMm);
    drawText(ctx, ch, 0, tile * 0.04, { font: NAME_FONT, weight: 600, size: tile * 0.68, color: "#FFFFFF" });
    ctx.restore();
    const word = words[i] ?? "";
    if (word) {
      const t = drawText(ctx, word, x + tile * 1.3, y + tile * 0.53, {
        font: NAME_FONT,
        weight: 500,
        size: Math.min(tile * 0.62, Math.max(tile * 0.45, H * 0.03)),
        color: p.ink,
        align: "left",
        maxW: textMax,
      });
      icons[i % icons.length]!(x + tile * 1.3 + t.w + tile * 0.45, y + tile * 0.5, tile * 0.26);
    }
  });
  const animal = pickAnimal(s.animal, DESIGN_CHOICES.traits.animals, "rav");
  const ax = W * 0.8;
  const ab = H * 0.84;
  const ah = H * 0.2;
  const hand = handPoint(animal, ax, ab, ah);
  balloon(ctx, W * 0.87, H * 0.42, W * 0.1, p.accent, hand.x, hand.y);
  drawAnimal(ctx, animal, ax, ab, ah, p, lo(s));
  fillEllipse(ctx, hand.x, hand.y, W * 0.016, W * 0.013, furOf(animal));
  confetti(
    ctx,
    W,
    { x: W * 0.05, y: H * 0.2, w: W * 0.9, h: H * 0.62 },
    [rgba(p.main, 0.6), rgba(p.accent, 0.6), rgba(SCENE.yellow, 0.7)],
    16,
    4,
    [
      { x: x - W * 0.03, y: y0 - H * 0.02, w: W * 0.66, h: blockH + H * 0.04 },
      { x: W * 0.66, y: H * 0.3, w: W * 0.32, h: H * 0.56 },
    ],
  );
}

// ------------------------------------------------------------ 8. Mitt djur i urtiden

function dinoDesign(ctx: Ctx, s: KidsScene): void {
  const { f, p } = s;
  const { W, H } = f;
  const bg = mix(p.bg, "#F5EFE3", 0.5);
  paper(ctx, f, bg);
  sun(ctx, W * 0.17, H * 0.12, W * 0.05);
  volcano(ctx, W * 0.76, H * 0.6, W * 0.38, H * 0.2, "#CDBBA4", "#FFFFFF");
  const back = hills(ctx, f, [{ y: 0.6, amp: 0.02, freq: 0.9, phase: 2.3, color: "#C7D0B0" }], 2)[0]!;
  fern(ctx, W * 0.1, back(W * 0.1) + H * 0.01, H * 0.2, "#93A57F", -0.15);
  fern(ctx, W * 0.2, back(W * 0.2) + H * 0.01, H * 0.14, "#A7B78F", 0.2);
  const front = hills(ctx, f, [{ y: 0.72, amp: 0.025, freq: 0.7, phase: 0.6, color: "#DDE3CB" }], 4)[0]!;
  for (const [x, rot] of [
    [0.1, 0.5],
    [0.18, 0.4],
    [0.26, 0.35],
  ] as Array<[number, number]>) {
    footprint(ctx, W * x, front(W * x) + H * (0.07 - x * 0.12), W * 0.03, rgba("#93A57F", 0.55), rot);
  }
  drawAnimal(ctx, "dinosaurie", W * 0.5, front(W * 0.5) + H * 0.035, H * 0.33, { ...p, bg }, lo(s));
  egg(ctx, W * 0.77, front(W * 0.77) + H * 0.005, W * 0.085, "#F3E7D2", "#D9A548");
  egg(ctx, W * 0.85, front(W * 0.85) + H * 0.015, W * 0.07, "#EDE0EA", SCENE.sky);
  fern(ctx, W * 0.94, front(W * 0.94) + H * 0.02, H * 0.15, "#93A57F", -0.25);
  const letter = firstLetter(s.name, s.lang, "D");
  const letterPal: KidsPalette = { ...p, bg, main: mix("#E4B46F", p.main, 0.35) };
  drawLetter(ctx, letter, { x: W * 0.35, y: H * 0.09, w: W * 0.3, h: H * 0.22 }, { fill: s.pattern, palette: letterPal, seed: 3, ...lo(s) });
  flyingBird(ctx, W * 0.75, H * 0.16, W * 0.018, rgba(p.ink, 0.55));
  flyingBird(ctx, W * 0.82, H * 0.19, W * 0.013, rgba(p.ink, 0.55));
}

// ------------------------------------------------------------ 9. Alfabetet runt havet

/** Placerar bokstäver runt en cirkel med radien R så att de får lika mycket
 *  luft, även breda (W) och stora (namnets). sizes: bredd och höjd i
 *  versalhöjder. Ger vinkeln för varje bokstav och versalhöjden k (px), högst
 *  maxK. Den första bokstaven står överst. */
export function ringSpots(sizes: Array<{ w: number; h: number }>, R: number, maxK: number): Array<{ a: number; k: number }> {
  const n = sizes.length;
  let angles = sizes.map((_, i) => -Math.PI / 2 + (i * Math.PI * 2) / n);
  let k = maxK;
  const AIR = 0.3;
  for (let round = 0; round < 6; round++) {
    // Platsen längs cirkeln: bredden överst och nederst, höjden på sidorna.
    const need = sizes.map((z, i) => Math.abs(Math.sin(angles[i]!)) * z.w + Math.abs(Math.cos(angles[i]!)) * z.h + AIR);
    const total = need.reduce((a, b) => a + b, 0);
    k = Math.min(maxK, (2 * Math.PI * R) / total);
    const unit = (Math.PI * 2) / total;
    let at = -Math.PI / 2;
    angles = need.map((w, i) => {
      if (i) at += ((need[i - 1]! + w) / 2) * unit;
      return at;
    });
  }
  return angles.map((a) => ({ a, k }));
}

function abcSeaDesign(ctx: Ctx, s: KidsScene): void {
  const { f, p } = s;
  const { W, H } = f;
  const landscape = W > H;
  paper(ctx, f, p.bg);
  const cx = W / 2;
  const cy = landscape ? H * 0.45 : H * 0.43;
  const R = landscape ? H * 0.34 : Math.min(W * 0.37, H * 0.3);
  const abc = ALPHABETS[s.lang];
  const hits = alphabetHits(s.name, s.lang);
  const water = R * 0.78;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, water, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "#EAF1F1";
  ctx.fillRect(cx - water, cy - water, water * 2, water * 2);
  waves(
    ctx,
    f,
    [
      { y: (cy - water * 0.15) / H, amp: 0.006, freq: 6, phase: 0, color: "#CFE0E3" },
      { y: (cy + water * 0.45) / H, amp: 0.005, freq: 5, phase: 1, color: "#BCD3D7" },
    ],
    cx - water,
    cx + water,
    cy + water,
  );
  seaweed(ctx, cx - water * 0.6, cy + water * 0.95, water * 0.45, "#93AA90");
  seaweed(ctx, cx - water * 0.48, cy + water * 0.97, water * 0.3, "#A9BDA6");
  seaweed(ctx, cx + water * 0.62, cy + water * 0.95, water * 0.38, "#93AA90");
  star(ctx, cx + water * 0.4, cy + water * 0.78, water * 0.09, SCENE.coral, 5, 0.2);
  ctx.restore();
  // Namnets bokstäver är större och har starkare färg; resten av alfabetet är
  // ljusare. Väljer kunden ett eget mönster får alla bokstäver det.
  const tones = [p.main, p.accent, mix(p.second, p.main, 0.35), mix(p.main, p.ink, 0.2)].map((c) => tint(c, 0.28));
  const strong = boldLetter(p, mix(p.accent, p.ink, 0.12));
  const BIG = 1.3;
  const spots = ringSpots(abc.map((ch) => ({ w: (inkWidth(ch) / capHeight()) * (hits.has(ch) ? BIG : 1), h: hits.has(ch) ? BIG : 1 })), R, R * 0.23);
  abc.forEach((ch, i) => {
    const { a, k } = spots[i]!;
    const x = cx + Math.cos(a) * R;
    const y = cy + Math.sin(a) * R;
    const hit = hits.has(ch);
    const h = hit ? k * BIG : k;
    const tone = tones[i % 4]!;
    drawLetter(ctx, ch, { x: x - h, y: y - h / 2, w: h * 2, h }, {
      fill: s.onePattern ? s.pattern : hit ? "flowers" : "solid",
      palette: hit ? strong : { ...p, main: tone, second: tint(tone, 0.32), soft: tint(tone, 0.3), accent: tint(tone, 0.6) },
      seed: i,
      shadow: hit,
      edge: hit,
      px: h / capHeight(),
      ...lo(s),
    });
  });
  drawAnimal(ctx, "val", cx, cy + water * 0.12, water * 0.68, p, lo(s));
  fish(ctx, cx - water * 0.55, cy - water * 0.35, water * 0.17, SCENE.yellow);
  fish(ctx, cx + water * 0.6, cy - water * 0.15, water * 0.14, SCENE.coral, true);
  for (const [dx, dy, r] of [
    [-0.2, -0.55, 0.035],
    [-0.12, -0.68, 0.022],
    [0.28, -0.5, 0.026],
    [0.36, -0.64, 0.016],
  ] as Array<[number, number, number]>) {
    bubble(ctx, cx + dx * water, cy + dy * water, r * water * 2, "rgba(255,255,255,0.95)");
  }
  const corners: Array<[number, number]> = landscape
    ? [
        [0.07, 0.12],
        [0.93, 0.1],
        [0.08, 0.8],
        [0.92, 0.82],
        [0.18, 0.5],
        [0.82, 0.45],
      ]
    : [
        [0.1, 0.1],
        [0.9, 0.09],
        [0.08, 0.72],
        [0.92, 0.73],
      ];
  for (const [x, y] of corners) bubble(ctx, W * x, H * y, Math.min(W, H) * 0.014, rgba(SCENE.sky, 0.7));
  if (landscape) {
    fish(ctx, W * 0.13, H * 0.32, H * 0.06, SCENE.coral);
    fish(ctx, W * 0.86, H * 0.62, H * 0.05, SCENE.yellow, true);
    seaweed(ctx, W * 0.06, H * 0.98, H * 0.22, "#A9BDA6");
    seaweed(ctx, W * 0.94, H * 0.98, H * 0.18, "#93AA90");
  }
}

// ------------------------------------------------------------ 10. ABC med vänner

function abcFriendsDesign(ctx: Ctx, s: KidsScene): void {
  const { f, p } = s;
  const { W, H } = f;
  const landscape = W >= H;
  paper(ctx, f, p.bg);
  bunting(ctx, f.ox - W * 0.02, H * 0.015, f.ox + f.OW + W * 0.02, H * 0.015, H * 0.045, landscape ? 13 : 9, [
    p.main,
    mix("#BFCBB0", p.second, 0.35),
    mix("#EBC3A1", p.second, 0.35),
    tint(p.accent, 0.2),
  ], { flagH: landscape ? 0.075 : 0.1 });
  const abc = ALPHABETS[s.lang];
  const hits = alphabetHits(s.name, s.lang);
  const cols = landscape ? Math.ceil(abc.length / 3) : 6;
  const rows = Math.ceil(abc.length / cols);
  const cell = landscape ? Math.min((W * 0.8) / cols, (H * 0.42) / rows) : Math.min((W * 0.82) / cols, (H * 0.5) / rows);
  // Raderna får plats med ringen och prickarna på Å, Ä och Ö.
  const pitch = cell * (landscape ? 1.15 : 1.07);
  const x0 = (W - cols * cell) / 2;
  const y0 = landscape ? H * 0.145 : H * 0.112;
  const fills = letterPatterns(s).slice(0, 3);
  // Alla bokstäver är lika höga (W, M och Å med samma storlek som de andra).
  const px = commonPx(abc, cell * 0.98, cell * 0.76);
  const cap = capHeight() * px;
  const strong = [boldLetter(p, shade(p.main, 0.12)), boldLetter(p, p.accent)];
  const quiet: KidsPalette = {
    ...p,
    main: mix(p.second, p.bg, 0.2),
    second: mix(p.second, p.bg, 0.55),
    soft: mix(p.second, p.bg, 0.5),
    accent: mix(p.main, p.bg, 0.45),
  };
  let k = 0;
  abc.forEach((ch, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, abc.length - row * cols);
    const rowX0 = x0 + ((cols - inRow) * cell) / 2;
    const x = rowX0 + (i % cols) * cell;
    const y = y0 + row * pitch;
    const hit = hits.has(ch);
    // Namnets bokstäver i starka färger, resten av alfabetet i en ljus ton.
    // Väljer kunden ett eget mönster får alla bokstäver det.
    drawLetter(ctx, ch, { x, y: y + cell * 0.9 - cap, w: cell, h: cap }, {
      fill: hit ? fills[k % fills.length] : s.onePattern ? s.pattern : "solid",
      palette: hit ? strong[k % 2]! : quiet,
      seed: i,
      shadow: hit,
      edge: hit,
      px,
      ...lo(s),
    });
    if (hit) {
      circle(ctx, x + cell / 2, y + cell * 1.0, cell * 0.035, p.accent);
      k++;
    }
  });
  const hillY = landscape ? 0.7 : 0.735;
  const back = hills(ctx, f, [{ y: hillY, amp: landscape ? 0.05 : 0.03, freq: landscape ? 1.4 : 1.1, phase: 0.2, color: grass(p, 0.6) }], 2)[0]!;
  const a = landscape ? H * 0.2 : W * 0.15;
  const spots: Array<[KidsAnimal, number, number]> = landscape
    ? [
        ["kanin", 0.075, 1],
        ["rav", 0.2, 0.7],
        ["uggla", 0.79, 0.65],
        ["nalle", 0.925, 1],
      ]
    : [
        ["kanin", 0.12, 1],
        ["rav", 0.3, 0.7],
        ["uggla", 0.7, 0.65],
        ["nalle", 0.88, 1],
      ];
  for (const [animal, x, sc] of spots) drawAnimal(ctx, animal, W * x, back(W * x) + a * 0.15, a * sc, p, lo(s));
  meadow(ctx, f, back, landscape ? [W * 0.3, W * 0.38, W * 0.62, W * 0.7] : [W * 0.42, W * 0.58], {
    seed: 11,
    colors: [p.main, SCENE.yellow],
    s: Math.min(W, H) * 0.018,
  });
  butterfly(ctx, W * (landscape ? 0.32 : 0.44), H * (landscape ? 0.6 : 0.68), Math.min(W, H) * 0.034, p.accent, -0.3);
  butterfly(ctx, W * (landscape ? 0.68 : 0.57), H * (landscape ? 0.61 : 0.69), Math.min(W, H) * 0.03, mix(SCENE.sky, p.main, 0.4), 0.3);
}

export const DESIGNS: Record<KidsDesign, (ctx: Ctx, s: KidsScene) => void> = {
  meadow: meadowDesign,
  sunrise: sunriseDesign,
  rainbow: rainbowDesign,
  siblings: siblingsDesign,
  balloons: balloonsDesign,
  nameAnimals: nameAnimalsDesign,
  traits: traitsDesign,
  dino: dinoDesign,
  abcSea: abcSeaDesign,
  abcFriends: abcFriendsDesign,
};
