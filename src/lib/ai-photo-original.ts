// Originalfoto i AI-mallar (Foto till konst m.fl., 11 dec 2026): kunden kan
// välja att trycka sitt eget foto som det är, utan AI. Fotot laddas upp i full
// upplösning och läggs som lagrets resultat; aiPhotoOriginalUrls håller samma
// URL så att förhandsvisning och tryck vet att det är ett vanligt foto (fylls
// ut och kan flyttas) och inte ett AI-resultat (ryms helt, vattenmärks).

/** Sant när aiPhoto-lagrets resultat är kundens originalfoto. */
export function isAiPhotoOriginal(
  layerId: string,
  results: Record<string, string> | undefined | null,
  originals: Record<string, string> | undefined | null,
): boolean {
  const r = results?.[layerId];
  return !!r && originals?.[layerId] === r;
}

/** Stilväljarens id för Originalfoto (krockar aldrig med mallarnas stil-id). */
export const ORIGINAL_STYLE_ID = "__original__";

const DIRECT_TYPES: Record<string, "jpg" | "png" | "webp"> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Filen som laddas upp för tryck: JPEG/PNG/WebP som de är (ingen
 *  omkomprimering), andra format (t.ex. HEIC) ritas om till JPEG i full
 *  upplösning så att tryckrenderaren kan läsa dem. */
export async function prepareOriginalUpload(
  file: File,
): Promise<{ blob: Blob; ext: "jpg" | "png" | "webp" }> {
  const ext = DIRECT_TYPES[file.type];
  if (ext) return { blob: file, ext };
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D ctx unavailable");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close?.();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/jpeg", 0.95),
  );
  return { blob, ext: "jpg" };
}
