/**
 * Fortsätt där du slutade: kundens påbörjade tavla sparas i webbläsaren medan
 * hon arbetar, så att den finns kvar om sidan laddas om (Android stänger ofta
 * fliken när fotoväljaren öppnas) eller om hon kommer tillbaka en annan dag.
 *
 * - Allt ligger i kundens egen webbläsare (IndexedDB), även fotona. Inget
 *   laddas upp förrän kunden själv skapar en bild eller beställer.
 * - En tavla per mall. Sparas bara när kunden har gjort något eget: mallens
 *   exempel, stilbyten och storlek räknas inte (ownWork).
 * - Mallen sparas inte (utom i Skapa egen tavla, där kundens lager bor i den),
 *   så att en ändrad mall visas i sin nya form nästa gång.
 * - Går lagringen inte att använda (privat läge) märks ingenting.
 */
import type { AiPhotoSource, LayerValue, MultiFacePortrait, PhotoLayerSource } from "@/stores/editorStore";
import { useEditorStore } from "@/stores/editorStore";
import { useRaceStore } from "@/stores/raceStore";
import { useSongStore } from "@/stores/songStore";
import { useBirthStore } from "@/stores/birthStore";
import { getEffectiveSizes, deriveTemplateSlug, type ProductConfig } from "@/lib/product-config";
import { getAllLayouts } from "@/lib/template-schema";
import { collectDesign, restoreSideStores, type DesignSnapshot } from "@/lib/design-snapshot";

const DAY = 24 * 60 * 60 * 1000;
/** Servern rensar AI-bilder efter 60 dagar, så en tavla ska glömmas i god tid. */
const MAX_AGE_MS = 30 * DAY;
const MAX_DRAFTS = 6;
/** Så länge räknas en omladdning som samma besök: tavlan öppnas utan fråga. */
export const SAME_VISIT_MS = 15 * 60 * 1000;
const SAVE_DELAY_MS = 1200;

type Slot = "photo" | "ai" | "multi";

export interface DraftFile {
  slot: Slot;
  layerId: string;
  /** Porträttets plats i par- och gruppbilder. */
  sub: string | null;
  name: string;
  type: string;
  hash: string | null;
  url: string | null;
  data: ArrayBuffer;
}

export interface DesignDraft extends Pick<DesignSnapshot, "state" | "race" | "song" | "birth"> {
  key: string;
  v: 1;
  savedAt: number;
  productType: string;
  /** Djuplänken sidan öppnades med (?art=, ?plats= …). */
  link: string;
}

export interface DraftBackend {
  read(key: string): Promise<{ draft: DesignDraft; files: DraftFile[] } | null>;
  /** files = null: fotona är oförändrade sedan förra gången. */
  write(draft: DesignDraft, files: DraftFile[] | null): Promise<void>;
  remove(key: string): Promise<void>;
  list(): Promise<Array<{ key: string; savedAt: number }>>;
}

// ---------- IndexedDB ----------

const DB_NAME = "arthena-drafts";

function done<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function openDb(): Promise<IDBDatabase> {
  const req = indexedDB.open(DB_NAME, 1);
  req.onupgradeneeded = () => {
    req.result.createObjectStore("drafts", { keyPath: "key" });
    req.result.createObjectStore("files", { keyPath: "key" });
  };
  return done(req);
}

async function inDb<T>(mode: IDBTransactionMode, run: (drafts: IDBObjectStore, files: IDBObjectStore) => Promise<T>): Promise<T> {
  const db = await openDb();
  try {
    const tx = db.transaction(["drafts", "files"], mode);
    const finished = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    const out = await run(tx.objectStore("drafts"), tx.objectStore("files"));
    await finished;
    return out;
  } finally {
    db.close();
  }
}

const idbBackend: DraftBackend = {
  read: (key) =>
    inDb("readonly", async (drafts, files) => {
      const [draft, f] = await Promise.all([
        done(drafts.get(key) as IDBRequest<DesignDraft | undefined>),
        done(files.get(key) as IDBRequest<{ list: DraftFile[] } | undefined>),
      ]);
      return draft ? { draft, files: f?.list ?? [] } : null;
    }),
  write: (draft, list) =>
    inDb("readwrite", async (drafts, files) => {
      const jobs: Array<Promise<unknown>> = [done(drafts.put(draft))];
      if (list) jobs.push(done(files.put({ key: draft.key, list })));
      await Promise.all(jobs);
    }),
  remove: (key) =>
    inDb("readwrite", async (drafts, files) => {
      await Promise.all([done(drafts.delete(key)), done(files.delete(key))]);
    }),
  list: () =>
    inDb("readonly", async (drafts) => {
      const all = await done(drafts.getAll() as IDBRequest<DesignDraft[]>);
      return all.map((d) => ({ key: d.key, savedAt: d.savedAt }));
    }),
};

