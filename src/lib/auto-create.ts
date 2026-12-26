// AI-bilden skapas direkt när kunden har valt sitt foto, utan ett extra tryck på
// Skapa (vart sjätte uppladdat foto blev aldrig en bild, dec 2026).
//
// Uppladdningen ställer fotot på kö och sektionen som skapar bilden tar det
// därifrån, exakt en gång. Så startar inget av sig självt när en sparad tavla
// öppnas igen, och aldrig två bilder för samma foto.
import { assessPhoto, type PhotoQuality } from "@/lib/photo-quality";
import { canCreateWithoutAsking } from "@/lib/subscriber-gate";

const queue = new WeakSet<File>();

/** Kunden har just valt fotot. */
export function queueAutoCreate(file: File): void {
  queue.add(file);
}

/** Tar fotot ur kön: "create" = skapa bilden nu, "ask" = kunden måste först
 *  lämna sin e-post och får trycka Skapa själv, i stället för att mötas av en
 *  ruta hon inte bad om. null = fotot är inte nytt. */
export function takeAutoCreate(file: File): "create" | "ask" | null {
  if (!queue.has(file)) return null;
  queue.delete(file);
  return canCreateWithoutAsking() ? "create" : "ask";
}

/** Råd om fotot är litet eller suddigt. Då skapas inget automatiskt. */
export async function checkPhoto(file: File, warn: (key: "photo.qualitySmall" | "photo.qualityBlurry", q: PhotoQuality) => void): Promise<boolean> {
  const q = await assessPhoto(file);
  if (!q) return true;
  if (q.small) warn("photo.qualitySmall", q);
  else if (q.blurry) warn("photo.qualityBlurry", q);
  return !q.small && !q.blurry;
}
