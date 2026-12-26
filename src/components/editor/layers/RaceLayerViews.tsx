// Kundeditorns vyer för lopptavlans canvas-lager (höjdprofil, statistikrad).
// Ritas av SAMMA funktioner som tryckfilen (src/lib/race/render-*.ts) —
// paritet editor↔tryck per konstruktion, som StarmapLayerView.
import { useTranslation } from "react-i18next";
import type { TemplateLayer } from "@/lib/template-schema";
import type { RaceStatItem } from "@/lib/race/derive";
import { drawElevationProfile } from "@/lib/race/render-elevation";
import { drawRaceStats, ensureRaceStatsFonts } from "@/lib/race/render-stats";
import { drawSplits } from "@/lib/race/render-splits";
import type { RaceSplit } from "@/lib/race/types";
import { loadFont, useLayerCanvas } from "./useLayerCanvas";

interface ElevationProps {
  layer: Extract<TemplateLayer, { type: "elevation" }>;
  series: number[];
  routeColor: string;
  /** Framsidans kortsida i CSS-px (samma som text-lagren får). */
  canvasShortPx: number;
}

export function RaceElevationView({ layer, series, routeColor, canvasShortPx }: ElevationProps) {
  const { t } = useTranslation();
  const ref = useLayerCanvas(
    (ctx, w, h, scale) => {
      drawElevationProfile(ctx, { x: 0, y: 0, w, h }, series, layer.defaults, routeColor, canvasShortPx * scale);
    },
    [layer, series, routeColor, canvasShortPx],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-label={t("race.show.elevation")} />;
}

interface StatsProps {
  layer: Extract<TemplateLayer, { type: "raceStats" }>;
  items: RaceStatItem[];
  canvasShortPx: number;
}

export function RaceStatsView({ layer, items, canvasShortPx }: StatsProps) {
  const { t } = useTranslation();
  const itemsKey = items.map((i) => `${i.key}=${i.label}:${i.value}`).join("|");
  const ref = useLayerCanvas(
    (ctx, w, h, scale) => {
      drawRaceStats(ctx, { x: 0, y: 0, w, h }, items, layer.defaults, canvasShortPx * scale);
    },
    [layer, itemsKey, canvasShortPx],
    () => ensureRaceStatsFonts(layer.defaults),
  );
  return <canvas ref={ref} className="w-full h-full block" aria-label={t("race.show.stats")} />;
}

interface SplitsProps {
  layer: Extract<TemplateLayer, { type: "splits" }>;
  splits: RaceSplit[];
  routeColor: string;
  canvasShortPx: number;
}

export function RaceSplitsView({ layer, splits, routeColor, canvasShortPx }: SplitsProps) {
  const { t } = useTranslation();
  const key = splits.map((s) => `${s.km}:${Math.round(s.seconds)}`).join("|");
  const ref = useLayerCanvas(
    (ctx, w, h, scale) => {
      drawSplits(ctx, { x: 0, y: 0, w, h }, splits, layer.defaults, routeColor, canvasShortPx * scale);
    },
    [layer, key, routeColor, canvasShortPx],
    () => loadFont(`500 20px "${layer.defaults.font}"`),
  );
  return <canvas ref={ref} className="w-full h-full block" aria-label={t("race.show.splits")} />;
}
