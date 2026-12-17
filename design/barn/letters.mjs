import { createCanvas, rng, rgba, mix, shade, tint, grainOver } from "./lib.mjs";

/** Bokstavens mått och mask (svart på genomskinligt). */
export function glyph(ch, font, weight, px) {
  const m = createCanvas(4, 4).getContext("2d");
  m.font = `${weight} ${px}px "${font}"`;
  const t = m.measureText(ch);
  const left = t.actualBoundingBoxLeft, right = t.actualBoundingBoxRight;
  const asc = t.actualBoundingBoxAscent, desc = t.actualBoundingBoxDescent;
  const pad = Math.ceil(px * 0.06);
  const w = Math.ceil(left + right) + pad * 2, h = Math.ceil(asc + desc) + pad * 2;
  const c = createCanvas(w, h);
  const g = c.getContext("2d");
  g.font = m.font;
  g.fillStyle = "#000";
  g.textBaseline = "alphabetic";
  g.fillText(ch, pad + left, pad + asc);
  return { canvas: c, w, h, pad, inkW: left + right, inkH: asc + desc };
}

/** Bokstaven så stor som möjligt i rutan (w × h), centrerad. */
export function fitGlyph(ch, font, weight, w, h) {
  const probe = glyph(ch, font, weight, 1000);
  const px = Math.min(w / probe.inkW, h / probe.inkH) * 1000;
  return glyph(ch, font, weight, px);
}

// ------------------------------------------------------------ fyllningar
export const FILLS = {
  solid(g, w, h, p) {
    g.fillStyle = p.main;
    g.fillRect(0, 0, w, h);
  },
  stripes(g, w, h, p, seed = 1) {
    g.fillStyle = p.second;
    g.fillRect(0, 0, w, h);
    const band = Math.max(w, h) / 11;
    const r = rng(seed);
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(-Math.PI / 6);
    g.fillStyle = p.main;
    const L = Math.hypot(w, h);
    for (let x = -L; x < L; x += band * 2) {
      g.beginPath();
      const steps = 24;
      for (let i = 0; i <= steps; i++) {
        const y = -L + (2 * L * i) / steps;
        g.lineTo(x + Math.sin(i * 0.9 + r() * 0.4) * band * 0.06, y);
      }
      for (let i = steps; i >= 0; i--) {
        const y = -L + (2 * L * i) / steps;
        g.lineTo(x + band + Math.sin(i * 0.8 + 1.7) * band * 0.06, y);
      }
      g.closePath();
      g.fill();
    }
    g.restore();
  },
  dots(g, w, h, p) {
    g.fillStyle = p.main;
    g.fillRect(0, 0, w, h);
    const step = Math.max(w, h) / 9;
    const r = step * 0.2;
    g.fillStyle = tint(p.bg, 0.2);
    for (let row = -1, y = -step; y < h + step; y += step * 0.866, row++) {
      for (let x = (row % 2 ? step / 2 : 0) - step; x < w + step; x += step) {
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
    }
  },
  flowers(g, w, h, p, seed = 5) {
    g.fillStyle = p.soft;
    g.fillRect(0, 0, w, h);
    const r = rng(seed);
    const leaf = mix(p.main, "#6E8B63", 0.45);
    const S = Math.max(w, h);
    const items = [];
    // jämnt utspridda punkter (enkel poisson)
    const minD = S / 7.2;
    for (let tries = 0; tries < 4000 && items.length < 140; tries++) {
      const x = r() * w, y = r() * h;
      if (items.every((q) => Math.hypot(q.x - x, q.y - y) > minD)) items.push({ x, y });
    }
    // blad först
    for (const it of items) {
      for (let k = 0; k < 2; k++) {
        const a = r() * Math.PI * 2;
        const lx = it.x + Math.cos(a) * minD * 0.42, ly = it.y + Math.sin(a) * minD * 0.42;
        g.save();
        g.translate(lx, ly);
        g.rotate(a);
        g.beginPath();
        g.ellipse(0, 0, minD * 0.22, minD * 0.09, 0, 0, Math.PI * 2);
        g.fillStyle = leaf;
        g.fill();
        g.restore();
      }
    }
    const petals = [p.main, p.accent, "#FFFFFF", p.second];
    items.forEach((it, i) => {
      const col = petals[i % petals.length];
      const pr = minD * (0.13 + r() * 0.05);
      const rot = r() * Math.PI;
      for (let k = 0; k < 5; k++) {
        const a = rot + (k * Math.PI * 2) / 5;
        g.beginPath();
        g.ellipse(it.x + Math.cos(a) * pr, it.y + Math.sin(a) * pr, pr * 0.95, pr * 0.72, a, 0, Math.PI * 2);
        g.fillStyle = col;
        g.fill();
      }
      g.beginPath();
      g.arc(it.x, it.y, pr * 0.55, 0, Math.PI * 2);
      g.fillStyle = col === "#FFFFFF" ? p.accent : mix(col, "#F3D27A", 0.6);
      g.fill();
    });
  },
  balloon(g, w, h, p, seed = 2) {
    // folieballong: blank grundton med mjuka högdagrar
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, tint(p.main, 0.25));
    gr.addColorStop(0.5, p.main);
    gr.addColorStop(1, shade(p.main, 0.12));
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    for (const [x, y, rx, ry, a] of [[0.3, 0.22, 0.16, 0.07, 0.55], [0.72, 0.7, 0.1, 0.05, 0.3], [0.22, 0.6, 0.05, 0.12, 0.25]]) {
      const rg = g.createRadialGradient(w * x, h * y, 0, w * x, h * y, Math.max(w * rx, h * ry));
      rg.addColorStop(0, `rgba(255,255,255,${a})`);
      rg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = rg;
      g.beginPath(); g.ellipse(w * x, h * y, w * rx, h * ry, -0.5, 0, Math.PI * 2); g.fill();
    }
  },
  watercolor(g, w, h, p, seed = 9) {
    g.fillStyle = tint(p.main, 0.58);
    g.fillRect(0, 0, w, h);
    const r = rng(seed);
    const S = Math.max(w, h);
    const cols = [p.main, shade(p.main, 0.1), tint(p.main, 0.15), mix(p.main, p.accent, 0.4), mix(p.main, p.second, 0.5)];
    // pigmentfläckar
    for (let i = 0; i < 46; i++) {
      const x = r() * w, y = r() * h, rad = S * (0.08 + r() * 0.2);
      const c = cols[Math.floor(r() * cols.length)];
      const gr = g.createRadialGradient(x, y, rad * 0.1, x, y, rad);
      gr.addColorStop(0, rgba(c, 0.42));
      gr.addColorStop(0.55, rgba(c, 0.22));
      gr.addColorStop(0.85, rgba(c, 0.1));
      gr.addColorStop(1, rgba(c, 0));
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(x, y, rad, rad * (0.6 + r() * 0.5), r() * 3, 0, Math.PI * 2); g.fill();
    }
    // granulering: pigmentkorn som lägger sig i papperet
    const n = createCanvas(w, h);
    const ng = n.getContext("2d");
    const img = ng.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      if (r() < 0.05) {
        const [cr, cg, cb] = [0, 0, 0];
        img.data[i * 4] = cr; img.data[i * 4 + 1] = cg; img.data[i * 4 + 2] = cb;
        img.data[i * 4 + 3] = 18 + Math.floor(r() * 30);
      }
    }
    ng.putImageData(img, 0, 0);
    g.drawImage(n, 0, 0);
  },
};

