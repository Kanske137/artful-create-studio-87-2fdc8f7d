// Djurvänner i samma stil: mjuka platta former, rosiga kinder och korn.
// Varje djur ritas i en ruta som är 100 enheter hög; (0, 100) är mitten av
// fötterna. Posen "peek" ritar bara huvudet, för att titta fram bakom något.
import { ctx2d, circle, ellipsePath, fillEllipse, grainOver, makeCanvas, type Ctx } from "./canvas";
import { mix, rgba, shade, type KidsPalette } from "./colors";
import { KIDS_ANIMAL_IDS, type KidsAnimal } from "./ids";
export { KIDS_ANIMAL_IDS, type KidsAnimal };


/** Djur som kan sitta på marken eller på en bokstav. */
export const SITTING_ANIMALS: KidsAnimal[] = ["nalle", "kanin", "rav", "uggla", "igelkott", "elefant", "lejon", "giraff", "dinosaurie"];
/** Djur med ett huvud som kan titta fram bakom en bokstav. */
export const PEEK_ANIMALS: KidsAnimal[] = ["nalle", "kanin", "rav", "uggla", "igelkott", "elefant", "lejon", "giraff"];

const INK = "#3B2E28";
type Pose = "sit" | "peek";

function eyes(g: Ctx, x1: number, x2: number, y: number, r: number): void {
  circle(g, x1, y, r, INK);
  circle(g, x2, y, r, INK);
  circle(g, x1 + r * 0.35, y - r * 0.35, r * 0.32, "#FFFFFF");
  circle(g, x2 + r * 0.35, y - r * 0.35, r * 0.32, "#FFFFFF");
}
function happyEyes(g: Ctx, x1: number, x2: number, y: number, r: number): void {
  g.strokeStyle = INK;
  g.lineWidth = r * 0.55;
  g.lineCap = "round";
  for (const x of [x1, x2]) {
    g.beginPath();
    g.arc(x, y + r * 0.5, r, Math.PI * 1.15, Math.PI * 1.85);
    g.stroke();
  }
}
function cheeks(g: Ctx, x1: number, x2: number, y: number, r: number, color: string): void {
  fillEllipse(g, x1, y, r, r * 0.75, rgba(color, 0.55));
  fillEllipse(g, x2, y, r, r * 0.75, rgba(color, 0.55));
}
function smile(g: Ctx, x: number, y: number, w: number, lw = 1.1): void {
  g.strokeStyle = INK;
  g.lineWidth = lw;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(x, y - w * 0.4);
  g.lineTo(x, y);
  g.moveTo(x - w, y - w * 0.15);
  g.quadraticCurveTo(x - w * 0.5, y + w * 0.6, x, y);
  g.quadraticCurveTo(x + w * 0.5, y + w * 0.6, x + w, y - w * 0.15);
  g.stroke();
}

// ------------------------------------------------------------ nalle
function bearHead(g: Ctx, p: KidsPalette, fur: string, light: string, noEars = false): void {
  if (!noEars) {
    circle(g, -19, 12, 10, fur);
    circle(g, 19, 12, 10, fur);
    circle(g, -19, 13, 5.6, mix(light, p.accent, 0.35));
    circle(g, 19, 13, 5.6, mix(light, p.accent, 0.35));
  }
  fillEllipse(g, 0, 29, 25, 21.5, fur);
  fillEllipse(g, 0, 36, 10.5, 7.8, light);
  fillEllipse(g, 0, 32.4, 3.8, 2.7, INK);
  smile(g, 0, 37, 2.6, 1.05);
  eyes(g, -9.5, 9.5, 26.5, 2.4);
  cheeks(g, -16, 16, 34, 4.2, p.accent);
}
function bear(g: Ctx, p: KidsPalette, pose: Pose): void {
  const fur = "#C79166";
  const light = "#EFD7BB";
  const pad = mix(light, p.accent, 0.25);
  if (pose === "peek") return bearHead(g, p, fur, light);
  circle(g, -19, 12, 10, fur);
  circle(g, 19, 12, 10, fur);
  circle(g, -19, 13, 5.6, mix(light, p.accent, 0.35));
  circle(g, 19, 13, 5.6, mix(light, p.accent, 0.35));
  fillEllipse(g, 0, 69, 26, 27, fur);
  fillEllipse(g, 0, 73, 16, 17, light);
  fillEllipse(g, -23, 64, 8, 13.5, shade(fur, 0.06), 0.45);
  fillEllipse(g, 23, 64, 8, 13.5, shade(fur, 0.06), -0.45);
  fillEllipse(g, -15, 92, 12.5, 8.5, fur);
  fillEllipse(g, 15, 92, 12.5, 8.5, fur);
  fillEllipse(g, -15, 93, 6.5, 4.6, pad);
  fillEllipse(g, 15, 93, 6.5, 4.6, pad);
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) circle(g, s * 15 + k * 4.2, 88, 1.5, pad);
  bearHead(g, p, fur, light, true);
}

