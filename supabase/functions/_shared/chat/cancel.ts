// Avbokning i kundchatten (rena funktioner, testas i vitest).
//
// Flödet:
//  1. Kunden ber Anders avboka. Anders använder cancel_order med ordernummer och mejl
//     (samma kontroll som orderspårningen).
//  2. Servern kontrollerar ordern hos Gelato och sparar ett erbjudande i
//     chat_cancellations som gäller i 15 minuter.
//  3. Widgeten visar en ruta där kunden själv bekräftar med en knapp. Claude kan
//     aldrig avboka på egen hand.
//  4. Åtgärden cancel avbokar först hos Gelato (det som stoppar tryckningen) och
//     sedan i Shopify, med full återbetalning och Shopifys avbokningsmejl till kunden.
//
// Regeln: kunden kan avboka tills ordern går i produktion hos Gelato
// (till och med passed, "Godkänd" i Gelatos panel).

import { CANCELLED_STATUSES, IN_PRODUCTION_OR_LATER, type GroupCancel, type GroupOutcome } from "../gelato-orders.ts";
import { orderStage, type OrderRow } from "./orders.ts";

export const CANCEL_OFFER_MINUTES = 15;

export type CancelPrecheck = "check_gelato" | "too_late" | "already_cancelled" | "processing" | "manual";

/** Första kontroll mot vår egen rad i gelato_orders, innan vi frågar Gelato. */
export function cancelPrecheck(row: OrderRow): CancelPrecheck {
  const last = String(row.last_status ?? "").toLowerCase();
  if (CANCELLED_STATUSES.has(last) || row.status === "cancelled") return "already_cancelled";
  const stage = orderStage(row);
  if (stage === "shipped" || stage === "delivered" || IN_PRODUCTION_OR_LATER.has(last)) return "too_late";
  // Ordern har inte nått Gelato: antingen skapas den just nu, eller så hanteras den för hand.
  if (!row.gelato_order_id) return row.status === "received" ? "processing" : "manual";
  return "check_gelato";
}

export type CancelToolState = "offered" | "too_late" | "already_cancelled" | "processing" | "manual" | "error";

/** Svar till Claude från verktyget cancel_order. */
export function cancelToolFacts(name: string, state: CancelToolState): string {
  switch (state) {
    case "offered":
      return `Order ${name} har inte gått till tryck och kan avbokas. En ruta där kunden själv bekräftar avbokningen visas nu. ` +
        "Skriv bara en kort mening om att kunden bekräftar i rutan. Skriv inte att ordern är avbokad och upprepa inte villkoren.";
    case "too_late":
      return `Order ${name} har redan gått till tryck eller skickats och kan inte avbokas. Säg det vänligt och kort. ` +
        "Erbjud kontaktformuläret bara om kunden vill något mer.";
    case "already_cancelled":
      return `Order ${name} är redan avbokad. Säg det kort.`;
    case "processing":
      return `Order ${name} registreras just nu och kan kontrolleras om någon minut. Be kunden försöka igen om en minut.`;
    case "manual":
    case "error":
      return `Order ${name} kan inte avbokas automatiskt just nu. Öppna kontaktformuläret direkt med topic order_change och ` +
        `order_number ${name}, så hanterar kundtjänsten avbokningen.`;
  }
}

export type CancelOutcome = "cancelled" | "pending" | "too_late" | "already_cancelled" | "expired" | "kept" | "error";

export interface CancelOfferPart {
  type: "cancel_offer";
  id: string;
  name: string;
  expiresAt: string;
}

export interface CancelResultPart {
  type: "cancel_result";
  id: string;
  name: string;
  outcome: CancelOutcome;
}

/** Resultatet i Shopify: avbokad, startad (jobbet var inte klart), redan avbokad, misslyckad eller inte gjord. */
export type ShopifyCancel = "cancelled" | "started" | "already" | "failed" | "skipped";

/** Vad kunden får veta, utifrån Gelato och Shopify. */
export function confirmOutcome(gelato: GroupOutcome, shopify: ShopifyCancel): CancelOutcome {
  if (gelato === "too_late") return "too_late";
  if (gelato === "unknown" || gelato === "error") return "error";
  // En delad order där bara en del kunde avbokas: kundtjänsten tar över.
  if (gelato === "partial") return "pending";
  if (shopify === "failed" || shopify === "skipped") return "pending";
  if (gelato === "already_cancelled" && shopify === "already") return "already_cancelled";
  return "cancelled";
}

/** Shopify ska bara avbokas när inget längre tillverkas hos Gelato. */
export function shouldCancelInShopify(gelato: GroupOutcome): boolean {
  return gelato === "cancelled" || gelato === "already_cancelled";
}

