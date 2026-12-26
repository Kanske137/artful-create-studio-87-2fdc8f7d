import { describe, expect, it } from "vitest";
import { savedWhen } from "./saved-when";

const at = (iso: string) => new Date(iso).getTime();
const now = at("2026-12-27T09:00:00");

describe("savedWhen", () => {
  it("räknar kalenderdagar på kundens språk", () => {
    expect(savedWhen(at("2026-12-27T00:10:00"), "sv", now)).toBe("i dag");
    expect(savedWhen(at("2026-12-26T23:50:00"), "sv", now)).toBe("i går");
    expect(savedWhen(at("2026-12-24T12:00:00"), "sv", now)).toBe("för 3 dagar sedan");
    expect(savedWhen(at("2026-12-26T12:00:00"), "de", now)).toBe("gestern");
    expect(savedWhen(at("2026-12-26T12:00:00"), "fi", now)).toBe("eilen");
  });
});
