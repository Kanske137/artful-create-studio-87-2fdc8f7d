// Gelatos order-API (v4): status och avbokning.
//
// Används av kundchatten (kunden avbokar själv) och av shopify-order-cancelled
// (ordern avbokas i Shopify-admin). Inga Deno-beroenden, så reglerna testas i vitest.
//
// Gelato (https://dashboard.gelato.com/docs/orders/v4/cancel/):
//   POST https://order.gelatoapis.com/v4/orders/{id}:cancel
//   200 = avbokad, 409 = minst en artikel är redan tryckt, 404 = finns inte.
// En order som är i produktion går att avboka hos Gelato, men då återbetalas bara
// frakten. Arthenas regel: avbokning bara före produktion, alltså till och med
// status passed ("Godkänd" i Gelatos panel), aldrig från in_production.
//
// En order kan delas på flera tryckerier. Då har varje del ett eget Gelato-id och
// samma orderReferenceId, och svaret listar de andra i connectedOrderIds.

export const GELATO_ORDERS_URL = "https://order.gelatoapis.com/v4/orders";

/** Före produktion: ordern får avbokas. */
export const BEFORE_PRODUCTION: ReadonlySet<string> = new Set([
  "created", "uploading", "passed", "pending_approval", "on_hold", "not_connected", "draft",
  "pending_personalization",
]);

/** I produktion eller senare: kunden kan inte avboka. */
export const IN_PRODUCTION_OR_LATER: ReadonlySet<string> = new Set([
  "in_production", "printed", "shipped", "shipped_to_recipient", "in_transit", "out_for_delivery",
  "attempted_delivery", "delivered", "returned",
]);

export const CANCELLED_STATUSES: ReadonlySet<string> = new Set(["canceled", "cancelled"]);

export type CancelVerdict = "cancellable" | "too_late" | "already_cancelled" | "unknown";

function norm(s: unknown): string {
  return String(s ?? "").toLowerCase().trim();
}

/**
 * Bedömning för alla Gelato-ordrar som hör till en Shopify-order.
 * Okända statusar (failed, digitizing …) ger "unknown": då avbokar vi inte automatiskt.
 */
export function cancelVerdict(statuses: ReadonlyArray<string | null | undefined>): CancelVerdict {
  const s = statuses.map(norm);
  if (!s.length || s.some((x) => !x)) return "unknown";
  if (s.some((x) => IN_PRODUCTION_OR_LATER.has(x))) return "too_late";
  if (s.every((x) => CANCELLED_STATUSES.has(x))) return "already_cancelled";
  if (s.every((x) => BEFORE_PRODUCTION.has(x) || CANCELLED_STATUSES.has(x))) return "cancellable";
  return "unknown";
}

export interface GelatoOrderInfo {
  id: string;
  /** fulfillmentStatus för hela ordern, gemener. */
  status: string;
  /** Status per artikel, om Gelato skickar med det. */
  itemStatuses: string[];
  /** Andra delar av samma order (delad på flera tryckerier). */
  connectedIds: string[];
  referenceId: string | null;
}

const ID_RE = /^[A-Za-z0-9-]{6,64}$/;

export function isGelatoId(id: unknown): id is string {
  return typeof id === "string" && ID_RE.test(id);
}

export function parseGelatoOrder(json: unknown, fallbackId = ""): GelatoOrderInfo {
  const j = (json ?? {}) as Record<string, unknown>;
  const items = Array.isArray(j.items) ? (j.items as Array<Record<string, unknown>>) : [];
  const connected = Array.isArray(j.connectedOrderIds) ? j.connectedOrderIds : [];
  const id = isGelatoId(j.id) ? j.id : fallbackId;
  return {
    id,
    status: norm(j.fulfillmentStatus ?? j.status),
    itemStatuses: items.map((i) => norm(i?.fulfillmentStatus ?? i?.status)).filter(Boolean),
    connectedIds: connected.filter((c): c is string => isGelatoId(c) && c !== id),
    referenceId: typeof j.orderReferenceId === "string" ? j.orderReferenceId : null,
  };
}

/**
 * Statusarna som avgör en grupp: varje orders egen status, plus artiklar som
 * redan är i produktion (andra artikelstatusar styrs av orderns status).
 */
export function groupStatuses(group: ReadonlyArray<GelatoOrderInfo>): string[] {
  const out: string[] = [];
  for (const o of group) {
    out.push(o.status);
    for (const s of o.itemStatuses) if (IN_PRODUCTION_OR_LATER.has(s)) out.push(s);
  }
  return out;
}

type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;

export class GelatoApiError extends Error {
  constructor(public status: number, detail: string) {
    super(`gelato ${status}: ${detail}`);
  }
}

