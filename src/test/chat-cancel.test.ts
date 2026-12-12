import { describe, expect, it, vi } from "vitest";
import {
  cancelGelatoGroup, cancelGelatoOrder, cancelVerdict, checkGelatoGroup, groupStatuses, parseGelatoOrder,
  type GroupCancel,
} from "../../supabase/functions/_shared/gelato-orders.ts";
import {
  cancelEmail, cancelNote, cancelPrecheck, cancelToolFacts, confirmOutcome, shouldCancelInShopify,
} from "../../supabase/functions/_shared/chat/cancel.ts";
import { CHAT_TOOLS, RULES } from "../../supabase/functions/_shared/chat/prompt.ts";
import { cancelledMail, cancelledPlan } from "../../supabase/functions/_shared/order-cancelled.ts";

const A = "37365096-6628-4538-a9c2-fbf9892deb85";
const B = "2b8b2b0d-1383-44ac-a650-17619b30a0dc";

function res(status: number, body: unknown = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => (typeof body === "string" ? body : JSON.stringify(body)),
  } as unknown as Response;
}

/** Låtsas-Gelato: orders = id → order-JSON, cancel = id → HTTP-status för :cancel. */
function fakeGelato(orders: Record<string, unknown>, cancel: Record<string, number> = {}) {
  return vi.fn(async (url: string, init?: RequestInit) => {
    const m = url.match(/\/v4\/orders\/([^/:]+)(:cancel)?$/);
    if (!m) return res(400);
    const [, id, isCancel] = m;
    expect((init?.headers as Record<string, string>)["X-API-KEY"]).toBe("nyckel");
    if (isCancel) {
      expect(init?.method).toBe("POST");
      return res(cancel[id] ?? 200, cancel[id] && cancel[id] !== 200 ? "nej" : {});
    }
    return orders[id] ? res(200, orders[id]) : res(404, "not found");
  });
}

describe("Gelato: när får en order avbokas", () => {
  it("före produktion går det, från in_production går det inte", () => {
    expect(cancelVerdict(["passed"])).toBe("cancellable");
    expect(cancelVerdict(["created", "PASSED"])).toBe("cancellable");
    expect(cancelVerdict(["pending_approval"])).toBe("cancellable");
    expect(cancelVerdict(["in_production"])).toBe("too_late");
    expect(cancelVerdict(["passed", "printed"])).toBe("too_late");
    expect(cancelVerdict(["shipped"])).toBe("too_late");
    expect(cancelVerdict(["canceled"])).toBe("already_cancelled");
    expect(cancelVerdict(["canceled", "passed"])).toBe("cancellable");
  });

  it("okända eller saknade statusar avbokas inte automatiskt", () => {
    expect(cancelVerdict(["failed"])).toBe("unknown");
    expect(cancelVerdict([])).toBe("unknown");
    expect(cancelVerdict(["", "passed"])).toBe("unknown");
    expect(cancelVerdict([null])).toBe("unknown");
  });

  it("en artikel i produktion räknas, andra artikelstatusar styrs av ordern", () => {
    const o = parseGelatoOrder({ id: A, fulfillmentStatus: "passed", items: [{ fulfillmentStatus: "in_production" }, { status: "whatever" }] });
    expect(groupStatuses([o])).toEqual(["passed", "in_production"]);
    expect(cancelVerdict(groupStatuses([o]))).toBe("too_late");
    const p = parseGelatoOrder({ id: A, fulfillmentStatus: "passed", items: [{ status: "something_new" }] });
    expect(cancelVerdict(groupStatuses([p]))).toBe("cancellable");
  });

  it("läser kopplade ordrar och tål konstiga svar", () => {
    const o = parseGelatoOrder({ id: A, fulfillmentStatus: "Passed", connectedOrderIds: [B, A, "x", 5], orderReferenceId: "#1384" });
    expect(o).toEqual({ id: A, status: "passed", itemStatuses: [], connectedIds: [B], referenceId: "#1384" });
    expect(parseGelatoOrder(null, A).id).toBe(A);
  });
});

