// Orderspårning för kundchatten (rena funktioner, testas i vitest).
//
// Ordern matchas mot raden i gelato_orders, som shopify-order-webhook skapar
// för varje order och gelato-webhook uppdaterar med status och spårning.
// Mejladressen finns i payload.shippingAddress.email (beställningens mejl).
// Kunden får bara se status och spårningslänk, aldrig adress eller namn.

import { sameEmail } from "./text.ts";

export type OrderStage = "received" | "production" | "shipped" | "delivered" | "cancelled";

export interface OrderRow {
  id?: string | null;
  shopify_order_name?: string | null;
  shopify_order_id?: string | null;
  shopify_order_gid?: string | null;
  gelato_order_id?: string | null;
  status?: string | null;
  last_status?: string | null;
  tracking_code?: string | null;
  tracking_url?: string | null;
  carrier?: string | null;
  fulfilled_at?: string | null;
  delivered_at?: string | null;
  created_at?: string | null;
  payload?: { orderReferenceId?: string; shippingAddress?: { email?: string } } | null;
}

export interface OrderCard {
  type: "order";
  name: string;
  stage: OrderStage;
  placedAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  tracking: { url: string | null; number: string | null; carrier: string | null } | null;
}

const PRODUCTION = new Set([
  "passed", "in_production", "printed", "uploading", "pending_approval", "on_hold",
]);
const SHIPPED = new Set([
  "shipped", "shipped_to_recipient", "in_transit", "out_for_delivery", "attempted_delivery",
]);

export function orderStage(row: OrderRow): OrderStage {
  const s = String(row.last_status ?? "").toLowerCase();
  if (s === "canceled" || s === "cancelled") return "cancelled";
  if (row.delivered_at || s === "delivered") return "delivered";
  if (row.fulfilled_at || row.tracking_url || row.tracking_code || SHIPPED.has(s)) return "shipped";
  if (PRODUCTION.has(s)) return "production";
  return "received";
}

/** Matchar ordern mot kundens mejl. Fel mejl ger samma svar som ingen order. */
export function verifyOrder(row: OrderRow | null | undefined, email: string): OrderRow | null {
  if (!row) return null;
  return sameEmail(row.payload?.shippingAddress?.email, email) ? row : null;
}

/** Bara http(s)-länkar visas som spårningslänk. */
function safeUrl(u: string | null | undefined): string | null {
  if (!u) return null;
  try {
    const url = new URL(u);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function orderCard(row: OrderRow, name: string): OrderCard {
  const stage = orderStage(row);
  const url = safeUrl(row.tracking_url);
  const tracking = url || row.tracking_code
    ? { url, number: row.tracking_code ?? null, carrier: row.carrier ?? null }
    : null;
  return {
    type: "order",
    name,
    stage,
    placedAt: row.created_at ?? null,
    shippedAt: row.fulfilled_at ?? null,
    deliveredAt: row.delivered_at ?? null,
    tracking,
  };
}

/** Kort fakta-text till Claude, så att svaret stämmer med kortet. */
export function orderFactsForModel(card: OrderCard): string {
  const parts = [
    `Order ${card.name}: steg = ${card.stage}`,
    card.placedAt ? `lagd ${card.placedAt.slice(0, 10)}` : "",
    card.shippedAt ? `skickad ${card.shippedAt.slice(0, 10)}` : "",
    card.deliveredAt ? `levererad ${card.deliveredAt.slice(0, 10)}` : "",
    card.tracking?.url ? "spårningslänk finns och visas i kortet" : "ingen spårningslänk ännu",
    card.tracking?.carrier ? `transportör ${card.tracking.carrier}` : "",
  ].filter(Boolean);
  return parts.join(", ") + ".";
}