export async function getGelatoOrder(apiKey: string, id: string, f: FetchFn = fetch): Promise<GelatoOrderInfo> {
  if (!isGelatoId(id)) throw new GelatoApiError(400, "ogiltigt order-id");
  const r = await f(`${GELATO_ORDERS_URL}/${id}`, { headers: { "X-API-KEY": apiKey } });
  if (!r.ok) throw new GelatoApiError(r.status, (await r.text().catch(() => "")).slice(0, 200));
  return parseGelatoOrder(await r.json(), id);
}

/** Ordern och dess kopplade delar (om Gelato har delat den). */
export async function getGelatoOrderGroup(apiKey: string, id: string, f: FetchFn = fetch): Promise<GelatoOrderInfo[]> {
  const first = await getGelatoOrder(apiKey, id, f);
  const group = [first];
  for (const cid of first.connectedIds.slice(0, 5)) {
    if (group.some((g) => g.id === cid)) continue;
    group.push(await getGelatoOrder(apiKey, cid, f));
  }
  return group;
}

export type GelatoCancelResult = "cancelled" | "too_late" | "not_found" | "error";

export async function cancelGelatoOrder(
  apiKey: string,
  id: string,
  f: FetchFn = fetch,
): Promise<{ result: GelatoCancelResult; status: number; detail?: string }> {
  if (!isGelatoId(id)) return { result: "error", status: 400, detail: "ogiltigt order-id" };
  try {
    const r = await f(`${GELATO_ORDERS_URL}/${id}:cancel`, {
      method: "POST",
      headers: { "X-API-KEY": apiKey, "Content-Type": "application/json" },
    });
    if (r.ok) return { result: "cancelled", status: r.status };
    const detail = (await r.text().catch(() => "")).slice(0, 200);
    if (r.status === 409) return { result: "too_late", status: 409, detail };
    if (r.status === 404) return { result: "not_found", status: 404, detail };
    return { result: "error", status: r.status, detail };
  } catch (e) {
    return { result: "error", status: 0, detail: (e as Error).message.slice(0, 200) };
  }
}

/** Kontroll utan att avboka: kan ordern (alla delar) avbokas just nu? */
export async function checkGelatoGroup(
  apiKey: string,
  id: string,
  f: FetchFn = fetch,
): Promise<{ verdict: CancelVerdict | "error"; before: string[]; detail?: string }> {
  try {
    const group = await getGelatoOrderGroup(apiKey, id, f);
    return { verdict: cancelVerdict(groupStatuses(group)), before: group.map((g) => `${g.id}: ${g.status || "okänd"}`) };
  } catch (e) {
    return { verdict: "error", before: [], detail: (e as Error).message.slice(0, 200) };
  }
}

export type GroupOutcome = "cancelled" | "too_late" | "already_cancelled" | "partial" | "unknown" | "error";

export interface GroupCancel {
  outcome: GroupOutcome;
  /** "id: status" för varje del, före avbokningen. */
  before: string[];
  cancelled: string[];
  failed: Array<{ id: string; result: GelatoCancelResult; status: number; detail?: string }>;
}

/**
 * Kontrollerar hela gruppen hos Gelato och avbokar varje del som inte redan är
 * avbokad, men bara om ingen del har gått i produktion.
 */
export async function cancelGelatoGroup(apiKey: string, id: string, f: FetchFn = fetch): Promise<GroupCancel> {
  let group: GelatoOrderInfo[];
  try {
    group = await getGelatoOrderGroup(apiKey, id, f);
  } catch (e) {
    return { outcome: "error", before: [], cancelled: [], failed: [{ id, result: "error", status: (e as GelatoApiError).status ?? 0, detail: (e as Error).message.slice(0, 200) }] };
  }
  const before = group.map((g) => `${g.id}: ${g.status || "okänd"}`);
  const verdict = cancelVerdict(groupStatuses(group));
  if (verdict === "too_late") return { outcome: "too_late", before, cancelled: [], failed: [] };
  if (verdict === "already_cancelled") return { outcome: "already_cancelled", before, cancelled: [], failed: [] };
  if (verdict === "unknown") return { outcome: "unknown", before, cancelled: [], failed: [] };

  const cancelled: string[] = [];
  const failed: GroupCancel["failed"] = [];
  for (const g of group) {
    if (CANCELLED_STATUSES.has(g.status)) continue;
    const r = await cancelGelatoOrder(apiKey, g.id, f);
    if (r.result === "cancelled") cancelled.push(g.id);
    else failed.push({ id: g.id, ...r });
  }
  let outcome: GroupOutcome;
  if (!failed.length) outcome = "cancelled";
  else if (cancelled.length) outcome = "partial";
  else if (failed.every((x) => x.result === "too_late")) outcome = "too_late";
  else outcome = "error";
  return { outcome, before, cancelled, failed };
}