describe("Gelato: avbokning via API:t", () => {
  it("hämtar ordern och avbokar den när den inte har gått till tryck", async () => {
    const f = fakeGelato({ [A]: { id: A, fulfillmentStatus: "passed" } });
    const r = await cancelGelatoGroup("nyckel", A, f);
    expect(r.outcome).toBe("cancelled");
    expect(r.cancelled).toEqual([A]);
    expect(r.before).toEqual([`${A}: passed`]);
    expect(f.mock.calls.map((c) => c[0])).toEqual([
      `https://order.gelatoapis.com/v4/orders/${A}`,
      `https://order.gelatoapis.com/v4/orders/${A}:cancel`,
    ]);
  });

  it("avbokar inget när ordern är i produktion", async () => {
    const f = fakeGelato({ [A]: { id: A, fulfillmentStatus: "in_production" } });
    const r = await cancelGelatoGroup("nyckel", A, f);
    expect(r.outcome).toBe("too_late");
    expect(f.mock.calls.some((c) => String(c[0]).endsWith(":cancel"))).toBe(false);
  });

  it("delad order: alla delar avbokas, men ingen om en del redan trycks", async () => {
    const both = fakeGelato({ [A]: { id: A, fulfillmentStatus: "passed", connectedOrderIds: [B] }, [B]: { id: B, fulfillmentStatus: "created" } });
    const r = await cancelGelatoGroup("nyckel", A, both);
    expect(r.outcome).toBe("cancelled");
    expect(r.cancelled).toEqual([A, B]);

    const oneLate = fakeGelato({ [A]: { id: A, fulfillmentStatus: "passed", connectedOrderIds: [B] }, [B]: { id: B, fulfillmentStatus: "printed" } });
    const r2 = await cancelGelatoGroup("nyckel", A, oneLate);
    expect(r2.outcome).toBe("too_late");
    expect(oneLate.mock.calls.some((c) => String(c[0]).endsWith(":cancel"))).toBe(false);
  });

  it("409 från Gelato betyder för sent, en delvis avbokning blir partial", async () => {
    const late = fakeGelato({ [A]: { id: A, fulfillmentStatus: "passed" } }, { [A]: 409 });
    expect((await cancelGelatoGroup("nyckel", A, late)).outcome).toBe("too_late");

    const partial = fakeGelato({ [A]: { id: A, fulfillmentStatus: "passed", connectedOrderIds: [B] }, [B]: { id: B, fulfillmentStatus: "passed" } }, { [B]: 409 });
    const r = await cancelGelatoGroup("nyckel", A, partial);
    expect(r.outcome).toBe("partial");
    expect(r.cancelled).toEqual([A]);
    expect(r.failed[0]).toMatchObject({ id: B, result: "too_late", status: 409 });
  });

  it("fel hos Gelato ger error och inga avbokningar", async () => {
    const f = vi.fn(async () => res(500, "trasigt"));
    const r = await cancelGelatoGroup("nyckel", A, f);
    expect(r.outcome).toBe("error");
    expect(f).toHaveBeenCalledTimes(1);
    expect((await checkGelatoGroup("nyckel", A, f)).verdict).toBe("error");
    expect((await cancelGelatoOrder("nyckel", "../hack", f)).result).toBe("error");
  });

  it("kontrollen avbokar ingenting", async () => {
    const f = fakeGelato({ [A]: { id: A, fulfillmentStatus: "passed" } });
    expect(await checkGelatoGroup("nyckel", A, f)).toEqual({ verdict: "cancellable", before: [`${A}: passed`] });
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe("kundchatt: avbokning", () => {
  it("förkontroll mot vår egen orderrad", () => {
    expect(cancelPrecheck({ gelato_order_id: A, last_status: "passed", status: "submitted" })).toBe("check_gelato");
    expect(cancelPrecheck({ gelato_order_id: A, last_status: "canceled" })).toBe("already_cancelled");
    expect(cancelPrecheck({ gelato_order_id: A, status: "cancelled" })).toBe("already_cancelled");
    expect(cancelPrecheck({ gelato_order_id: A, last_status: "in_production" })).toBe("too_late");
    expect(cancelPrecheck({ gelato_order_id: A, tracking_url: "https://track" })).toBe("too_late");
    expect(cancelPrecheck({ gelato_order_id: null, status: "received" })).toBe("processing");
    expect(cancelPrecheck({ gelato_order_id: null, status: "pending_manual" })).toBe("manual");
  });

  it("Shopify avbokas bara när inget längre tillverkas", () => {
    expect(shouldCancelInShopify("cancelled")).toBe(true);
    expect(shouldCancelInShopify("already_cancelled")).toBe(true);
    for (const g of ["too_late", "partial", "unknown", "error"] as const) expect(shouldCancelInShopify(g)).toBe(false);
  });

  it("utfallet som kunden ser", () => {
    expect(confirmOutcome("cancelled", "cancelled")).toBe("cancelled");
    expect(confirmOutcome("cancelled", "started")).toBe("cancelled");
    expect(confirmOutcome("cancelled", "already")).toBe("cancelled");
    expect(confirmOutcome("cancelled", "failed")).toBe("pending");
    expect(confirmOutcome("already_cancelled", "already")).toBe("already_cancelled");
    expect(confirmOutcome("already_cancelled", "cancelled")).toBe("cancelled");
    expect(confirmOutcome("partial", "skipped")).toBe("pending");
    expect(confirmOutcome("too_late", "skipped")).toBe("too_late");
    expect(confirmOutcome("unknown", "skipped")).toBe("error");
    expect(confirmOutcome("error", "skipped")).toBe("error");
  });

  it("Claude får veta att rutan inte avbokar och vad som gäller annars", () => {
    expect(cancelToolFacts("#1384", "offered")).toMatch(/Skriv inte att ordern är avbokad/);
    expect(cancelToolFacts("#1384", "manual")).toMatch(/order_change/);
    expect(cancelToolFacts("#1384", "processing")).toMatch(/om en minut/);
    expect(cancelNote("#1384", "kept")).toMatch(/inte avbokad/);
    expect(cancelNote("#1384", "cancelled")).toMatch(/avbokad/);
  });

  it("mejlen till kundtjänsten", () => {
    const g = (outcome: GroupCancel["outcome"], extra: Partial<GroupCancel> = {}): GroupCancel => ({
      outcome, before: [`${A}: passed`], cancelled: outcome === "cancelled" ? [A] : [], failed: [], ...extra,
    });
    const url = "https://admin.shopify.com/store/wdxugd-yq/orders/123";
    const ok = cancelEmail({ name: "#1384", outcome: "cancelled", gelato: g("cancelled"), shopify: "cancelled", adminUrl: url })!;
    expect(ok.subject).toBe("Kundchatten: order #1384 avbokad av kunden");
    expect(ok.text).toContain("Inget mer behöver göras.");
    expect(ok.text).toContain(url);

    const fail = cancelEmail({ name: "#1384", outcome: "pending", gelato: g("cancelled"), shopify: "failed", shopifyDetail: "Access denied" })!;
    expect(fail.subject).toContain("ÅTGÄRD");
    expect(fail.text).toContain("Access denied");
    expect(fail.text).toContain("Avbryt order");

    const part = cancelEmail({
      name: "#1384", outcome: "pending", shopify: "skipped",
      gelato: g("partial", { cancelled: [A], failed: [{ id: B, result: "too_late", status: 409 }] }),
    })!;
    expect(part.subject).toContain("delvis");
    expect(part.text).toContain(B);

    const err = cancelEmail({ name: "#1384", outcome: "error", gelato: g("unknown"), shopify: "skipped" })!;
    expect(err.text).toContain("inte avbokad");
    expect(cancelEmail({ name: "#1384", outcome: "too_late", gelato: g("too_late"), shopify: "skipped" })).toBeNull();
    expect(cancelEmail({ name: "#1384", outcome: "kept", gelato: g("cancelled"), shopify: "skipped" })).toBeNull();
  });

  it("verktyget och reglerna finns i prompten", () => {
    const tool = CHAT_TOOLS.find((t) => t.name === "cancel_order");
    expect(tool?.input_schema.required).toEqual(["order_number", "email"]);
    expect(RULES).toContain("AVBOKNING (cancel_order)");
    expect(RULES).not.toContain("Vill kunden ändra eller avboka: öppna kontaktformuläret direkt");
  });
});

describe("avbokning i Shopify-admin", () => {
  it("plan utifrån raden i gelato_orders", () => {
    expect(cancelledPlan(null)).toBe("block");
    expect(cancelledPlan({ status: "cancelled", gelato_order_id: A })).toBe("skip");
    expect(cancelledPlan({ status: "submitted", last_status: "canceled", gelato_order_id: A })).toBe("skip");
    expect(cancelledPlan({ status: "received", gelato_order_id: null })).toBe("mark");
    expect(cancelledPlan({ status: "pending_manual", gelato_order_id: null })).toBe("mark");
    expect(cancelledPlan({ status: "submitted", last_status: "passed", gelato_order_id: A })).toBe("gelato");
  });

  it("mejl bara när kundtjänsten behöver veta något", () => {
    const g = (outcome: GroupCancel["outcome"]): GroupCancel => ({ outcome, before: [`${A}: in_production`], cancelled: [], failed: [] });
    expect(cancelledMail({ name: "#1390", plan: "mark", previousStatus: "received" })).toBeNull();
    expect(cancelledMail({ name: "#1390", plan: "mark", previousStatus: "pending_manual" })!.text).toContain("för hand i Gelato");
    expect(cancelledMail({ name: "#1390", plan: "gelato", gelato: g("cancelled") })!.subject).toContain("även avbokad hos Gelato");
    expect(cancelledMail({ name: "#1390", plan: "gelato", gelato: g("already_cancelled") })).toBeNull();
    const late = cancelledMail({ name: "#1390", plan: "gelato", gelato: g("too_late") })!;
    expect(late.subject).toContain("redan i tryck");
    expect(late.text).toContain("bara frakten");
    expect(cancelledMail({ name: "#1390", plan: "gelato", gelato: g("error") })!.subject).toContain("ÅTGÄRD");
    expect(cancelledMail({ name: "#1390", plan: "skip" })).toBeNull();
  });
});
