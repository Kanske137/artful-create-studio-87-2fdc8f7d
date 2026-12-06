import { describe, expect, it } from "vitest";
import { failuresByTemplate, normalizeError } from "./generation-failures";

const now = Date.parse("2026-12-07T12:00:00Z");
const day = 24 * 3600 * 1000;
const row = (handle: string, status: string, error: string | null, ageDays: number, session = "s1") => ({
  handle,
  status,
  error,
  created_at: new Date(now - ageDays * day).toISOString(),
  session_key: session,
});

describe("misslyckade genereringar per mall", () => {
  it("räknar andel och vanligaste fel för senaste veckan", () => {
    const out = failuresByTemplate(
      [
        row("prinsesstavla", "failed", "nbpro refused 123", 1),
        row("prinsesstavla", "failed", "nbpro refused 456", 2),
        row("prinsesstavla", "succeeded", null, 1),
        row("kungtavla", "succeeded", null, 1),
        row("kungtavla", "failed", "timeout", 10),
        row("drottningtavla", "failed", "timeout", 1, "portrait-test"),
      ],
      now - 7 * day,
    );
    expect(out).toEqual([
      { handle: "prinsesstavla", total: 3, failed: 2, failedPct: 67, topErrors: [{ error: "nbpro refused #", count: 2 }] },
    ]);
  });

  it("normaliserar id:n och siffror", () => {
    expect(normalizeError("Replicate failed abcdef1234567890 after 3 attempts")).toBe("Replicate failed … after # attempts");
    expect(normalizeError(null)).toBe("okänt fel");
  });
});
