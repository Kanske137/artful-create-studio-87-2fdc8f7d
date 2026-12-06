import { describe, expect, it } from "vitest";
import { judgePhoto, laplacianVariance, PHOTO_BLUR_THRESHOLD } from "./photo-quality";

describe("fotokontroll", () => {
  it("en jämn yta har ingen skärpa, ett skarpt rutmönster har mycket", () => {
    const w = 32, h = 32;
    const flat = new Array(w * h).fill(128);
    const checker = Array.from({ length: w * h }, (_, i) => ((i % w) + Math.floor(i / w)) % 2 ? 255 : 0);
    expect(laplacianVariance(flat, w, h)).toBe(0);
    expect(laplacianVariance(checker, w, h)).toBeGreaterThan(PHOTO_BLUR_THRESHOLD * 100);
  });

  it("varnar för små och suddiga foton", () => {
    expect(judgePhoto(600, 900, 500)).toMatchObject({ small: true, blurry: false });
    expect(judgePhoto(3000, 4000, 10)).toMatchObject({ small: false, blurry: true });
    expect(judgePhoto(3000, 4000, 500)).toMatchObject({ small: false, blurry: false });
  });
});
