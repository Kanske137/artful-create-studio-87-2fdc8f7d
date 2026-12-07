import { beforeEach, describe, expect, it } from "vitest";
import { lookupUploadHash, rememberUploadHash } from "./ai-cache-storage";

describe("upload-URL → photo hash memory", () => {
  beforeEach(() => window.localStorage.clear());

  it("returns the original photo's hash for a stored upload URL", () => {
    rememberUploadHash("https://x.supabase.co/storage/v1/object/public/cart-previews/src-1.jpg", "abc123");
    expect(lookupUploadHash("https://x.supabase.co/storage/v1/object/public/cart-previews/src-1.jpg")).toBe("abc123");
    expect(lookupUploadHash("https://x.supabase.co/other.jpg")).toBeNull();
  });

  it("ignores blob/data URLs and empty values", () => {
    rememberUploadHash("blob:https://app/123", "h1");
    rememberUploadHash("data:image/jpeg;base64,AAAA", "h2");
    rememberUploadHash(null, "h3");
    rememberUploadHash("https://x/a.jpg", null);
    expect(lookupUploadHash("blob:https://app/123")).toBeNull();
    expect(lookupUploadHash("https://x/a.jpg")).toBeNull();
  });

  it("keeps only the newest entries", () => {
    for (let i = 0; i < 130; i++) rememberUploadHash(`https://x/${i}.jpg`, `h${i}`);
    expect(lookupUploadHash("https://x/129.jpg")).toBe("h129");
    const stored = JSON.parse(window.localStorage.getItem("lovable.upload-hash.v1") ?? "{}");
    expect(Object.keys(stored).length).toBeLessThanOrEqual(120);
  });
});