// ------------------------------------------------------------ kanin
function bunny(g: Ctx, p: KidsPalette, pose: Pose): void {
  const fur = "#D9CCBC";
  const light = "#F7F2EB";
  const inner = mix("#F2C9C0", p.accent, 0.3);
  const head = () => {
    fillEllipse(g, -9.5, 17, 6.8, 21, fur, -0.12);
    fillEllipse(g, 9.5, 17, 6.8, 21, fur, 0.12);
    fillEllipse(g, -9.5, 18, 3.4, 15, inner, -0.12);
    fillEllipse(g, 9.5, 18, 3.4, 15, inner, 0.12);
    fillEllipse(g, 0, 45, 20, 17.5, fur);
    fillEllipse(g, 0, 51, 9, 6.2, light);
    g.beginPath();
    g.moveTo(-2.4, 48.3);
    g.lineTo(2.4, 48.3);
    g.lineTo(0, 51);
    g.closePath();
    g.fillStyle = mix(inner, "#C9787A", 0.4);
    g.fill();
    smile(g, 0, 53.3, 2.1, 0.95);
    eyes(g, -7.5, 7.5, 43, 2.2);
    cheeks(g, -13, 13, 49.5, 3.6, p.accent);
  };
  if (pose === "peek") return head();
  fillEllipse(g, 0, 75, 23, 24, fur);
  fillEllipse(g, 0, 79, 14.5, 15.5, light);
  fillEllipse(g, -12, 70, 5.8, 8.5, shade(fur, 0.05), 0.25);
  fillEllipse(g, 12, 70, 5.8, 8.5, shade(fur, 0.05), -0.25);
  fillEllipse(g, -12, 95, 13, 6, fur);
  fillEllipse(g, 12, 95, 13, 6, fur);
  fillEllipse(g, -14, 95.5, 6.5, 3.2, inner);
  fillEllipse(g, 14, 95.5, 6.5, 3.2, inner);
  head();
}

