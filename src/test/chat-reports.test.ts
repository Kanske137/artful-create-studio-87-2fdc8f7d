import { describe, expect, it } from "vitest";
import {
  duePeriods, redactPersonal, reportStats, reportTranscript, stockholmMidnight,
} from "../../supabase/functions/_shared/chat/reports.ts";

describe("kundchatt: rapporter", () => {
  it("midnatt i Stockholm räknas rätt vintertid och sommartid", () => {
    expect(stockholmMidnight(2026, 12, 12).toISOString()).toBe("2026-12-11T23:00:00.000Z");
    expect(stockholmMidnight(2026, 7, 1).toISOString()).toBe("2026-06-30T22:00:00.000Z");
    // Dagen då sommartiden börjar (29 mars 2026) börjar fortfarande på vintertid.
    expect(stockholmMidnight(2026, 3, 29).toISOString()).toBe("2026-03-28T23:00:00.000Z");
  });

  it("en vanlig dag ska gårdagen rapporteras", () => {
    // Lördag 12 december 2026 kl 10 svensk tid.
    const due = duePeriods(new Date("2026-12-12T09:00:00Z"));
    expect(due).toHaveLength(1);
    expect(due[0]).toMatchObject({ kind: "daily", label: "2026-12-11" });
    expect(due[0].start.toISOString()).toBe("2026-12-10T23:00:00.000Z");
    expect(due[0].end.toISOString()).toBe("2026-12-11T23:00:00.000Z");
  });

  it("strax efter midnatt svensk tid räknas den nya dagen", () => {
    // 00:30 svensk tid 12 december är 23:30 UTC 11 december.
    const due = duePeriods(new Date("2026-12-11T23:30:00Z"));
    expect(due[0].label).toBe("2026-12-11");
  });

  it("på måndagar rapporteras också förra veckan", () => {
    // Måndag 14 december 2026.
    const due = duePeriods(new Date("2026-12-14T08:00:00Z"));
    expect(due.map((p) => p.kind)).toEqual(["daily", "weekly"]);
    const week = due[1];
    expect(week.label).toBe("2026-12-07 – 2026-12-13");
    expect(week.start.toISOString()).toBe("2026-12-06T23:00:00.000Z");
    expect(week.end.toISOString()).toBe("2026-12-13T23:00:00.000Z");
  });

  it("statistiken räknar bara samtal med meddelanden i perioden", () => {
    const stats = reportStats(
      [
        { id: "a", locale: "sv", country: "SE", products_shown: ["karttavla", "husposter"], order_lookups: 1, escalated: false, input_tokens: 100, output_tokens: 20 },
        { id: "b", locale: "de", country: "DE", products_shown: ["karttavla"], order_lookups: 0, escalated: true, input_tokens: 50, output_tokens: 10 },
        { id: "c", locale: "fr", country: "FR", products_shown: ["x"], order_lookups: 3, escalated: true },
      ],
      [
        { conversation_id: "a", role: "user", content: "Hej" },
        { conversation_id: "a", role: "assistant", content: "Hej!" },
        { conversation_id: "b", role: "user", content: "Hallo" },
      ],
    );
    expect(stats.conversations).toBe(2);
    expect(stats.customerMessages).toBe(2);
    expect(stats.orderLookups).toBe(1);
    expect(stats.escalations).toBe(1);
    expect(stats.locales).toEqual({ sv: 1, de: 1 });
    expect(stats.topProducts[0]).toEqual(["karttavla", 2]);
    expect(stats.tokens.input).toBe(150);
  });

  it("underlaget till sammanfattningen saknar personuppgifter och har ett tak", () => {
    expect(redactPersonal("Order #1384, mejl anna.b@example.com, ring 070-123 45 67"))
      .toBe("Order [ordernr], mejl [mejl], ring [nummer]");
    const t = reportTranscript([
      { conversation_id: "a", role: "user", content: "Var är #1384? anna@example.com" },
      { conversation_id: "a", role: "assistant", content: "Jag hittar ingen order." },
      { conversation_id: "b", role: "user", content: "x".repeat(500) },
    ]);
    expect(t).toContain("Samtal 1:\nK: Var är [ordernr]? [mejl]\nA: Jag hittar ingen order.");
    expect(t).toContain("Samtal 2:");
    expect(t).not.toContain("anna@example.com");
    expect(reportTranscript([{ conversation_id: "a", role: "user", content: "y".repeat(400) }], 100)).toBe("");
  });
});
