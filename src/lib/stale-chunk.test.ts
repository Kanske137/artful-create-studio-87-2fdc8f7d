import { beforeEach, describe, expect, it, vi } from "vitest";
import { reloadOnStaleChunk } from "./stale-chunk";

describe("reloadOnStaleChunk", () => {
  beforeEach(() => sessionStorage.clear());

  it("laddar om en gång när en fil från en äldre version saknas", () => {
    const reload = vi.fn();
    reloadOnStaleChunk(reload);
    window.dispatchEvent(new Event("vite:preloadError", { cancelable: true }));
    window.dispatchEvent(new Event("vite:preloadError", { cancelable: true }));
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