// ------------------------------------------------------------ räv
function fox(g: Ctx, p: KidsPalette, pose: Pose): void {
  const fur = "#D9783E";
  const white = "#FAF3EA";
  const dark = "#4A3128";
  const head = () => {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 22, 24);
      g.quadraticCurveTo(s * 20, 4, s * 13, 1);
      g.quadraticCurveTo(s * 8, 9, s * 5, 17);
      g.closePath();
      g.fillStyle = fur;
      g.fill();
      g.beginPath();
      g.moveTo(s * 18, 20);
      g.quadraticCurveTo(s * 17, 8, s * 13, 6);
      g.quadraticCurveTo(s * 10, 12, s * 9, 17);
      g.closePath();
      g.fillStyle = dark;
      g.fill();
    }
    g.beginPath();
    g.moveTo(-25, 33);
    g.quadraticCurveTo(-24, 14, 0, 14);
    g.quadraticCurveTo(24, 14, 25, 33);
    g.quadraticCurveTo(16, 45, 0, 49);
    g.quadraticCurveTo(-16, 45, -25, 33);
    g.fillStyle = fur;
    g.fill();
    g.beginPath();
    g.moveTo(-25, 33);
    g.quadraticCurveTo(-12, 31, -3, 38);
    g.quadraticCurveTo(0, 40, 3, 38);
    g.quadraticCurveTo(12, 31, 25, 33);
    g.quadraticCurveTo(16, 45, 0, 49);
    g.quadraticCurveTo(-16, 45, -25, 33);
    g.fillStyle = white;
    g.fill();
    fillEllipse(g, 0, 45.5, 3.2, 2.4, dark);
    happyEyes(g, -10, 10, 28.5, 3.2);
    cheeks(g, -16.5, 16.5, 36.5, 3.6, p.accent);
  };
  if (pose === "peek") return head();
  g.beginPath();
  g.moveTo(14, 90);
  g.bezierCurveTo(44, 96, 50, 66, 40, 50);
  g.bezierCurveTo(36, 62, 30, 74, 12, 76);
  g.closePath();
  g.fillStyle = fur;
  g.fill();
  g.beginPath();
  g.moveTo(44, 60);
  g.bezierCurveTo(46, 54, 43, 50, 40, 50);
  g.bezierCurveTo(38, 56, 37, 60, 36, 64);
  g.quadraticCurveTo(40, 64, 44, 60);
  g.fillStyle = white;
  g.fill();
  fillEllipse(g, 0, 70, 20.5, 26, fur);
  fillEllipse(g, 0, 64, 11, 15, white);
  for (const s of [-1, 1]) {
    fillEllipse(g, s * 8.5, 86, 6.2, 11, fur);
    fillEllipse(g, s * 8.5, 94, 6.6, 4.6, dark);
  }
  head();
}

// ------------------------------------------------------------ uggla
function owl(g: Ctx, p: KidsPalette, pose: Pose): void {
  const body = "#A57C59";
  const wing = "#86603F";
  const belly = "#F0E2CD";
  const disc = "#F4EADC";
  const beak = "#E2A94C";
  const face = () => {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 13, 24);
      g.quadraticCurveTo(s * 25, 18, s * 26, 6);
      g.quadraticCurveTo(s * 18, 12, s * 6, 20);
      g.closePath();
      g.fillStyle = body;
      g.fill();
    }
    fillEllipse(g, 0, 40, 26.5, 24, body);
    circle(g, -10.6, 38, 11, disc);
    circle(g, 10.6, 38, 11, disc);
    circle(g, -10.6, 38, 6.2, INK);
    circle(g, 10.6, 38, 6.2, INK);
    circle(g, -8.6, 36, 2, "#FFFFFF");
    circle(g, 12.6, 36, 2, "#FFFFFF");
    g.beginPath();
    g.moveTo(-3.6, 45);
    g.lineTo(3.6, 45);
    g.lineTo(0, 51);
    g.closePath();
    g.fillStyle = beak;
    g.fill();
    cheeks(g, -19, 19, 49, 3.4, p.accent);
  };
  if (pose === "peek") return face();
  fillEllipse(g, 0, 62, 27, 33, body);
  fillEllipse(g, 0, 70, 17, 22, belly);
  g.strokeStyle = rgba(shade(belly, 0.3), 0.7);
  g.lineWidth = 1.2;
  g.lineCap = "round";
  for (let row = 0; row < 4; row++) {
    const y = 58 + row * 8.5;
    const n = row % 2 ? 3 : 4;
    for (let k = 0; k < n; k++) {
      const x = -((n - 1) * 7) / 2 + k * 7;
      g.beginPath();
      g.arc(x, y, 3, Math.PI * 0.15, Math.PI * 0.85);
      g.stroke();
    }
  }
  fillEllipse(g, -25, 64, 9, 21, wing, 0.22);
  fillEllipse(g, 25, 64, 9, 21, wing, -0.22);
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) fillEllipse(g, s * 9 + k * 3.4, 95.5, 2, 3.4, beak);
  face();
}

