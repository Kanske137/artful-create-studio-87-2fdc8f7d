// Shopify "Order cancellation" (orders/cancelled) → avboka ordern hos Gelato.
//
// Utan den här funktionen fortsätter Gelato att trycka en order som har avbokats i
// Shopify-admin. Registreras i Shopify-admin: Inställningar → Aviseringar → Webhooks →
// Skapa webhook, händelse "Avbokning av order" (Order cancellation), format JSON,
// URL https://<projekt>.supabase.co/functions/v1/shopify-order-cancelled.
// Signeras med samma hemlighet som webhooken för betalda ordrar. Utan hemlighet
// avvisas alla anrop: den här funktionen avbokar ordrar.
//
// Vad som händer (se _shared/order-cancelled.ts):
//   - Ordern har inte nått Gelato: raden i gelato_orders märks avbokad (eller skapas
//     som spärr), så att shopify-order-webhook aldrig skickar den till tryck.
//   - Gelato-ordern har inte gått i produktion: den avbokas. Gelato återbetalar till plånboken.
//   - Den är redan i produktion eller tryckt: inget görs hos Gelato, kundtjänsten får ett mejl.
//   - Redan avbokad (till exempel av kunden i chatten): inget görs.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";
import { cancelGelatoGroup, type GroupCancel } from "../_shared/gelato-orders.ts";
import { cancelledMail, cancelledPlan, type LinkRow } from "../_shared/order-cancelled.ts";
import { sendInternalMail } from "../_shared/internal-mail.ts";
import { shopifyWebhookSecret, verifyShopifyHmac } from "../_shared/shopify-hmac.ts";
import { getShopifyDomain } from "../_shared/shopify-admin.ts";

interface ShopifyOrder {
  id?: number | string;
  name?: string;
  created_at?: string | null;
  cancelled_at?: string | null;
  email?: string | null;
}

/** Spärren behövs bara när avbokningen kommer före betalningen, alltså för nya ordrar. */
const BLOCK_MAX_AGE_MS = 2 * 86_400_000;

interface Row extends LinkRow {
  id: string;
}

async function handle(order: ShopifyOrder) {
  const shopifyOrderId = String(order.id ?? "");
  const name = String(order.name ?? shopifyOrderId);
  if (!/^\d+$/.test(shopifyOrderId)) {
    console.warn("[order-cancelled] ogiltigt order-id");
    return;
  }
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const adminUrl = `https://admin.shopify.com/store/${getShopifyDomain().replace(/\.myshopify\.com$/, "")}/orders/${shopifyOrderId}`;
  const email = order.email ?? null;

  // Två varv: raden kan ändras under tiden (shopify-order-webhook skapar eller fyller den).
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data, error } = await sb.from("gelato_orders")
      .select("id, status, last_status, gelato_order_id")
      .eq("shopify_order_id", shopifyOrderId)
      .maybeSingle();
    if (error) throw new Error(`gelato_orders: ${error.message}`);
    const row = data as Row | null;
    const plan = cancelledPlan(row);
    console.log(`[order-cancelled] ${name}: plan=${plan} status=${row?.status ?? "-"} gelato=${row?.gelato_order_id ?? "-"}`);

    if (plan === "skip") return;

    if (plan === "block") {
      // Gamla ordrar (och Shopifys testaviseringar) har aldrig gått till Gelato: inget att spärra.
      const created = Date.parse(String(order.created_at ?? ""));
      if (!(Date.now() - created < BLOCK_MAX_AGE_MS)) return;
      // Betalningen är inte registrerad än: raden blir en spärr för shopify-order-webhook.
      const { error: insErr } = await sb.from("gelato_orders").insert({
        shopify_order_id: shopifyOrderId,
        shopify_order_name: name,
        status: "cancelled",
        error: "avbokad i Shopify innan ordern skickades till tryck",
      });
      if (!insErr) return;
      continue; // Raden skapades under tiden.
    }

    if (plan === "mark") {
      // Bara om ordern fortfarande saknar Gelato-id; annars avbokas den hos Gelato nedan.
      const { data: updated } = await sb.from("gelato_orders").update({ status: "cancelled" })
        .eq("shopify_order_id", shopifyOrderId).is("gelato_order_id", null).select("id");
      if (updated?.length) {
        const mail = cancelledMail({ name, plan, previousStatus: row?.status ?? null, adminUrl });
        if (mail) await sendInternalMail(mail.subject, mail.text, email);
        return;
      }
      continue;
    }

    // plan === "gelato"
    const key = Deno.env.get("GELATO_API_KEY");
    const gelatoId = String(row!.gelato_order_id);
    const gelato: GroupCancel = key
      ? await cancelGelatoGroup(key, gelatoId)
      : { outcome: "error", before: [], cancelled: [], failed: [{ id: gelatoId, result: "error", status: 0, detail: "GELATO_API_KEY saknas" }] };
    if (gelato.outcome === "cancelled" || gelato.outcome === "already_cancelled") {
      await sb.from("gelato_orders").update({ status: "cancelled", last_status: "canceled" }).eq("id", row!.id);
    } else if (gelato.outcome === "partial") {
      await sb.from("gelato_orders").update({ status: "cancel_partial" }).eq("id", row!.id);
    }
    console.log(`[order-cancelled] ${name}: gelato=${gelato.outcome} (${gelato.before.join(", ")})`);
    const mail = cancelledMail({ name, plan, gelato, adminUrl });
    if (mail) await sendInternalMail(mail.subject, mail.text, email);
    return;
  }
  console.warn(`[order-cancelled] ${name}: raden ändrades hela tiden, kontrollera ordern`);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const secret = shopifyWebhookSecret();
  if (!secret) {
    console.error("[order-cancelled] SHOPIFY_API_SECRET/SHOPIFY_WEBHOOK_SECRET saknas");
    return new Response("misconfigured", { status: 500 });
  }
  const raw = await req.text();
  if (!(await verifyShopifyHmac(raw, req.headers.get("X-Shopify-Hmac-Sha256"), secret))) {
    console.warn("[order-cancelled] fel signatur");
    return new Response("invalid hmac", { status: 401 });
  }
  const topic = req.headers.get("X-Shopify-Topic") ?? "";
  if (topic && topic !== "orders/cancelled") {
    console.warn(`[order-cancelled] fel händelse ${topic}`);
    return new Response("ignored", { status: 200 });
  }
  let order: ShopifyOrder;
  try {
    order = JSON.parse(raw);
  } catch {
    return new Response("bad json", { status: 400 });
  }
  // Bara riktigt avbokade ordrar hanteras.
  if (!order.cancelled_at) return new Response("not cancelled", { status: 200 });

  const work = handle(order).catch((e) => console.error("[order-cancelled] fel", (e as Error).message.slice(0, 300)));
  const rt = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime;
  if (rt?.waitUntil) rt.waitUntil(work);
  else await work;
  return new Response("ok", { status: 200 });
});
