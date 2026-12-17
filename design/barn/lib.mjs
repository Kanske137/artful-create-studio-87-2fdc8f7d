// Utforskning av barntavlor (bokstav + djur). Fristående renderare med @napi-rs/canvas.
import napiMod from "/tmp/rtools/node_modules/@napi-rs/canvas/index.js";
const napi = napiMod.default ?? napiMod;
export const { createCanvas, GlobalFonts, loadImage } = napi;

const F = "/tmp/rtools/node_modules/@fontsource";
// Typsnitt registrerade via GlobalFonts matchas fel (sista registrerade vikten vinner).
// Med BARN_SYSFONTS=1 används systeminstallerade typsnitt i stället, som matchar vikt och stil rätt.
function reg(pkg, file, family) {
  if (process.env.BARN_SYSFONTS === "1") return;
  try { GlobalFonts.registerFromPath(`${F}/${pkg}/files/${file}`, family); } catch {}
}
for (const w of [300, 400, 500, 600, 700, 800]) {
  for (const st of ["normal", "italic"]) {
    reg("fredoka", `fredoka-latin-${w}-${st}.woff2`, "Fredoka");
    reg("nunito", `nunito-latin-${w}-${st}.woff2`, "Nunito");
    reg("quicksand", `quicksand-latin-${w}-${st}.woff2`, "Quicksand");
    reg("baloo-2", `baloo-2-latin-${w}-${st}.woff2`, "Baloo 2");
    reg("cormorant-garamond", `cormorant-garamond-latin-${w}-${st}.woff2`, "Cormorant Garamond");
    reg("fraunces", `fraunces-latin-${w}-${st}.woff2`, "Fraunces");
    reg("playfair-display", `playfair-display-latin-${w}-${st}.woff2`, "Playfair Display");
    reg("montserrat", `montserrat-latin-${w}-${st}.woff2`, "Montserrat");
    reg("dancing-script", `dancing-script-latin-${w}-${st}.woff2`, "Dancing Script");
    reg("caveat", `caveat-latin-${w}-${st}.woff2`, "Caveat");
  }
}
reg("pacifico", "pacifico-latin-400-normal.woff2", "Pacifico");
reg("abril-fatface", "abril-fatface-latin-400-normal.woff2", "Abril Fatface");
reg("dm-serif-display", "dm-serif-display-latin-400-normal.woff2", "DM Serif Display");
reg("dm-serif-display", "dm-serif-display-latin-400-italic.woff2", "DM Serif Display");

// ------------------------------------------------------------ slump med frö
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// ------------------------------------------------------------ färger
export function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgba(h, a) {
  const [r, g, b] = hexToRgb(h);
  return `rgba(${r},${g},${b},${a})`;
}
export function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}
export const shade = (h, t) => mix(h, "#000000", t);
export const tint = (h, t) => mix(h, "#ffffff", t);

export const PALETTES = {
  salvia: { name: "Salvia", bg: "#F2F0E8", main: "#93AA90", second: "#DCCBB0", accent: "#D08B73", ink: "#3D4A3C", soft: "#E3E8DC" },
  sand: { name: "Sand", bg: "#F7F1E8", main: "#D6B48F", second: "#EAD9C2", accent: "#B98058", ink: "#5A4636", soft: "#EFE4D4" },
  dimbla: { name: "Dimblå", bg: "#EEF2F4", main: "#8EA8C0", second: "#CCD9E3", accent: "#E3AE98", ink: "#2F3E4C", soft: "#DFE7EE" },
  rosa: { name: "Rosa", bg: "#FAF1EE", main: "#E2A79E", second: "#F2D6CF", accent: "#A9676A", ink: "#5B3A3A", soft: "#F5E1DC" },
  ockra: { name: "Ockra", bg: "#F7F1E2", main: "#D9A548", second: "#EDD39C", accent: "#7F9A86", ink: "#4A3A24", soft: "#F1E5C8" },
  neutral: { name: "Neutral", bg: "#F4F1EC", main: "#BFB3A5", second: "#E3DCD2", accent: "#8C7D6D", ink: "#3A3631", soft: "#EAE5DD" },
};

// ------------------------------------------------------------ korn och papper
const grainCache = new Map();
export function grainCanvas(size = 256, seed = 7, density = 1) {
  const key = `${size}-${seed}-${density}`;
  if (grainCache.has(key)) return grainCache.get(key);
  const c = createCanvas(size, size);
  const g = c.getContext("2d");
  const img = g.createImageData(size, size);
  const r = rng(seed);
  for (let i = 0; i < size * size; i++) {
    const v = r();
    const a = v < 0.5 * density ? Math.floor(r() * 90) : 0;
    const shadeV = r() < 0.5 ? 0 : 255;
    img.data[i * 4] = shadeV; img.data[i * 4 + 1] = shadeV; img.data[i * 4 + 2] = shadeV; img.data[i * 4 + 3] = a;
  }
  g.putImageData(img, 0, 0);
  grainCache.set(key, c);
  return c;
}

/** Lägger korn över det som redan är ritat (bara där det finns färg). */
export function grainOver(ctx, x, y, w, h, alpha = 0.35, seed = 3) {
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.globalAlpha = alpha;
  const pat = ctx.createPattern(grainCanvas(256, seed), "repeat");
  ctx.fillStyle = pat;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

export function paper(ctx, w, h, bg, seed = 11) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = ctx.createPattern(grainCanvas(256, seed, 0.6), "repeat");
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  // mjuk vinjett
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.8);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(60,40,20,0.07)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// ------------------------------------------------------------ former
export function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2);
}
export function fillEllipse(ctx, x, y, rx, ry, color, rot = 0) {
  ellipse(ctx, x, y, rx, ry, rot);
  ctx.fillStyle = color;
  ctx.fill();
}
export function circle(ctx, x, y, r, color) {
  fillEllipse(ctx, x, y, r, r, color);
}
