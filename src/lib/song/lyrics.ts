// Textbehandling för låttavlorna: tidsatt text (LRC), städning av låttext och
// låttitlar, och texten som den ritas i spiral/hjärta.
import type { SyncedLine } from "./types";

const LRC_TIME = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;

/** Tolka LRC ("[01:04.75] Text"). Rader utan tid hoppas över. Sorteras på tid. */
export function parseLrc(lrc: string | null | undefined): SyncedLine[] {
  if (!lrc) return [];
  const out: SyncedLine[] = [];
  for (const raw of lrc.split(/\r?\n/)) {
    const times: number[] = [];
    LRC_TIME.lastIndex = 0;
    let m: RegExpExecArray | null;
    let lastEnd = 0;
    while ((m = LRC_TIME.exec(raw)) !== null) {
      const min = Number(m[1]);
      const sec = Number(m[2]);
      const frac = m[3] ? Number(`0.${m[3]}`) : 0;
      times.push(min * 60 + sec + frac);
      lastEnd = m.index + m[0].length;
    }
    if (!times.length) continue;
    const text = raw.slice(lastEnd).trim();
    for (const t of times) out.push({ t, text });
  }
  return out.sort((a, b) => a.t - b.t);
}

/** Städa en låttext: enhetliga radbrytningar, inga avsnittsetiketter
 *  ("[Chorus]", "(Vers 2)"), högst en tom rad i följd. */
export function cleanLyrics(text: string | null | undefined): string {
  if (!text) return "";
  const lines = text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => !/^\[[^\]]*\]$/.test(l));
  const out: string[] = [];
  for (const l of lines) {
    if (!l && (!out.length || !out[out.length - 1])) continue;
    out.push(l);
  }
  while (out.length && !out[out.length - 1]) out.pop();
  return out.join("\n");
}

/** Texten som en enda rad för spiralen och hjärtat: radbrytningar blir mellanslag. */
export function flattenLyrics(text: string): string {
  return text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

const VERSION_WORDS =
  /\b(remaster(ed)?|re-?master|mono|stereo|radio edit|single version|album version|original mix|digital(ly)? remaster(ed)?|\d{4} remaster)\b/i;

/**
 * Titeln som den skrivs på tavlan: utan "- Remastered 2011", "(Mono)",
 * "(feat. …)" o.d. Liveversioner och andra tillägg behålls i träfflistan men
 * plockas bort här bara om de är rena teknikversioner.
 */
export function displayTitle(title: string): string {
  let t = title.trim();
  // "(feat. X)" / "[feat. X]"
  t = t.replace(/\s*[([]\s*(feat\.?|ft\.?|featuring)\s[^)\]]*[)\]]/gi, "");
  // Parentes/hakparentes med versionsord
  t = t.replace(/\s*[([][^)\]]*[)\]]/g, (m) => (VERSION_WORDS.test(m) ? "" : m));
  // " - Remastered 2009" i slutet
  t = t.replace(/\s+[-–—]\s+([^-–—]+)$/u, (m, tail: string) => (VERSION_WORDS.test(tail) ? "" : m));
  return t.trim() || title.trim();
}

/** "3:05" ur sekunder. */
export function formatSongDuration(sec: number | null | undefined): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return "";
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Tolka "3:05" eller "185" till sekunder. Ogiltigt ⇒ null. */
export function parseSongDuration(value: string | null | undefined): number | null {
  const v = (value ?? "").trim();
  if (!v) return null;
  const m = /^(\d{1,2}):([0-5]\d)$/.exec(v);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  if (/^\d{1,4}$/.test(v)) return Number(v);
  return null;
}
