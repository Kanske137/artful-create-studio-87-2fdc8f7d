// Exempeldata för miniatyrer och förhandsvisningar. Texten är påhittad —
// riktiga låttexter används aldrig i exempel, produktbilder eller annonser.
import type { SongRenderInput } from "./types";

export const SAMPLE_LYRICS =
  "Vi dansade i köket när regnet föll och radion spelade vår låt. " +
  "Varje vers en ny dag och varje refräng ett minne vi delar. " +
  "Ta min hand och låt musiken bära oss hem igen. ".repeat(3);

export const SAMPLE_SONG: SongRenderInput = {
  seedKey: "arthena|exempel|214",
  durationSec: 214,
  lyricsText: SAMPLE_LYRICS,
  synced: null,
};
