// Låttavlornas produkter. Två Shopify-produkter delar EN mall (Vår låt):
// Vår låt (ljudvåg) och Låttext-tavla (vinylskiva). Kunden kan växla läge
// oavsett vilken produktsida hen kom från; kundvagnen får produkten som hör
// till läget — samma mönster som Maratontavla/Halvmaratontavla.
import { getActiveLayoutBlock, getAllLayouts, type Template } from "@/lib/template-schema";
import type { SongMode } from "./types";

export const SONG_MASTER_HANDLE = "var-lat";
export const SONG_LYRICS_HANDLE = "lattext-tavla";

/** Produkter som läser sin layout från huvudmallen. */
export const SONG_TEMPLATE_ALIASES: Record<string, string> = {
  [SONG_LYRICS_HANDLE]: SONG_MASTER_HANDLE,
};

export function productHandleForMode(mode: SongMode): string {
  return mode === "lyrics" ? SONG_LYRICS_HANDLE : SONG_MASTER_HANDLE;
}

/** Läget kunden möter på produktsidan. */
export function defaultModeForHandle(handle: string | null | undefined): SongMode {
  return handle === SONG_LYRICS_HANDLE ? "lyrics" : "wave";
}

// ---------- stilar per läge ----------

function layersOf(template: Template, productType: string | null | undefined, layoutId: string | null | undefined) {
  const block = getActiveLayoutBlock(template, productType, layoutId);
  return [...(block.portrait?.layers ?? []), ...(block.landscape?.layers ?? [])];
}

/** Läget en stil hör till: låttextstilar har ett lyrics-lager, vågstilar ett waveform-lager. */
export function songModeOfLayout(
  template: Template,
  productType: string | null | undefined,
  layoutId: string | null | undefined,
): SongMode | null {
  const layers = layersOf(template, productType, layoutId);
  if (layers.some((l) => l.type === "lyrics")) return "lyrics";
  if (layers.some((l) => l.type === "waveform")) return "wave";
  return null;
}

/** Stilarna (id) som hör till ett läge, i mallens ordning. */
export function layoutIdsForMode(
  template: Template,
  productType: string | null | undefined,
  mode: SongMode,
): string[] {
  return getAllLayouts(template)
    .map((l) => l.id)
    .filter((id) => songModeOfLayout(template, productType, id) === mode);
}
