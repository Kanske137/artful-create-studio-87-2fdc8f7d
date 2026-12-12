// En order avbokas i Shopify → vad händer hos Gelato (rena funktioner, testas i vitest).
// Används av edge-funktionen shopify-order-cancelled.

import { CANCELLED_STATUSES, type GroupCancel } from "./gelato-orders.ts";

export interface LinkRow {
  status?: string | null;
  last_status?: string | null;
  gelato_order_id?: string | null;
}

/**
 * block   = ingen rad ännu (betalningen har inte registrerats): spara en spärr så att
 *           shopify-order-webhook aldrig skickar ordern till tryck
 * mark    = raden finns men ordern har inte nått Gelato: märk den avbokad
 * skip    = redan avbokad (till exempel av kunden i chatten)
 * gelato  = avboka Gelato-ordern om den inte har gått i produktion
 */
export type CancelledPlan = "block" | "mark" | "skip" | "gelato";

export function cancelledPlan(row: LinkRow | null | undefined): CancelledPlan {
  if (!row) return "block";
  const last = String(row.last_status ?? "").toLowerCase();
  if (row.status === "cancelled" || CANCELLED_STATUSES.has(last)) return "skip";
  if (!row.gelato_order_id) return "mark";
  return "gelato";
}

/** Mejl till kundtjänsten när en order har avbokats i Shopify. null = inget mejl. */
export function cancelledMail(a: {
  name: string;
  plan: CancelledPlan;
  /** Status i gelato_orders innan avbokningen (för plan "mark"). */
  previousStatus?: string | null;
  gelato?: GroupCancel;
  adminUrl?: string | null;
}): { subject: string; text: string } | null {
  const link = a.adminUrl ? `\n\nOrdern i Shopify: ${a.adminUrl}` : "";
  if (a.plan === "mark") {
    // Ordern skickas just nu (received): spärren i shopify-order-webhook sköter det, inget mejl.
    if (!a.previousStatus || a.previousStatus === "received") return null;
    return {
      subject: `Order ${a.name} avbokad i Shopify – fanns inte hos Gelato`,
      text: `Order ${a.name} har avbokats i Shopify. Den hade inte skickats till Gelato automatiskt (status ${a.previousStatus}), ` +
        "så inget behövde avbokas där.\n\nHar du lagt ordern för hand i Gelato: avboka den där." + link,
    };
  }
  if (a.plan !== "gelato" || !a.gelato) return null;
  const g = a.gelato;
  const before = g.before.length ? g.before.join(", ") : "okänd";
  const failed = g.failed.map((f) => `${f.id}: ${f.result} ${f.status}${f.detail ? ` ${f.detail}` : ""}`).join("; ");
  switch (g.outcome) {
    case "cancelled":
      return {
        subject: `Order ${a.name} avbokad i Shopify – även avbokad hos Gelato`,
        text: `Order ${a.name} har avbokats i Shopify, och Gelato-ordern är också avbokad (status innan: ${before}). ` +
          "Gelato återbetalar till plånboken. Inget mer behöver göras." + link,
      };
    case "already_cancelled":
      return null;
    case "too_late":
      return {
        subject: `Order ${a.name} avbokad i Shopify – redan i tryck hos Gelato`,
        text: `Order ${a.name} har avbokats i Shopify, men Gelato-ordern har redan gått till tryck (${before}). Den är inte avbokad hos Gelato.\n\n` +
          "Är den bara i produktion kan du fortfarande avboka den i Gelatos panel, men då återbetalar Gelato bara frakten. " +
          "Är den tryckt eller skickad går den inte att avboka." + link,
      };
    case "partial":
      return {
        subject: `ÅTGÄRD: order ${a.name} bara delvis avbokad hos Gelato`,
        text: `Order ${a.name} har avbokats i Shopify. Ordern är delad på flera tryckerier hos Gelato, och bara en del kunde avbokas.\n\n` +
          `Avbokade: ${g.cancelled.join(", ") || "inga"}\nGick inte: ${failed || "okänt"}\nStatus innan: ${before}\n\nKontrollera resten i Gelato.` + link,
      };
    default:
      return {
        subject: `ÅTGÄRD: order ${a.name} avbokad i Shopify men inte hos Gelato`,
        text: `Order ${a.name} har avbokats i Shopify, men Gelato-ordern kunde inte avbokas automatiskt ` +
          `(${g.outcome === "unknown" ? `status ${before}` : failed || "Gelato svarade inte"}).\n\nAvboka den i Gelatos panel om den inte har gått till tryck.` + link,
      };
  }
}
