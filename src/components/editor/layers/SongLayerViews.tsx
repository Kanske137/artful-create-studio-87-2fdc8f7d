// Kundeditorns vyer för låttavlans canvas-lager (ljudvåg, låttext).
// Ritas av SAMMA funktioner som tryckfilen (src/lib/song/render-*.ts).
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { TemplateLayer } from "@/lib/template-schema";
import { drawWaveform } from "@/lib/song/render-waveform";
import { drawLyrics, ensureLyricsFont } from "@/lib/song/render-lyrics";
import { generateWaveSamples } from "@/lib/song/waveform";
import type { SongRenderInput } from "@/lib/song/types";
import { loadFont, useLayerCanvas } from "./useLayerCanvas";

interface WaveProps {
  layer: Extract<TemplateLayer, { type: "waveform" }>;
  song: SongRenderInput;
  canvasShortPx: number;
}

export function WaveformView({ layer, song, canvasShortPx }: WaveProps) {
  const { t } = useTranslation();
  const syncedKey = song.synced ? song.synced.length : 0;
  const samples = useMemo(
    () => generateWaveSamples(song.seedKey, song.durationSec, song.synced),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [song.seedKey, song.durationSec, syncedKey],
  );
  const ref = useLayerCanvas(
    (ctx, w, h, scale) => {
      drawWaveform(ctx, { x: 0, y: 0, w, h }, samples, layer.defaults, canvasShortPx * scale, {
        durationSec: song.durationSec,
      });
    },
    [layer, samples, song.durationSec, canvasShortPx],
    layer.defaults.style === "player" && layer.defaults.font ? () => loadFont(`500 20px "${layer.defaults.font}"`) : undefined,
  );
  return <canvas ref={ref} className="w-full h-full block" aria-label={t("song.waveAria")} />;
}

interface LyricsProps {
  layer: Extract<TemplateLayer, { type: "lyrics" }>;
  text: string;
  canvasShortPx: number;
}

export function LyricsView({ layer, text, canvasShortPx }: LyricsProps) {
  const { t } = useTranslation();
  const ref = useLayerCanvas(
    (ctx, w, h, scale) => {
      drawLyrics(ctx, { x: 0, y: 0, w, h }, text, layer.defaults, canvasShortPx * scale);
    },
    [layer, text, canvasShortPx],
    () => ensureLyricsFont(layer.defaults),
  );
  return <canvas ref={ref} className="w-full h-full block" aria-label={t("song.lyricsAria")} />;
}
