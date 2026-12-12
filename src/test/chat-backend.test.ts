import { describe, expect, it } from "vitest";
import {
  formatMoney, htmlToText, normalizeOrderNumber, sameEmail, scrubStoreText, toChatLocale, toRootUrl,
} from "../../supabase/functions/_shared/chat/text.ts";
import { orderCard, orderStage, verifyOrder } from "../../supabase/functions/_shared/chat/orders.ts";
import {
  buildKnowledgeText, formatPriceTable, KNOWLEDGE_VERSION, knowledgeIsStale, occasionName, shippingFor,
  stripDeliveryClaims, type StoreKnowledge,
} from "../../supabase/functions/_shared/chat/knowledge.ts";
import { buildMarketContext, sanitizeReplyLinks } from "../../supabase/functions/_shared/chat/prompt.ts";

describe("kundchatt: text", () => {
  it("språk och rot-URL från temat", () => {
    expect(toChatLocale("de")).toBe("de");
    expect(toChatLocale("pt-BR")).toBe("sv");
    expect(toRootUrl("/")).toBe("");
    expect(toRootUrl("/de-de")).toBe("/de-de");
    expect(toRootUrl("/en-eu/")).toBe("/en-eu");
    expect(toRootUrl("https://evil.example")).toBe("");
  });

  it("HTML blir ren text", () => {
    expect(htmlToText("<p>Hej&nbsp;<b>där</b></p><ul><li>Ett</li><li>Två</li></ul>")).toBe("Hej där\n• Ett\n• Två");
  });

  it("tar bort tryckpartnerns namn och telefonnummer", () => {
    const s = scrubStoreText("Tryckt av Gelato. Ring 070-123 45 67 eller +46 70 123 45 67.");
    expect(s).not.toMatch(/gelato/i);
    expect(s).not.toMatch(/070|\+46/);
  });

  it("ordernummer och mejl", () => {
    expect(normalizeOrderNumber("order nr 1384")).toBe("#1384");
    expect(normalizeOrderNumber("#1384")).toBe("#1384");
    expect(normalizeOrderNumber("abc")).toBeNull();
    expect(sameEmail(" Anna@Exempel.se ", "anna@exempel.se")).toBe(true);
    expect(sameEmail("", "")).toBe(false);
  });

  it("priser i kundens valuta", () => {
    expect(formatMoney("149.0", "SEK", "sv")).toMatch(/^149\skr$/);
    expect(formatMoney("14.95", "EUR", "de")).toMatch(/^14,95\s€$/);
  });
});

describe("kundchatt: orderspårning", () => {
  const base = { payload: { shippingAddress: { email: "kund@exempel.se" } }, created_at: "2026-12-01T10:00:00Z" };

  it("steg från status och spårning", () => {
    expect(orderStage({ ...base, last_status: "created" })).toBe("received");
    expect(orderStage({ ...base, last_status: "printed" })).toBe("production");
    expect(orderStage({ ...base, last_status: "shipped" })).toBe("shipped");
    expect(orderStage({ ...base, tracking_url: "https://track.example/1" })).toBe("shipped");
    expect(orderStage({ ...base, delivered_at: "2026-12-05T10:00:00Z" })).toBe("delivered");
    expect(orderStage({ ...base, last_status: "canceled" })).toBe("cancelled");
  });

  it("fel mejl ger ingen träff", () => {
    expect(verifyOrder(base, "annan@exempel.se")).toBeNull();
    expect(verifyOrder(base, "KUND@exempel.se")).not.toBeNull();
    expect(verifyOrder(null, "kund@exempel.se")).toBeNull();
  });

  it("visar bara säkra spårningslänkar och inga personuppgifter", () => {
    const card = orderCard({ ...base, tracking_url: "javascript:alert(1)", tracking_code: "ABC" }, "#1384");
    expect(card.tracking).toEqual({ url: null, number: "ABC", carrier: null });
    expect(JSON.stringify(card)).not.toContain("kund@exempel.se");
  });
});

const knowledge: StoreKnowledge = {
  version: KNOWLEDGE_VERSION,
  builtAt: "2026-12-12T08:00:00Z",
  products: [
    {
      handle: "karttavla", title: "Karttavla", tags: [], collections: ["Karttavlor"],
      description: "Lång text", intro: "Karta över din plats — designa online, levereras inom 3–7 arbetsdagar.",
      occasions: ["bröllop"],
    },
  ],
  collections: [{ handle: "karttavlor", title: "Karttavlor" }],
  pages: [{ handle: "kundtjanst", title: "Kundtjänst", text: "Mejla info@arthena.se. Trycks hos Gelato." }],
  policies: [{ title: "Frakt", path: "/policies/shipping-policy", text: "49 kr, fri frakt över 499 kr." }],
  articles: [{ handle: "guide", blog: "news", title: "Guide", excerpt: "Så väljer du storlek." }],
  discounts: [{ title: "Köp 2, få 15 %", summary: "15 % rabatt på hela ordern" }],
  titles: { de: { karttavla: "Karte als Poster" } },
  shipping: {
    sv: "Sverige: 49 kr. Fri frakt på order över 499 kr. Övriga EU: 59 kr.",
    de: "Schweden: 49 SEK. Übrige EU: 59 SEK (ca. 5,40 €). Ruf an: 070-123 45 67. Gedruckt bei Gelato.",
  },
  missing: [],
};

