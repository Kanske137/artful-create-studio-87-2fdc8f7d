import { describe, expect, it } from "vitest";
import { isAiPhotoOriginal, prepareOriginalUpload } from "./ai-photo-original";

describe("ai-photo-original", () => {
  const url = "https://example.com/print-files/original-1.jpg";

  it("känner igen originalfotot som lagrets resultat", () => {
    expect(isAiPhotoOriginal("a", { a: url }, { a: url })).toBe(true);
  });

  it("ett AI-resultat eller ett tomt lager är inte originalfoto", () => {
    expect(isAiPhotoOriginal("a", { a: "https://example.com/ai.png" }, { a: url })).toBe(false);
    expect(isAiPhotoOriginal("a", {}, { a: url })).toBe(false);
    expect(isAiPhotoOriginal("a", { a: url }, {})).toBe(false);
    expect(isAiPhotoOriginal("a", null, undefined)).toBe(false);
  });

  it("laddar upp JPEG, PNG och WebP som de är", async () => {
    for (const [type, ext] of [
      ["image/jpeg", "jpg"],
      ["image/png", "png"],
      ["image/webp", "webp"],
    ] as const) {
      const file = new File([new Uint8Array([1, 2, 3])], `f.${ext}`, { type });
      const out = await prepareOriginalUpload(file);
      expect(out.blob).toBe(file);
      expect(out.ext).toBe(ext);
    }
  });
});