let backend: DraftBackend | null = typeof indexedDB === "undefined" ? null : idbBackend;
/** Bara för testerna. */
export function setDraftBackend(b: DraftBackend | null): void {
  backend = b;
}

// ---------- vad kunden har gjort själv ----------

export const draftKeyFor = (c: Pick<ProductConfig, "template_slug" | "shopify_handle">): string => c.template_slug ?? deriveTemplateSlug(c.shopify_handle);

const LINK_PARAMS = ["handle", "art", "landskap", "fisk", "fagel", "motiv", "plats", "race"];
export function linkSignature(search: string = typeof window === "undefined" ? "" : window.location.search): string {
  const p = new URLSearchParams(search);
  return LINK_PARAMS.map((k) => p.get(k) ?? "").join("|");
}

const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol;

/** Kundens eget innehåll som en text att jämföra med. Tom = bara mallens
 *  exempel. Stil, storlek, ram och liknande räknas inte: de väljs om på sekunder. */
export function ownWork(): string {
  const s = useEditorStore.getState();
  if (!s.template || !s.config) return "";
  const out: Record<string, unknown> = {};
  for (const l of s.templateLayers()) {
    const v = s.layerValues[l.id];
    if (!v) continue;
    if (v.kind === "text") {
      if (v.overrideText !== null) out[l.id] = v.overrideText;
    } else if (v.kind === "map" && l.type === "map") {
      const d = l.defaults;
      if (!near(v.center[0], d.center[0]!) || !near(v.center[1], d.center[1]!) || !near(v.zoom, d.zoom, 1e-3) || v.icons?.length) {
        if (!d.routeStyle) out[l.id] = [v.center, v.zoom, v.placeName, v.icons];
      }
    } else if (v.kind === "starmap" && l.type === "starmap") {
      const d = l.defaults;
      if (v.dateISO !== d.dateISO || v.timeHHMM !== (d.timeHHMM ?? "22:00") || !near(v.center[0], d.center[0]!) || !near(v.center[1], d.center[1]!)) {
        out[l.id] = [v.center, v.dateISO, v.timeHHMM, v.placeName];
      }
    } else if (v.kind !== "map" && v.kind !== "starmap" && v.kind !== "photo" && v.kind !== "aiPhoto") {
      // Djur, blommor, fåglar, anatomi …: värdet finns först när kunden valt något.
      out[l.id] = v;
    }
  }
  const file = (f: File | null | undefined) => (f ? `${f.name}|${f.size}|${f.lastModified}` : null);
  const photos = [
    ...Object.entries(s.photoSources ?? {}).map(([id, p]) => [id, file(p?.file), s.photoAiResults[id] ?? null]),
    ...Object.entries(s.aiPhotoSources ?? {}).map(([id, p]) => [id, file(p?.file)]),
    ...Object.entries(s.multiFacePortraits ?? {}).flatMap(([id, slots]) => Object.entries(slots ?? {}).map(([k, p]) => [id, k, file(p?.file)])),
    ...Object.entries(s.aiPhotoResults ?? {}).filter(([, url]) => !!url),
  ];
  if (photos.length) out.photos = photos;
  if (Object.keys(s.layerTransforms).length) out.moved = s.layerTransforms;
  if (s.config.is_freeform && s.hasDesignContent()) out.layers = s.templateLayers().map((l) => [l.id, l.type]);
  const race = useRaceStore.getState();
  if (s.template.productOptions.raceOptions?.enabled && race.route && !race.autoSelected) out.race = [race.raceId, race.source, race.fields, race.show, race.routeColor];
  const song = useSongStore.getState();
  if (s.template.productOptions.songOptions?.enabled && song.song) out.song = [song.song, song.lyrics];
  const birth = useBirthStore.getState();
  if (s.template.productOptions.birthOptions?.enabled && birth.children.some((c) => c.name.trim())) out.birth = [birth.children, birth.place];
  return Object.keys(out).length ? JSON.stringify(out) : "";
}

// ---------- läsa, spara och glömma ----------

/** Kundens påbörjade tavla för mallen, om den är ny nog. Kastar aldrig. */
export async function loadDraft(key: string): Promise<{ draft: DesignDraft; files: DraftFile[] } | null> {
  if (!backend) return null;
  try {
    const hit = await backend.read(key);
    if (!hit || hit.draft.v !== 1 || !hit.draft.state) return null;
    if (Date.now() - hit.draft.savedAt > MAX_AGE_MS) {
      void deleteDraft(key);
      return null;
    }
    return hit;
  } catch (e) {
    console.warn("[design-draft] kunde inte läsa", e);
    return null;
  }
}

