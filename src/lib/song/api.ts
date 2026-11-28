// Klient för låtsökning och låttext. Anropen går via edge-funktionen
// song-search (Apple/Deezer för sökning, LRCLIB för text) så att editorn
// inte beror på tjänsternas CORS-regler och svaren kan cachas.
import { supabase } from "@/integrations/supabase/client";
import { cleanLyrics, parseLrc } from "./lyrics";
import type { SongHit, SongLyrics } from "./types";

/** Butikens land → Apples landskod för katalogen. Okänt ⇒ SE. */
export function catalogCountry(country: string | null | undefined): string {
  const c = (country ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(c) ? c : "SE";
}

function isHit(v: unknown): v is SongHit {
  const h = v as SongHit;
  return !!h && typeof h.id === "string" && typeof h.title === "string" && typeof h.artist === "string";
}

export async function searchSongs(query: string, country?: string | null): Promise<SongHit[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const { data, error } = await supabase.functions.invoke("song-search", {
    body: { action: "search", q, country: catalogCountry(country) },
  });
  if (error) throw new Error(error.message || "Sökningen misslyckades.");
  const hits = (data as { hits?: unknown[] } | null)?.hits ?? [];
  return hits.filter(isHit);
}

export async function fetchLyrics(song: {
  title: string;
  artist: string;
  album?: string | null;
  durationSec?: number | null;
}): Promise<SongLyrics | null> {
  const { data, error } = await supabase.functions.invoke("song-search", {
    body: {
      action: "lyrics",
      title: song.title,
      artist: song.artist,
      album: song.album ?? undefined,
      duration: song.durationSec ?? undefined,
    },
  });
  if (error) throw new Error(error.message || "Kunde inte hämta låttexten.");
  const res = data as { plain?: string | null; synced?: string | null; instrumental?: boolean } | null;
  const plain = cleanLyrics(res?.plain ?? "");
  const synced = parseLrc(res?.synced ?? "");
  if (!plain && !synced.length) return null;
  return {
    plain: plain || cleanLyrics(synced.map((l) => l.text).join("\n")),
    synced: synced.length ? synced : null,
  };
}