// ------------------------------------------------------------ igelkott
function hedgehog(g: Ctx, p: KidsPalette, pose: Pose): void {
  const spine = "#8F6E57";
  const tip = "#B8977C";
  const face = "#F0DCC3";
  const dark = "#5E4536";
  const spikes = (cx: number, cy: number, rx: number, ry: number, n: number, len: number, from: number, to: number) => {
    // Taggig kupol: en ring av spetsiga taggar runt en oval.
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = from + ((to - from) * i) / n;
      const a2 = from + ((to - from) * (i + 0.5)) / n;
      const x1 = cx + Math.cos(a) * rx;
      const y1 = cy + Math.sin(a) * ry;
      if (i === 0) g.moveTo(x1, y1);
      else g.lineTo(x1, y1);
      if (i < n) g.lineTo(cx + Math.cos(a2) * (rx + len), cy + Math.sin(a2) * (ry + len));
    }
    g.lineTo(cx, cy + ry * 0.5);
    g.closePath();
    g.fillStyle = spine;
    g.fill();
    for (let i = 0; i < n; i += 2) {
      const a2 = from + ((to - from) * (i + 0.5)) / n;
      circle(g, cx + Math.cos(a2) * (rx + len * 0.55), cy + Math.sin(a2) * (ry + len * 0.55), len * 0.16, tip);
    }
  };
  const head = (dy: number) => {
    // Ansiktet som en droppe med nosen nedåt.
    g.beginPath();
    g.moveTo(-20, 44 + dy);
    g.bezierCurveTo(-21, 28 + dy, -10, 24 + dy, 0, 24 + dy);
    g.bezierCurveTo(10, 24 + dy, 21, 28 + dy, 20, 44 + dy);
    g.bezierCurveTo(18, 56 + dy, 8, 64 + dy, 0, 68 + dy);
    g.bezierCurveTo(-8, 64 + dy, -18, 56 + dy, -20, 44 + dy);
    g.fillStyle = face;
    g.fill();
    circle(g, -15, 27 + dy, 5.5, face);
    circle(g, 15, 27 + dy, 5.5, face);
    circle(g, -15, 27.5 + dy, 2.8, mix(face, p.accent, 0.45));
    circle(g, 15, 27.5 + dy, 2.8, mix(face, p.accent, 0.45));
    circle(g, 0, 66 + dy, 3.6, dark);
    circle(g, -1, 65 + dy, 1, "#FFFFFF");
    eyes(g, -7.5, 7.5, 43 + dy, 2.3);
    cheeks(g, -12.5, 12.5, 51 + dy, 3.4, p.accent);
  };
  if (pose === "peek") {
    spikes(0, 44, 26, 22, 15, 9, Math.PI * 1.02, Math.PI * 1.98);
    return head(0);
  }
  spikes(0, 66, 33, 28, 19, 10, Math.PI * 0.92, Math.PI * 2.08);
  fillEllipse(g, 0, 80, 20, 15, mix(face, "#E2C9AC", 0.4));
  fillEllipse(g, -13, 94, 9, 5.5, dark);
  fillEllipse(g, 13, 94, 9, 5.5, dark);
  head(12);
}

// ------------------------------------------------------------ elefant
function elephant(g: Ctx, p: KidsPalette, pose: Pose): void {
  const skin = "#A8B6C6";
  const darker = shade(skin, 0.1);
  const ear = "#B9C5D2";
  const inner = mix("#F2C9C0", p.accent, 0.25);
  const head = () => {
    for (const s of [-1, 1]) {
      fillEllipse(g, s * 23, 30, 15, 19, ear, s * 0.15);
      fillEllipse(g, s * 24, 31, 9.5, 13, inner, s * 0.15);
    }
    fillEllipse(g, 0, 30, 20, 18.5, skin);
    // Snabeln: en mjuk båge som rullar upp sig i änden.
    g.strokeStyle = skin;
    g.lineCap = "round";
    g.lineWidth = 8.5;
    g.beginPath();
    g.moveTo(0, 38);
    g.bezierCurveTo(0, 50, 4, 56, 10, 55);
    g.stroke();
    circle(g, 11.5, 53, 4.6, skin);
    circle(g, 11.5, 53, 2.1, darker);
    g.strokeStyle = rgba(shade(skin, 0.25), 0.6);
    g.lineWidth = 1;
    for (const y of [44, 48]) {
      g.beginPath();
      g.moveTo(-3.5, y);
      g.lineTo(3.5, y + 0.6);
      g.stroke();
    }
    eyes(g, -8.5, 8.5, 27, 2.3);
    cheeks(g, -13.5, 13.5, 35, 3.8, p.accent);
  };
  if (pose === "peek") return head();
  fillEllipse(g, 0, 72, 25, 25, skin);
  fillEllipse(g, 0, 77, 15, 15, mix(skin, "#FFFFFF", 0.3));
  for (const s of [-1, 1]) {
    fillEllipse(g, s * 13, 90, 9.5, 9, darker);
    for (const k of [-1, 0, 1]) circle(g, s * 13 + k * 3.6, 96.5, 1.6, "#EDE6DC");
  }
  head();
}

