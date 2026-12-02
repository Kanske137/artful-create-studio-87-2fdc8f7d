import { describe, expect, it } from "vitest";
import { saleCampaignKey, salePercent } from "./sale";

describe("salePercent", () => {
  it("räknar den verkliga rabatten", () => {
    expect(salePercent(189, 252)).toBe(25);
    expect(salePercent(74.95, 99.95)).toBe(25);
    expect(salePercent(149, 199)).toBe(25);
    expect(salePercent(80, 100)).toBe(20);
  });
  it("ger null utan äkta rea", () => {
    expect(salePercent(100, null)).toBeNull();
    expect(salePercent(100, 100)).toBeNull();
    expect(salePercent(100, 90)).toBeNull();
    expect(salePercent(100, 100.4)).toBeNull();
  });
});

describe("saleCampaignKey", () => {
  it("visar julkampanjen 15 nov–24 dec", () => {
    expect(saleCampaignKey(new Date(2026, 10, 15))).toBe("sale.campaignChristmas");
    expect(saleCampaignKey(new Date(2026, 11, 2))).toBe("sale.campaignChristmas");
    expect(saleCampaignKey(new Date(2026, 11, 24))).toBe("sale.campaignChristmas");
  });
  it("visar neutral text annars", () => {
    expect(saleCampaignKey(new Date(2026, 11, 25))).toBe("sale.campaign");
    expect(saleCampaignKey(new Date(2027, 0, 15))).toBe("sale.campaign");
    expect(saleCampaignKey(new Date(2026, 10, 14))).toBe("sale.campaign");
  });
});
