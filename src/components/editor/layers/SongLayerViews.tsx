// Kundeditorns vyer för låttavlans canvas-lager (ljudvåg, låttext).
// Ritas av SAMMA funktioner som tryckfilen (src/lib/song/render-*.ts).
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { TemplateLayer } from "@/lib/template-schema";
import { drawWaveform } from "@/lib/song/render-waveform";
import { drawLyrics, ensureLyricsFont } from "@/lib/song/render-lyrics";
import { generateWaveSamples } from "@/lib/song/waveform";
import type { SongRenderInput } from "@/lib/song/types";
import { useLayerCanvas } from "./useLayerCanvas";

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
    async (ctx, w, h, scale) => {
      if (layer.defaults.style === "player" && layer.defaults.font && document.fonts) {
        try {
          await document.fonts.load(`500 20px "${layer.defaults.font}"`);
        } catch {
          /* fallback */
        }
        ctx.clearRect(0, 0, w, h);
      }
      drawWaveform(ctx, { x: 0, y: 0, w, h }, samples, layer.defaults, canvasShortPx * scale, {
        durationSec: song.durationSec,
      });
    },
    [layer, samples, song.durationSec, canvasShortPx],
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
    async (ctx, w, h, scale) => {
      await ensureLyricsFont(layer.defaults);
      ctx.clearRect(0, 0, w, h);
      drawLyrics(ctx, { x: 0, y: 0, w, h }, text, layer.defaults, canvasShortPx * scale);
    },
    [layer, text, canvasShortPx],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-label={t("song.lyricsAria")} />;
}
