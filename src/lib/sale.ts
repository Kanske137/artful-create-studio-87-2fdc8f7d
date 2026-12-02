// Rea-märket och kampanjraden i editorn. Allt räknas från Shopifys pris och
// jämförpris, så texten aldrig lovar en annan rabatt än den kunden får.

/** Rabatt i hela procent, eller null när varianten inte är på rea. */
export function salePercent(amount: number | null | undefined, compareAt: number | null | undefined): number | null {
  if (!amount || !compareAt || compareAt <= amount) return null;
  const pct = Math.round((1 - amount / compareAt) * 100);
  return pct >= 1 ? pct : null;
}

/** Julkampanjens text 15 november–24 december, annars en neutral kampanjtext
 *  (så att "Julkampanj" inte står kvar i januari). */
export function saleCampaignKey(now: Date = new Date()): "sale.campaignChristmas" | "sale.campaign" {
  const m = now.getMonth(); // 0 = januari
  const d = now.getDate();
  const christmas = (m === 10 && d >= 15) || (m === 11 && d <= 24);
  return christmas ? "sale.campaignChristmas" : "sale.campaign";
}
