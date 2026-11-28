// Låtsökning och låttext för låttavlorna (Vår låt, Låttext-tavla).
//
// POST { action: "search", q, country }        → { hits: SongHit[] }
// POST { action: "lyrics", title, artist, album?, duration? }
//                                              → { plain, synced, instrumental }
//
// Sökning: Apples sök-API (iTunes Search) i första hand, Deezer som reserv.
// Text: LRCLIB. Svaren cachas i minnet per instans för att skona tjänsterna.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const UA = "Arthena/1.0 (https://arthena.se)";
const TTL_MS = 6 * 60 * 60 * 1000;
const MAX_CACHE = 500;
const cache = new Map<string, { at: number; value: unknown }>();

function cacheGet(key: string): unknown | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.at > TTL_MS) {
    cache.delete(key);
    return undefined;
  }
  return hit.value;
}

function cacheSet(key: string, value: unknown): void {
  if (cache.size >= MAX_CACHE) {
    const first = cache.keys().next().value;
    if (first !== undefined) cache.delete(first);
  }
  cache.set(key, { at: Date.now(), value });
}

interface SongHit {
  id: string;
  source: "itunes" | "deezer";
  title: string;
  artist: string;
  album: string | null;
  year: number | null;
  durationSec: number | null;
  artworkUrl: string | null;
  linkUrl: string | null;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function fetchJson(url: string, timeoutMs = 6000): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: ctrl.signal });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    // Apple skickar text/javascript — läs som text och tolka själv.
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  } finally {
    clearTimeout(timer);
  }
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** En träff per titel+artist (första = mest populära). */
function dedupe(hits: SongHit[]): SongHit[] {
  const seen = new Set<string>();
  const out: SongHit[] = [];
  for (const h of hits) {
    const k = `${norm(h.title)}|${norm(h.artist)}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(h);
  }
  return out;
}

async function searchItunes(q: string, country: string): Promise<SongHit[]> {
  const url =
    `https://itunes.apple.com/search?media=music&entity=song&limit=25` +
    `&country=${encodeURIComponent(country)}&term=${encodeURIComponent(q)}`;
  const data = (await fetchJson(url)) as { results?: Array<Record<string, unknown>> } | null;
  const out: SongHit[] = [];
  for (const r of data?.results ?? []) {
    if (r.kind !== "song" || typeof r.trackName !== "string" || typeof r.artistName !== "string") continue;
    const release = typeof r.releaseDate === "string" ? Number(r.releaseDate.slice(0, 4)) : NaN;
    const art = typeof r.artworkUrl100 === "string" ? r.artworkUrl100.replace("100x100", "120x120") : null;
    out.push({
      id: `itunes:${r.trackId}`,
      source: "itunes",
      title: r.trackName,
      artist: r.artistName,
      album: typeof r.collectionName === "string" ? r.collectionName : null,
      year: Number.isFinite(release) ? release : null,
      durationSec: typeof r.trackTimeMillis === "number" ? Math.round(r.trackTimeMillis / 1000) : null,
      artworkUrl: art,
      linkUrl: typeof r.trackViewUrl === "string" ? r.trackViewUrl.split("?")[0]! + `?i=${r.trackId}` : null,
    });
  }
  return out;
}

interface DeezerTrack {
  id?: number | string;
  type?: string;
  title?: string;
  duration?: number;
  link?: string;
  artist?: { name?: string };
  album?: { title?: string; cover_small?: string; cover_medium?: string };
}

async function searchDeezer(q: string): Promise<SongHit[]> {
  const data = (await fetchJson(
    `https://api.deezer.com/search?limit=25&q=${encodeURIComponent(q)}`,
  )) as { data?: DeezerTrack[] } | null;
  return (data?.data ?? [])
    .filter((r) => r.type === "track" && r.title && r.artist?.name)
    .map((r) => ({
      id: `deezer:${r.id}`,
      source: "deezer" as const,
      title: String(r.title),
      artist: String(r.artist?.name),
      album: r.album?.title ? String(r.album.title) : null,
      year: null,
      durationSec: typeof r.duration === "number" ? r.duration : null,
      artworkUrl: r.album?.cover_medium || r.album?.cover_small || null,
      linkUrl: r.link ? String(r.link) : null,
    }));
}

async function search(q: string, country: string): Promise<SongHit[]> {
  const key = `s|${country}|${norm(q)}`;
  const cached = cacheGet(key);
  if (cached) return cached as SongHit[];
  let hits: SongHit[] = [];
  try {
    hits = await searchItunes(q, country);
  } catch (e) {
    console.warn("[song-search] itunes failed", String(e));
  }
  if (!hits.length) {
    try {
      hits = await searchDeezer(q);
    } catch (e) {
      console.warn("[song-search] deezer failed", String(e));
    }
  }
  const out = dedupe(hits).slice(0, 15);
  if (out.length) cacheSet(key, out);
  return out;
}

interface LrcRecord {
  trackName?: string;
  artistName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

function stripVersion(title: string): string {
  return title
    .replace(/\s*[([][^)\]]*(remaster|mono|stereo|version|edit|feat\.?|live)[^)\]]*[)\]]/gi, "")
    .replace(/\s+[-–]\s+.*(remaster|version|edit|mono|stereo|live).*$/i, "")
    .trim();
}