export async function deleteDraft(key: string): Promise<void> {
  try {
    await backend?.remove(key);
  } catch (e) {
    console.warn("[design-draft] kunde inte ta bort", e);
  }
}

/** Glömmer gamla tavlor och behåller de sex senaste. */
export async function pruneDrafts(): Promise<void> {
  try {
    const all = ((await backend?.list()) ?? []).sort((a, b) => b.savedAt - a.savedAt);
    const old = all.filter((d, i) => i >= MAX_DRAFTS || Date.now() - d.savedAt > MAX_AGE_MS);
    await Promise.all(old.map((d) => backend?.remove(d.key)));
  } catch {
    /* städning är valfri */
  }
}

interface LiveFile {
  slot: Slot;
  layerId: string;
  sub: string | null;
  file: File;
  hash: string | null;
  url: string | null;
}

function liveFiles(): LiveFile[] {
  const s = useEditorStore.getState();
  return [
    ...Object.entries(s.photoSources ?? {}).flatMap(([layerId, p]) => (p?.file ? [{ slot: "photo" as const, layerId, sub: null, file: p.file, hash: p.hash, url: p.originalUrl }] : [])),
    ...Object.entries(s.aiPhotoSources ?? {}).flatMap(([layerId, p]) => (p?.file ? [{ slot: "ai" as const, layerId, sub: null, file: p.file, hash: p.hash, url: p.uploadedUrl }] : [])),
    ...Object.entries(s.multiFacePortraits ?? {}).flatMap(([layerId, slots]) =>
      Object.entries(slots ?? {}).flatMap(([sub, p]) => (p?.file ? [{ slot: "multi" as const, layerId, sub, file: p.file, hash: p.hash, url: p.uploadedUrl }] : [])),
    ),
  ];
}

/** Fotots byte. FileReader finns även i äldre Safari, där arrayBuffer() saknas. */
const bytesOf = (file: File): Promise<ArrayBuffer> =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as ArrayBuffer);
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(file);
  });

const filesKey = (list: LiveFile[]) => list.map((f) => [f.slot, f.layerId, f.sub, f.file.name, f.file.size, f.file.lastModified, f.hash, f.url].join("|")).join("\n");

/** Sparar tavlan. savedFiles: fotona från förra sparningen, så att oförändrade
 *  foton inte skrivs om varje gång. Ger tillbaka den nya nyckeln för fotona. */
async function saveDraft(key: string, link: string, savedFiles: string | null): Promise<string> {
  const s = useEditorStore.getState();
  if (!backend || !s.config) return savedFiles ?? "";
  const live = liveFiles();
  const nextFiles = filesKey(live);
  const design = collectDesign();
  const draft: DesignDraft = {
    // Bara ren data (inga funktioner eller File-objekt) kan lagras.
    ...(JSON.parse(JSON.stringify({ ...design, state: { ...design.state, template: s.config.is_freeform ? design.state.template : null } })) as Pick<DesignDraft, "state" | "race" | "song" | "birth">),
    key,
    v: 1,
    savedAt: Date.now(),
    productType: s.config.product_type,
    link,
  };
  let files: DraftFile[] | null = null;
  if (nextFiles !== savedFiles) {
    files = await Promise.all(
      live.map(async (f) => ({ slot: f.slot, layerId: f.layerId, sub: f.sub, name: f.file.name || "photo.jpg", type: f.file.type || "image/jpeg", hash: f.hash, url: f.url, data: await bytesOf(f.file) })),
    );
  }
  await backend.write(draft, files);
  return nextFiles;
}

/**
 * Sparar tavlan löpande från och med kundens första klick eller tryck. Det som
 * fanns på tavlan innan dess (djuplänk, förvalt lopp, återställd tavla) är
 * utgångsläget och sparas inte om. onSave anropas efter varje sparning.
 */
