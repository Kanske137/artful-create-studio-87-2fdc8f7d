// Avhoppsrapporten i admin (/admin/avhopp): var i editorn besökarna slutar.
//
// Ren logik utan databas, så att den går att testa. En "besökare" är en
// session_key (en enhet/webbläsare). Bara besökare som gjort något räknas:
// tusentals robotar öppnar editorn utan att klicka, och de säger inget om
// hur kunderna förstår den.
import type { EventRow, GenerationRow, SessionRow } from "@/lib/admin-analytics";

/** Vad mallen kräver av kunden. Läses ur vad besökarna faktiskt har gjort i
 *  mallen, så att nya mallar hamnar rätt utan en lista att underhålla. */
export type TemplateKind = "ai" | "foto" | "karta" | "lopp_lat" | "text";

export const KIND_LABEL: Record<TemplateKind, string> = {
  ai: "Foto som görs om till konst",
  foto: "Eget foto",
  karta: "Karta och stjärnhimmel",
  lopp_lat: "Lopp och låt",
  text: "Text och val",
};

export interface Visit {
  key: string;
  handle: string;
  device: "mobil" | "dator" | "okänd";
  /** Webbläsare eller app, läst ur den senaste öppningen. */
  browser: string;
  locale: string;
  start: number;
  /** Aktiv tid i sekunder: luckor över tio minuter räknas inte. */
  activeSec: number;
  uploads: number;
  picker: number;
  gensOk: number;
  gensFail: number;
  genSec: number[];
  edits: number;
  blocks: string[];
  carts: number;
  orders: number;
  hasEmail: boolean;
  /** Sidan laddades om på samma mall medan kunden höll på. Fotot och
   *  ändringarna försvinner då. Räknas per vad som hände strax innan. */
  reloadAfterPicker: number;
  reloadAfterPhoto: number;
  reloadOther: number;
  /** Sista handlingen (se ACTION_LABEL). */
  last: string;
  /** Kort händelsekedja utan personuppgifter. */
  trace: string;
}

/** Gratis AI-bilder innan e-posten krävs (samma som lib/subscriber-gate). */
export const FREE_GENERATIONS = 3;

const ACTION_LABEL: Record<string, string> = {
  interacted: "klickade",
  photo_picker_opened: "öppnade bildväljaren",
  photo_uploaded: "laddade upp bild",
  layout_changed: "bytte layout",
  text_edited: "ändrade text",
  map_edited: "valde plats",
  star_date_edited: "valde datum",
  reloaded: "sidan laddades om",
  race_selected: "valde lopp",
  race_gpx_uploaded: "laddade upp bana",
  song_selected: "valde låt",
  song_mode: "bytte låtläge",
  ai_style_original: "valde originalbilden",
  order_blocked_click: "tryckte Beställ men stoppades",
  order_clicked: "tryckte Beställ",
  order_sheet_shown: "fick frågan om texten",
  order_sheet_done: "svarade och beställde",
  order_sheet_closed: "stängde frågan om texten",
  order_failed: "beställningen misslyckades",
  order_examples_confirmed: "godkände exemplet",
  add_to_cart: "lade i varukorgen",
  order_placed: "köpte",
  gen_ok: "fick en AI-bild",
  gen_fail: "AI-bilden misslyckades",
  gen_started: "lämnade medan AI-bilden skapades",
  ai_auto_create: "AI-bilden startade direkt",
  start_here: "tryckte på startknappen",
  draft_offered: "erbjöds sin sparade tavla",
  draft_resumed: "öppnade sin sparade tavla",
  draft_restored: "sparade tavlan öppnades igen",
  draft_discarded: "började om",
  email_gate_shown: "fick frågan om e-post",
  email_gate_registered: "angav e-post",
  email_gate_closed: "stängde frågan om e-post",
  section_opened: "öppnade en flik",
  editor_left: "lämnade sidan",
};

export const actionLabel = (type: string): string => ACTION_LABEL[type] ?? type;