// ------------------------------------------------------------ lejon
function lion(g: Ctx, p: KidsPalette, pose: Pose): void {
  const fur = "#E3B566";
  const mane = "#C98A43";
  const face = "#EFC982";
  const muzzle = "#F8E6C4";
  const head = () => {
    // Manen: en mjuk krans av rundlar.
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      circle(g, Math.cos(a) * 21, 32 + Math.sin(a) * 20, 8.5, k % 2 ? mane : shade(mane, 0.06));
    }
    circle(g, 0, 32, 22, mane);
    circle(g, -13, 17, 5, face);
    circle(g, 13, 17, 5, face);
    circle(g, -13, 17.5, 2.5, mix(face, p.accent, 0.45));
    circle(g, 13, 17.5, 2.5, mix(face, p.accent, 0.45));
    fillEllipse(g, 0, 33, 16.5, 15, face);
    fillEllipse(g, -4.2, 40, 5.5, 4.2, muzzle);
    fillEllipse(g, 4.2, 40, 5.5, 4.2, muzzle);
    g.beginPath();
    g.moveTo(-3.2, 35);
    g.lineTo(3.2, 35);
    g.lineTo(0, 38.2);
    g.closePath();
    g.fillStyle = "#7A4A33";
    g.fill();
    eyes(g, -7, 7, 29, 2.2);
    cheeks(g, -11.5, 11.5, 37, 3.2, p.accent);
  };
  if (pose === "peek") return head();
  // Svans med tofs.
  g.strokeStyle = fur;
  g.lineCap = "round";
  g.lineWidth = 3.4;
  g.beginPath();
  g.moveTo(16, 88);
  g.bezierCurveTo(36, 90, 38, 72, 32, 62);
  g.stroke();
  circle(g, 31.5, 60, 5, mane);
  fillEllipse(g, 0, 72, 21, 24, fur);
  fillEllipse(g, 0, 76, 12.5, 15, muzzle);
  for (const s of [-1, 1]) {
    fillEllipse(g, s * 9, 87, 6.5, 11, fur);
    fillEllipse(g, s * 9, 94.5, 7, 4.4, shade(fur, 0.08));
  }
  head();
}

