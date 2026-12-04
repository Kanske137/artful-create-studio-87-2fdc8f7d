// Ram som tillägg i varukorgen (granskningen 2 dec, punkt 23).
//
// Varukorgen länkar en poster utan ram till produktsidan med
// ?edit=<design_id>&line=<radnyckel>&frame=<ram>. Editorn öppnar den sparade
// designen, väljer ramen och kunden trycker Uppdatera. Då görs allt som när
// ramen väljs i editorn från början: ny varukorgsbild med ram, _variant och
// rätt Shopify-variant (pris och Gelato-produkt), och temat byter ut raden.
// Tryckfilen är densamma med och utan ram, men den tas fram på nytt ändå.

import type { SizeDef } from "@/lib/product-config";

/** Ramar som kan väljas från varukorgen. Hängare räknas inte. */
export const CART_FRAME_NAMES = ["Svart", "Vit", "Ek", "Valnöt"] as const;

export interface FrameRequestArgs {
  /** ?frame= från adressen. */
  frame: string | null | undefined;
  productType: string | null | undefined;
  size: string | null | undefined;
  currentVariant: string | null | undefined;
  sizes: SizeDef[];
}

/**
 * Returnerar ramens namn om den kan väljas för designen (poster, storleken
 * har ramen), annars null. En design som redan har ram eller hängare lämnas.
 */
export function pickRequestedFrame(a: FrameRequestArgs): string | null {
  const frame = (a.frame ?? "").trim();
  if (!frame || !(CART_FRAME_NAMES as readonly string[]).includes(frame)) return null;
  if (a.productType !== "posters") return null;
  if (a.currentVariant && a.currentVariant !== "Ingen") return null;
  const def = a.sizes.find((s) => s.size === a.size);
  if (!def?.variants.some((v) => v.name === frame)) return null;
  return frame;
}
