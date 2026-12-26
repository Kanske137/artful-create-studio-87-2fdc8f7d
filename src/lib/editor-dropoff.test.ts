import { describe, expect, it } from "vitest";
import type { EventRow, GenerationRow, SessionRow } from "@/lib/admin-analytics";
import { blockRows, browserName, buildVisits, gateStats, groupFunnel, kindsByHandle, lastSteps, onlyClicked, reloadRows } from "./editor-dropoff";

let id = 0;
const ev = (key: string, min: number, type: string, handle: string | null = null, payload: Record<string, unknown> = {}): EventRow => ({
  id: ++id,
  session_key: key,
  ts: new Date(Date.UTC(2026, 11, 20, 10, min)).toISOString(),
  type,
  design_id: null,
  handle,
  product_type: null,
  payload,
});
const gen = (key: string, min: number, status = "succeeded", ms = 20000, handle = "kungtavla"): GenerationRow =>
  ({
    id: String(++id),
    session_key: key,
    created_at: new Date(Date.UTC(2026, 11, 20, 10, min)).toISOString(),
    status,
    duration_ms: ms,
    handle,
  }) as unknown as GenerationRow;
const ses = (key: string, device = "mobile", email: string | null = null): SessionRow =>
  ({ session_key: key, device, email, locale: "sv", first_handle: null }) as unknown as SessionRow;

describe("avhoppsrapporten", () => {
  const sessions = [ses("a"), ses("b", "desktop"), ses("c", "mobile", "x@y.se"), ses("d"), ses("r", "bot")];
  const events = [
    // a: stoppad för att fotot saknas, löser det aldrig
    ev("a", 0, "editor_opened", "kungtavla"),
    ev("a", 1, "interacted", "kungtavla"),
    ev("a", 2, "order_blocked_click", "kungtavla", { reason: "photo" }),
    // b: karta, spärrad på exempeltext, godkänner och lägger i varukorgen
    ev("b", 0, "interacted", "karttavla"),
    ev("b", 1, "map_edited"),
    ev("b", 2, "order_blocked_click", "karttavla", { reason: "exampleTexts" }),
    ev("b", 3, "order_examples_confirmed"),
    ev("b", 4, "add_to_cart", "karttavla"),
    ev("b", 9, "order_placed", "karttavla"),
    // c: tre AI-bilder, har e-post, ingen varukorg
    ev("c", 0, "interacted", "kungtavla"),
    ev("c", 1, "photo_picker_opened"),
    ev("c", 1, "photo_uploaded", "kungtavla"),
    // d: bara klick
    ev("d", 0, "editor_opened", "kungtavla"),
    ev("d", 0, "interacted", "kungtavla"),
    // robot
    ev("r", 0, "bot_visit", "kungtavla"),
    ev("r", 0, "interacted", "kungtavla"),
  ];
  const gens = [gen("c", 2), gen("c", 3), gen("c", 30)];
  const visits = buildVisits(sessions, events, gens);

  it("räknar bara besökare som gjort något och hoppar över robotar", () => {
    expect(visits.map((v) => v.key).sort()).toEqual(["a", "b", "c", "d"]);
    expect(visits.filter(onlyClicked).map((v) => v.key)).toEqual(["d"]);
  });

  it("skriver händelsekedjan och räknar inte långa pauser", () => {
    const c = visits.find((v) => v.key === "c")!;
    expect(c.trace).toBe("klickade → öppnade bildväljaren → laddade upp bild → fick en AI-bild ×3 (3 min)");
    expect(c.last).toBe("gen_ok");
    expect(c.genSec).toEqual([20, 20, 20]);
  });

  it("visar var de som inte handlade slutade", () => {
    // b lade i varukorgen och räknas inte.
    expect(Object.fromEntries(lastSteps(visits).map((r) => [r.last, r.n]))).toEqual({
      "fick en AI-bild": 1,
      "bara klickade": 1,
      "tryckte Beställ men stoppades": 1,
    });
  });

  it("räknar spärrar och hur många som löste dem", () => {
    const rows = Object.fromEntries(blockRows(visits).map((r) => [r.reason, [r.visits, r.solved]]));
    expect(rows).toEqual({ "exempeltexten är kvar": [1, 1], "foto saknas": [1, 0] });
  });

  it("räknar gränsen för gratisbilder", () => {
    expect(gateStats(visits)).toEqual({
      reached: 1,
      gaveEmail: 1,
      gaveEmailCart: 0,
      noEmailCart: 0,
      noEmailLeft: 0,
      fewImages: 0,
      fewImagesCart: 0,
    });
  });

  it("sorterar mallarna efter vad besökarna gör i dem", () => {
    const kinds = kindsByHandle(visits, events);
    expect(kinds.get("kungtavla")).toBe("ai");
    expect(kinds.get("karttavla")).toBe("karta");
  });

  it("summerar per grupp", () => {
    const rows = groupFunnel(visits, (v) => v.device);
    expect(rows[0]).toMatchObject({ label: "mobil", visits: 3, onlyClicked: 1, uploaded: 1, gotImage: 1, blocked: 1, cart: 0 });
    expect(rows[1]).toMatchObject({ label: "dator", visits: 1, cart: 1, ordered: 1 });
  });

  it("ser när sidan laddas om under fotouppladdningen", () => {
    const ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
    const vs = buildVisits(
      [ses("p"), ses("q"), ses("l")],
      [
        ev("p", 0, "editor_opened", "foto-till-konst", { ua }),
        ev("p", 1, "interacted", "foto-till-konst"),
        ev("p", 2, "photo_picker_opened"),
        ev("p", 3, "interacted", "foto-till-konst"),
        ev("p", 4, "photo_picker_opened"),
        ev("p", 5, "photo_uploaded", "foto-till-konst"),
        // q byter mall: en ny sida, ingen omladdning
        ev("q", 1, "interacted", "kungtavla"),
        ev("q", 2, "photo_picker_opened"),
        ev("q", 3, "interacted", "drottningtavla"),
        // l: mallen ställde in sig själv, ingen klickade
        ev("l", 1, "layout_changed", "lattext-tavla"),
        ev("l", 1, "song_mode"),
      ],
      [],
    );
    expect(vs.map((v) => v.key).sort()).toEqual(["p", "q"]);
    const p = vs.find((v) => v.key === "p")!;
    expect([p.reloadAfterPicker, p.reloadAfterPhoto, p.reloadOther]).toEqual([1, 0, 0]);
    expect(p.trace).toContain("öppnade bildväljaren → sidan laddades om → öppnade bildväljaren");
    expect(p.browser).toBe("Safari, iPhone");
    expect(vs.find((v) => v.key === "q")!.reloadAfterPicker).toBe(0);
    expect(reloadRows(vs, () => "alla")).toEqual([{ label: "alla", photoVisits: 2, reloaded: 1, reloadedCart: 0, keptCart: 0 }]);
  });

  it("känner igen appar som visar sidan i ett eget fönster", () => {
    expect(browserName("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) GSA/340 Mobile/15E148 Safari/604.1")).toBe("Google-appen, iPhone");
    expect(browserName("Mozilla/5.0 (iPhone; ...) Mobile/15E148 Instagram 350")).toBe("Instagram-appen");
    expect(browserName("Mozilla/5.0 (Linux; Android 14; SM-S911B; wv) Chrome/130 Mobile Safari/537.36")).toBe("app på Android");
    expect(browserName("Mozilla/5.0 (Windows NT 10.0) Chrome/130 Safari/537.36 Edg/130")).toBe("Edge, dator");
  });
});