/** Rad i historiken som Claude läser vid nästa meddelande. */
export function cancelNote(name: string, outcome: CancelOutcome): string {
  const t: Record<CancelOutcome, string> = {
    cancelled: `Kunden bekräftade avbokningen. Order ${name} är avbokad, hela beloppet återbetalas och kunden får Shopifys bekräftelse via mejl.`,
    pending: `Kunden bekräftade avbokningen av order ${name}. Kundtjänsten slutför avbokningen och mejlar kunden.`,
    too_late: `Kunden försökte avboka order ${name}, men den hann gå till tryck och avbokades inte.`,
    already_cancelled: `Order ${name} var redan avbokad.`,
    expired: `Tiden för att bekräfta avbokningen av order ${name} gick ut. Ordern är inte avbokad.`,
    kept: `Kunden valde att behålla order ${name}. Ordern är inte avbokad.`,
    error: `Avbokningen av order ${name} gick inte att genomföra. Ordern är inte avbokad. Erbjud kontaktformuläret (order_change) om kunden vill.`,
  };
  return t[outcome];
}

export interface CancelMailInput {
  name: string;
  outcome: CancelOutcome;
  gelato: GroupCancel;
  shopify: ShopifyCancel;
  shopifyDetail?: string;
  /** Länk till ordern i Shopify-admin. */
  adminUrl?: string | null;
}

/** Internt mejl till info@ efter en avbokning i chatten. null = inget mejl behövs. */
export function cancelEmail(m: CancelMailInput): { subject: string; text: string } | null {
  const before = m.gelato.before.length ? m.gelato.before.join(", ") : "okänd";
  const link = m.adminUrl ? `\n\nOrdern i Shopify: ${m.adminUrl}` : "";
  const failed = m.gelato.failed.map((f) => `${f.id}: ${f.result} ${f.status}${f.detail ? ` ${f.detail}` : ""}`).join("; ");

  if (m.outcome === "cancelled") {
    const shop = m.shopify === "started"
      ? "Shopify: avbokningen är startad men var inte klar när mejlet skickades. Kontrollera ordern i Shopify om en stund."
      : "Shopify: avbokad med full återbetalning till kundens betalsätt. Kunden har fått Shopifys mejl om avbokningen.";
    return {
      subject: `Kundchatten: order ${m.name} avbokad av kunden`,
      text: `Kunden avbokade order ${m.name} själv i kundchatten.\n\n` +
        `Gelato: avbokad (status innan: ${before}). Gelato återbetalar till plånboken.\n${shop}` +
        (m.shopify === "started" ? "" : "\n\nInget mer behöver göras.") + link,
    };
  }
  if (m.outcome === "pending" && m.gelato.outcome === "partial") {
    return {
      subject: `Kundchatten: ÅTGÄRD – order ${m.name} delvis avbokad hos Gelato`,
      text: `Kunden ville avboka order ${m.name} i kundchatten. Ordern är delad på flera tryckerier hos Gelato, och bara en del kunde avbokas.\n\n` +
        `Avbokade hos Gelato: ${m.gelato.cancelled.join(", ") || "inga"}\n` +
        `Gick inte att avboka: ${failed || "okänt"}\n` +
        `Status innan: ${before}\n\n` +
        "Shopify-ordern är inte avbokad. Kontrollera i Gelato, bestäm hur resten ska hanteras och mejla kunden.\n" +
        "Kunden har fått veta att kundtjänsten slutför avbokningen och mejlar." + link,
    };
  }
  if (m.outcome === "pending") {
    return {
      subject: `Kundchatten: ÅTGÄRD – avboka order ${m.name} i Shopify`,
      text: `Kunden avbokade order ${m.name} i kundchatten. Gelato-ordern är avbokad och tillverkas inte (status innan: ${before}).\n\n` +
        `Avbokningen i Shopify gick inte igenom${m.shopifyDetail ? `: ${m.shopifyDetail}` : "."}\n` +
        "Gör så här: öppna ordern i Shopify, välj Mer åtgärder och Avbryt order, återbetala hela beloppet och låt Shopify mejla kunden.\n\n" +
        "Kunden har fått veta att kundtjänsten slutför avbokningen och mejlar." + link,
    };
  }
  if (m.outcome === "error") {
    const why = m.gelato.outcome === "unknown"
      ? `Gelato visar en status som inte avbokas automatiskt (${before}).`
      : `Gelato svarade inte som väntat${failed ? ` (${failed})` : ""}.`;
    return {
      subject: `Kundchatten: order ${m.name} kunde inte avbokas automatiskt`,
      text: `Kunden försökte avboka order ${m.name} i kundchatten, men det gick inte automatiskt. Ordern är inte avbokad.\n\n${why}\n\n` +
        "Kunden har fått veta att ordern inte är avbokad och kan skicka ett ärende. Vill du hinna stoppa ordern: avboka den i Gelato och Shopify." + link,
    };
  }
  return null;
}
