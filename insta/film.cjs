// Gemensamt för filmerna: ritning per bild rakt till ffmpeg, text, tidskurvor och pennspår.
const { spawn } = require('child_process');
const S = require('./studio.cjs');
const { createCanvas, loadImage, L, duk, spara, fs, Path2D } = S;
const W = 1080, H = 1920, FPS = 30;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const ut = (t) => { t = clamp(t); return 1 - Math.pow(1 - t, 3); };
const fas = (t, a, b) => clamp((t - a) / (b - a));
const studs = (t) => { t = clamp(t); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
/** Synlighet: in under [a, a+d], ut under [b-d, b]. */
const syn = (t, a, b = 1e9, d = 0.35) => Math.min(ease((t - a) / d), ease((b - t) / d));
async function film(utfil, sek, rita, { provbilder = null } = {}) {
  const c = createCanvas(W, H), x = c.getContext('2d'); const n = Math.round(sek * FPS);
  if (provbilder) { let k = 0; for (const t of provbilder) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, W, H); for (let f = rita.fran ? Math.round(t * FPS) : 0; f <= Math.round(t * FPS); f++) if (f === Math.round(t * FPS) || rita.minne) rita(x, f / FPS, f, f !== Math.round(t * FPS)); spara(c, `${utfil}-prov${k++}.jpg`, 95); } return; }
  const tmp = utfil.replace(/\.mp4$/, '.tmp.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-vf', 'scale=out_color_matrix=bt709', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const klar = new Promise((r, j) => ff.on('close', (k) => (k ? j(new Error('ffmpeg ' + k)) : r())));
  for (let f = 0; f < n; f++) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; rita(x, f / FPS, f, false); const buf = Buffer.from(c.data()); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await klar; fs.renameSync(tmp, utfil);
}
const { GlobalFonts } = require('@napi-rs/canvas'); GlobalFonts.registerFromPath('/home/claude/insta/typsnitt/cg-600.ttf', 'CormorantL'); GlobalFonts.registerFromPath('/home/claude/insta/typsnitt/cg-600i.ttf', 'CormorantLI');
const TDY = Number(process.env.TDY || 0);
const SERIF = 'CormorantL', SANS = 'Montserrat';
function rader(x, s, bredd) { const ut = []; for (const st of s.split('\n')) { let r = ''; for (const o of st.split(' ')) { const p = r ? r + ' ' + o : o; if (x.measureText(p).width > bredd && r) { ut.push(r); r = o; } else r = p; } ut.push(r); } return ut; }
/** Text i ett block; returnerar nederkanten. */
function text(x, s, px, y, { size = 60, font = SANS, weight = 500, italic = false, color = '#1B2740', align = 'left', alpha = 1, lh = 1.18, bredd = 920, ls = 0 } = {}) {
  if (alpha <= 0) return y; if (TDY && y < 640) y += TDY; x.save(); x.globalAlpha *= alpha; x.font = italic && font === SERIF ? `${size}px CormorantLI` : font === SERIF ? `${size}px CormorantL` : `${italic ? 'italic ' : ''}${weight} ${size}px ${font}`; x.fillStyle = color; x.textAlign = align; x.textBaseline = 'alphabetic'; x.letterSpacing = ls + 'px'; x.fontVariantCaps = 'normal';
  const rr = rader(x, s, bredd); rr.forEach((r, i) => x.fillText(r, px, y + i * size * lh)); x.restore(); return y + (rr.length - 1) * size * lh; }
