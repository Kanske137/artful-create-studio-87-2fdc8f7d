// Kontroll av Shopifys webhook-signatur (X-Shopify-Hmac-Sha256).
//
// Webhooks som skapats under Inställningar → Aviseringar → Webhooks i Shopify-admin
// signeras alla med samma hemlighet, som här läses från SHOPIFY_API_SECRET eller
// SHOPIFY_WEBHOOK_SECRET (samma ordning som shopify-order-webhook).

export function shopifyWebhookSecret(): string | null {
  return Deno.env.get("SHOPIFY_API_SECRET") ?? Deno.env.get("SHOPIFY_WEBHOOK_SECRET") ?? null;
}

export async function verifyShopifyHmac(rawBody: string, hmacHeader: string | null, secret: string): Promise<boolean> {
  if (!hmacHeader) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
  const digest = btoa(String.fromCharCode(...new Uint8Array(sig)));
  if (digest.length !== hmacHeader.length) return false;
  let mismatch = 0;
  for (let i = 0; i < digest.length; i++) mismatch |= digest.charCodeAt(i) ^ hmacHeader.charCodeAt(i);
  return mismatch === 0;
}