// ------------------------------------------------------------ giraff
function giraffe(g: Ctx, p: KidsPalette, pose: Pose): void {
  const coat = "#EDC37B";
  const spot = "#C98E52";
  const light = "#F7E6C6";
  const dark = "#6B4A35";
  const head = (dy: number) => {
    // Horn med knoppar och öron.
    for (const s of [-1, 1]) {
      g.strokeStyle = coat;
      g.lineCap = "round";
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(s * 4, 8 + dy);
      g.lineTo(s * 5, 1 + dy);
      g.stroke();
      circle(g, s * 5, 0.5 + dy, 2.4, dark);
      fillEllipse(g, s * 12, 9 + dy, 6, 3.2, coat, s * 0.45);
      fillEllipse(g, s * 12, 9 + dy, 3.2, 1.6, mix(light, p.accent, 0.4), s * 0.45);
    }
    fillEllipse(g, 0, 14 + dy, 11.5, 10.5, coat);
    fillEllipse(g, 0, 21 + dy, 9, 6.5, light);
    circle(g, -3, 20.5 + dy, 1.1, dark);
    circle(g, 3, 20.5 + dy, 1.1, dark);
    eyes(g, -5.5, 5.5, 12 + dy, 1.9);
    cheeks(g, -8.5, 8.5, 18 + dy, 2.6, p.accent);
  };
  if (pose === "peek") {
    // Halsen och huvudet, lite större (huvudet är litet).
    g.save();
    g.translate(0, 6);
    g.scale(1.6, 1.6);
    g.fillStyle = coat;
    g.fillRect(-5.5, 16, 11, 22);
    circle(g, -2, 27, 2.2, spot);
    circle(g, 2.5, 33, 1.8, spot);
    head(0);
    g.restore();
    return;
  }
  // Hals.
  g.beginPath();
  g.moveTo(-6, 20);
  g.lineTo(6, 20);
  g.lineTo(9, 62);
  g.lineTo(-9, 62);
  g.closePath();
  g.fillStyle = coat;
  g.fill();
  // Ben bakom kroppen.
  for (const x of [-13, -4, 6, 15]) {
    g.fillStyle = x > 0 ? shade(coat, 0.05) : coat;
    g.fillRect(x - 2.8, 70, 5.6, 25);
    fillEllipse(g, x, 96, 3.4, 2.4, dark);
  }
  fillEllipse(g, 1, 70, 21, 13.5, coat);
  // Svans.
  g.strokeStyle = coat;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(20, 66);
  g.quadraticCurveTo(26, 72, 24, 80);
  g.stroke();
  circle(g, 24, 81, 2.2, dark);
  // Fläckar.
  for (const [x, y, r] of [
    [-2, 30, 2.4],
    [3, 40, 2.8],
    [-3, 50, 2.6],
    [-12, 68, 3.4],
    [-1, 66, 3.8],
    [11, 70, 3.2],
    [4, 76, 2.4],
  ] as Array<[number, number, number]>) {
    circle(g, x, y, r, spot);
  }
  head(4);
}

// ------------------------------------------------------------ val
function whale(g: Ctx, p: KidsPalette): void {
  const blue = "#7595B5";
  const belly = "#E1E9F1";
  const water = "#B9D0E4";
  g.fillStyle = water;
  for (const [x, y, sc] of [
    [-20, 30, 0.9],
    [-12, 22, 1.2],
    [-4, 30, 0.9],
  ] as Array<[number, number, number]>) {
    g.beginPath();
    g.moveTo(x, y - 7 * sc);
    g.bezierCurveTo(x + 4.5 * sc, y, x + 3.4 * sc, y + 4.6 * sc, x, y + 4.6 * sc);
    g.bezierCurveTo(x - 3.4 * sc, y + 4.6 * sc, x - 4.5 * sc, y, x, y - 7 * sc);
    g.fill();
  }
  g.fillStyle = blue;
  g.beginPath();
  g.moveTo(24, 82);
  g.bezierCurveTo(38, 78, 44, 66, 44, 54);
  g.lineTo(38, 54);
  g.bezierCurveTo(38, 64, 32, 70, 22, 70);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(41, 57);
  g.bezierCurveTo(34, 52, 28, 46, 30, 38);
  g.bezierCurveTo(36, 40, 40, 46, 42, 52);
  g.bezierCurveTo(45, 45, 50, 40, 57, 39);
  g.bezierCurveTo(58, 47, 52, 54, 44, 57);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(-46, 74);
  g.bezierCurveTo(-46, 50, -26, 40, -4, 40);
  g.bezierCurveTo(18, 40, 32, 56, 32, 74);
  g.bezierCurveTo(32, 90, 16, 98, -8, 98);
  g.bezierCurveTo(-32, 98, -46, 90, -46, 74);
  g.fill();
  g.save();
  g.clip();
  fillEllipse(g, -8, 104, 42, 19, belly);
  g.strokeStyle = rgba(shade(belly, 0.25), 0.8);
  g.lineWidth = 1.2;
  g.lineCap = "round";
  for (let k = 0; k < 6; k++) {
    g.beginPath();
    g.moveTo(-36 + k * 11, 89);
    g.lineTo(-34 + k * 11, 97);
    g.stroke();
  }
  g.restore();
  fillEllipse(g, 8, 80, 8.5, 4.2, shade(blue, 0.12), -0.6);
  circle(g, -26, 66, 2.6, INK);
  circle(g, -25.2, 65.2, 0.9, "#FFFFFF");
  fillEllipse(g, -33, 74, 4, 3, rgba(p.accent, 0.55));
  g.strokeStyle = INK;
  g.lineWidth = 1.1;
  g.beginPath();
  g.arc(-37, 70, 4.2, Math.PI * 0.25, Math.PI * 0.75);
  g.stroke();
}