export const BLOCK_LABEL: Record<string, string> = {
  generation: "AI-bilden var inte klar",
  photo: "foto saknas",
  photoMulti: "flera foton saknas",
  customize: "inget är ändrat",
  demo: "exempelbilden är kvar",
  race: "inget lopp valt",
  raceExample: "exempelloppet är kvar",
  song: "ingen låt vald",
  songLyrics: "låttext saknas",
  songTexts: "titel eller artist saknas",
  songLyricsReview: "låttexten är inte godkänd",
  exampleTexts: "exempeltexten är kvar",
  starDate: "exempeldatumet är kvar",
  birth: "namn eller längd saknas",
  birthFit: "barnet får inte plats",
};

/** Sådant som bara följer med och aldrig är besökarens sista egna handling. */
const NOT_ACTIONS = new Set(["editor_opened", "bot_visit", "section_opened", "editor_left", "ai_auto_create", "draft_offered", "draft_restored"]);
const EDITS = new Set(["layout_changed", "text_edited", "map_edited", "star_date_edited", "race_selected", "race_gpx_uploaded", "song_selected", "song_mode", "ai_style_original"]);
const GAP_MS = 10 * 60 * 1000;
/** Så länge efter en handling räknas en ny sidladdning som omladdning. */
const RELOAD_MS = 15 * 60 * 1000;

/** Webbläsare i ord som går att agera på. Appar som visar sidan i ett eget
 *  fönster skrivs ut, eftersom de oftare laddar om sidan. */
