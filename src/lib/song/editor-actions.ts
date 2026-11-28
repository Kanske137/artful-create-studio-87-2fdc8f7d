// Låttavlans editoråtgärder som delas mellan låtpanelen och EditorPage:
// hämta låttext, byta läge och hålla titel/artist-lagren i synk med låten.
import { useEffect } from "react";
import { useEditorStore } from "@/stores/editorStore";
import { songFieldText, useSongStore } from "@/stores/songStore";
import { fetchLyrics } from "./api";
import { layoutIdsForMode, songModeOfLayout } from "./products";
import { songColorPatches } from "./colors";
import { getActiveLayoutBlock, type TemplateLayer } from "@/lib/template-schema";
import { resolveTemplate } from "@/lib/template-migrate";
import type { SongMode } from "./types";

/** Hämta låttexten för låten som är vald nu. Ignorerar svaret om kunden
 *  hunnit byta låt under tiden. */
export async function loadLyricsForCurrentSong(): Promise<void> {
  const store = useSongStore.getState();
  const song = store.song;
  if (!song || !song.title.trim() || !song.artist.trim()) return;
  store.setLyricsLoading();
  const stillCurrent = () => useSongStore.getState().song === song;
  try {
    const res = await fetchLyrics({
      title: song.title,
      artist: song.artist,
      album: song.album,
      durationSec: song.durationSec,
    });
    if (!stillCurrent()) return;
    useSongStore.getState().setLyricsResult(res ? { plain: res.plain, synced: res.synced } : null);
  } catch (err) {
    console.warn("[song] lyrics failed", err);
    if (stillCurrent()) useSongStore.getState().setLyricsResult(null, true);
  }
}

/** Byt läge: hoppa till lägets första stil om den aktiva hör till det andra. */
export function switchSongMode(mode: SongMode): void {
  useSongStore.getState().setMode(mode);
  const { template, config, layoutId, setLayoutId } = useEditorStore.getState();
  if (!template) return;
  if (songModeOfLayout(template, config?.product_type, layoutId) === mode) return;
  const first = layoutIdsForMode(template, config?.product_type, mode)[0];
  if (first) setLayoutId(first);
}

/** Håller textlagren med defaults.songField i synk med vald låt — även efter
 *  stilbyte (lagret kan saknas i förra stilen). */
export function useSongTextSync(): void {
  const enabled = useEditorStore((s) => !!s.template?.productOptions.songOptions?.enabled);
  const layoutId = useEditorStore((s) => s.layoutId);
  const orientation = useEditorStore((s) => s.orientation);
  const template = useEditorStore((s) => s.template);
  const song = useSongStore((s) => s.song);
  const labelTitle = useSongStore((s) => s.labelTitle);
  const labelArtist = useSongStore((s) => s.labelArtist);

  useEffect(() => {
    if (!enabled || !song) return;
    const state = useEditorStore.getState();
    for (const l of state.templateLayers()) {
      if (l.type !== "text" || !l.defaults.songField) continue;
      const text = songFieldText({ song, labelTitle, labelArtist }, l.defaults.songField);
      const v = state.layerValues[l.id];
      if (v?.kind === "text" && v.overrideText === text) continue;
      state.setLayerText(l.id, text);
    }
  }, [enabled, song, labelTitle, labelArtist, layoutId, orientation, template]);
}

/** Den aktiva stilens lager som de ser ut i mallen, före kundens färgval. */
function originalLayers(): TemplateLayer[] {
  const { config, layoutId, orientation } = useEditorStore.getState();
  if (!config) return [];
  const raw = (config as unknown as { template?: unknown }).template;
  const tpl = resolveTemplate(config, raw).template;
  return getActiveLayoutBlock(tpl, config.product_type, layoutId)[orientation]?.layers ?? [];
}

/**
 * Lägger kundens färgval (bakgrund och motivfärg) på den aktiva stilen och
 * håller texterna läsbara mot bakgrunden. Körs igen vid byte av stil eller
 * orientering, eftersom varje stil har egna lager.
 */
export function useSongColorSync(): void {
  const enabled = useEditorStore((s) => !!s.template?.productOptions.songOptions?.enabled);
  const layoutId = useEditorStore((s) => s.layoutId);
  const orientation = useEditorStore((s) => s.orientation);
  const template = useEditorStore((s) => s.template);
  const posterBgColor = useEditorStore((s) => s.posterBgColor);
  const accent = useSongStore((s) => s.accent);
  const background = useSongStore((s) => s.background);

  useEffect(() => {
    if (!enabled) return;
    const state = useEditorStore.getState();
    if (background && state.posterBgColor.toLowerCase() !== background.toLowerCase()) {
      state.setPosterBgColor(background);
      return; // effekten körs igen med den nya bakgrunden
    }
    const patches = songColorPatches(originalLayers(), state.templateLayers(), state.posterBgColor, accent);
    for (const { id, patch } of patches) state.updateLayerDefaults(id, patch);
  }, [enabled, layoutId, orientation, template, posterBgColor, accent, background]);
}