// ------------------------------------------------------------ dinosaurie
function dino(g: Ctx, p: KidsPalette): void {
  const green = "#93AF8F";
  const belly = "#D8E4D2";
  const plate = "#E4B46F";
  const pts: Array<[number, number]> = [
    [-12, 44],
    [-4, 52],
    [6, 52],
    [16, 53],
    [26, 57],
    [35, 64],
    [43, 72],
  ];
  g.fillStyle = plate;
  pts.forEach(([x, y], i) => {
    const s = 5.5 - Math.abs(i - 3) * 0.6;
    g.beginPath();
    g.moveTo(x - s, y + 2);
    g.quadraticCurveTo(x, y - s * 2.1, x + s, y + 2);
    g.closePath();
    g.fill();
  });
  g.beginPath();
  g.moveTo(22, 64);
  g.bezierCurveTo(40, 64, 50, 76, 56, 90);
  g.bezierCurveTo(44, 86, 34, 84, 20, 84);
  g.closePath();
  g.fillStyle = green;
  g.fill();
  fillEllipse(g, 4, 70, 26, 19, green);
  g.beginPath();
  g.moveTo(-16, 72);
  g.bezierCurveTo(-26, 60, -30, 46, -26, 36);
  g.lineTo(-12, 34);
  g.bezierCurveTo(-12, 46, -6, 56, 6, 60);
  g.closePath();
  g.fill();
  fillEllipse(g, -21, 29, 14.5, 11.5, green, -0.15);
  fillEllipse(g, 0, 78, 16, 9, belly);
  for (const x of [-12, -2, 12, 22]) {
    fillEllipse(g, x, 88, 5.5, 9, x < 5 ? green : shade(green, 0.08));
    fillEllipse(g, x, 95.5, 5.6, 2.6, shade(green, 0.18));
  }
  for (const [x, y, r] of [
    [8, 62, 2.4],
    [16, 68, 1.8],
    [-4, 64, 1.6],
    [26, 74, 1.5],
  ] as Array<[number, number, number]>) {
    circle(g, x, y, r, shade(green, 0.12));
  }
  circle(g, -24, 26, 2.3, INK);
  circle(g, -23.2, 25.2, 0.8, "#FFFFFF");
  fillEllipse(g, -27, 33, 3.4, 2.4, rgba(p.accent, 0.55));
  g.strokeStyle = INK;
  g.lineWidth = 1.1;
  g.beginPath();
  g.arc(-30, 30, 4, Math.PI * 0.25, Math.PI * 0.75);
  g.stroke();
}

const DRAW: Record<KidsAnimal, (g: Ctx, p: KidsPalette, pose: Pose) => void> = {
  nalle: bear,
  kanin: bunny,
  rav: fox,
  uggla: owl,
  igelkott: hedgehog,
  elefant: elephant,
  lejon: lion,
  giraff: giraffe,
  val: (g, p) => whale(g, p),
  dinosaurie: (g, p) => dino(g, p),
};

/** Djurets päls (till tassar som håller i en kant). */
const FUR: Record<KidsAnimal, string> = {
  nalle: "#C79166",
  kanin: "#D9CCBC",
  rav: "#D9783E",
  uggla: "#86603F",
  igelkott: "#F0DCC3",
  elefant: "#A8B6C6",
  lejon: "#E3B566",
  giraff: "#EDC37B",
  val: "#7595B5",
  dinosaurie: "#93AF8F",
};

