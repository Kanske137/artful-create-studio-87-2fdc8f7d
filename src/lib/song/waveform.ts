// Stiliserad ljudvåg: en deterministisk "slumpad" våg som räknas fram ur
// låtens titel, artist och längd. Samma låt ger alltid samma våg, olika låtar
// olika vågor. Finns tidsatt låttext formas vågen efter låtens uppbyggnad
// (refränger högre, instrumentala partier lägre); annars används en
// typisk låtform (intro, vers, refräng, stick, outro) slumpad ur fröet.
//
// Vågen är en konstnärlig tolkning — aldrig låtens riktiga ljud.
import type { SyncedLine } from "./types";

/** Upplösningen vågen räknas fram i. Ritaren samplar ner till valt antal staplar. */
export const WAVE_SAMPLES = 512;

const DEFAULT_DURATION_SEC = 210;

/** FNV-1a 32-bit. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Mulberry32 — liten, snabb och deterministisk PRNG. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizeKeyPart(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Nyckeln vågens frö bygger på. Tom titel ⇒ "arthena" (exempelvåg). */
export function waveSeedKey(title: string, artist: string, durationSec: number | null): string {
  const t = normalizeKeyPart(title) || "arthena";
  const a = normalizeKeyPart(artist);
  const d = durationSec && durationSec > 0 ? Math.round(durationSec) : 0;
  return `${t}|${a}|${d}`;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Glidande medelvärde (fönster i antal sampel). */
function smooth(values: number[], window: number): number[] {
  if (window <= 1) return values.slice();
  const half = Math.floor(window / 2);
  const out = new Array<number>(values.length);
  for (let i = 0; i < values.length; i++) {
    let sum = 0;
    let n = 0;
    for (let j = i - half; j <= i + half; j++) {
      if (j >= 0 && j < values.length) {
        sum += values[j]!;
        n++;
      }
    }
    out[i] = sum / n;
  }
  return out;
}

interface Section {
  /** Andel av låten (summa 1). */
  len: number;
  energy: number;
}

/** En typisk låtform, slumpad ur fröet. */
function syntheticSections(rand: () => number): Section[] {
  const s: Section[] = [];
  s.push({ len: 0.05 + rand() * 0.05, energy: 0.3 + rand() * 0.1 }); // intro
  const blocks = 2 + Math.floor(rand() * 2); // 2–3 vers+refräng
  for (let i = 0; i < blocks; i++) {
    s.push({ len: 0.1 + rand() * 0.06, energy: 0.52 + rand() * 0.12 }); // vers
    s.push({ len: 0.08 + rand() * 0.05, energy: 0.82 + rand() * 0.16 }); // refräng
    if (i === blocks - 2 && rand() < 0.75) {
      s.push({ len: 0.05 + rand() * 0.05, energy: 0.4 + rand() * 0.15 }); // stick
    }
  }
  s.push({ len: 0.07 + rand() * 0.05, energy: 0.9 + rand() * 0.1 }); // sista refrängen
  s.push({ len: 0.04 + rand() * 0.05, energy: 0.22 + rand() * 0.1 }); // outro
  const total = s.reduce((a, b) => a + b.len, 0);
  return s.map((x) => ({ ...x, len: x.len / total }));
}

function sectionEnvelope(sections: Section[], n: number): number[] {
  const out = new Array<number>(n).fill(0);
  let start = 0;
  for (const sec of sections) {
    const a = Math.floor(start * n);
    const b = Math.min(n, Math.floor((start + sec.len) * n) + 1);
    for (let i = a; i < b; i++) out[i] = sec.energy;
    start += sec.len;
  }
  return out;
}

function normalizeLine(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** Energi ur tidsatt text: rader som återkommer (refränger) väger tyngst,
 *  partier utan sång blir lägre. */
function lyricsEnvelope(lines: SyncedLine[], durationSec: number, n: number): number[] {
  const counts = new Map<string, number>();
  for (const l of lines) {
    const k = normalizeLine(l.text);
    if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const out = new Array<number>(n).fill(0.32);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const k = normalizeLine(line.text);
    if (!k) continue;
    const next = lines[i + 1]?.t ?? Math.min(durationSec, line.t + 6);
    const end = Math.min(next, line.t + 8);
    const weight = (counts.get(k) ?? 1) >= 2 ? 0.95 : 0.66;
    const a = Math.max(0, Math.floor((line.t / durationSec) * n));
    const b = Math.min(n, Math.ceil((end / durationSec) * n));
    for (let j = a; j < b; j++) out[j] = Math.max(out[j]!, weight);
  }
  // Mjuk upptrappning före första raden och nedtoning efter sista.
  const first = Math.floor(((lines[0]?.t ?? 0) / durationSec) * n);
  for (let j = 0; j < first && j < n; j++) out[j] = 0.2 + (0.25 * j) / Math.max(1, first);
  return out;
}

/**
 * Vågens amplituder (0–1) i WAVE_SAMPLES punkter. Deterministisk för samma
 * nyckel, längd och text.
 */
export function generateWaveSamples(
  seedKey: string,
  durationSec: number | null,
  synced: SyncedLine[] | null = null,
): number[] {
  const n = WAVE_SAMPLES;
  const rand = mulberry32(hashString(seedKey));
  const dur = durationSec && durationSec > 20 ? durationSec : DEFAULT_DURATION_SEC;
  const usable = (synced ?? []).filter((l) => l.t >= 0 && l.t < dur && l.text.trim());
  const env =
    usable.length >= 4
      ? lyricsEnvelope(usable, dur, n)
      : sectionEnvelope(syntheticSections(rand), n);
  // Övergångar mellan partier ska inte vara trappsteg.
  const envSmooth = smooth(env, Math.max(3, Math.round(n / 48)));

  // Två lager brus: långsam variation (fraser) och snabb (enskilda slag).
  let walk = 0.5;
  const slow: number[] = [];
  for (let i = 0; i < n; i++) {
    walk += (rand() - 0.5) * 0.18;
    walk = Math.max(0.15, Math.min(0.85, walk));
    slow.push(walk);
  }
  const slowSmooth = smooth(slow, 9);

  // Längre låtar får tätare "slag" i vågen.
  const beat = 3 + Math.round((dur / DEFAULT_DURATION_SEC) * 2);
  const raw: number[] = [];
  for (let i = 0; i < n; i++) {
    const pulse = i % beat === 0 ? 0.12 : 0;
    const fast = rand();
    const v = envSmooth[i]! * (0.55 + 0.35 * slowSmooth[i]! + 0.25 * fast) + pulse * envSmooth[i]!;
    raw.push(v);
  }
  // Tona in och ut i kanterna så vågen inte börjar/slutar tvärt.
  const fade = Math.round(n * 0.015);
  for (let i = 0; i < fade; i++) {
    const f = (i + 1) / (fade + 1);
    raw[i] = raw[i]! * f;
    raw[n - 1 - i] = raw[n - 1 - i]! * f;
  }
  const max = Math.max(...raw, 1e-6);
  return raw.map((v) => clamp01(v / max));
}

/** Sampla ner till `count` staplar (max i varje fack, så toppar behålls). */
export function resampleWave(samples: number[], count: number): number[] {
  const n = samples.length;
  const c = Math.max(1, Math.round(count));
  if (n === 0) return new Array<number>(c).fill(0);
  const out: number[] = [];
  for (let i = 0; i < c; i++) {
    const a = Math.floor((i * n) / c);
    const b = Math.max(a + 1, Math.floor(((i + 1) * n) / c));
    let m = 0;
    let sum = 0;
    for (let j = a; j < b && j < n; j++) {
      m = Math.max(m, samples[j]!);
      sum += samples[j]!;
    }
    // Blandning av max och medel: toppar syns, men vågen blir inte en mur.
    out.push(0.6 * m + 0.4 * (sum / Math.max(1, b - a)));
  }
  return out;
}
