// Fotokontroll före AI-genereringen (7 dec 2026): varnar om fotot är litet
// eller suddigt innan kunden lägger en generering på det. Varningen stoppar
// inget, den ger bara ett råd. Skärpan mäts som variansen av Laplace-filtret
// på en nedskalad gråskalebild: låg varians betyder få skarpa kanter.

/** Kortsidan under detta (px) ger en varning om litet foto. */
export const PHOTO_MIN_SIDE_PX = 700;
/** Laplace-varians under detta (på ANALYSIS_WIDTH px bredd) ger en varning om suddigt foto. */
export const PHOTO_BLUR_THRESHOLD = 40;
const ANALYSIS_WIDTH = 320;

/** Varians av Laplace-svaret (4-grannar) för en gråskalebild. */
export function laplacianVariance(gray: ArrayLike<number>, w: number, h: number): number {
  if (w < 3 || h < 3) return 0;
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const v = gray[i - w] + gray[i + w] + gray[i - 1] + gray[i + 1] - 4 * gray[i];
      sum += v;
      sumSq += v * v;
      n++;
    }
  }
  const mean = sum / n;
  return sumSq / n - mean * mean;
}

export interface PhotoQuality {
  width: number;
  height: number;
  small: boolean;
  blurry: boolean;
  sharpness: number;
}

export function judgePhoto(width: number, height: number, sharpness: number): PhotoQuality {
  return {
    width,
    height,
    sharpness,
    small: Math.min(width, height) < PHOTO_MIN_SIDE_PX,
    blurry: sharpness < PHOTO_BLUR_THRESHOLD,
  };
}

/** Läs fotot och bedöm storlek och skärpa. null om webbläsaren inte kan läsa bilden. */
export async function assessPhoto(file: Blob): Promise<PhotoQuality | null> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, ANALYSIS_WIDTH / bmp.width);
    const w = Math.max(3, Math.round(bmp.width * scale));
    const h = Math.max(3, Math.round(bmp.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bmp, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    const gray = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    const quality = judgePhoto(bmp.width, bmp.height, laplacianVariance(gray, w, h));
    bmp.close?.();
    return quality;
  } catch {
    return null;
  }
}