export function furOf(kind: KidsAnimal): string {
  return FUR[kind];
}

/** Hakans höjd (enheter) i posen peek: under den gömmer sig huvudet bakom
 *  bokstaven. */
const CHIN: Record<KidsAnimal, number> = {
  nalle: 50,
  kanin: 62,
  rav: 49,
  uggla: 64,
  igelkott: 66,
  elefant: 52,
  lejon: 56,
  giraff: 50,
  val: 98,
  dinosaurie: 40,
};
export function peekChin(kind: KidsAnimal): number {
  return CHIN[kind];
}

/** Var djuret håller i ett ballongsnöre (enheter i 100-rutan). */
export const HAND: Record<KidsAnimal, { x: number; y: number }> = {
  nalle: { x: 25, y: 66 },
  kanin: { x: 14, y: 72 },
  rav: { x: 14, y: 72 },
  uggla: { x: 26, y: 70 },
  igelkott: { x: 20, y: 82 },
  elefant: { x: 12, y: 55 },
  lejon: { x: 14, y: 74 },
  giraff: { x: 9, y: 46 },
  val: { x: 30, y: 60 },
  dinosaurie: { x: -10, y: 60 },
};

export interface AnimalOpts {
  pose?: Pose;
  flip?: boolean;
  shadow?: boolean;
  seed?: number;
  pxPerMm: number;
}

/** Ritar djuret med fötterna mitt i (cx, bottom), så högt som h, med korn. */
export function drawAnimal(ctx: Ctx, kind: KidsAnimal, cx: number, bottom: number, h: number, p: KidsPalette, o: AnimalOpts): { x: number; y: number; w: number; h: number } {
  const pose = o.pose ?? "sit";
  const s = h / 100;
  const W = Math.ceil(150 * s);
  const H = Math.ceil(112 * s);
  const c = makeCanvas(W, H);
  const g = ctx2d(c);
  g.translate(W / 2, 6 * s);
  g.scale(o.flip ? -s : s, s);
  DRAW[kind](g, p, pose);
  g.setTransform(1, 0, 0, 1, 0, 0);
  grainOver(g, 0, 0, W, H, 0.22, o.seed ?? 4, o.pxPerMm);
  if (o.shadow !== false && pose !== "peek") {
    ctx.fillStyle = rgba(shade(p.bg, 0.5), 0.16);
    ellipsePath(ctx, cx, bottom - h * 0.01, h * 0.34, h * 0.045);
    ctx.fill();
  }
  ctx.drawImage(c as unknown as CanvasImageSource, cx - W / 2, bottom - 100 * s - 6 * s);
  return { x: cx - W / 2, y: bottom - 106 * s, w: W, h: H };
}

/** Två tassar som håller i en kant (ritas ovanpå bokstaven). */
export function drawPaws(ctx: Ctx, kind: KidsAnimal, cx: number, y: number, h: number, spread = 0.3): void {
  const fur = FUR[kind];
  const r = h * 0.09;
  for (const s of [-1, 1]) {
    fillEllipse(ctx, cx + s * h * spread, y, r, r * 0.8, fur);
    ctx.strokeStyle = rgba(shade(fur, 0.35), 0.8);
    ctx.lineWidth = Math.max(1, r * 0.1);
    for (const k of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * h * spread + k * r * 0.3, y - r * 0.1);
      ctx.lineTo(cx + s * h * spread + k * r * 0.3, y + r * 0.5);
      ctx.stroke();
    }
  }
}

/** Punkt där djuret håller något, i duken (för ballongsnören). */
export function handPoint(kind: KidsAnimal, cx: number, bottom: number, h: number, flip = false): { x: number; y: number } {
  const s = h / 100;
  const hp = HAND[kind];
  return { x: cx + (flip ? -hp.x : hp.x) * s, y: bottom - (100 - hp.y) * s };
}
