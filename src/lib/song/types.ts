// Gemensamma typer för låttavlorna (Vår låt, Låttext-tavla).
//
// Kunden söker en låt i editorn. Sökträffen ger titel, artist och längd;
// låttexten hämtas separat när kunden valt låt. Ljudvågen är en stiliserad
// tolkning som räknas fram ur titel, artist och längd (se waveform.ts) —
// aldrig låtens riktiga ljud.

export type SongSource = "itunes" | "deezer" | "manual";

/** En sökträff. Omslaget visas bara i träfflistan, aldrig på tavlan. */
export interface SongHit {
  /** Stabilt id, t.ex. "itunes:1440833098". */
  id: string;
  source: SongSource;
  title: string;
  artist: string;
  album?: string | null;
  year?: number | null;
  durationSec: number | null;
  artworkUrl?: string | null;
  /** Länk till låten (QR-kod). */
  linkUrl?: string | null;
}

/** En tidsatt textrad (sekunder från låtens start). */
export interface SyncedLine {
  t: number;
  text: string;
}

export interface SongLyrics {
  /** Texten med radbrytningar, som kunden kan redigera. */
  plain: string;
  /** Tidsatta rader om källan har dem — formar ljudvågen efter låtens uppbyggnad. */
  synced: SyncedLine[] | null;
}

/** Läge i editorn: ljudvåg eller låttext. Styr vilka stilar som visas och
 *  vilken produkt som hamnar i varukorgen. */
export type SongMode = "wave" | "lyrics";

/** Det tryckfilen och editorn behöver för att rita våg- och textlagren. */
export interface SongRenderInput {
  /** Nyckel för vågens slumpfrö: titel + artist + längd (normaliserat). */
  seedKey: string;
  durationSec: number | null;
  /** Låttexten (eller kundens egen text), med radbrytningar. */
  lyricsText: string;
  synced: SyncedLine[] | null;
}
