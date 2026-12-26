// Låttavlans kundtillstånd: vald låt (eller egen inmatning), läge
// (ljudvåg/låttext) och låttexten. Hålls separat från editorStore — låten är
// inte knuten till ett enskilt lager och ska överleva byte av stil,
// orientering och material.
import { create } from "zustand";
import { track, trackIfInteracted } from "@/lib/analytics";
import { displayTitle, formatSongDuration } from "@/lib/song/lyrics";
import { waveSeedKey } from "@/lib/song/waveform";
import type { SongHit, SongMode, SongRenderInput, SyncedLine } from "@/lib/song/types";

export type LyricsStatus = "idle" | "loading" | "ready" | "missing" | "error";

interface SongStoreState {
  song: SongHit | null;
  mode: SongMode;
  /** Texten som ritas (kundens redigerade eller hämtade). */
  lyrics: string;
  /** Sant när kunden ändrat texten för hand — en ny hämtning skriver då inte över. */
  lyricsEdited: boolean;
  synced: SyncedLine[] | null;
  lyricsStatus: LyricsStatus;
  /** Kundens egen formulering av titel/artist på tavlan (null ⇒ låtens).
   *  Påverkar inte vågen — den följer låten. */
  labelTitle: string | null;
  labelArtist: string | null;
  /** Kundens färgval (null ⇒ stilens egna färger). */
  accent: string | null;
  background: string | null;
  /** Kunden har bekräftat att låttexten är granskad (krävs i textläget). */
  lyricsConfirmed: boolean;

  setSong: (hit: SongHit) => void;
  setManual: (fields: { title: string; artist: string; durationSec: number | null }) => void;
  clearSong: () => void;
  setMode: (mode: SongMode) => void;
  setLyrics: (text: string) => void;
  setLabel: (field: "title" | "artist", text: string | null) => void;
  setAccent: (hex: string | null) => void;
  setBackground: (hex: string | null) => void;
  setLyricsConfirmed: (v: boolean) => void;
  setLyricsLoading: () => void;
  setLyricsResult: (result: { plain: string; synced: SyncedLine[] | null } | null, failed?: boolean) => void;
  /** Återställ från en sparad design ("Redigera design"). */
  restore: (
    s: Partial<
      Pick<
        SongStoreState,
                | "song"
        | "mode"
        | "lyrics"
        | "lyricsEdited"
        | "synced"
        | "labelTitle"
        | "labelArtist"
        | "accent"
        | "background"
        | "lyricsConfirmed"
      >
    >,
  ) => void;
  reset: () => void;
}

const initial = {
  song: null,
  mode: "wave" as SongMode,
  lyrics: "",
  lyricsEdited: false,
  synced: null,
  lyricsStatus: "idle" as LyricsStatus,
  labelTitle: null as string | null,
  labelArtist: null as string | null,
  accent: null as string | null,
  background: null as string | null,
  lyricsConfirmed: false,
};

export const useSongStore = create<SongStoreState>((set, get) => ({
  ...initial,

  setSong: (hit) => {
    track("song_selected", { source: hit.source });
    set({
      song: hit,
      // Ny låt ⇒ ny text (kundens egna ändringar gällde den förra låten).
      lyrics: "",
      lyricsEdited: false,
      synced: null,
      lyricsStatus: "idle",
      labelTitle: null,
      labelArtist: null,
      lyricsConfirmed: false,
    });
  },

  setManual: ({ title, artist, durationSec }) => {
    const prev = get().song;
    const keepLyrics = prev?.source === "manual";
    set({
      song: {
        id: "manual",
        source: "manual",
        title,
        artist,
        durationSec,
      },
      labelTitle: null,
      labelArtist: null,
      ...(keepLyrics
        ? {}
        : { lyrics: "", lyricsEdited: false, synced: null, lyricsStatus: "idle" as LyricsStatus, lyricsConfirmed: false }),
    });
  },

  clearSong: () =>
    set({
      song: null,
      lyrics: "",
      lyricsEdited: false,
      synced: null,
      lyricsStatus: "idle",
      labelTitle: null,
      labelArtist: null,
      lyricsConfirmed: false,
    }),

  setMode: (mode) => {
    if (get().mode === mode) return;
    trackIfInteracted("song_mode", { mode });
    set({ mode });
  },

  setLyrics: (text) => set({ lyrics: text, lyricsEdited: true }),

  setLabel: (field, text) => set(field === "title" ? { labelTitle: text } : { labelArtist: text }),
  setAccent: (hex) => set({ accent: hex }),
  setBackground: (hex) => set({ background: hex }),
  setLyricsConfirmed: (v) => set({ lyricsConfirmed: v }),

  setLyricsLoading: () => set({ lyricsStatus: "loading" }),

  setLyricsResult: (result, failed) => {
    const s = get();
    if (!result) {
      set({ lyricsStatus: failed ? "error" : "missing", synced: null });
      return;
    }
    set({
      synced: result.synced,
      lyricsStatus: "ready",
      // Ny hämtad text ⇒ kunden behöver läsa igenom den igen.
      ...(s.lyricsEdited ? {} : { lyrics: result.plain, lyricsConfirmed: false }),
    });
  },

  restore: (s) =>
    set({
      ...initial,
      ...s,
      lyricsStatus: s.lyrics ? "ready" : "idle",
    }),

  reset: () => set({ ...initial }),
}));

/** Låttiteln som den skrivs på tavlan (utan "Remastered" o.d.). */
export function songDisplayTitle(song: SongHit | null): string {
  if (!song) return "";
  return song.source === "manual" ? song.title.trim() : displayTitle(song.title);
}

/** Texten ett songField-lager ska visa. */
export function songFieldText(
  s: Pick<SongStoreState, "song" | "labelTitle" | "labelArtist">,
  field: "title" | "artist" | "duration",
): string {
  if (!s.song) return "";
  if (field === "title") return s.labelTitle ?? songDisplayTitle(s.song);
  if (field === "artist") return s.labelArtist ?? s.song.artist.trim();
  return formatSongDuration(s.song.durationSec);
}

/** Det editorn och tryckfilen behöver för våg- och textlagren. */
export function songRenderInput(
  s: Pick<SongStoreState, "song" | "lyrics" | "synced"> = useSongStore.getState(),
): SongRenderInput {
  const song = s.song;
  return {
    seedKey: waveSeedKey(songDisplayTitle(song), song?.artist ?? "", song?.durationSec ?? null),
    durationSec: song?.durationSec ?? null,
    lyricsText: s.lyrics,
    synced: s.synced,
  };
}

/** Vilket läge en stil hör till: låttextstilar har ett lyrics-lager. */
export function layoutSongMode(layers: Array<{ type: string }>): SongMode | null {
  if (layers.some((l) => l.type === "lyrics")) return "lyrics";
  if (layers.some((l) => l.type === "waveform")) return "wave";
  return null;
}