const rubrik = (x, s, px, y, o = {}) => text(x, s, px, y, { font: SERIF, weight: 600, lh: 0.96, size: 120, ls: -1, ...o });
/** Spelar in alla pennstreck som en ritfunktion gör, i pixlar på duken. */
function spela(ctx) {
  const streck = []; let cur = []; let sub = null;
  const P = (a, b) => { const m = ctx.getTransform(); return [m.a * a + m.c * b + m.e, m.b * a + m.d * b + m.f]; };
  const last = () => sub[sub.length - 1]; let lx = 0, ly = 0;
  const g = {
    beginPath() { cur = []; sub = null; }, moveTo(a, b) { sub = [P(a, b)]; cur.push(sub); lx = a; ly = b; }, lineTo(a, b) { if (!sub) { sub = [P(a, b)]; cur.push(sub); } else sub.push(P(a, b)); lx = a; ly = b; },
    closePath() { if (sub) sub.push(sub[0]); },
    arc(cx, cy, r, a0, a1, ccw) { let d = a1 - a0; if (ccw && d > 0) d -= Math.PI * 2; const n = 24; if (!sub) { sub = []; cur.push(sub); } for (let i = 0; i <= n; i++) { const a = a0 + (d * i) / n; sub.push(P(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); } },
    ellipse(cx, cy, rx, ry, rot, a0, a1) { const n = 24; if (!sub) { sub = []; cur.push(sub); } for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, X = Math.cos(a) * rx, Y = Math.sin(a) * ry; sub.push(P(cx + X * Math.cos(rot) - Y * Math.sin(rot), cy + X * Math.sin(rot) + Y * Math.cos(rot))); } },
    quadraticCurveTo(a, b, c, d) { for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; sub.push(P(u * u * lx + 2 * u * t * a + t * t * c, u * u * ly + 2 * u * t * b + t * t * d)); } lx = c; ly = d; },
    bezierCurveTo(a, b, c, d, e, f) { for (let i = 1; i <= 10; i++) { const t = i / 10, u = 1 - t; sub.push(P(u ** 3 * lx + 3 * u * u * t * a + 3 * u * t * t * c + t ** 3 * e, u ** 3 * ly + 3 * u * u * t * b + 3 * u * t * t * d + t ** 3 * f)); } lx = e; ly = f; },
    rect(a, b, w, h) { sub = [P(a, b), P(a + w, b), P(a + w, b + h), P(a, b + h), P(a, b)]; cur.push(sub); },
    stroke() { const m = ctx.getTransform(); const k = Math.hypot(m.a, m.b); for (const p of cur) if (p.length > 1) streck.push({ p: p.slice(), w: ctx.lineWidth * k, a: ctx.globalAlpha }); },
  };
  const prox = new Proxy(ctx, { get(t, k) { const v = t[k]; if (typeof v !== 'function') return v; return (...a) => { if (g[k]) g[k](...a); return v.apply(t, a); }; }, set(t, k, v) { t[k] = v; return true; } });
  return { ctx: prox, streck };
}
const langd = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
/** Drar strecken framåt: `penna.till(andel)` ritar nya bitar på masken. */
class Penna {
  constructor(streck, { extra = 6, pot = 1, w = W, h = H, minst = 0 } = {}) {
    this.c = createCanvas(w, h); this.x = this.c.getContext('2d'); this.x.lineCap = 'round'; this.x.lineJoin = 'round'; this.x.strokeStyle = '#000';
    this.s = streck.map((s) => ({ ...s, l: Math.max(1, langd(s.p)) })).filter((s) => s.l > minst); let t = 0; for (const s of this.s) { s.t0 = t; t += Math.pow(s.l, pot); s.t1 = t; } this.tot = t; this.i = 0; this.d = 0; this.extra = extra; this.spets = null; }
  till(andel) { const T = clamp(andel) * this.tot; const x = this.x;
    while (this.i < this.s.length) { const s = this.s[this.i]; const u = clamp((T - s.t0) / (s.t1 - s.t0)); if (u <= this.d) break; const a = this.d * s.l, b = u * s.l; let q = 0; x.lineWidth = s.w + this.extra; x.beginPath(); let ig = false;
      for (let k = 1; k < s.p.length; k++) { const [x0, y0] = s.p[k - 1], [x1, y1] = s.p[k]; const dl = Math.hypot(x1 - x0, y1 - y0); if (q + dl >= a && q <= b && dl > 0) { const t0 = clamp((a - q) / dl), t1 = clamp((b - q) / dl); if (!ig) { x.moveTo(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0); ig = true; } x.lineTo(x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1); this.spets = [x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1]; } q += dl; }
      if (ig) x.stroke(); if (u >= 1) { this.i++; this.d = 0; } else { this.d = u; break; } } return this.c; }
}
/** En mjuk mask som breder ut sig som vattenfärg från några punkter. */
class Vata {
  constructor(fron, { w = W, h = H, brus = 0.22, kant = 0.16, seed = 5, skala = 6 } = {}) { this.w = Math.ceil(w / skala); this.h = Math.ceil(h / skala); this.kant = kant; const n = this.w * this.h; this.T = new Float32Array(n);
    let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const gr = [8, 17, 34].map((g) => ({ g, v: Array.from({ length: (g + 2) * (Math.ceil(g * h / w) + 2) }, r) }));
    const N = (u, v) => { let a = 0, amp = 0.55; for (const { g, v: q } of gr) { const X = u * g, Y = v * g * (h / w), i = Math.floor(X), j = Math.floor(Y), f = ease(X - i), e = ease(Y - j), st = g + 2; a += amp * ((q[j * st + i] * (1 - f) + q[j * st + i + 1] * f) * (1 - e) + (q[(j + 1) * st + i] * (1 - f) + q[(j + 1) * st + i + 1] * f) * e); amp /= 2; } return a; };
    let mx = 0; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { let d = 9; for (const [fx, fy] of fron) d = Math.min(d, Math.hypot(x / this.w - fx, (y / this.h - fy) * (h / w))); const v = d + brus * N(x / this.w, y / this.h); this.T[y * this.w + x] = v; mx = Math.max(mx, v); } for (let i = 0; i < n; i++) this.T[i] /= mx;
    this.c = createCanvas(this.w, this.h); this.x = this.c.getContext('2d'); this.d = this.x.createImageData(this.w, this.h); }
  till(t) { const k = this.kant, g = t * (1 + k); for (let i = 0; i < this.T.length; i++) this.d.data[i * 4 + 3] = 255 * ease((g - this.T[i]) / k); this.x.putImageData(this.d, 0, 0); return this.c; }
}
/** Bild visad genom en mask. */
class Lager { constructor(w = W, h = H) { this.c = createCanvas(w, h); this.x = this.c.getContext('2d'); }
  visa(bild, mask, dx = 0, dy = 0) { const x = this.x; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, this.c.width, this.c.height); x.drawImage(mask, 0, 0, this.c.width, this.c.height); x.globalCompositeOperation = 'source-in'; x.drawImage(bild, dx, dy); return this.c; } }
module.exports = { ...S, W, H, FPS, clamp, ease, ut, fas, studs, syn, film, text, rubrik, rader, spela, Penna, Vata, Lager, langd, SERIF, SANS, TDY };