export function watchDraft(key: string, onSave?: () => void): { stop: () => void; rebase: () => void } {
  const link = linkSignature();
  let baseline: string | null = null;
  let last = "";
  let savedFiles: string | null = null;
  let timer: number | undefined;
  let running: Promise<void> = Promise.resolve();

  const begin = () => {
    baseline ??= ownWork();
  };
  const save = () => {
    window.clearTimeout(timer);
    timer = undefined;
    if (baseline === null) return;
    const work = ownWork();
    if (!work || work === baseline) return;
    const s = useEditorStore.getState();
    // Stil och storlek sparas också, men bara tillsammans med eget innehåll.
    const now = [work, s.layoutId, s.size, s.variant, s.orientation, s.posterBgColor, s.config?.product_type].join("\u0000");
    if (now === last) return;
    last = now;
    running = running
      .then(async () => {
        savedFiles = await saveDraft(key, link, savedFiles);
        onSave?.();
      })
      .catch((e) => console.warn("[design-draft] kunde inte spara", e));
  };
  const later = () => {
    if (baseline === null) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(save, SAVE_DELAY_MS);
  };
  // Fotoväljaren och appbyten gömmer sidan, och telefonen kan stänga den då.
  const onHide = () => {
    if (document.visibilityState === "hidden") save();
  };

  // Första trycket, tangenten eller ifyllda fältet (även av hjälpmedel).
  const FIRST = ["pointerdown", "keydown", "input", "change"];
  FIRST.forEach((e) => window.addEventListener(e, begin, true));
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", save);
  const unsubs = [useEditorStore, useRaceStore, useSongStore, useBirthStore].map((st) => st.subscribe(later));
  return {
    stop: () => {
      window.clearTimeout(timer);
      FIRST.forEach((e) => window.removeEventListener(e, begin, true));
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", save);
      unsubs.forEach((u) => u());
    },
    /** Nytt utgångsläge: tavlan ligger i varukorgen, eller är just återställd. */
    rebase: () => {
      window.clearTimeout(timer);
      baseline = ownWork();
      last = "";
    },
  };
}

// ---------- återställa ----------

/** Lägger tillbaka tavlan i editorn. Rätt mall och material ska vara laddade. */
export function restoreDraft({ draft, files }: { draft: DesignDraft; files: DraftFile[] }): void {
  const st = useEditorStore.getState();
  const own = draft.state.template;
  if (!own) {
    const layouts = st.template ? getAllLayouts(st.template).map((l) => l.id) : [];
    if (draft.state.layoutId && layouts.includes(draft.state.layoutId)) st.setLayoutId(draft.state.layoutId);
    if (st.template?.orientations.includes(draft.state.orientation)) st.setOrientation(draft.state.orientation);
  }
  const cur = useEditorStore.getState();
  // Lager som har tagits bort ur mallen sedan sist hoppas över.
  const ids = new Set<string>();
  for (const l of cur.template && !own ? getAllLayouts(cur.template) : []) {
    for (const block of [l.defaultLayout, l.canvasLayout]) {
      for (const layer of [...(block?.portrait.layers ?? []), ...(block?.landscape.layers ?? [])]) ids.add(layer.id);
    }
  }
  const known = <T,>(m: Record<string, T> | undefined): Record<string, T> => (own ? m ?? {} : Object.fromEntries(Object.entries(m ?? {}).filter(([id]) => ids.has(id))));

  const sizes = cur.config ? getEffectiveSizes(cur.config, cur.productOptions) : [];
  const size = sizes.find((x) => x.size === draft.state.size);
  const variant = size?.variants.find((v) => v.name === draft.state.variant && v.available !== false);

  const asFile = (f: DraftFile) => new File([f.data], f.name, { type: f.type });
  const photoSources: Record<string, PhotoLayerSource> = {};
  const aiPhotoSources: Record<string, AiPhotoSource> = {};
  const multiFacePortraits: Record<string, Record<string, MultiFacePortrait>> = {};
  for (const f of files) {
    if (!own && !ids.has(f.layerId)) continue;
    const file = asFile(f);
    const previewUrl = URL.createObjectURL(file);
    if (f.slot === "photo") photoSources[f.layerId] = { file, previewUrl, hash: f.hash, originalUrl: f.url };
    else if (f.slot === "ai") aiPhotoSources[f.layerId] = { file, previewUrl, hash: f.hash, uploadedUrl: f.url };
    else if (f.sub) (multiFacePortraits[f.layerId] ??= {})[f.sub] = { file, previewUrl, hash: f.hash, uploadedUrl: f.url };
  }

  const { template: _t, size: _s, variant: _v, layoutId: _l, orientation: _o, layerValues, ...rest } = draft.state;
  cur.restoreDesign({
    ...rest,
    ...(own ? { template: own, layoutId: draft.state.layoutId, orientation: draft.state.orientation } : {}),
    layerValues: { ...cur.layerValues, ...(known(layerValues) as Record<string, LayerValue>) },
    layerTransforms: known(draft.state.layerTransforms),
    aiPhotoOriginalUrls: draft.state.aiPhotoOriginalUrls ?? {},
    ...(size && variant ? { size: size.size, variant: variant.name } : {}),
    photoSources,
    aiPhotoSources,
    multiFacePortraits,
  });
  restoreSideStores(draft);
}