async function lyrics(title: string, artist: string, album?: string, duration?: number) {
  const key = `l|${norm(title)}|${norm(artist)}|${Math.round(duration ?? 0)}`;
  const cached = cacheGet(key);
  if (cached) return cached;
  const base = "https://lrclib.net/api";
  const t = stripVersion(title);
  let rec: LrcRecord | null = null;
  if (duration && duration > 0) {
    const params = new URLSearchParams({ track_name: t, artist_name: artist, duration: String(Math.round(duration)) });
    if (album) params.set("album_name", album);
    try {
      rec = (await fetchJson(`${base}/get?${params}`)) as LrcRecord | null;
    } catch (e) {
      console.warn("[song-search] lrclib get failed", String(e));
    }
  }
  if (!rec?.plainLyrics && !rec?.syncedLyrics) {
    const params = new URLSearchParams({ track_name: t, artist_name: artist });
    const list = ((await fetchJson(`${base}/search?${params}`)) as LrcRecord[] | null) ?? [];
    const withText = list.filter((r) => !r.instrumental && (r.plainLyrics || r.syncedLyrics));
    const want = norm(artist);
    const sameArtist = withText.filter((r) => norm(r.artistName ?? "").includes(want) || want.includes(norm(r.artistName ?? "")));
    const pool = sameArtist.length ? sameArtist : withText;
    if (duration && duration > 0) {
      pool.sort((a, b) => Math.abs((a.duration ?? 0) - duration) - Math.abs((b.duration ?? 0) - duration));
    }
    rec = pool[0] ?? null;
  }
  const value = {
    plain: rec?.plainLyrics ?? null,
    synced: rec?.syncedLyrics ?? null,
    instrumental: !!rec?.instrumental,
  };
  cacheSet(key, value);
  return value;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  try {
    if (body.action === "search") {
      const q = String(body.q ?? "").trim().slice(0, 120);
      if (q.length < 2) return json({ hits: [] });
      const country = /^[A-Z]{2}$/.test(String(body.country ?? "")) ? String(body.country) : "SE";
      return json({ hits: await search(q, country) });
    }
    if (body.action === "lyrics") {
      const title = String(body.title ?? "").trim().slice(0, 200);
      const artist = String(body.artist ?? "").trim().slice(0, 200);
      if (!title || !artist) return json({ plain: null, synced: null, instrumental: false });
      const album = body.album ? String(body.album).slice(0, 200) : undefined;
      const duration = typeof body.duration === "number" ? body.duration : undefined;
      return json(await lyrics(title, artist, album, duration));
    }
    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    console.error("[song-search] failed", String(e));
    return json({ error: "Tjänsten svarar inte just nu." }, 502);
  }
});