/** Ritar en bokstav med fyllning, kant och mjuk skugga.
 *  box = {x, y, w, h}: bokstaven skalas in och centreras. */
export function drawLetter(ctx, ch, box, opts) {
  const { font = "Fredoka", weight = 600, fill = "solid", palette: p, seed = 3, shadow = true, edge = true } = opts;
  const gl = fitGlyph(ch, font, weight, box.w, box.h);
  const x = box.x + (box.w - gl.w) / 2, y = box.y + (box.h - gl.h) / 2;
  // fyllning maskad till bokstaven
  const c = createCanvas(gl.w, gl.h);
  const g = c.getContext("2d");
  FILLS[fill](g, gl.w, gl.h, p, seed);
  if (fill === "watercolor") {
    // pigment samlas i kanten
    const e = createCanvas(gl.w, gl.h);
    const eg = e.getContext("2d");
    eg.drawImage(gl.canvas, 0, 0);
    eg.globalCompositeOperation = "source-in";
    eg.fillStyle = shade(p.main, 0.22);
    eg.fillRect(0, 0, gl.w, gl.h);
    const inner = createCanvas(gl.w, gl.h);
    const ig = inner.getContext("2d");
    ig.filter = `blur(${Math.max(2, gl.w * 0.01)}px)`;
    ig.drawImage(gl.canvas, 0, 0);
    eg.globalCompositeOperation = "destination-out";
    eg.drawImage(inner, 0, 0);
    g.globalAlpha = 0.6;
    g.drawImage(e, 0, 0);
    g.globalAlpha = 1;
  }
  g.globalCompositeOperation = "destination-in";
  if (fill === "watercolor") {
    const rough = createCanvas(gl.w, gl.h);
    const rg = rough.getContext("2d");
    const rr = rng(seed + 11);
    const j = Math.max(1, gl.w * 0.006);
    for (let k = 0; k < 5; k++) {
      rg.globalAlpha = k === 0 ? 1 : 0.45;
      rg.drawImage(gl.canvas, (rr() - 0.5) * 2 * j, (rr() - 0.5) * 2 * j);
    }
    g.drawImage(rough, 0, 0);
  } else {
    g.drawImage(gl.canvas, 0, 0);
  }
  g.globalCompositeOperation = "source-over";
  grainOver(g, 0, 0, gl.w, gl.h, 0.28, seed + 2);
  if (shadow) {
    const s = createCanvas(gl.w, gl.h);
    const sg = s.getContext("2d");
    sg.drawImage(gl.canvas, 0, 0);
    sg.globalCompositeOperation = "source-in";
    sg.fillStyle = rgba(shade(p.main, 0.5), 0.16);
    sg.fillRect(0, 0, gl.w, gl.h);
    ctx.drawImage(s, x + gl.w * 0.018, y + gl.w * 0.026);
  }
  ctx.drawImage(c, x, y);
  if (edge && fill !== "watercolor") {
    // tunn ljus kant innanför (som tryckt)
    const k = createCanvas(gl.w, gl.h);
    const kg = k.getContext("2d");
    kg.drawImage(gl.canvas, 0, 0);
    kg.globalCompositeOperation = "source-in";
    kg.fillStyle = rgba(shade(p.main, 0.35), 0.5);
    kg.fillRect(0, 0, gl.w, gl.h);
    const inner = createCanvas(gl.w, gl.h);
    const ig = inner.getContext("2d");
    const off = Math.max(1, gl.w * 0.006);
    ig.drawImage(gl.canvas, off, off);
    kg.globalCompositeOperation = "destination-out";
    kg.drawImage(inner, 0, 0);
    ctx.globalAlpha = 0.5;
    ctx.drawImage(k, x, y);
    ctx.globalAlpha = 1;
  }
  return { x, y, w: gl.w, h: gl.h, pad: gl.pad, mask: gl.canvas };
}