export function browserName(ua: string): string {
  if (/Instagram/i.test(ua)) return "Instagram-appen";
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "Facebook-appen";
  const ios = /iPhone|iPad|iPod/i.test(ua);
  if (/GSA\//i.test(ua)) return ios ? "Google-appen, iPhone" : "Google-appen, Android";
  if (ios) {
    if (/CriOS/i.test(ua)) return "Chrome, iPhone";
    if (/Version\/[\d.]+.*Safari/i.test(ua)) return "Safari, iPhone";
    return "app på iPhone";
  }
  if (/Android/i.test(ua)) {
    if (/SamsungBrowser/i.test(ua)) return "Samsung Internet";
    if (/; wv\)/i.test(ua)) return "app på Android";
    if (/Firefox/i.test(ua)) return "Firefox, Android";
    return "Chrome, Android";
  }
  if (/Edg\//i.test(ua)) return "Edge, dator";
  if (/Firefox/i.test(ua)) return "Firefox, dator";
  if (/Chrome\//i.test(ua)) return "Chrome, dator";
  if (/Safari\//i.test(ua)) return "Safari, dator";
  return "okänd";
}

function deviceOf(s: SessionRow | undefined): Visit["device"] {
  if (s?.device === "mobile") return "mobil";
  if (s?.device === "desktop") return "dator";
  return "okänd";
}

function fmtDur(sec: number): string {
  if (sec < 60) return `${Math.round(sec)} s`;
  return `${Math.round(sec / 60)} min`;
}

export function buildVisits(
  sessions: SessionRow[],
  events: EventRow[],
  generations: GenerationRow[],
): Visit[] {
  const sessionByKey = new Map(sessions.map((s) => [s.session_key, s]));
  const uaByKey = new Map<string, { t: number; ua: string }>();
  type Item = { t: number; type: string; handle: string | null; extra?: string };
  const items = new Map<string, Item[]>();
  const push = (key: string, it: Item) => {
    const list = items.get(key);
    if (list) list.push(it);
    else items.set(key, [it]);
  };
  for (const e of events) {
    if (e.type === "bot_visit") continue;
    if (e.type === "editor_opened" && typeof e.payload?.ua === "string") {
      const t = Date.parse(e.ts);
      const prev = uaByKey.get(e.session_key);
      if (!prev || t > prev.t) uaByKey.set(e.session_key, { t, ua: e.payload.ua });
    }
    const reason = e.type === "order_blocked_click" ? String(e.payload?.reason ?? "") : undefined;
    push(e.session_key, { t: Date.parse(e.ts), type: e.type, handle: e.handle, extra: reason });
  }
  const genSecBy = new Map<string, number[]>();
  for (const g of generations) {
    if (!g.session_key) continue;
    const type = g.status === "succeeded" ? "gen_ok" : g.status === "failed" ? "gen_fail" : "gen_started";
    push(g.session_key, { t: Date.parse(g.created_at), type, handle: g.handle });
    if (type === "gen_ok" && typeof g.duration_ms === "number") {
      const list = genSecBy.get(g.session_key) ?? [];
      list.push(g.duration_ms / 1000);
      genSecBy.set(g.session_key, list);
    }
  }

  const visits: Visit[] = [];
  for (const [key, listRaw] of items) {
    const list = listRaw.filter((x) => Number.isFinite(x.t)).sort((a, b) => a.t - b.t);
    const actions = list.filter((x) => !NOT_ACTIONS.has(x.type));
    if (actions.length === 0) continue;
    const s = sessionByKey.get(key);
    if (s?.device === "bot") continue;
    // Låttextmallen satte tidigare layout och låtläge själv när den öppnades.
    // Sådana öppningar utan ett enda klick är ingen besökare som gjort något.
    if (actions.every((x) => x.type === "layout_changed" || x.type === "song_mode")) {
      if (actions[actions.length - 1].t - actions[0].t < 2000) continue;
    }

    // "interacted" loggas en gång per sidladdning. Kommer den igen på samma
    // mall kort efter en annan handling har sidan laddats om under arbetet.
    let reloadAfterPicker = 0;
    let reloadAfterPhoto = 0;
    let reloadOther = 0;
    let loadHandle: string | null = null;
    for (let i = 0; i < actions.length; i++) {
      const a = actions[i];
      if (a.type !== "interacted") continue;
      const before = actions[i - 1];
      if (before && a.handle && a.handle === loadHandle && a.t - before.t < RELOAD_MS && before.type !== "add_to_cart" && before.type !== "order_placed") {
        a.type = "reloaded";
        if (before.type === "photo_picker_opened") reloadAfterPicker++;
        else if (before.type === "photo_uploaded" || before.type.startsWith("gen_")) reloadAfterPhoto++;
        else reloadOther++;
      }
      loadHandle = a.handle;
    }

    let activeSec = 0;
    for (let i = 1; i < actions.length; i++) {
      const gap = actions[i].t - actions[i - 1].t;
      if (gap < GAP_MS) activeSec += gap / 1000;
    }
    const count = (type: string) => actions.filter((x) => x.type === type).length;
    const meaningful = actions.filter((x) => x.type !== "interacted" && x.type !== "reloaded");
    const lastAction = (meaningful.length > 0 ? meaningful : actions)[
      (meaningful.length > 0 ? meaningful : actions).length - 1
    ];
    // Mallen där det mesta hände; vid lika många den senaste.
    const byHandle = new Map<string, number>();
    for (const x of list) if (x.handle) byHandle.set(x.handle, (byHandle.get(x.handle) ?? 0) + 1);
    let handle = s?.first_handle ?? "okänd";
    let best = 0;
    for (const [h, n] of byHandle) if (n >= best) [handle, best] = [h, n];

    // Kedjan: samma handling flera gånger i rad skrivs ×n.
    const parts: string[] = [];
    let prev = "";
    let n = 0;
    const flush = () => {
      if (prev) parts.push(n > 1 ? `${prev} ×${n}` : prev);
    };
    for (const x of actions) {
      let label = actionLabel(x.type);
      if (x.type === "order_blocked_click" && x.extra) label = `stoppad (${BLOCK_LABEL[x.extra] ?? x.extra})`;
      if (label === prev) n++;
      else {
        flush();
        prev = label;
        n = 1;
      }
    }
    flush();

    visits.push({
      key,
      handle,
      device: deviceOf(s),
      locale: s?.locale ?? "?",
      start: actions[0].t,
      activeSec,
      uploads: count("photo_uploaded"),
      picker: count("photo_picker_opened"),
      gensOk: count("gen_ok"),
      gensFail: count("gen_fail"),
      genSec: genSecBy.get(key) ?? [],
      edits: actions.filter((x) => EDITS.has(x.type)).length,
      blocks: actions.filter((x) => x.type === "order_blocked_click").map((x) => x.extra ?? ""),
      carts: count("add_to_cart"),
      orders: count("order_placed"),
      hasEmail: Boolean(s?.email),
      browser: browserName(uaByKey.get(key)?.ua ?? ""),
      reloadAfterPicker,
      reloadAfterPhoto,
      reloadOther,
      last: lastAction.type,
      trace: `${parts.join(" → ")} (${fmtDur(activeSec)})`,
    });
  }
  return visits.sort((a, b) => b.start - a.start);
}

/** Mallens sort, läst ur vad besökarna gjort i den. */
export function kindsByHandle(visits: Visit[], events: EventRow[]): Map<string, TemplateKind> {
  const map = new Map<string, TemplateKind>();
  const race = new Set<string>();
  const mapEdit = new Set<string>();
  const handleOf = new Map(visits.map((v) => [v.key, v.handle]));
  for (const e of events) {
    const h = e.handle ?? handleOf.get(e.session_key);
    if (!h) continue;
    if (e.type.startsWith("race_") || e.type.startsWith("song_")) race.add(h);
    if (e.type === "map_edited") mapEdit.add(h);
  }
  const ai = new Map<string, number>();
  const foto = new Map<string, number>();
  for (const v of visits) {
    if (v.gensOk > 0) ai.set(v.handle, (ai.get(v.handle) ?? 0) + 1);
    if (v.uploads > 0) foto.set(v.handle, (foto.get(v.handle) ?? 0) + 1);
  }
  for (const v of visits) {
    if (map.has(v.handle)) continue;
    const h = v.handle;
    if (race.has(h)) map.set(h, "lopp_lat");
    else if (mapEdit.has(h)) map.set(h, "karta");
    // AI bara när de flesta som laddar upp också gör om bilden.
    else if ((ai.get(h) ?? 0) * 2 >= (foto.get(h) ?? 0) && (ai.get(h) ?? 0) > 0) map.set(h, "ai");
    else if ((foto.get(h) ?? 0) > 0) map.set(h, "foto");
    else map.set(h, "text");
  }
  return map;
}

export interface FunnelRow {
  label: string;
  visits: number;
  /** Bara klickat, inget ändrat. */
  onlyClicked: number;
  uploaded: number;
  gotImage: number;
  edited: number;
  blocked: number;
  cart: number;
  ordered: number;
  medianMin: number;
}

function median(xs: number[]): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function quantile(xs: number[], q: number): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
}

export const onlyClicked = (v: Visit): boolean =>
  v.uploads + v.picker + v.gensOk + v.gensFail + v.edits + v.blocks.length + v.carts + v.orders === 0;

export function funnelRow(label: string, vs: Visit[]): FunnelRow {
  return {
    label,
    visits: vs.length,
    onlyClicked: vs.filter(onlyClicked).length,
    uploaded: vs.filter((v) => v.uploads > 0).length,
    gotImage: vs.filter((v) => v.gensOk > 0).length,
    edited: vs.filter((v) => v.edits > 0).length,
    blocked: vs.filter((v) => v.blocks.length > 0).length,
    cart: vs.filter((v) => v.carts > 0).length,
    ordered: vs.filter((v) => v.orders > 0).length,
    medianMin: Math.round((median(vs.filter((v) => !onlyClicked(v)).map((v) => v.activeSec)) / 60) * 10) / 10,
  };
}

export function groupFunnel(visits: Visit[], keyOf: (v: Visit) => string): FunnelRow[] {
  const groups = new Map<string, Visit[]>();
  for (const v of visits) {
    const k = keyOf(v);
    const list = groups.get(k);
    if (list) list.push(v);
    else groups.set(k, [v]);
  }
  return [...groups.entries()].map(([k, vs]) => funnelRow(k, vs)).sort((a, b) => b.visits - a.visits);
}

/** Sista handlingen för dem som aldrig lade något i varukorgen. */
export function lastSteps(visits: Visit[]): Array<{ last: string; n: number }> {
  const map = new Map<string, number>();
  for (const v of visits) {
    if (v.carts > 0 || v.orders > 0) continue;
    const key = onlyClicked(v) ? "bara klickade" : actionLabel(v.last);
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return [...map.entries()].map(([last, n]) => ({ last, n })).sort((a, b) => b.n - a.n);
}

export interface BlockRow {
  reason: string;
  visits: number;
  solved: number;
}

/** Spärren vid Beställ: hur många som fastnar och hur många som löser den. */
export function blockRows(visits: Visit[]): BlockRow[] {
  const map = new Map<string, BlockRow>();
  for (const v of visits) {
    for (const r of new Set(v.blocks)) {
      const row = map.get(r) ?? { reason: BLOCK_LABEL[r] ?? r, visits: 0, solved: 0 };
      row.visits++;
      if (v.carts > 0) row.solved++;
      map.set(r, row);
    }
  }
  return [...map.values()].sort((a, b) => b.visits - a.visits);
}

export interface GateStats {
  /** Besökare som använt alla gratisbilder. */
  reached: number;
  /** Av dem: har angett e-post, och hur många av dem som lade i varukorgen. */
  gaveEmail: number;
  gaveEmailCart: number;
  /** Av dem utan e-post: lade ändå i varukorgen. */
  noEmailCart: number;
  /** Utan e-post och utan varukorg. */
  noEmailLeft: number;
  /** Jämförelse: en eller två bilder, andel i varukorg. */
  fewImages: number;
  fewImagesCart: number;
}

export function gateStats(visits: Visit[]): GateStats {
  const reached = visits.filter((v) => v.gensOk >= FREE_GENERATIONS);
  const noEmail = reached.filter((v) => !v.hasEmail);
  const few = visits.filter((v) => v.gensOk > 0 && v.gensOk < FREE_GENERATIONS);
  return {
    reached: reached.length,
    gaveEmail: reached.length - noEmail.length,
    gaveEmailCart: reached.filter((v) => v.hasEmail && v.carts > 0).length,
    noEmailCart: noEmail.filter((v) => v.carts > 0).length,
    noEmailLeft: noEmail.filter((v) => v.carts === 0).length,
    fewImages: few.length,
    fewImagesCart: few.filter((v) => v.carts > 0).length,
  };
}

export interface ReloadRow {
  label: string;
  /** Besökare som öppnade bildväljaren eller laddade upp ett foto. */
  photoVisits: number;
  reloaded: number;
  reloadedCart: number;
  keptCart: number;
}

const usedPhoto = (v: Visit): boolean => v.picker > 0 || v.uploads > 0;
export const reloadedDuringPhoto = (v: Visit): boolean => v.reloadAfterPicker + v.reloadAfterPhoto > 0;

/** Hur ofta sidan laddas om under fotouppladdningen, per webbläsare, och vad
 *  det gör med andelen som lägger i varukorgen. */
export function reloadRows(visits: Visit[], keyOf: (v: Visit) => string): ReloadRow[] {
  const map = new Map<string, ReloadRow>();
  for (const v of visits) {
    if (!usedPhoto(v)) continue;
    const label = keyOf(v);
    const row = map.get(label) ?? { label, photoVisits: 0, reloaded: 0, reloadedCart: 0, keptCart: 0 };
    row.photoVisits++;
    if (reloadedDuringPhoto(v)) {
      row.reloaded++;
      if (v.carts > 0) row.reloadedCart++;
    } else if (v.carts > 0) row.keptCart++;
    map.set(label, row);
  }
  return [...map.values()].sort((a, b) => b.photoVisits - a.photoVisits);
}