describe("kundchatt: kunskapsbas", () => {
  it("bygger texten utan tryckpartner och egna leveranstider", () => {
    const t = buildKnowledgeText(knowledge);
    expect(t).toContain("karttavla | Karttavla");
    expect(t).toContain("Köp 2, få 15 %");
    expect(t).not.toMatch(/gelato/i);
    expect(t).not.toContain("3–7 arbetsdagar");
  });

  it("rensar leveranslöften och presenttillfällen", () => {
    expect(stripDeliveryClaims("Designa online, levereras inom 3–7 arbetsdagar.")).toBe("Designa online.");
    expect(occasionName("Occasion Mors Fars Dag")).toBe("mors dag/fars dag");
    expect(occasionName("Occasion Brollop")).toBe("bröllop");
  });

  it("prislistan visar ordinarie pris när en variant är nedsatt", () => {
    const t = formatPriceTable([
      { options: { Produkttyp: "Poster", Storlek: "30x40", Utförande: "Ingen" }, amount: "189.0", currency: "SEK", compareAt: "259.0" },
      { options: { Produkttyp: "Poster", Storlek: "50x70", Utförande: "Ingen" }, amount: "239.0", currency: "SEK", compareAt: null },
    ], "sv");
    expect(t).toMatch(/30x40 cm: Ingen 189\s?kr \(ord\. 259\s?kr\)/);
    expect(t).not.toMatch(/239\s?kr \(ord/);
  });

  it("prislistan grupperas per material och sorteras efter storlek", () => {
    const t = formatPriceTable([
      { options: { Produkttyp: "Poster", Storlek: "50x70", Utförande: "Ingen" }, amount: "399.0", currency: "SEK" },
      { options: { Produkttyp: "Poster", Storlek: "30x40", Utförande: "Ingen" }, amount: "259.0", currency: "SEK" },
      { options: { Produkttyp: "Canvas", Storlek: "30x40", Utförande: "2cm" }, amount: "699.0", currency: "SEK" },
    ], "sv");
    const lines = t.split("\n");
    expect(lines[0]).toBe("Poster:");
    expect(lines[1]).toMatch(/^ {2}30x40 cm: Ingen 259\skr$/);
    expect(lines[2]).toMatch(/^ {2}50x70 cm/);
    expect(t).toMatch(/Canvas:\n {2}30x40 cm: 2cm 699\skr/);
  });

  it("läses om efter ett dygn", () => {
    const now = Date.parse("2026-12-12T12:00:00Z");
    expect(knowledgeIsStale("2026-12-12T08:00:00Z", now)).toBe(false);
    expect(knowledgeIsStale("2026-12-10T08:00:00Z", now)).toBe(true);
    expect(knowledgeIsStale(null, now)).toBe(true);
  });
});

describe("kundchatt: länkar och sammanhang", () => {
  const idx = {
    pages: new Set(["kundtjanst"]),
    collections: new Set(["karttavlor"]),
    products: new Set(["karttavla"]),
    articles: new Set(["news/guide"]),
  };

  it("behåller kända länkar med kundens rot och tar bort andra", () => {
    const s = sanitizeReplyLinks(
      "Se [kundtjänst](/pages/kundtjanst), [kartor](https://www.arthena.se/collections/karttavlor), " +
      "[guiden](/sv-se/blogs/news/guide), [fejk](/pages/finns-inte), [extern](https://evil.example/x) " +
      "och [mejla](mailto:info@arthena.se).",
      idx,
      "/de-de",
    );
    expect(s).toContain("[kundtjänst](/de-de/pages/kundtjanst)");
    expect(s).toContain("[kartor](/de-de/collections/karttavlor)");
    expect(s).toContain("[guiden](/de-de/blogs/news/guide)");
    expect(s).toContain(" fejk,");
    expect(s).toContain(" extern ");
    expect(s).toContain("[mejla](mailto:info@arthena.se)");
  });

  it("svenska butiken har ingen rot", () => {
    expect(sanitizeReplyLinks("[Frakt](/policies/shipping-policy)", idx, "")).toBe("[Frakt](/policies/shipping-policy)");
  });

  it("kundens sammanhang har språk, valuta, rot och produktnamn", () => {
    const t = buildMarketContext({
      locale: "de", country: "DE", currency: "EUR", root: "/de-de", pagePath: "/de-de/products/karttavla",
      productHandle: "karttavla", today: "2026-12-12", priceTable: "Poster:\n  30x40 cm: Ingen 24,95 €",
      localTitles: "karttavla = Karte als Poster",
    });
    expect(t).toContain("tyska (de)");
    expect(t).toContain("valuta EUR");
    expect(t).toContain("/de-de/pages/kundtjanst");
    expect(t).toContain("Karte als Poster");
  });

  it("fraktpolicyn följer kundens språk och land, utan telefon och tryckpartner", () => {
    const de = shippingFor(knowledge, "de");
    expect(de).toContain("ca. 5,40 €");
    expect(de).not.toMatch(/070|gelato/i);
    expect(shippingFor(knowledge, "fi")).toContain("49 kr");
    const t = buildMarketContext({
      locale: "de", country: "DE", currency: "EUR", root: "/de-de", today: "2026-12-12",
      priceTable: "", localTitles: "", shipping: de,
    });
    expect(t).toContain("Fraktpolicy på tyska");
    expect(t).toContain("raden för övriga EU gäller");
    const se = buildMarketContext({
      locale: "sv", country: "SE", currency: "SEK", root: "", today: "2026-12-12",
      priceTable: "", localTitles: "", shipping: shippingFor(knowledge, "sv"),
    });
    expect(se).toContain("raden för Sverige gäller");
  });
});
