import { describe, expect, it } from "vitest";
import { recentTotals, summarizeCards, type ChatConversation } from "@/lib/admin-chat";

const conv = (over: Partial<ChatConversation>): ChatConversation => ({
  id: "x", startedAt: "2026-12-10T10:00:00Z", lastMessageAt: "2026-12-10T10:00:00Z", locale: "sv", country: "SE",
  pagePath: null, messageCount: 4, productsShown: [], orderLookups: 0, escalated: false, cleared: false, tokens: 100,
  ...over,
});

describe("admin: kundchatt", () => {
  it("summerar senaste veckans samtal", () => {
    const now = new Date("2026-12-12T12:00:00Z").getTime();
    const t = recentTotals([
      conv({ id: "a", messageCount: 4, orderLookups: 1 }),
      conv({ id: "b", locale: "de", messageCount: 3, escalated: true }),
      conv({ id: "c", lastMessageAt: "2026-11-01T10:00:00Z" }),
    ], 7, now);
    expect(t.conversations).toBe(2);
    expect(t.customerMessages).toBe(4);
    expect(t.orderLookups).toBe(1);
    expect(t.escalations).toBe(1);
    expect(t.locales).toEqual([["sv", 1], ["de", 1]]);
  });

  it("beskriver korten och formulären som visades", () => {
    expect(summarizeCards([
      { type: "text", text: "Hej" },
      { type: "products", items: [{ handle: "karttavla" }, { handle: "husposter" }] },
      { type: "order", name: "#1384", stage: "shipped" },
      { type: "contact_form", topic: "damage", summary: "Trasig" },
      { type: "cancel_offer", id: "x", name: "#1390", expiresAt: "2026-12-12T12:00:00Z" },
      { type: "cancel_result", id: "x", name: "#1390", outcome: "too_late" },
    ]).map((c) => c.label)).toEqual([
      "Produktkort: karttavla, husposter",
      "Orderstatus #1384: shipped",
      "Kundtjänstformulär (damage)",
      "Avbokningsruta #1390",
      "Avbokning #1390: För sent, redan i tryck",
    ]);
    expect(summarizeCards(null)).toEqual([]);
  });
});
