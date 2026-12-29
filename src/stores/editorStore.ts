import type { KidsAnimal, KidsPaletteChoice, KidsPatternChoice } from "@/lib/kids/ids";
import { create } from "zustand";
import type { Orientation, ProductConfig } from "@/lib/product-config";
import { getEffectiveSizes } from "@/lib/product-config";
import type { DesignSource } from "@/lib/print-pipeline";
import type { BirdEntry, CatchEntry, FlowerPerson, ProductOptions, Template, TemplateLayer } from "@/lib/template-schema";
import type { AnatomyChoice } from "@/lib/anatomy/apply";
import type { PlaceChoice } from "@/lib/places/apply";
import { getActiveLayoutBlock, getAllLayouts } from "@/lib/template-schema";
import { applyFlowLayout } from "@/lib/flow-layout";
import type { Bounds } from "@/lib/race/types";
import { raceLocaleFor, useRaceStore } from "@/stores/raceStore";
import { useSongStore } from "@/stores/songStore";
import { birthRenderInput, isValidBirthLength, useBirthStore } from "@/stores/birthStore";
import { birthLayoutForLayers, composeBirthLayers, frontSizeCm } from "@/lib/birth/layout";
import { placeBirthLayout } from "@/lib/birth/placement";
import { raceInactiveLayerIds } from "@/lib/race/derive";
import { resolveTemplate } from "@/lib/template-migrate";
import { localizeTemplate } from "@/lib/template-i18n";
import { LOADED_TEMPLATE_STRINGS } from "@/i18n/template-strings/loaded";
import i18n from "@/i18n";
import { clampLayerRect } from "@/lib/layer-utils";
import {
  createFreeformLayer,
  isCustomLayerId,
  mutateActiveLayoutBlock,
  nextTopZIndex,
} from "@/lib/freeform-layers";
import {
  type AiCacheEntry,
  loadAiCache,
  makeCacheKey,
  saveAiCache,
} from "@/lib/ai-cache-storage";
import {
  type FaceSwapCacheEntry,
  loadFaceSwapCache,
  makeFaceSwapKey,
  saveFaceSwapCache,
} from "@/lib/face-swap-cache";
import { track, trackIfInteracted } from "@/lib/analytics";
import { canConfirmOrderBlock, type OrderBlockDetails, type OrderBlockTarget } from "@/lib/order-block";
import { MAX_SHEET_TEXTS, type OrderSheet, type OrderSheetAnswers } from "@/lib/order-sheet";
import { speciesLangFor } from "@/lib/nature/species";
import { markExampleTexts, untouchedExamples, untouchedStarDates, type ExampleContext } from "@/lib/example-texts";
import { markChoiceTexts, withChoiceTexts } from "@/lib/choice-texts";
import { swapExamples } from "@/lib/example-swaps";
import { fixLayouts } from "@/lib/layout-fixes";

/** Namn på lager som kunden lägger till själv (fri mall), på kundens språk. */
const FREEFORM_LAYER_NAME_KEY: Record<string, string> = {
  photo: "layers.addPhoto",
  aiPhoto: "layers.addAiPhoto",
  map: "layers.addMap",
  text: "layers.addText",
  shape: "layers.addShape",
  line: "layers.addLine",
  margin: "layers.addMargin",
};

// Engagemangs-events för produkter UTAN fotouppladdning (kartor/text/drink) —
// utan dessa ser kartprodukter falskt "döda" ut i tratten (2026-08-02).
// Engångs per lager och sidladdning: setLayerText fyrar per tangenttryck.
const trackedEdits = new Set<string>();
function trackEditOnce(type: string, layerId: string): void {
  const k = `${type}:${layerId}`;
  if (trackedEdits.has(k)) return;
  trackedEdits.add(k);
  track(type, { layerId });
}

interface ApplyPlaceArgs {
  placeName: string;
  center: [number, number];
  city?: string;
  country?: string;
}

export type MapShape = "rect" | "circle" | "heart" | "star";

export interface MapIcon {
  /** Stable per-icon uuid so React lists + selection state work. */
  id: string;
  /** Catalog id from `src/lib/map-icon-catalog.ts`. */
  iconId: string;
  /** Geographic anchor — icon sticks to this point on the map regardless of
   *  pan/zoom. Required for newly placed icons. */
  lng?: number;
  lat?: number;
  /** LEGACY layer-box position (0..100). Used as fallback when lng/lat is
   *  missing and upgraded to lng/lat on first render. */
  xPct?: number;
  yPct?: number;
}

export interface MapLayerValue {
  kind: "map";
  center: [number, number];
  zoom: number;
  styleId: string;
  shape: MapShape;
  showLabels: boolean;
  placeName: string;
  city?: string;
  country?: string;
  /** Customer-placed icons (hearts, home, …). Always present (default []). */
  icons: MapIcon[];
  /** Ruttkartor (lopptavla): exakt synligt utsnitt i editorn. Tryckfilen
   *  anpassar sig till detta i stället för center/zoom, så banan hamnar
   *  likadant oavsett upplösning. */
  viewBounds?: Bounds;
  /** Kartrutans bredd i CSS-px i editorn när kunden senast flyttade/zoomade
   *  (eller rutan ändrade storlek). center/zoom betyder bara något ihop med
   *  den: tryckfilen räknar om zoomen så att samma område syns som i editorn. */
  viewWidthPx?: number;
}

export interface TextLayerValue {
  kind: "text";
  /** Effective rendered text (legacy mirror). Equals
   *  `overrideText ?? autoText(place)` and is recomputed every time the
   *  linked map's place changes. Cart/snapshot/mirrors read this. */
  text: string;
  /** Customer override. When null, layer follows the auto-text built from the
   *  linked map. Cleared on every kartuppdatering — kartan vinner alltid. */
  overrideText: string | null;
  font: string;
  /** Customer-overridden font size i pt (A4-relativ, samma referens som
   *  `defaults.fontSizePt`). null = följer admin-default. */
  fontSizePt: number | null;
  visible: boolean;
}

export type PhotoShape = "rect" | "circle" | "heart" | "star";

export interface PhotoLayerValue {
  kind: "photo";
  shape: PhotoShape;
  /** Pan offset within the layer's frame, in percent of layer width/height.
   *  Range clamped to [-50, 50]. 0,0 = centered cover crop. */
  offsetX: number;
  offsetY: number;
  /** Extra zoom factor on top of the cover-fit scale. 1 = cover, max 5. */
  zoom: number;
}

export interface AiPhotoLayerValue {
  kind: "aiPhoto";
  shape: PhotoShape;
  offsetX: number;
  offsetY: number;
  zoom: number;
}

export interface StarmapLayerValue {
  kind: "starmap";
  /** [lng, lat] — samma konvention som map-lagret. */
  center: [number, number];
  /** "YYYY-MM-DD" lokalt datum för himlen. */
  dateISO: string;
  /** "HH:MM" lokal tid (tom ⇒ 22:00 i renderaren). */
  timeHHMM: string;
  placeName: string;
  city?: string;
  country?: string;
  showConstellations: boolean;
  showGrid: boolean;
}

/** Barntavlor: kundens val av djur, mönster och färg på barnlagret.
 *  Utelämnat fält ⇒ mallens val. "mixed" ⇒ bokstäverna växlar mönster
 *  respektive färg, som i mallen. */
export interface KidsLayerValue {
  kind: "kids";
  palette?: KidsPaletteChoice;
  pattern?: KidsPatternChoice;
  animal?: KidsAnimal;
}

/** Molekyltavla: kundens val av molekyl (och andra molekyl) eller grundämne.
 *  Utelämnat fält ⇒ mallens val. */
/** Faktaplansch: kundens art. Sätts på alla artlager i stilen; utelämnad ⇒ mallens art. */
export interface SpeciesLayerValue {
  kind: "species";
  species?: string;
}

/** Födelseblommor: kundens personer (namn och födelsemånad). Sätts på alla
 *  blomlager i stilen; utelämnad ⇒ mallens exempel. */
export interface FlowersLayerValue {
  kind: "flowers";
  people?: FlowerPerson[];
}

/** Fångsttavla: kundens fångster och fiskarens namn. Sätts på alla
 *  fångstlager i stilen; utelämnade ⇒ mallens exempel. */
export interface CatchLayerValue {
  kind: "catch";
  catches?: CatchEntry[];
  angler?: string;
}

/** Fågelplansch: kundens fåglar (och på grenen namn och storlek). Sätts på
 *  alla fågellager i stilen; utelämnade ⇒ mallens exempel. */
export interface BirdsLayerValue {
  kind: "birds";
  birds?: BirdEntry[];
}

/** Anatomi: kundens val (motiv, etiketter, personer, puls …). Sätts på alla
 *  anatomilager i stilen; utelämnade fält ⇒ mallens exempel. */
export interface AnatomyLayerValue {
  kind: "anatomy";
  choice: AnatomyChoice;
}

/** Platser: kundens val (landmärke, egen händelse, datum i stämpeln). */
export interface PlaceLayerValue {
  kind: "place";
  choice: PlaceChoice;
}

export interface MoleculeLayerValue {
  kind: "molecule";
  molecule?: string;
  molecule2?: string;
  element?: number;
}

export type LayerValue =
  | MapLayerValue
  | TextLayerValue
  | PhotoLayerValue
  | AiPhotoLayerValue
  | StarmapLayerValue
  | KidsLayerValue
  | MoleculeLayerValue
  | SpeciesLayerValue
  | FlowersLayerValue
  | CatchLayerValue
  | BirdsLayerValue
  | AnatomyLayerValue
  | PlaceLayerValue;

/** Per-aiPhoto-layer customer state. The customer's selfie/pet photo lives
 *  here keyed by layer id, so multiple aiPhoto layers in one template are
 *  independent. */
export interface AiPhotoSource {
  file: File;
  previewUrl: string;
  /** SHA-256 of the file bytes; lazy-computed by AiPhotoSection. */
  hash: string | null;
  /** Public URL after lazy upload to cart-previews (so Replicate can fetch). */
  uploadedUrl: string | null;
}

/** Per-slot customer portrait for the OPTIONAL multi-face mode. Mirrors the
 *  shape of `AiPhotoSource` — uploaded lazily to cart-previews and hashed
 *  for caching. */
export interface MultiFacePortrait {
  file: File;
  previewUrl: string;
  hash: string | null;
  uploadedUrl: string | null;
}

/** Per-photo-layer customer state. Each `photo` layer in the template has
 *  its own uploaded file + AI state, so multi-photo templates show
 *  independent images per behållare. */
export interface PhotoLayerSource {
  file: File;
  previewUrl: string;
  /** SHA-256 of the file bytes; lazy-computed by AiStyleSection. */
  hash: string | null;
  /** Public URL after lazy upload to cart-previews (so Replicate can fetch). */
  originalUrl: string | null;
}

/** Storlek som förväljs när en mall laddas, om mallen har den. */
const PREFERRED_DEFAULT_SIZE = "30x40";
const BIRTH_DEFAULT_SIZE = "50x70";

export interface EditorState {
  config: ProductConfig | null;
  template: Template | null;
  productOptions: ProductOptions | null;

  /** Active named-layout id ("Stil"). Null while no template is loaded.
   *  Defaults to the implicit "default" Standard-layout. */
  layoutId: string | null;

  /** Aktiv innehållsvariant (t.ex. vald drink). Null när mallen saknar
   *  contentVariants. Oberoende av layoutId — layoutbyte behåller varianten. */
  contentVariantId: string | null;

  // Per-layer values keyed by layer id (covers map + text layers).
  layerValues: Record<string, LayerValue>;

  /** Kundens texter och synlighetsval per textlager-id från tidigare stilar.
   *  Låter ett fält som saknas i en mellanliggande stil (sporttavlorna delar
   *  fält, men alla stilar visar inte alla fält) komma tillbaka med kundens
   *  text när kunden byter till en stil som har fältet igen. */
  textStash: Record<string, { overrideText: string | null; visible: boolean }>;
  /** Summafält (sumTimesOf) där kunden skrivit en egen text — räknas inte om. */
  manualSumIds: Record<string, true>;

  // Customer-driven rect overrides for layers (when locks.size or locks.move
  // are unlocked). All values in % of editor canvas. Missing fields fall
  // back to the template layer's xPct/yPct/wPct/hPct.
  layerTransforms: Record<string, { xPct?: number; yPct?: number; wPct?: number; hPct?: number }>;

  // Global background (one per layout). Other map/text values now live in
  // `layerValues`; the fields below are derived getters for legacy callers.
  /** Customer toggle: when false, the white margin layer is hidden and all
   *  other layers expand to fill the freed-up area. Default true. */
  whiteMarginEnabled: boolean;
  posterBgColor: string;

  // format
  size: string | null;
  variant: string | null;
  orientation: Orientation;

  /** Per-photo-layer uploaded sources, keyed by layer id. */
  photoSources: Record<string, PhotoLayerSource>;
  /** Per-photo-layer AI-styled print-file URL, keyed by layer id. */
  photoAiResults: Record<string, string>;

  // ---- legacy mirrors of the FIRST photo layer (kept for backward compat
  // with cart payload + existing snapshot/mockup callers). Computed via
  // `mirrorPhoto()` on every per-layer change. New code should read the
  // per-layer maps above instead. ----
  designSource: DesignSource;
  photoFile: File | null;
  photoPreviewUrl: string | null;
  originalPhotoUrl: string | null;
  photoHash: string | null;
  aiPrintFileUrl: string | null;
  /** Real Shopify variant GID (e.g. gid://shopify/ProductVariant/123). Resolved
   *  lazily based on (handle, size, variant). Null while resolving / not found. */
  shopifyVariantId: string | null;
  shopifyVariantResolving: boolean;

  /** AI-styled image cache keyed by `${photoHash}|${presetId}`. Avoids repeat
   *  Replicate calls when the customer revisits a style they already tried.
   *  Persisted to localStorage with LRU eviction. */
  aiResultCache: Record<string, AiCacheEntry>;

  /** Customer-uploaded face photos per aiPhoto layer. */
  aiPhotoSources: Record<string, AiPhotoSource>;
  /** Face-swap result URLs per aiPhoto layer (current selection only). */
  aiPhotoResults: Record<string, string>;
  /** Customer-selected reference image URL per aiPhoto layer (when admin
   *  uploaded multiple references). Drives live preview before "Skapa nu". */
  aiPhotoSelectedRefUrl: Record<string, string>;
  /** Originalfoto (11 dec 2026): fullupplöst uppladdning av kundens eget foto
   *  per aiPhoto-lager. När aiPhotoResults[id] är samma URL trycks fotot som
   *  det är (ingen AI) och ritas med lagrets beskärning och kundens panorering. */
  aiPhotoOriginalUrls: Record<string, string>;
  /** Persistent face-swap cache keyed by `${faceHash}|${refUrl}|${layerId}`. */
  faceSwapCache: Record<string, FaceSwapCacheEntry>;

  /** Customer-uploaded portraits per aiPhoto layer per slot id, for the
   *  OPTIONAL multi-face mode. Strictly additive — does not affect any
   *  existing single-face behavior. */
  multiFacePortraits: Record<string, Record<string, MultiFacePortrait>>;

  // ---------- setters ----------
  setConfig: (c: ProductConfig) => void;
  setPosterBgColor: (c: string) => void;
  setSize: (s: string) => void;
  setVariant: (v: string) => void;
  setOrientation: (o: Orientation) => void;
  setLayoutId: (id: string) => void;
  /** Byt innehållsvariant (drink): sätter varianttexterna som kund-overrides
   *  och pekar om render-overrides (bild + accentfärg). */
  setContentVariant: (id: string) => void;
  setWhiteMarginEnabled: (v: boolean) => void;
  setLayerTransform: (id: string, patch: { xPct?: number; yPct?: number; wPct?: number; hPct?: number }) => void;
  resetLayerTransform: (id: string) => void;
  setPhotoSource: (file: File | null, previewUrl: string | null) => void;
  setOriginalPhotoUrl: (url: string | null) => void;
  setPhotoHash: (hash: string | null) => void;
  setAiPrintFileUrl: (url: string | null) => void;
  /** Drops only the AI-styled result, keeps the original photo + hash + URL
   *  intact so the history list stays visible and re-applying a style is
   *  a cache hit. */
  clearAiResultOnly: () => void;
  resetDesignSource: () => void;

  // ---------- per-photo-layer setters ----------
  setPhotoSourceFor: (layerId: string, file: File | null, previewUrl: string | null) => void;
  setPhotoHashFor: (layerId: string, hash: string) => void;
  setOriginalPhotoUrlFor: (layerId: string, url: string) => void;
  setAiPrintFileUrlFor: (layerId: string, url: string | null) => void;
  clearAiResultOnlyFor: (layerId: string) => void;
  /** Returns a per-layer overlay map (AI result wins over upload) for use
   *  by the snapshot/print pipeline + mockup gallery. */
  getPhotoOverlays: () => Record<string, string>;
  firstPhotoLayerId: () => string | null;
  setShopifyVariantId: (id: string | null) => void;
  setShopifyVariantResolving: (resolving: boolean) => void;

  // ---------- AI cache ----------
  addAiResultToCache: (photoHash: string, presetId: string, presetLabel: string, url: string) => void;
  getCachedAiResult: (photoHash: string, presetId: string) => string | null;
  listAiResultsForPhoto: (photoHash: string) => AiCacheEntry[];
  clearAiResult: (photoHash: string, presetId: string) => void;

  // ---------- aiPhoto (face-swap) ----------
  setAiPhotoSource: (layerId: string, file: File | null, previewUrl: string | null) => void;
  setAiPhotoHash: (layerId: string, hash: string) => void;
  setAiPhotoUploadedUrl: (layerId: string, url: string) => void;
  setAiPhotoResult: (layerId: string, url: string | null) => void;
  setAiPhotoSelectedRef: (layerId: string, url: string | null) => void;
  setAiPhotoOriginalUrl: (layerId: string, url: string | null) => void;
  clearAiPhoto: (layerId: string) => void;
  addFaceSwapToCache: (
    layerId: string,
    faceHash: string,
    referenceImageUrl: string,
    url: string,
  ) => void;
  getCachedFaceSwap: (
    layerId: string,
    faceHash: string,
    referenceImageUrl: string,
  ) => string | null;

  // ---------- multi-face (OPTIONAL) ----------
  setMultiFacePortrait: (
    layerId: string,
    slotId: string,
    file: File | null,
    previewUrl: string | null,
  ) => void;
  setMultiFacePortraitHash: (layerId: string, slotId: string, hash: string) => void;
  setMultiFacePortraitUploadedUrl: (layerId: string, slotId: string, url: string) => void;
  clearMultiFacePortraits: (layerId: string) => void;

  // Per-layer setters
  setLayerMapCenter: (id: string, c: [number, number]) => void;
  setLayerMapZoom: (id: string, z: number) => void;
  setLayerMapViewBounds: (id: string, bounds: Bounds) => void;
  setLayerMapViewWidth: (id: string, widthPx: number) => void;
  setLayerMapStyle: (id: string, s: string) => void;
  setLayerMapShape: (id: string, s: MapShape) => void;
  setLayerShowLabels: (id: string, v: boolean) => void;
  applyPlaceToLayer: (id: string, args: ApplyPlaceArgs) => void;
  updateMapLayerFromPan: (id: string, args: ApplyPlaceArgs) => void;
  /** Starmap: datum/tid/toggles. Plats sätts via `applyPlaceToLayer`. */
  patchStarmapLayer: (id: string, patch: Partial<Omit<StarmapLayerValue, "kind">>) => void;
  /** `fromLink`: texten kom med länken, så den räknas inte som skriven av kunden i statistiken. */
  setLayerText: (id: string, t: string, opts?: { fromLink?: boolean }) => void;
  setLayerTextFont: (id: string, f: string) => void;
  setLayerTextFontSizePt: (id: string, pt: number | null) => void;
  setLayerTextVisible: (id: string, v: boolean) => void;
  setLayerPhotoShape: (id: string, s: PhotoShape) => void;
  setLayerPhotoOffset: (id: string, x: number, y: number) => void;
  setLayerPhotoZoom: (id: string, zoom: number) => void;
  /** Barntavlor: kundens val av djur, mönster eller färg på barnlagret. */
  setKidsChoice: (id: string, patch: Partial<Omit<KidsLayerValue, "kind">>) => void;
  /** Molekyltavla: kundens val av molekyl eller grundämne. */
  setMoleculeChoice: (id: string, patch: Partial<Omit<MoleculeLayerValue, "kind">>) => void;
  /** Faktaplansch: kundens art, på alla artlager i stilen. */
  setSpeciesChoice: (ids: string[], species: string) => void;
  /** Födelseblommor: kundens personer på alla blomlager i stilen. */
  setFlowersPeople: (ids: string[], people: FlowerPerson[]) => void;
  /** Fångsttavla: kundens fångster och namn på alla fångstlager i stilen. */
  setCatch: (ids: string[], catches: CatchEntry[], angler: string) => void;
  /** Fågelplansch: kundens fåglar på alla fågellager i stilen. */
  setBirds: (ids: string[], birds: BirdEntry[]) => void;
  /** Anatomi: kundens val på alla anatomilager i stilen (slås ihop med tidigare val). */
  setAnatomy: (ids: string[], choice: AnatomyChoice) => void;
  /** Platser: kundens val på alla platslager i stilen (slås ihop med tidigare val). */
  setPlace: (ids: string[], choice: PlaceChoice) => void;

  // ---------- map icons (customer-placeable) ----------
  /** Transient: when set, clicking on a map layer drops this icon at the
   *  click point and deactivates the tool. */
  activeIconTool: { iconId: string } | null;
  setActiveIconTool: (tool: { iconId: string } | null) => void;
  /** Transient: id of the currently-selected placed icon (for trash popover). */
  selectedMapIcon: { layerId: string; iconId: string } | null;
  setSelectedMapIcon: (sel: { layerId: string; iconId: string } | null) => void;
  addMapIcon: (layerId: string, icon: MapIcon) => void;
  removeMapIcon: (layerId: string, iconInstanceId: string) => void;
  replaceMapIcon: (layerId: string, iconInstanceId: string, patch: Partial<MapIcon>) => void;

  // ---------- freeform (kund-tillagda lager i "fri mall"-läge) ----------
  /** Map of layer-id → true för lager som kunden valt att dölja. Respekteras
   *  av preview + print (filtreras innan snapshot/print-fil byggs). */
  hiddenLayerIds: Record<string, true>;
  /** Skapa själv: visa/dölj alla move/resize-handtag i previewen. Default true. */
  handlesVisible: boolean;
  setHandlesVisible: (v: boolean) => void;
  /** Lägg till ett kund-skapat lager i det aktiva layout-blocket. */
  addCustomLayer: (
    type: import("@/lib/freeform-layers").FreeformLayerType,
    opts?: { shapeKind?: import("@/lib/template-schema").ShapeKind; lineOrientation?: "horizontal" | "vertical" },
  ) => string | null;
  /** Patcha en del av ett kund-lagers `defaults` (typ-säkert per lagertyp). */
  updateLayerDefaults: (id: string, patch: Record<string, unknown>) => void;
  /** Ta bort ett (typiskt kund-tillagt) lager. Funkar även för admin-lager. */
  removeCustomLayer: (id: string) => void;
  /** Flytta ett lager upp/ner i z-stack (1 = upp, -1 = ner). */
  moveLayerZ: (id: string, direction: 1 | -1) => void;
  /** Sätt synlighet för ett lager (true = visa, false = dölj). */
  setLayerVisible: (id: string, visible: boolean) => void;
  /** Är lagret dolt? */
  isLayerHidden: (id: string) => boolean;
  /** Skriv om zIndex enligt orderedIds (TOPP-först = högst zIndex). */
  reorderLayers: (orderedIds: string[]) => void;
  /** Återställ en sparad design ("Redigera design" från kundvagnen).
   *  Sätter fälten i patch och räknar om spegelfälten för första karta,
   *  text och foto. Se src/lib/design-snapshot.ts. */
  restoreDesign: (patch: Partial<EditorState>) => void;
  /** True om fri mall har minst en designkälla med riktigt innehåll. */
  hasDesignContent: () => boolean;

  /** Beställningsspärr för vanliga mallar: null = OK att beställa, annars en
   *  orsakskod som UI:t översätter till en hint. Hindrar att kunden råkar
   *  beställa mallens exempel-/defaultdesign:
   *   - "generation": aiPhoto-lager saknar genererat resultat (skulle trycka
   *     admin-referensen med modellens ansikte)
   *   - "photo"/"photoMulti": foto-lager saknar kunduppladdning (skulle
   *     trycka placeholder-exempelbilden)
   *   - "exampleTexts": mallens exempelnamn, datum eller andra uppgifter är
   *     orörda och inte bekräftade (src/lib/example-texts.ts)
   *   - "starDate": stjärnhimlen visar fortfarande mallens datum
   *   - "customize": mall utan bildlager (t.ex. karttavla) där kunden inte
   *     ändrat någon parameter alls från default
   *  Freeform-mallar hanteras separat via hasDesignContent(). */
  orderBlockReason: () =>
    | "generation"
    | "photo"
    | "photoMulti"
    | "customize"
    | "demo"
    | "race"
    | "raceExample"
    | "song"
    | "songLyrics"
    | "songTexts"
    | "songLyricsReview"
    | "exampleTexts"
    | "starDate"
    | "birth"
    | "birthFit"
    | null;
  /** Samma spärr som orderBlockReason, plus vilken panelflik och exakt vilka
   *  fält kunden behöver ändra. null = OK att beställa. */
  orderBlockDetails: () => OrderBlockDetails | null;
  /** Exempel som kunden har bekräftat stämmer (fältets id → det som visades). */
  confirmedExamples: Record<string, string>;
  /** "Det stämmer, behåll det så här": bekräftar det spärren pekar på nu. */
  confirmExamples: () => void;
  /** Det som kan fyllas i direkt i beställrutan (lib/order-sheet), eller null
   *  när något annat saknas, till exempel fotot. */
  orderSheet: () => OrderSheet | null;
  /** Fyller i svaren från beställrutan. En tom rad döljs. */
  answerOrderSheet: (answers: OrderSheetAnswers) => void;

  // ---------- legacy globals (derived getters; mutators apply to first layer) ----------
  // These setters/getters keep older code (EditorPage cart payload, snapshot
  // pipeline, etc.) working unchanged while we migrate to per-layer everywhere.
  setMapCenter: (c: [number, number]) => void;
  setMapZoom: (z: number) => void;
  setMapStyleId: (s: string) => void;
  setShowLabels: (v: boolean) => void;
  setMapShape: (s: MapShape) => void;
  setText: (t: string) => void;
  setTextFont: (f: string) => void;
  setTextVisible: (v: boolean) => void;
  applyPlace: (args: ApplyPlaceArgs) => void;
  updateFromMap: (args: ApplyPlaceArgs) => void;

  // computed
  currentPrice: () => number;
  currentLayout: () => ProductConfig["layouts"]["portrait"] | null;
  templateLayers: () => TemplateLayer[];
  /** Födelsetavla: lagren utan centrering av barn och text (för passformen:
   *  ryms barnen, största längd per format). Annars samma som templateLayers. */
  birthFitLayers: () => TemplateLayer[];
  firstMapLayerId: () => string | null;
  firstTextLayerId: () => string | null;
  getMapValue: (id: string) => MapLayerValue | null;
  getTextValue: (id: string) => TextLayerValue | null;
  // Legacy mirrors of "first map / first text" for backward compat reads.
  mapCenter: [number, number];
  mapZoom: number;
  mapStyleId: string;
  mapShape: MapShape;
  showLabels: boolean;
  placeName: string;
  city?: string;
  country?: string;
  text: string;
  textFont: string;
  textVisible: boolean;
}

interface AutoTextFields {
  city?: boolean;
  country?: boolean;
  coordinates?: boolean;
}

import { buildLinkedText, resolveLinkedTokens, sumDurations, tokensFromLegacyFields } from "@/lib/text-typography";
import type { TextDefaults } from "@/lib/template-schema";

function buildAutoText(args: ApplyPlaceArgs, fields?: AutoTextFields): string {
  // Legacy entry point — preserved so older call sites keep working.
  return buildLinkedText(undefined, tokensFromLegacyFields(fields), {
    placeName: args.placeName,
    city: args.city,
    country: args.country,
    center: args.center,
  });
}

function buildAutoTextForLayer(
  args: ApplyPlaceArgs & { dateISO?: string },
  d: TextDefaults,
): string {
  return buildLinkedText(d.text, resolveLinkedTokens(d), {
    placeName: args.placeName,
    city: args.city,
    country: args.country,
    center: args.center,
    dateISO: args.dateISO,
  });
}


/** Re-apply the active content-variant's TEXT onto a freshly rebuilt layerValues
 *  set (used after a stil-byte / layout switch). Content-locked variant layers
 *  (title, corner labels, one-line recipe) always reflect the active drink;
 *  content-unlocked layers (the editable recipe) take the drink's text only when
 *  the customer hasn't set an override in this set — so in-layout edits survive,
 *  but layers that are new in this layout (or were reset) get the right drink.
 *  Image + colour come from applyContentVariant at render time. */
function applyVariantTextInPlace(
  template: Template,
  variantId: string | null,
  layersById: Record<string, TemplateLayer>,
  values: Record<string, LayerValue>,
): void {
  const variant = variantId ? (template.contentVariants ?? []).find((v) => v.id === variantId) : null;
  if (!variant) return;
  for (const [layerId, ov] of Object.entries(variant.overrides ?? {})) {
    if (ov.text === undefined) continue;
    const cur = values[layerId];
    const layer = layersById[layerId];
    if (!cur || cur.kind !== "text" || !layer || layer.type !== "text") continue;
    if (layer.locks.content || cur.overrideText === null) {
      values[layerId] = { ...cur, text: ov.text, overrideText: ov.text };
    }
  }
}

/** Lager vars värde bara finns när kunden har gjort ett val i panelen. */
const CHOICE_KINDS: ReadonlySet<LayerValue["kind"]> = new Set(["kids", "species", "flowers", "catch", "birds", "anatomy", "place", "molecule"]);

function exampleContext(state: EditorState, layers: TemplateLayer[]): ExampleContext {
  const lang = speciesLangFor(i18n.language);
  return {
    // En rad som redan följer kundens val (namnet under handen) är inget exempel.
    layers: withChoiceTexts(layers, state.layerValues, lang),
    values: state.layerValues,
    portrait: state.orientation !== "landscape",
    lang,
    race: { ...useRaceStore.getState(), locale: raceLocaleFor(i18n.language) },
    confirmed: state.confirmedExamples,
  };
}

/** Låttavla: mallens exempelrader ("Anna & Erik", datum, egen rad) som är
 *  orörda och inte bekräftade. */
function untouchedSongTexts(state: EditorState, layers: TemplateLayer[]): OrderBlockTarget[] {
  return layers.flatMap((l) => {
    if (l.type !== "text" || l.defaults.songField || l.locks.content || !l.defaults.text.trim()) return [];
    const v = state.layerValues[l.id];
    if (v?.kind !== "text" || !v.visible || v.overrideText !== null) return [];
    const sig = v.text.trim().toLowerCase();
    if (state.confirmedExamples[l.id] === sig) return [];
    return [{ layerId: l.id, label: (l.name ?? "").trim() || l.id, section: "text" as const, sig }];
  });
}

/** Fri mall: mallens exempeltexter som är orörda när kunden redan har lagt in
 *  sitt innehåll. null = något annat saknas, till exempel fotot. */
function freeformExampleTexts(state: EditorState, layers: TemplateLayer[]): OrderBlockTarget[] | null {
  let content = false;
  const out: OrderBlockTarget[] = [];
  for (const l of layers) {
    const custom = isCustomLayerId(l.id);
    const v = state.layerValues[l.id];
    if (l.type === "photo") {
      const src = state.photoSources[l.id];
      if (src?.previewUrl || src?.originalUrl) content = true;
      else if (!custom) return null;
    } else if (l.type === "aiPhoto") {
      const src = state.aiPhotoSources[l.id];
      if (state.aiPhotoResults[l.id] || src?.previewUrl || src?.uploadedUrl) content = true;
      else if (!custom) return null;
    } else if (l.type === "map") {
      if (v?.kind === "map" && v.placeName) content = true;
    } else if (l.type === "text" && v?.kind === "text") {
      if (custom || v.overrideText !== null) {
        if ((v.overrideText ?? v.text).trim()) content = true;
      } else if (v.visible !== false && v.text.trim()) {
        const sig = textSig(v.text);
        if (state.confirmedExamples[l.id] === sig) content = true;
        else out.push({ layerId: l.id, label: (l.name ?? "").trim() || l.id, section: "text", sig });
      }
    }
  }
  return content && out.length > 0 ? out : null;
}

const textSig = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

function hydrateLayerValues(
  template: Template,
  orientation: Orientation,
  productType: string | null | undefined,
  layoutId?: string | null,
): Record<string, LayerValue> {
  const layout = getActiveLayoutBlock(template, productType, layoutId)[orientation];
  const out: Record<string, LayerValue> = {};
  if (!layout) return out;
  for (const l of layout.layers) {
    if (l.type === "map") {
      out[l.id] = {
        kind: "map",
        center: [l.defaults.center[0], l.defaults.center[1]],
        zoom: l.defaults.zoom,
        styleId: l.defaults.styleId,
        shape: l.defaults.shape as MapShape,
        showLabels: l.defaults.showLabels,
        placeName: l.defaults.placeName ?? "",
        city: l.defaults.city,
        country: l.defaults.country,
        icons: [],
      };
    } else if (l.type === "text") {
      out[l.id] = {
        kind: "text",
        text: l.defaults.text,
        overrideText: null,
        font: l.defaults.font,
        fontSizePt: null,
        visible: true,
      };
    } else if (l.type === "photo") {
      out[l.id] = {
        kind: "photo",
        shape: l.defaults.shape as PhotoShape,
        offsetX: 0,
        offsetY: 0,
        zoom: 1,
      };
    } else if (l.type === "aiPhoto") {
      out[l.id] = {
        kind: "aiPhoto",
        shape: l.defaults.shape as PhotoShape,
        offsetX: 0,
        offsetY: 0,
        zoom: 1,
      };
    } else if (l.type === "starmap") {
      out[l.id] = {
        kind: "starmap",
        center: [l.defaults.center[0], l.defaults.center[1]],
        dateISO: l.defaults.dateISO,
        timeHHMM: l.defaults.timeHHMM ?? "22:00",
        placeName: l.defaults.placeName ?? "",
        showConstellations: l.defaults.showConstellations,
        showGrid: l.defaults.showGrid,
      };
    }
  }
  // Länkade textlager startar med kartans förvalda plats ifylld, inte mallens
  // råtext med [[city]]-platshållare. Annars bar kundvagnens _text och den
  // gamla live-texten klamrarna tills kunden flyttade kartan.
  for (const l of layout.layers) {
    if (l.type !== "text" || !l.defaults.linkedMapLayerId) continue;
    const mv = out[l.defaults.linkedMapLayerId];
    const tv = out[l.id];
    if (!mv || !tv || tv.kind !== "text" || (mv.kind !== "map" && mv.kind !== "starmap")) continue;
    out[l.id] = {
      ...tv,
      text: buildAutoTextForLayer(
        {
          placeName: mv.placeName,
          center: mv.center,
          city: mv.kind === "map" ? mv.city : undefined,
          country: mv.kind === "map" ? mv.country : undefined,
          dateISO: mv.kind === "starmap" ? mv.dateISO : undefined,
        },
        l.defaults,
      ),
    };
  }
  return out;
}

/** Endast för tester. */
export const __hydrateLayerValuesForTest = hydrateLayerValues;

/**
 * Build a mapping from previous layer IDs to next layer IDs by pairing layers
 * of the same `type` index-by-index within each orientation. Used when the
 * active layout block changes (poster ↔ canvas) so per-layer state survives.
 */
function buildLayerIdMap(
  prevTemplate: Template | null,
  prevProductType: string | null | undefined,
  prevLayoutId: string | null | undefined,
  nextTemplate: Template,
  nextProductType: string | null | undefined,
  nextLayoutId: string | null | undefined,
): Record<string, string> {
  const map: Record<string, string> = {};
  if (!prevTemplate) return map;
  const prevBlock = getActiveLayoutBlock(prevTemplate, prevProductType, prevLayoutId);
  const nextBlock = getActiveLayoutBlock(nextTemplate, nextProductType, nextLayoutId);
  for (const orientation of ["portrait", "landscape"] as const) {
    const prevLayers = prevBlock[orientation]?.layers ?? [];
    const nextLayers = nextBlock[orientation]?.layers ?? [];
    const grouped: Record<string, TemplateLayer[]> = {};
    for (const l of nextLayers) {
      (grouped[l.type] ||= []).push(l);
    }
    const cursors: Record<string, number> = {};
    for (const prev of prevLayers) {
      const idx = cursors[prev.type] ?? 0;
      const next = grouped[prev.type]?.[idx];
      if (next && prev.id !== next.id) {
        map[prev.id] = next.id;
      }
      cursors[prev.type] = idx + 1;
    }
  }
  return map;
}

/** Recompute legacy "first map / first text" mirrors from layerValues. */
function mirrorLegacy(
  state: Pick<EditorState, "template" | "orientation" | "layerValues" | "config" | "layoutId">,
) {
  const layout = state.template
    ? getActiveLayoutBlock(state.template, state.config?.product_type, state.layoutId)[state.orientation]
    : undefined;
  const firstMap = layout?.layers.find((l) => l.type === "map");
  const firstText = layout?.layers.find((l) => l.type === "text");
  const m = firstMap ? (state.layerValues[firstMap.id] as MapLayerValue | undefined) : undefined;
  const t = firstText ? (state.layerValues[firstText.id] as TextLayerValue | undefined) : undefined;
  return {
    mapCenter: m?.center ?? ([18.0686, 59.3293] as [number, number]),
    mapZoom: m?.zoom ?? 12,
    mapStyleId: m?.styleId ?? "light-v11",
    mapShape: m?.shape ?? ("circle" as MapShape),
    showLabels: m?.showLabels ?? false,
    placeName: m?.placeName ?? "",
    city: m?.city,
    country: m?.country,
    text: t?.text ?? "",
    textFont: t?.font ?? "Inter",
    textVisible: t?.visible ?? true,
  };
}

/** Recompute legacy first-photo-layer mirrors. The mirrors keep the cart
 *  payload + EditorPage's existing reads working unchanged. */
function mirrorPhoto(
  state: Pick<EditorState, "template" | "orientation" | "config" | "photoSources" | "photoAiResults" | "layoutId">,
) {
  const layout = state.template
    ? getActiveLayoutBlock(state.template, state.config?.product_type, state.layoutId)[state.orientation]
    : undefined;
  const firstPhoto = layout?.layers.find((l) => l.type === "photo");
  const id = firstPhoto?.id ?? null;
  const src = id ? state.photoSources[id] : undefined;
  const ai = id ? state.photoAiResults[id] : undefined;
  // Aggregate `designSource` across ALL photo layers so the cart payload
  // reflects the strongest source in use anywhere on the template.
  const anyAi = Object.keys(state.photoAiResults).length > 0;
  const anyPhoto = Object.keys(state.photoSources).length > 0;
  const designSource: DesignSource = anyAi ? "ai" : anyPhoto ? "photo" : "map";
  return {
    designSource,
    photoFile: src?.file ?? null,
    photoPreviewUrl: src?.previewUrl ?? null,
    photoHash: src?.hash ?? null,
    originalPhotoUrl: src?.originalUrl ?? null,
    aiPrintFileUrl: ai ?? null,
  };
}
export const useEditorStore = create<EditorState>((set, get) => ({
  config: null,
  template: null,
  productOptions: null,
  layerValues: {},
  textStash: {},
  confirmedExamples: {},
  manualSumIds: {},
  layerTransforms: {},
  layoutId: null,
  posterBgColor: "#EFE7D6",
  whiteMarginEnabled: true,

  size: null,
  variant: null,
  orientation: "portrait",
  contentVariantId: null,

  designSource: "map",
  photoFile: null,
  photoPreviewUrl: null,
  originalPhotoUrl: null,
  photoHash: null,
  aiPrintFileUrl: null,
  photoSources: {},
  photoAiResults: {},
  shopifyVariantId: null,
  shopifyVariantResolving: false,
  aiResultCache: loadAiCache(),
  aiPhotoSources: {},
  aiPhotoResults: {},
  aiPhotoSelectedRefUrl: {},
  aiPhotoOriginalUrls: {},
  faceSwapCache: loadFaceSwapCache(),
  multiFacePortraits: {},
  hiddenLayerIds: {},
  handlesVisible: true,

  // legacy mirrors (initial values, replaced once a config is loaded)
  mapCenter: [18.0686, 59.3293],
  mapZoom: 12,
  mapStyleId: "light-v11",
  mapShape: "circle",
  showLabels: false,
  placeName: "",
  city: undefined,
  country: undefined,
  text: "",
  textFont: "Inter",
  textVisible: true,

  // ---------- map icons transient state ----------
  activeIconTool: null,
  setActiveIconTool: (activeIconTool) => set({ activeIconTool }),
  selectedMapIcon: null,
  setSelectedMapIcon: (selectedMapIcon) => set({ selectedMapIcon }),
  addMapIcon: (layerId, icon) => {
    const state = get();
    const cur = state.layerValues[layerId];
    if (!cur || cur.kind !== "map") return;
    const next: MapLayerValue = { ...cur, icons: [...(cur.icons ?? []), icon] };
    set({ layerValues: { ...state.layerValues, [layerId]: next } });
  },
  removeMapIcon: (layerId, iconInstanceId) => {
    const state = get();
    const cur = state.layerValues[layerId];
    if (!cur || cur.kind !== "map") return;
    const next: MapLayerValue = {
      ...cur,
      icons: (cur.icons ?? []).filter((i) => i.id !== iconInstanceId),
    };
    set({
      layerValues: { ...state.layerValues, [layerId]: next },
      selectedMapIcon:
        state.selectedMapIcon?.iconId === iconInstanceId ? null : state.selectedMapIcon,
    });
  },
  replaceMapIcon: (layerId, iconInstanceId, patch) => {
    const state = get();
    const cur = state.layerValues[layerId];
    if (!cur || cur.kind !== "map") return;
    const icons = (cur.icons ?? []).map((i) =>
      i.id === iconInstanceId ? { ...i, ...patch } : i,
    );
    const next: MapLayerValue = { ...cur, icons };
    set({ layerValues: { ...state.layerValues, [layerId]: next } });
  },

  restoreDesign: (patch) => {
    set((s) => {
      const next = { ...s, ...patch } as EditorState;
      const photo = mirrorPhoto(next);
      return {
        ...patch,
        ...mirrorLegacy(next),
        ...photo,
        // Variant-id:t slås upp på nytt för återställd storlek/utförande.
        shopifyVariantId: null,
      };
    });
  },

  setConfig: (config) => {
    const state = get();
    const prevSize = state.size;
    const prevVariant = state.variant;

    const rawTemplate = (config as unknown as { template?: unknown }).template;
    // Mallen skrivs på svenska i admin; kunden får den på sitt språk. Allt
    // nedströms (förhandsvisning, tryckfil, kundvagnsbild) läser denna kopia.
    // Exempelraderna och raderna som följer kundens val märks på den svenska
    // texten, före översättningen.
    const template = localizeTemplate(
      markChoiceTexts(markExampleTexts(swapExamples(fixLayouts(resolveTemplate(config, rawTemplate).template)))),
      i18n.language,
      LOADED_TEMPLATE_STRINGS,
    );
    const productOptions = template.productOptions;

    // Effective sizes (legacy `config.sizes` if present, otherwise derived
    // from productOptions × pricing tables) — keeps newly-built admin
    // templates working even when their legacy `sizes` jsonb is empty.
    const effectiveSizes = getEffectiveSizes(config, productOptions);

    const allowedSizesForType =
      config.product_type === "canvas"
        ? productOptions.canvas?.allowedSizes ?? []
        : productOptions.poster?.allowedSizes ?? [];
    const allowedFiltered = effectiveSizes.filter(
      (s) => allowedSizesForType.length === 0 || allowedSizesForType.includes(s.size),
    );
    const sizeStillValid = prevSize && allowedFiltered.find((s) => s.size === prevSize);
    // Förvald storlek: 30x40 när mallen erbjuder den (beslut 19 nov 2026 för
    // att höja ordervärdet; tidigare blev minsta storleken 13x18 förvald).
    // Födelsetavla: 50x70 (där barn i normal längd ryms i 1:1).
    const preferredSize = productOptions.birthOptions?.enabled ? BIRTH_DEFAULT_SIZE : PREFERRED_DEFAULT_SIZE;
    const preferredDefault = allowedFiltered.find(
      (s) => s.size.toLowerCase().replace(/\s|cm/g, "") === preferredSize,
    );
    const nextSize = sizeStillValid
      ? prevSize
      : preferredDefault?.size ?? allowedFiltered[0]?.size ?? effectiveSizes[0]?.size ?? null;
    const nextSizeDef = effectiveSizes.find((s) => s.size === nextSize);

    const allowedVariantsForType =
      config.product_type === "canvas"
        ? productOptions.canvas?.allowedDepths ?? []
        : productOptions.poster?.allowedFrames ?? [];
    const variantsForSize = (nextSizeDef?.variants ?? []).filter(
      (v) => allowedVariantsForType.length === 0 || allowedVariantsForType.includes(v.name),
    );
    const variantStillValid = prevVariant && variantsForSize.find((v) => v.name === prevVariant);
    const nextVariant = variantStillValid
      ? prevVariant
      : variantsForSize[0]?.name ?? nextSizeDef?.variants[0]?.name ?? null;

    const isFirstLoad = state.config === null;
    // First template load: honour the template's preferred orientation (e.g.
    // multi-map standard layouts designed for landscape). Later loads (product
    // type switches etc.) keep whatever the customer chose.
    const orientation =
      isFirstLoad && template.defaultOrientation && template.orientations.includes(template.defaultOrientation)
        ? template.defaultOrientation
        : state.orientation;
    const prevTemplate = state.template;
    const prevProductType = state.config?.product_type;
    const prevLayoutId = state.layoutId;
    // Keep prior layoutId if it still exists in the new template, else default.
    const allLayoutIds = new Set([
      "default",
      ...((template.extraLayouts ?? []).map((l) => l.id)),
    ]);
    const nextLayoutId = prevLayoutId && allLayoutIds.has(prevLayoutId) ? prevLayoutId : "default";
    const layoutBlockChanged =
      !!prevTemplate &&
      getActiveLayoutBlock(prevTemplate, prevProductType, prevLayoutId) !==
        getActiveLayoutBlock(template, config.product_type, nextLayoutId);

    const freshLayerValues = hydrateLayerValues(template, orientation, config.product_type, nextLayoutId);
    const layout = getActiveLayoutBlock(template, config.product_type, nextLayoutId)[orientation];

    let nextLayerValues = freshLayerValues;
    let nextLayerTransforms: Record<string, { xPct?: number; yPct?: number; wPct?: number; hPct?: number }> = {};
    let nextAiPhotoResults = state.aiPhotoResults;
    let nextAiPhotoSources = state.aiPhotoSources;
    let nextAiPhotoSelectedRefUrl = state.aiPhotoSelectedRefUrl;
    let nextPhotoSources = state.photoSources;
    let nextPhotoAiResults = state.photoAiResults;

    if (!isFirstLoad && layoutBlockChanged) {
      const idMap = buildLayerIdMap(prevTemplate, prevProductType, prevLayoutId, template, config.product_type, nextLayoutId);
      // Carry over per-layer values (photo shape/offset, text content, map state, …)
      const merged: Record<string, LayerValue> = { ...freshLayerValues };
      for (const [oldId, oldVal] of Object.entries(state.layerValues)) {
        const newId = idMap[oldId] ?? oldId;
        if (merged[newId] && merged[newId].kind === oldVal.kind) {
          merged[newId] = oldVal;
        }
      }
      nextLayerValues = merged;
      // Carry over layer transforms (custom rect)
      const remappedTransforms: typeof nextLayerTransforms = {};
      for (const [oldId, val] of Object.entries(state.layerTransforms)) {
        const newId = idMap[oldId] ?? oldId;
        remappedTransforms[newId] = val;
      }
      nextLayerTransforms = remappedTransforms;
      // Carry over AI photo results + sources (keyed by aiPhoto layer ID)
      const remappedAiResults: Record<string, string> = {};
      for (const [oldId, val] of Object.entries(state.aiPhotoResults)) {
        const newId = idMap[oldId] ?? oldId;
        remappedAiResults[newId] = val;
      }
      nextAiPhotoResults = remappedAiResults;
      const remappedAiSources: Record<string, AiPhotoSource> = {};
      for (const [oldId, val] of Object.entries(state.aiPhotoSources)) {
        const newId = idMap[oldId] ?? oldId;
        remappedAiSources[newId] = val;
      }
      nextAiPhotoSources = remappedAiSources;
      const remappedAiSelected: Record<string, string> = {};
      for (const [oldId, val] of Object.entries(state.aiPhotoSelectedRefUrl)) {
        const newId = idMap[oldId] ?? oldId;
        remappedAiSelected[newId] = val;
      }
      nextAiPhotoSelectedRefUrl = remappedAiSelected;
      // Carry over per-photo-layer sources + AI results (keyed by photo layer ID)
      const remappedPhotoSources: Record<string, PhotoLayerSource> = {};
      for (const [oldId, val] of Object.entries(state.photoSources)) {
        const newId = idMap[oldId] ?? oldId;
        remappedPhotoSources[newId] = val;
      }
      nextPhotoSources = remappedPhotoSources;
      const remappedPhotoAi: Record<string, string> = {};
      for (const [oldId, val] of Object.entries(state.photoAiResults)) {
        const newId = idMap[oldId] ?? oldId;
        remappedPhotoAi[newId] = val;
      }
      nextPhotoAiResults = remappedPhotoAi;
    } else if (!isFirstLoad) {
      // Same layout block (e.g. poster ↔ aluminum) → keep existing per-layer state untouched.
      nextLayerValues = { ...freshLayerValues, ...state.layerValues };
      nextLayerTransforms = state.layerTransforms;
    }

    // Innehållsvariant: behåll giltigt val, annars mallens default/första.
    const variants = template.contentVariants ?? [];
    const prevVariantId = state.contentVariantId;
    const nextContentVariantId =
      variants.length === 0
        ? null
        : (prevVariantId && variants.some((v) => v.id === prevVariantId))
          ? prevVariantId
          : (template.defaultContentVariantId && variants.some((v) => v.id === template.defaultContentVariantId))
            ? template.defaultContentVariantId
            : variants[0].id;

    // Applicera vald drinks varianttext på canvasen redan vid init/produktbyte.
    // Bild + accentfärg löses vid render (applyContentVariant), men texterna
    // (titel/recept/one-liner) måste sättas som overrides här — annars visar en
    // drink-specifik produkt (t.ex. Negroni-tavlan, default=negroni) basmallens
    // drink-text (Aperol) trots rätt motiv. Hjälparen respekterar kundens egna
    // redigeringar (olåsta lager byts bara när overrideText===null).
    if (nextContentVariantId && layout?.layers) {
      const variantLayersById = Object.fromEntries(layout.layers.map((l) => [l.id, l]));
      applyVariantTextInPlace(template, nextContentVariantId, variantLayersById, nextLayerValues);
    }

    // Lager med hiddenByDefault (t.ex. foto på lopptavlan) startar dolda.
    let nextHiddenLayerIds = state.hiddenLayerIds;
    if (isFirstLoad) {
      nextHiddenLayerIds = {};
      for (const named of getAllLayouts(template)) {
        for (const block of [named.defaultLayout, named.canvasLayout]) {
          if (!block) continue;
          for (const l of [...block.portrait.layers, ...block.landscape.layers]) {
            if (l.hiddenByDefault) nextHiddenLayerIds[l.id] = true;
          }
        }
      }
    }

    // Ny mall (inte bara byte av material inom samma mall) ⇒ inga gamla
    // texter eller egna summor följer med.
    const sameTemplate =
      !isFirstLoad && !!state.config?.template_slug && state.config.template_slug === config.template_slug;

    const next = {
      config,
      template,
      productOptions,
      orientation,
      textStash: sameTemplate ? state.textStash : {},
      confirmedExamples: sameTemplate ? state.confirmedExamples : {},
      manualSumIds: sameTemplate ? state.manualSumIds : {},
      hiddenLayerIds: nextHiddenLayerIds,
      contentVariantId: nextContentVariantId,
      layoutId: nextLayoutId,
      size: nextSize,
      variant: nextVariant,
      layerValues: nextLayerValues,
      layerTransforms: nextLayerTransforms,
      aiPhotoResults: nextAiPhotoResults,
      aiPhotoSources: nextAiPhotoSources,
      aiPhotoSelectedRefUrl: nextAiPhotoSelectedRefUrl,
      photoSources: nextPhotoSources,
      photoAiResults: nextPhotoAiResults,
      whiteMarginEnabled: true,
      // Sync background colour from the active layout/orientation block on
      // every config load so per-style/per-product backgrounds take effect.
      ...(layout?.background?.color
        ? { posterBgColor: layout.background.color }
        : {}),
    };
    set({
      ...next,
      ...mirrorLegacy({ template, orientation, layerValues: nextLayerValues, config, layoutId: nextLayoutId }),
      ...mirrorPhoto({ template, orientation, config, photoSources: nextPhotoSources, photoAiResults: nextPhotoAiResults, layoutId: nextLayoutId }),
    });
  },

  setPosterBgColor: (posterBgColor) => set({ posterBgColor }),
  setWhiteMarginEnabled: (whiteMarginEnabled) => set({ whiteMarginEnabled }),
  setLayerTransform: (id, patch) => {
    const state = get();
    const layer = state.template
      ? getActiveLayoutBlock(state.template, state.config?.product_type, state.layoutId)[state.orientation].layers.find((l) => l.id === id)
      : undefined;
    if (!layer) return;
    const cur = state.layerTransforms[id] ?? {};
    const merged = {
      xPct: patch.xPct ?? cur.xPct ?? layer.xPct,
      yPct: patch.yPct ?? cur.yPct ?? layer.yPct,
      wPct: patch.wPct ?? cur.wPct ?? layer.wPct,
      hPct: patch.hPct ?? cur.hPct ?? layer.hPct,
    };
    const clamped = clampLayerRect(merged);
    set({
      layerTransforms: {
        ...state.layerTransforms,
        [id]: clamped,
      },
    });
  },
  resetLayerTransform: (id) => {
    const state = get();
    if (!(id in state.layerTransforms)) return;
    const next = { ...state.layerTransforms };
    delete next[id];
    set({ layerTransforms: next });
  },
  setSize: (size) => {
    const { config, productOptions } = get();
    if (!config) return set({ size });
    const effective = getEffectiveSizes(config, productOptions);
    const sizeDef = effective.find((s) => s.size === size);
    const currentVariant = get().variant;
    const variantStillValid = sizeDef?.variants.find((v) => v.name === currentVariant);
    set({
      size,
      variant: variantStillValid ? currentVariant : sizeDef?.variants[0]?.name ?? null,
    });
  },
  setVariant: (variant) => set({ variant }),
  setOrientation: (orientation) => {
    const state = get();
    const { template, config } = state;
    if (!template) return set({ orientation });
    const prevOrientation = state.orientation;
    const freshLayerValues = hydrateLayerValues(template, orientation, config?.product_type, state.layoutId);

    // Build a portrait↔landscape ID map within the active layout block by
    // pairing layers of the same type index-by-index. Lets per-layer state
    // (AI results, photo sources, transforms) follow over to the matching
    // container in the new orientation.
    const block = getActiveLayoutBlock(template, config?.product_type, state.layoutId);
    const prevLayers = block[prevOrientation]?.layers ?? [];
    const nextLayers = block[orientation]?.layers ?? [];
    const grouped: Record<string, TemplateLayer[]> = {};
    for (const l of nextLayers) (grouped[l.type] ||= []).push(l);
    const cursors: Record<string, number> = {};
    const idMap: Record<string, string> = {};
    for (const prev of prevLayers) {
      const idx = cursors[prev.type] ?? 0;
      const next = grouped[prev.type]?.[idx];
      if (next) idMap[prev.id] = next.id;
      cursors[prev.type] = idx + 1;
    }
    const remap = <T,>(m: Record<string, T>): Record<string, T> => {
      const out: Record<string, T> = {};
      for (const [oldId, v] of Object.entries(m)) {
        const newId = idMap[oldId] ?? oldId;
        out[newId] = v;
      }
      return out;
    };

    // Carry over layerValues for paired layers (same kind), otherwise fresh.
    const layerValues: Record<string, LayerValue> = { ...freshLayerValues };
    for (const [oldId, oldVal] of Object.entries(state.layerValues)) {
      const newId = idMap[oldId] ?? oldId;
      if (layerValues[newId] && layerValues[newId].kind === oldVal.kind) {
        layerValues[newId] = oldVal;
      }
    }

    const photoSources = remap(state.photoSources);
    const photoAiResults = remap(state.photoAiResults);
    const aiPhotoSources = remap(state.aiPhotoSources);
    const aiPhotoResults = remap(state.aiPhotoResults);
    const aiPhotoSelectedRefUrl = remap(state.aiPhotoSelectedRefUrl);
    // Orientation-aware healing: for every aiPhoto layer in the new
    // orientation, ensure the selected reference URL matches an entry
    // tagged for this orientation (or "any"). Otherwise switch to the
    // first matching one. This keeps MapPreview in sync even before the
    // AiPhotoSection control panel mounts.
    for (const l of nextLayers) {
      if (l.type !== "aiPhoto") continue;
      const refs = l.defaults.referenceImages ?? [];
      if (refs.length === 0) continue;
      const matching = refs.filter((r) => {
        const o = (r as { orientation?: string }).orientation ?? "any";
        return o === "any" || o === orientation;
      });
      if (matching.length === 0) continue;
      const cur = aiPhotoSelectedRefUrl[l.id];
      if (!cur || !matching.some((r) => r.url === cur)) {
        aiPhotoSelectedRefUrl[l.id] = matching[0].url;
      }
    }
    const layerTransforms = remap(state.layerTransforms);

    const nextBgColor = block[orientation]?.background?.color;
    set({
      orientation,
      layerValues,
      layerTransforms,
      photoSources,
      photoAiResults,
      aiPhotoSources,
      aiPhotoResults,
      aiPhotoSelectedRefUrl,
      whiteMarginEnabled: true,
      ...(nextBgColor ? { posterBgColor: nextBgColor } : {}),
      ...mirrorLegacy({ template, orientation, layerValues, config, layoutId: state.layoutId }),
      ...mirrorPhoto({ template, orientation, config, photoSources, photoAiResults, layoutId: state.layoutId }),
    });
  },

  setLayoutId: (nextLayoutId) => {
    const state = get();
    const { template, config } = state;
    if (!template) return set({ layoutId: nextLayoutId });
    const prevLayoutId = state.layoutId;
    if (prevLayoutId === nextLayoutId) return;
    trackIfInteracted("layout_changed", { layoutId: nextLayoutId, handle: config?.shopify_handle });

    const productType = config?.product_type;
    const freshLayerValues = hydrateLayerValues(template, state.orientation, productType, nextLayoutId);

    // Map old layer ids to new layer ids by pairing same-type layers index-
    // by-index across both orientations so per-layer state (uploads, AI
    // results, transforms, text content) follows the customer over.
    const idMap = buildLayerIdMap(template, productType, prevLayoutId, template, productType, nextLayoutId);

    const remap = <T,>(m: Record<string, T>): Record<string, T> => {
      const out: Record<string, T> = {};
      for (const [oldId, v] of Object.entries(m)) {
        const newId = idMap[oldId] ?? oldId;
        out[newId] = v;
      }
      return out;
    };

    // Merge strategy: ALWAYS start from the destination layout's fresh
    // defaults. Layout-defining fields (map styleId/shape/showLabels, photo
    // shape, text content/font) are intentionally per-layout and must NEVER
    // bleed from a previous layout — otherwise switching e.g. Midnatt →
    // Standard keeps Midnatt's map style. Only truly customer-owned values
    // (a panned map center, custom-edited text, photo offset) survive — and
    // only when the destination's locks allow them.
    const nextBlock = getActiveLayoutBlock(template, productType, nextLayoutId);
    const nextLayersById: Record<string, TemplateLayer> = {};
    for (const o of ["portrait", "landscape"] as const) {
      for (const l of nextBlock[o]?.layers ?? []) nextLayersById[l.id] = l;
    }

    // Build a map of prev-layout defaults keyed by old layer id so we can
    // detect "the customer hasn't actually changed this from the previous
    // layout's default" — those values should not be carried over.
    const prevBlock = getActiveLayoutBlock(template, productType, prevLayoutId);
    const prevLayersById: Record<string, TemplateLayer> = {};
    for (const o of ["portrait", "landscape"] as const) {
      for (const l of prevBlock[o]?.layers ?? []) prevLayersById[l.id] = l;
    }

    const layerValues: Record<string, LayerValue> = { ...freshLayerValues };
    for (const [oldId, oldVal] of Object.entries(state.layerValues)) {
      const newId = idMap[oldId] ?? oldId;
      const fresh = layerValues[newId];
      const newLayer = nextLayersById[newId];
      const prevLayer = prevLayersById[oldId];
      if (oldVal.kind === "kids") {
        // Barntavlor: kundens djur, mönster och färg följer med till stilar
        // som också har ett barnlager med samma id.
        if (newLayer?.type === "kids") layerValues[newId] = oldVal;
        continue;
      }
      if (oldVal.kind === "molecule") {
        // Molekyltavla: vald molekyl och vald atom följer med till andra stilar.
        if (newLayer?.type === "molecule") layerValues[newId] = oldVal;
        continue;
      }
      if (oldVal.kind === "flowers") {
        // Födelseblommor: personerna följer med (stilen visar så många den rymmer).
        if (newLayer?.type === "flowers") layerValues[newId] = oldVal;
        continue;
      }
      if (oldVal.kind === "catch") {
        // Fångsttavla: fångsterna och namnet följer med (stilen visar så många den rymmer).
        if (newLayer?.type === "catch") layerValues[newId] = oldVal;
        continue;
      }
      if (oldVal.kind === "birds") {
        // Fågelplansch: fåglarna följer med (namn och storlek visas bara på grenen).
        if (newLayer?.type === "birds") layerValues[newId] = oldVal;
        continue;
      }
      if (oldVal.kind === "anatomy") {
        // Anatomi: valen följer med till nästa stil (det stilen inte har ignoreras).
        if (newLayer?.type === "anatomy") layerValues[newId] = oldVal;
        continue;
      }
      if (oldVal.kind === "place") {
        // Platser: landmärket, händelsen och datumet följer med till nästa stil.
        if (newLayer?.type === "place") layerValues[newId] = oldVal;
        continue;
      }
      if (oldVal.kind === "species") {
        // Faktaplansch: vald art följer med (stilar som bara tar växter visar
        // sin egen art tills kunden väljer en växt).
        if (newLayer?.type === "species") layerValues[newId] = oldVal;
        continue;
      }
      if (!fresh || !newLayer || fresh.kind !== oldVal.kind) continue;
      if (oldVal.kind === "map" && fresh.kind === "map" && newLayer.type === "map" && prevLayer?.type === "map") {
        const locks = newLayer.locks;
        // Only carry over the panned map position when the customer has
        // actually moved it away from the previous layout's default center.
        const prevCenter = prevLayer.defaults.center;
        const movedByCustomer =
          Math.abs(prevCenter[0] - oldVal.center[0]) > 1e-6 ||
          Math.abs(prevCenter[1] - oldVal.center[1]) > 1e-6 ||
          Math.abs((prevLayer.defaults.zoom ?? 0) - oldVal.zoom) > 1e-3;
        layerValues[newId] = {
          ...fresh,
          ...(!locks.position && movedByCustomer
            ? {
                center: oldVal.center,
                zoom: oldVal.zoom,
                placeName: oldVal.placeName,
                city: oldVal.city,
                country: oldVal.country,
              }
            : {}),
        };
      } else if (oldVal.kind === "text") {
        // Text content follows a layer ONLY when the SAME id exists in the new
        // layout — never index-paired onto a different layer. Styles with
        // distinct per-style ids (title/labels/one-liner/kickers) must not
        // inherit each other's text (would scramble labels/recipe). Fresh
        // defaults win + the active content-variant is re-applied afterwards.
        const dstLayer = nextLayersById[oldId];
        const dstFresh = layerValues[oldId];
        if (dstLayer?.type === "text" && dstFresh?.kind === "text") {
          const locks = dstLayer.locks;
          layerValues[oldId] = {
            ...dstFresh,
            ...(!locks.content && oldVal.overrideText !== null
              ? { overrideText: oldVal.overrideText, text: oldVal.overrideText }
              : {}),
            ...(oldVal.fontSizePt !== null ? { fontSizePt: oldVal.fontSizePt } : {}),
          };
        }
      } else if (oldVal.kind === "photo" && fresh.kind === "photo" && newLayer.type === "photo") {
        const locks = newLayer.locks;
        // Photo shape is layout-defining; only customer offset/zoom survives.
        layerValues[newId] = {
          ...fresh,
          ...(!locks.move ? { offsetX: oldVal.offsetX, offsetY: oldVal.offsetY, zoom: oldVal.zoom } : {}),
        };
      } else if (oldVal.kind === "aiPhoto" && fresh.kind === "aiPhoto" && newLayer.type === "aiPhoto") {
        const locks = newLayer.locks;
        layerValues[newId] = {
          ...fresh,
          ...(!locks.move ? { offsetX: oldVal.offsetX, offsetY: oldVal.offsetY, zoom: oldVal.zoom } : {}),
        };
      } else if (
        oldVal.kind === "starmap" &&
        fresh.kind === "starmap" &&
        newLayer.type === "starmap" &&
        prevLayer?.type === "starmap"
      ) {
        // Kundens datum/tid/plats/toggles är innehåll, inte layout — bär över
        // det som avviker från förra layoutens defaults (annars vinner nya
        // layoutens egna defaults, t.ex. andra färger).
        const pd = prevLayer.defaults;
        const changed =
          oldVal.dateISO !== pd.dateISO ||
          oldVal.timeHHMM !== (pd.timeHHMM ?? "22:00") ||
          Math.abs(oldVal.center[0] - pd.center[0]) > 1e-6 ||
          Math.abs(oldVal.center[1] - pd.center[1]) > 1e-6;
        layerValues[newId] = {
          ...fresh,
          ...(changed
            ? {
                dateISO: oldVal.dateISO,
                timeHHMM: oldVal.timeHHMM,
                center: oldVal.center,
                placeName: oldVal.placeName,
                city: oldVal.city,
                country: oldVal.country,
              }
            : {}),
          showConstellations:
            oldVal.showConstellations !== pd.showConstellations
              ? oldVal.showConstellations
              : fresh.showConstellations,
          showGrid: oldVal.showGrid !== pd.showGrid ? oldVal.showGrid : fresh.showGrid,
        };
      }
    }

    // Re-generate auto-text for text layers linked to a map, so place names
    // (city/country/coords) follow the carried-over map position when the
    // customer switches layout. Customer override is preserved.
    for (const o of ["portrait", "landscape"] as const) {
      for (const l of nextBlock[o]?.layers ?? []) {
        if (l.type !== "text") continue;
        const linkedMapId = l.defaults.linkedMapLayerId;
        if (!linkedMapId) continue;
        const tv = layerValues[l.id];
        if (!tv || tv.kind !== "text") continue;
        const mv = layerValues[linkedMapId];
        if (!mv || (mv.kind !== "map" && mv.kind !== "starmap")) continue;
        const autoText = buildAutoTextForLayer(
          {
            placeName: mv.placeName,
            city: mv.city,
            country: mv.country,
            center: mv.center,
            dateISO: mv.kind === "starmap" ? mv.dateISO : undefined,
          },
          l.defaults,
        );
        layerValues[l.id] = { ...tv, text: tv.overrideText ?? autoText };
      }
    }

    // Layer transforms only apply when size/move locks are open; carry only
    // those entries forward to avoid resurrecting stale rects on locked layers.
    const layerTransformsRemapped = remap(state.layerTransforms);
    const layerTransforms: typeof state.layerTransforms = {};
    for (const [id, val] of Object.entries(layerTransformsRemapped)) {
      const layer = nextLayersById[id];
      if (!layer) continue;
      if (!layer.locks.size || !layer.locks.move) layerTransforms[id] = val;
    }

    const photoSources = remap(state.photoSources);
    const photoAiResults = remap(state.photoAiResults);
    const aiPhotoSources = remap(state.aiPhotoSources);
    const aiPhotoResults = remap(state.aiPhotoResults);
    const aiPhotoSelectedRefUrl = remap(state.aiPhotoSelectedRefUrl);

    // Fält som saknades i förra stilen får tillbaka kundens text och
    // synlighetsval från förrådet (stilen innan dess). Formulärfält
    // (formGroup) behåller dessutom synlighetsvalet även vid samma id.
    const textStash = stashTextValues(state.textStash, state.layerValues);
    restoreFromStash(textStash, nextLayersById, prevLayersById, state.layerValues, layerValues);

    // Re-apply the active drink's variant text so title/labels/one-liner and
    // untouched recipe fields reflect the selected drink in the new layout —
    // not the layout's own (Aperol) defaults — after a stil-byte.
    applyVariantTextInPlace(template, state.contentVariantId, nextLayersById, layerValues);

    const nextBgColor = nextBlock[state.orientation]?.background?.color;
    set({
      layoutId: nextLayoutId,
      layerValues,
      textStash,
      layerTransforms,
      photoSources,
      photoAiResults,
      aiPhotoSources,
      aiPhotoResults,
      aiPhotoSelectedRefUrl,
      ...(nextBgColor ? { posterBgColor: nextBgColor } : {}),
      ...mirrorLegacy({ template, orientation: state.orientation, layerValues, config, layoutId: nextLayoutId }),
      ...mirrorPhoto({ template, orientation: state.orientation, config, photoSources, photoAiResults, layoutId: nextLayoutId }),
    });

    // Auto-switch to the layout's preferred orientation (e.g. multi-map
    // "Vår resa 2"/"Två himlar" are designed landscape). Runs after the
    // layout state has landed so setOrientation re-hydrates + carries values
    // against the new layout. The customer can still toggle back via Format.
    const preferred = getAllLayouts(template).find((l) => l.id === nextLayoutId)?.preferredOrientation;
    if (preferred && preferred !== state.orientation && template.orientations.includes(preferred)) {
      get().setOrientation(preferred);
    }
  },
  setContentVariant: (variantId) => {
    const state = get();
    const { template, config } = state;
    if (!template) return;
    const variant = (template.contentVariants ?? []).find((v) => v.id === variantId);
    if (!variant || variantId === state.contentVariantId) return;
    // Varianttexterna sätts som kund-override (overrideText) så de överlever
    // layoutbyten och förblir fritt redigerbara i Text-fliken. Bild- och
    // färg-overrides löses vid rendering via applyContentVariant.
    const nextValues: Record<string, LayerValue> = { ...state.layerValues };
    const textStash = { ...state.textStash };
    for (const [layerId, ov] of Object.entries(variant.overrides ?? {})) {
      if (ov.text === undefined) continue;
      const existing = nextValues[layerId];
      if (existing && existing.kind === "text") {
        nextValues[layerId] = { ...existing, text: ov.text, overrideText: ov.text };
      }
      // Fält som inte syns i den här stilen: varianten gäller även där.
      if (textStash[layerId]) textStash[layerId] = { ...textStash[layerId], overrideText: ov.text };
    }
    set({
      contentVariantId: variantId,
      layerValues: nextValues,
      textStash,
      ...mirrorLegacy({ template, orientation: state.orientation, layerValues: nextValues, config, layoutId: state.layoutId }),
    });
  },
  // ---------- per-photo-layer setters ----------
  setPhotoSourceFor: (layerId, file, previewUrl) => {
    const state = get();
    const prevSrc = state.photoSources[layerId];
    if (prevSrc?.previewUrl?.startsWith("blob:") && prevSrc.previewUrl !== previewUrl) {
      try { URL.revokeObjectURL(prevSrc.previewUrl); } catch { /* noop */ }
    }
    const nextSources = { ...state.photoSources };
    const nextResults = { ...state.photoAiResults };
    if (!file || !previewUrl) {
      delete nextSources[layerId];
      delete nextResults[layerId];
    } else {
      nextSources[layerId] = { file, previewUrl, hash: null, originalUrl: null };
      // New photo → drop any AI result for this layer.
      delete nextResults[layerId];
      track("photo_uploaded", {
        layerId,
        kind: "photo",
        handle: state.config?.shopify_handle,
        productType: state.config?.product_type,
      });
    }
    // Reset offset for this specific photo layer.
    const layerValues = { ...state.layerValues };
    const v = layerValues[layerId];
    if (v && v.kind === "photo") {
      layerValues[layerId] = { ...v, offsetX: 0, offsetY: 0, zoom: 1 };
    }
    set({
      photoSources: nextSources,
      photoAiResults: nextResults,
      layerValues,
      ...mirrorPhoto({ ...state, photoSources: nextSources, photoAiResults: nextResults }),
    });
  },
  setPhotoHashFor: (layerId, hash) => {
    const state = get();
    const cur = state.photoSources[layerId];
    if (!cur || cur.hash === hash) return;
    const nextSources = { ...state.photoSources, [layerId]: { ...cur, hash } };
    set({ photoSources: nextSources, ...mirrorPhoto({ ...state, photoSources: nextSources }) });
  },
  setOriginalPhotoUrlFor: (layerId, url) => {
    const state = get();
    const cur = state.photoSources[layerId];
    if (!cur) return;
    const nextSources = { ...state.photoSources, [layerId]: { ...cur, originalUrl: url } };
    set({ photoSources: nextSources, ...mirrorPhoto({ ...state, photoSources: nextSources }) });
  },
  setAiPrintFileUrlFor: (layerId, url) => {
    const state = get();
    const nextResults = { ...state.photoAiResults };
    if (url) nextResults[layerId] = url;
    else delete nextResults[layerId];
    set({ photoAiResults: nextResults, ...mirrorPhoto({ ...state, photoAiResults: nextResults }) });
  },
  clearAiResultOnlyFor: (layerId) => {
    const state = get();
    if (!(layerId in state.photoAiResults)) return;
    const nextResults = { ...state.photoAiResults };
    delete nextResults[layerId];
    set({ photoAiResults: nextResults, ...mirrorPhoto({ ...state, photoAiResults: nextResults }) });
  },
  getPhotoOverlays: () => {
    const { photoSources, photoAiResults } = get();
    const out: Record<string, string> = {};
    for (const [id, src] of Object.entries(photoSources)) {
      if (src.previewUrl) out[id] = src.previewUrl;
    }
    for (const [id, url] of Object.entries(photoAiResults)) {
      if (url) out[id] = url;
    }
    return out;
  },
  firstPhotoLayerId: () => {
    const layers = get().templateLayers();
    return layers.find((l) => l.type === "photo")?.id ?? null;
  },

  // ---------- legacy globals → operate on first photo layer ----------
  setPhotoSource: (file, previewUrl) => {
    const id = get().firstPhotoLayerId();
    if (id) get().setPhotoSourceFor(id, file, previewUrl);
  },
  setOriginalPhotoUrl: (url) => {
    const id = get().firstPhotoLayerId();
    if (id && url) get().setOriginalPhotoUrlFor(id, url);
  },
  setPhotoHash: (hash) => {
    const id = get().firstPhotoLayerId();
    if (id && hash) get().setPhotoHashFor(id, hash);
  },
  setAiPrintFileUrl: (url) => {
    const id = get().firstPhotoLayerId();
    if (id) get().setAiPrintFileUrlFor(id, url);
  },
  clearAiResultOnly: () => {
    const id = get().firstPhotoLayerId();
    if (id) get().clearAiResultOnlyFor(id);
  },
  resetDesignSource: () => {
    const state = get();
    // Revoke all blob URLs.
    for (const src of Object.values(state.photoSources)) {
      if (src.previewUrl?.startsWith("blob:")) {
        try { URL.revokeObjectURL(src.previewUrl); } catch { /* noop */ }
      }
    }
    set({
      photoSources: {},
      photoAiResults: {},
      layerValues: resetPhotoOffsets(state.layerValues),
      ...mirrorPhoto({ ...state, photoSources: {}, photoAiResults: {} }),
    });
  },
  setShopifyVariantId: (shopifyVariantId) => set({ shopifyVariantId }),
  setShopifyVariantResolving: (shopifyVariantResolving) => set({ shopifyVariantResolving }),

  // ---------- AI cache ----------
  addAiResultToCache: (photoHash, presetId, presetLabel, url) => {
    if (!photoHash) return;
    const key = makeCacheKey(photoHash, presetId);
    const next: Record<string, AiCacheEntry> = {
      ...get().aiResultCache,
      [key]: { url, presetId, presetLabel, photoHash, timestamp: Date.now() },
    };
    set({ aiResultCache: next });
    saveAiCache(next);
  },
  getCachedAiResult: (photoHash, presetId) => {
    if (!photoHash) return null;
    const entry = get().aiResultCache[makeCacheKey(photoHash, presetId)];
    return entry?.url ?? null;
  },
  listAiResultsForPhoto: (photoHash) => {
    if (!photoHash) return [];
    return Object.values(get().aiResultCache)
      .filter((e) => e.photoHash === photoHash)
      .sort((a, b) => b.timestamp - a.timestamp);
  },
  clearAiResult: (photoHash, presetId) => {
    if (!photoHash) return;
    const key = makeCacheKey(photoHash, presetId);
    const cur = get().aiResultCache;
    if (!cur[key]) return;
    const next = { ...cur };
    delete next[key];
    set({ aiResultCache: next });
    saveAiCache(next);
  },

  // ---------- aiPhoto (face-swap) ----------
  setAiPhotoSource: (layerId, file, previewUrl) => {
    const cur = get().aiPhotoSources;
    const prev = cur[layerId];
    if (!file || !previewUrl) {
      // Clear
      if (prev?.previewUrl?.startsWith("blob:")) {
        try { URL.revokeObjectURL(prev.previewUrl); } catch { /* noop */ }
      }
      const next = { ...cur };
      delete next[layerId];
      const results = { ...get().aiPhotoResults };
      delete results[layerId];
      const originals = { ...get().aiPhotoOriginalUrls };
      delete originals[layerId];
      set({ aiPhotoSources: next, aiPhotoResults: results, aiPhotoOriginalUrls: originals });
      return;
    }
    if (prev?.previewUrl?.startsWith("blob:") && prev.previewUrl !== previewUrl) {
      try { URL.revokeObjectURL(prev.previewUrl); } catch { /* noop */ }
    }
    track("photo_uploaded", {
      layerId,
      kind: "aiPhoto",
      handle: get().config?.shopify_handle,
      productType: get().config?.product_type,
    });
    set({
      aiPhotoSources: {
        ...cur,
        [layerId]: { file, previewUrl, hash: null, uploadedUrl: null },
      },
      // New face → drop the old swap result for this layer.
      aiPhotoResults: (() => {
        const r = { ...get().aiPhotoResults };
        delete r[layerId];
        return r;
      })(),
      // Nytt foto → den gamla fullupplösta originaluppladdningen gäller inte längre.
      aiPhotoOriginalUrls: (() => {
        const o = { ...get().aiPhotoOriginalUrls };
        delete o[layerId];
        return o;
      })(),
    });
  },
  setAiPhotoHash: (layerId, hash) => {
    const cur = get().aiPhotoSources[layerId];
    if (!cur || cur.hash === hash) return;
    set({
      aiPhotoSources: {
        ...get().aiPhotoSources,
        [layerId]: { ...cur, hash },
      },
    });
  },
  setAiPhotoUploadedUrl: (layerId, url) => {
    const cur = get().aiPhotoSources[layerId];
    if (!cur) return;
    set({
      aiPhotoSources: {
        ...get().aiPhotoSources,
        [layerId]: { ...cur, uploadedUrl: url },
      },
    });
  },
  setAiPhotoResult: (layerId, url) => {
    const cur = { ...get().aiPhotoResults };
    if (url) cur[layerId] = url;
    else delete cur[layerId];
    set({ aiPhotoResults: cur });
  },
  setAiPhotoSelectedRef: (layerId, url) => {
    const cur = { ...get().aiPhotoSelectedRefUrl };
    if (url) cur[layerId] = url;
    else delete cur[layerId];
    set({ aiPhotoSelectedRefUrl: cur });
  },
  setAiPhotoOriginalUrl: (layerId, url) => {
    const cur = { ...get().aiPhotoOriginalUrls };
    if (url) cur[layerId] = url;
    else delete cur[layerId];
    set({ aiPhotoOriginalUrls: cur });
  },
  clearAiPhoto: (layerId) => {
    const sources = { ...get().aiPhotoSources };
    const prev = sources[layerId];
    if (prev?.previewUrl?.startsWith("blob:")) {
      try { URL.revokeObjectURL(prev.previewUrl); } catch { /* noop */ }
    }
    delete sources[layerId];
    const results = { ...get().aiPhotoResults };
    delete results[layerId];
    const originals = { ...get().aiPhotoOriginalUrls };
    delete originals[layerId];
    set({ aiPhotoSources: sources, aiPhotoResults: results, aiPhotoOriginalUrls: originals });
  },
  addFaceSwapToCache: (layerId, faceHash, referenceImageUrl, url) => {
    if (!faceHash || !referenceImageUrl) return;
    const key = makeFaceSwapKey(faceHash, referenceImageUrl, layerId);
    const next: Record<string, FaceSwapCacheEntry> = {
      ...get().faceSwapCache,
      [key]: { url, layerId, faceHash, referenceImageUrl, timestamp: Date.now() },
    };
    set({ faceSwapCache: next });
    saveFaceSwapCache(next);
  },
  getCachedFaceSwap: (layerId, faceHash, referenceImageUrl) => {
    if (!faceHash || !referenceImageUrl) return null;
    const entry = get().faceSwapCache[makeFaceSwapKey(faceHash, referenceImageUrl, layerId)];
    return entry?.url ?? null;
  },

  // ---------- multi-face (OPTIONAL) ----------
  setMultiFacePortrait: (layerId, slotId, file, previewUrl) => {
    const cur = get().multiFacePortraits;
    const layerMap = { ...(cur[layerId] ?? {}) };
    const prev = layerMap[slotId];
    if (prev?.previewUrl?.startsWith("blob:") && prev.previewUrl !== previewUrl) {
      try { URL.revokeObjectURL(prev.previewUrl); } catch { /* noop */ }
    }
    if (!file || !previewUrl) {
      delete layerMap[slotId];
    } else {
      layerMap[slotId] = { file, previewUrl, hash: null, uploadedUrl: null };
      track("photo_uploaded", {
        layerId,
        kind: "multiFace",
        slotId,
        handle: get().config?.shopify_handle,
        productType: get().config?.product_type,
      });
    }
    const nextLayers = { ...cur };
    if (Object.keys(layerMap).length === 0) {
      delete nextLayers[layerId];
    } else {
      nextLayers[layerId] = layerMap;
    }
    // New portrait on any slot → drop the cached aggregated result for the
    // layer so the customer's next "Skapa" re-runs with the fresh inputs.
    const results = { ...get().aiPhotoResults };
    delete results[layerId];
    set({ multiFacePortraits: nextLayers, aiPhotoResults: results });
  },
  setMultiFacePortraitHash: (layerId, slotId, hash) => {
    const cur = get().multiFacePortraits;
    const layerMap = cur[layerId];
    const entry = layerMap?.[slotId];
    if (!entry || entry.hash === hash) return;
    set({
      multiFacePortraits: {
        ...cur,
        [layerId]: { ...layerMap, [slotId]: { ...entry, hash } },
      },
    });
  },
  setMultiFacePortraitUploadedUrl: (layerId, slotId, url) => {
    const cur = get().multiFacePortraits;
    const layerMap = cur[layerId];
    const entry = layerMap?.[slotId];
    if (!entry) return;
    set({
      multiFacePortraits: {
        ...cur,
        [layerId]: { ...layerMap, [slotId]: { ...entry, uploadedUrl: url } },
      },
    });
  },
  clearMultiFacePortraits: (layerId) => {
    const cur = get().multiFacePortraits;
    if (!cur[layerId]) return;
    for (const entry of Object.values(cur[layerId])) {
      if (entry.previewUrl?.startsWith("blob:")) {
        try { URL.revokeObjectURL(entry.previewUrl); } catch { /* noop */ }
      }
    }
    const next = { ...cur };
    delete next[layerId];
    const results = { ...get().aiPhotoResults };
    delete results[layerId];
    set({ multiFacePortraits: next, aiPhotoResults: results });
  },

  setLayerMapCenter: (id, c) => updateMap(set, get, id, { center: c }),
  setLayerMapZoom: (id, z) => updateMap(set, get, id, { zoom: z }),
  setLayerMapViewBounds: (id, bounds) => updateMap(set, get, id, { viewBounds: bounds }),
  setLayerMapViewWidth: (id, widthPx) => {
    const cur = get().layerValues[id];
    if (!(widthPx > 0) || !cur || cur.kind !== "map" || cur.viewWidthPx === widthPx) return;
    updateMap(set, get, id, { viewWidthPx: widthPx });
  },
  setLayerMapStyle: (id, s) => updateMap(set, get, id, { styleId: s }),
  setLayerMapShape: (id, s) => updateMap(set, get, id, { shape: s }),
  setLayerShowLabels: (id, v) => updateMap(set, get, id, { showLabels: v }),

  applyPlaceToLayer: (id, args) => {
    trackEditOnce("map_edited", id);
    applyPlaceInternal(set, get, id, args, /* moveCenter */ true);
  },
  updateMapLayerFromPan: (id, args) => {
    applyPlaceInternal(set, get, id, args, /* moveCenter */ false);
  },
  patchStarmapLayer: (id, patch) => {
    if (patch.dateISO || patch.timeHHMM) trackEditOnce("star_date_edited", id);
    patchStarmap(set, get, id, patch);
  },

  setLayerText: (id, t, opts) => {
    if (!opts?.fromLink) trackEditOnce("text_edited", id);
    const state = get();
    const layer = activeTextLayer(state, id);
    if (layer?.defaults.sumTimesOf?.length) {
      // Kunden skriver en egen summa ⇒ sluta räkna. Tomt fält ⇒ räkna igen.
      const manualSumIds = { ...state.manualSumIds };
      if (t.trim() === "") delete manualSumIds[id];
      else manualSumIds[id] = true;
      set({ manualSumIds });
      if (t.trim() === "") {
        recomputeTimeSums(set, get);
        return;
      }
    }
    setLayerOverrideText(set, get, id, t);
    recomputeTimeSums(set, get);
  },
  setLayerTextFont: (id, f) => updateText(set, get, id, { font: f }),
  setLayerTextFontSizePt: (id, pt) => updateText(set, get, id, { fontSizePt: pt }),
  setLayerTextVisible: (id, v) => {
    updateText(set, get, id, { visible: v });
    // Lager som startar dolda (hiddenByDefault, t.ex. "Egen rad") ligger i
    // hiddenLayerIds — kundens Visa-knapp måste plocka bort dem därifrån.
    if (v && get().hiddenLayerIds[id]) {
      const next = { ...get().hiddenLayerIds };
      delete next[id];
      set({ hiddenLayerIds: next });
    }
  },
  setLayerPhotoShape: (id, s) => updatePhoto(set, get, id, { shape: s }),
  setLayerPhotoOffset: (id, x, y) =>
    // Clamp is performed at the call site (PhotoLayerView) where natural
    // image dimensions and container size are known. Store the raw value.
    updatePhoto(set, get, id, { offsetX: x, offsetY: y }),
  setLayerPhotoZoom: (id, zoom) => {
    const z = Math.max(1, Math.min(5, zoom));
    updatePhoto(set, get, id, { zoom: z });
  },
  setKidsChoice: (id, patch) => {
    const state = get();
    const prev = state.layerValues[id];
    const base: KidsLayerValue = prev && prev.kind === "kids" ? prev : { kind: "kids" };
    set({ layerValues: { ...state.layerValues, [id]: { ...base, ...patch } } });
  },
  setSpeciesChoice: (ids, species) => {
    const state = get();
    const next = { ...state.layerValues };
    for (const id of ids) next[id] = { kind: "species", species };
    set({ layerValues: next });
  },
  setCatch: (ids, catches, angler) => {
    const state = get();
    const next = { ...state.layerValues };
    for (const id of ids) next[id] = { kind: "catch", catches: catches.map((c) => ({ ...c })), angler };
    set({ layerValues: next });
  },
  setAnatomy: (ids, choice) => {
    const state = get();
    const next = { ...state.layerValues };
    for (const id of ids) {
      const prev = next[id];
      const base = prev && prev.kind === "anatomy" ? prev.choice : {};
      next[id] = { kind: "anatomy", choice: { ...base, ...choice } };
    }
    set({ layerValues: next });
  },
  setPlace: (ids, choice) => {
    const state = get();
    const next = { ...state.layerValues };
    for (const id of ids) {
      const prev = next[id];
      const base = prev && prev.kind === "place" ? prev.choice : {};
      next[id] = { kind: "place", choice: { ...base, ...choice } };
    }
    set({ layerValues: next });
  },
  setBirds: (ids, birds) => {
    const state = get();
    const next = { ...state.layerValues };
    for (const id of ids) next[id] = { kind: "birds", birds: birds.map((b) => ({ ...b })) };
    set({ layerValues: next });
  },
  setFlowersPeople: (ids, people) => {
    const state = get();
    const next = { ...state.layerValues };
    for (const id of ids) next[id] = { kind: "flowers", people: people.map((p) => ({ ...p })) };
    set({ layerValues: next });
  },

  setMoleculeChoice: (id, patch) => {
    const state = get();
    const prev = state.layerValues[id];
    const base: MoleculeLayerValue = prev && prev.kind === "molecule" ? prev : { kind: "molecule" };
    set({ layerValues: { ...state.layerValues, [id]: { ...base, ...patch } } });
  },

  // ---------- legacy globals → operate on first layer ----------
  setMapCenter: (c) => {
    const id = get().firstMapLayerId();
    if (id) updateMap(set, get, id, { center: c });
  },
  setMapZoom: (z) => {
    const id = get().firstMapLayerId();
    if (id) updateMap(set, get, id, { zoom: z });
  },
  setMapStyleId: (s) => {
    const id = get().firstMapLayerId();
    if (id) updateMap(set, get, id, { styleId: s });
  },
  setShowLabels: (v) => {
    const id = get().firstMapLayerId();
    if (id) updateMap(set, get, id, { showLabels: v });
  },
  setMapShape: (s) => {
    const id = get().firstMapLayerId();
    if (id) updateMap(set, get, id, { shape: s });
  },
  setText: (t) => {
    const id = get().firstTextLayerId();
    if (id) setLayerOverrideText(set, get, id, t);
  },
  setTextFont: (f) => {
    const id = get().firstTextLayerId();
    if (id) updateText(set, get, id, { font: f });
  },
  setTextVisible: (v) => {
    const id = get().firstTextLayerId();
    if (id) updateText(set, get, id, { visible: v });
  },
  applyPlace: (args) => {
    const id = get().firstMapLayerId();
    if (id) applyPlaceInternal(set, get, id, args, true);
  },
  updateFromMap: (args) => {
    const id = get().firstMapLayerId();
    if (id) applyPlaceInternal(set, get, id, args, false);
  },

  // ---------- computed ----------
  currentPrice: () => {
    const { config, productOptions, size, variant } = get();
    if (!config || !size || !variant) return 0;
    const effective = getEffectiveSizes(config, productOptions);
    const sizeDef = effective.find((s) => s.size === size);
    return sizeDef?.variants.find((v) => v.name === variant)?.price ?? 0;
  },
  currentLayout: () => {
    const { config, orientation } = get();
    return config?.layouts[orientation] ?? null;
  },
  templateLayers: () => {
    const flowed = get().birthFitLayers();
    const { template, size, orientation, posterBgColor, hiddenLayerIds } = get();
    if (!template?.productOptions.birthOptions?.enabled) return flowed;
    // Födelsetavla: har formatet mer plats än barnen behöver centreras barnen
    // och texten som en grupp (samma uträkning som tryckfilen).
    const { wCm, hCm } = frontSizeCm(size, orientation);
    return composeBirthLayers(
      flowed,
      birthRenderInput(useBirthStore.getState()),
      wCm,
      hCm,
      posterBgColor,
      (id) => !!hiddenLayerIds[id],
    );
  },
  birthFitLayers: () => {
    const { template, orientation, config, hiddenLayerIds } = get();
    if (!template) return [];
    const block = getActiveLayoutBlock(template, config?.product_type, get().layoutId)[orientation];
    // Lopplager utan data (t.ex. kilometertider utan GPX-tider) räknas som dolda.
    const inactive = template.productOptions.raceOptions?.enabled
      ? raceInactiveLayerIds(block.layers, useRaceStore.getState())
      : new Set<string>();
    // Födelsetavla: kundens textplacering (under/över, justering) före flödet.
    const placed = template.productOptions.birthOptions?.enabled
      ? placeBirthLayout(block.layers, block.flow, useBirthStore.getState().placement, useBirthStore.getState().children.length)
      : { layers: block.layers, flow: block.flow };
    // Flödesgrupper: dolda lager lämnar inget hål (no-op utan block.flow).
    const flowed = applyFlowLayout(placed.layers, placed.flow, (id) => !!hiddenLayerIds[id] || inactive.has(id));
    return [...flowed].sort((a, b) => a.zIndex - b.zIndex);
  },
  firstMapLayerId: () => {
    const layers = get().templateLayers();
    return layers.find((l) => l.type === "map")?.id ?? null;
  },
  firstTextLayerId: () => {
    const layers = get().templateLayers();
    return layers.find((l) => l.type === "text")?.id ?? null;
  },
  getMapValue: (id) => {
    const v = get().layerValues[id];
    return v && v.kind === "map" ? v : null;
  },
  getTextValue: (id) => {
    const v = get().layerValues[id];
    return v && v.kind === "text" ? v : null;
  },

  // ---------- freeform actions ----------
  addCustomLayer: (type, opts) => {
    const state = get();
    const tpl = state.template;
    const config = state.config;
    if (!tpl || !config) return null;
    const block = getActiveLayoutBlock(tpl, config.product_type, state.layoutId)[state.orientation];
    const newLayer = createFreeformLayer(type, {
      name: i18n.t(FREEFORM_LAYER_NAME_KEY[type] ?? "layers.addText"),
      zIndex: nextTopZIndex(block.layers),
      defaultFont: tpl.productOptions?.allowedFonts?.[0] ?? undefined,
      defaultMapStyleId: tpl.productOptions?.mapStyles?.[0]?.id ?? undefined,
      shapeKind: opts?.shapeKind,
      lineOrientation: opts?.lineOrientation,
    });
    const nextTemplate = mutateActiveLayoutBlock(
      tpl,
      config.product_type,
      state.layoutId,
      state.orientation,
      (layers) => [...layers, newLayer],
    );
    // Seed layer values entry
    const layerValues = { ...state.layerValues };
    if (newLayer.type === "map") {
      layerValues[newLayer.id] = {
        kind: "map",
        center: [newLayer.defaults.center[0], newLayer.defaults.center[1]],
        zoom: newLayer.defaults.zoom,
        styleId: newLayer.defaults.styleId,
        shape: newLayer.defaults.shape as MapShape,
        showLabels: newLayer.defaults.showLabels,
        placeName: newLayer.defaults.placeName ?? "",
        city: newLayer.defaults.city,
        country: newLayer.defaults.country,
        icons: [],
      };
    } else if (newLayer.type === "text") {
      layerValues[newLayer.id] = {
        kind: "text",
        text: newLayer.defaults.text,
        overrideText: null,
        font: newLayer.defaults.font,
        fontSizePt: null,
        visible: true,
      };
    } else if (newLayer.type === "photo") {
      layerValues[newLayer.id] = {
        kind: "photo",
        shape: newLayer.defaults.shape as PhotoShape,
        offsetX: 0,
        offsetY: 0,
        zoom: 1,
      };
    } else if (newLayer.type === "aiPhoto") {
      layerValues[newLayer.id] = {
        kind: "aiPhoto",
        shape: newLayer.defaults.shape as PhotoShape,
        offsetX: 0,
        offsetY: 0,
        zoom: 1,
      };
    }
    set({ template: nextTemplate, layerValues });
    return newLayer.id;
  },
  removeCustomLayer: (id) => {
    const state = get();
    const tpl = state.template;
    const config = state.config;
    if (!tpl || !config) return;
    const nextTemplate = mutateActiveLayoutBlock(
      tpl,
      config.product_type,
      state.layoutId,
      state.orientation,
      (layers) => layers.filter((l) => l.id !== id),
    );
    const layerValues = { ...state.layerValues };
    delete layerValues[id];
    const layerTransforms = { ...state.layerTransforms };
    delete layerTransforms[id];
    const hiddenLayerIds = { ...state.hiddenLayerIds };
    delete hiddenLayerIds[id];
    set({ template: nextTemplate, layerValues, layerTransforms, hiddenLayerIds });
  },
  setLayerVisible: (id, visible) => {
    const next = { ...get().hiddenLayerIds };
    if (visible) delete next[id];
    else next[id] = true;
    set({ hiddenLayerIds: next });
  },
  isLayerHidden: (id) => Boolean(get().hiddenLayerIds[id]),
  setHandlesVisible: (v) => set({ handlesVisible: v }),
  updateLayerDefaults: (id, patch) => {
    const state = get();
    const tpl = state.template;
    const config = state.config;
    if (!tpl || !config) return;
    const nextTemplate = mutateActiveLayoutBlock(
      tpl,
      config.product_type,
      state.layoutId,
      state.orientation,
      (layers) =>
        layers.map((l) =>
          l.id === id
            ? ({ ...l, defaults: { ...(l as { defaults: object }).defaults, ...patch } } as typeof l)
            : l,
        ),
    );
    set({ template: nextTemplate });
  },
  reorderLayers: (orderedIds) => {
    const state = get();
    const tpl = state.template;
    const config = state.config;
    if (!tpl || !config) return;
    const nextTemplate = mutateActiveLayoutBlock(
      tpl,
      config.product_type,
      state.layoutId,
      state.orientation,
      (layers) => {
        // orderedIds är TOPP-först (= högst zIndex först). Tilldela jämna
        // steg så det finns gap för framtida insert.
        const total = orderedIds.length;
        const byId = new Map(layers.map((l) => [l.id, l] as const));
        return layers.map((l) => {
          const idx = orderedIds.indexOf(l.id);
          if (idx === -1) return l;
          const newZ = (total - idx) * 10;
          return { ...l, zIndex: newZ };
        });
      },
    );
    set({ template: nextTemplate });
  },
  orderBlockReason: () => {
    const state = get();
    if (!state.template) return null;
    // Freeform har egen spärr (hasDesignContent) — dubbelblockera inte.
    if (state.config?.is_freeform) return null;
    const layers = state.templateLayers().filter((l) => !state.hiddenLayerIds[l.id]);
    if (layers.length === 0) return null;

    // Lopptavla: ett lopp (eller en GPX-fil) måste vara valt innan något annat.
    const raceEnabled = !!state.template.productOptions.raceOptions?.enabled;
    if (raceEnabled) {
      const race = useRaceStore.getState();
      if (!race.route) return "race";
      // Förvalt exempellopp: kunden måste välja lopp eller fylla i något först.
      if (race.autoSelected) return "raceExample";
    }

    // Låttavla: en låt (sökt eller egen) måste vara vald; låttextstilar
    // kräver dessutom text — exempeltexten får aldrig tryckas.
    const songEnabled = !!state.template.productOptions.songOptions?.enabled;
    if (songEnabled) {
      const song = useSongStore.getState();
      if (!song.song || !song.song.title.trim()) return "song";
      if (layers.some((l) => l.type === "lyrics")) {
        if (!song.lyrics.trim()) return "songLyrics";
        // Texten trycks exakt som den står: kunden bekräftar att den är granskad.
        if (!song.lyricsConfirmed) return "songLyricsReview";
      }
      // Mallens exempelrader ("Anna & Erik", datum) får aldrig tryckas:
      // kunden skriver egna eller döljer raden.
      if (untouchedSongTexts(state, layers).length) return "songTexts";
    }

    // Födelsetavla: varje barn behöver namn och en rimlig längd (figuren
    // ritas i 1:1 efter längden), och barnen måste rymmas på formatet.
    const birthEnabled = !!state.template.productOptions.birthOptions?.enabled;
    if (birthEnabled) {
      const birth = useBirthStore.getState();
      if (birth.children.some((c) => !c.name.trim() || !isValidBirthLength(c.lengthCm))) return "birth";
      // Passformen räknas på mallens ocentrerade rutor.
      const fitLayers = state.birthFitLayers().filter((l) => !state.hiddenLayerIds[l.id]);
      const fit = birthLayoutForLayers(fitLayers, birthRenderInput(birth), state.size, state.orientation, state.posterBgColor);
      if (fit && (fit.tooLong.length > 0 || fit.tooWide)) return "birthFit";
    }

    // 0) Demo-resultat ("Prova med exempelbild") får aldrig beställas.
    const demoActive = layers.some((l) => {
      const demoUrl = (l.defaults as { demoResultUrl?: string }).demoResultUrl;
      if (!demoUrl) return false;
      if (l.type === "aiPhoto") return state.aiPhotoResults[l.id] === demoUrl;
      if (l.type === "photo") return state.photoAiResults[l.id] === demoUrl;
      return false;
    });
    if (demoActive) return "demo";

    // 1) aiPhoto utan resultat skulle trycka admin-referensen som den är.
    if (layers.some((l) => l.type === "aiPhoto" && !state.aiPhotoResults[l.id])) {
      return "generation";
    }

    // 2) Foto-lager: minst ett måste vara ifyllt, och alla med placeholder
    //    måste ersättas (annars trycks exempelbilden i tomma platser).
    const photoLayers = layers.filter((l) => l.type === "photo");
    if (photoLayers.length > 0) {
      const filledCount = photoLayers.filter((l) => !!state.photoSources[l.id]).length;
      const missingPlaceholder = photoLayers.filter(
        (l) =>
          l.type === "photo" && !!l.defaults.placeholderUrl && !state.photoSources[l.id],
      ).length;
      if (filledCount === 0 || missingPlaceholder > 0) {
        const missing = filledCount === 0 ? photoLayers.length : missingPlaceholder;
        return missing > 1 ? "photoMulti" : "photo";
      }
    }

    // Mallens exempel ("Familjen Lindgren", 12 juni 2024, BUDDY) trycks aldrig
    // av misstag, och en stjärnhimmel visar alltid kundens eget datum.
    const examples = exampleContext(state, layers);
    if (untouchedStarDates(examples).length) return "starDate";
    if (!songEnabled && untouchedExamples(examples).length) return "exampleTexts";

    // 3) Mallar utan bildlager (karttavlor m.fl.): kräv att kunden ändrat
    //    NÅGON parameter från default innan beställning.
    const hasImageLayers = layers.some((l) => l.type === "photo" || l.type === "aiPhoto");
    // Låttavla, födelsetavla och löpartavla: vald låt, ifyllda barn eller valt
    // lopp räknas redan som personalisering.
    if (!songEnabled && !birthEnabled && !raceEnabled && !hasImageLayers && layers.some((l) => l.type === "map" || l.type === "text")) {
      const block = getActiveLayoutBlock(state.template, state.config?.product_type, state.layoutId)[state.orientation];
      const defaultBg = block?.background?.color;
      const customized =
        Object.keys(state.confirmedExamples).length > 0 ||
        Object.keys(state.layerTransforms).length > 0 ||
        !state.whiteMarginEnabled ||
        (!!defaultBg && state.posterBgColor !== defaultBg) ||
        layers.some((l) => {
          const v = state.layerValues[l.id];
          if (l.type === "map" && v?.kind === "map") {
            const d = l.defaults;
            const moved =
              Math.abs(d.center[0]! - v.center[0]) > 1e-6 ||
              Math.abs(d.center[1]! - v.center[1]) > 1e-6 ||
              Math.abs(d.zoom - v.zoom) > 1e-3;
            return (
              moved ||
              v.styleId !== d.styleId ||
              v.shape !== (d.shape as MapShape) ||
              v.showLabels !== d.showLabels ||
              (v.icons?.length ?? 0) > 0 ||
              (v.placeName ?? "") !== (d.placeName ?? "")
            );
          }
          if (l.type === "text" && v?.kind === "text") {
            return (
              v.overrideText !== null ||
              v.fontSizePt !== null ||
              v.font !== l.defaults.font ||
              !v.visible
            );
          }
          if (l.type === "starmap" && v?.kind === "starmap") {
            const d = l.defaults;
            return (
              v.dateISO !== d.dateISO ||
              v.timeHHMM !== (d.timeHHMM ?? "22:00") ||
              Math.abs(d.center[0]! - v.center[0]) > 1e-6 ||
              Math.abs(d.center[1]! - v.center[1]) > 1e-6
            );
          }
          // Blommor, fångst, fåglar, art, molekyl, barnmotiv, anatomi och platser
          // har ett värde först när kunden har valt något i panelen.
          return !!v && CHOICE_KINDS.has(v.kind);
        });
      if (!customized) return "customize";
    }

    return null;
  },
  orderBlockDetails: () => {
    const state = get();
    if (state.config?.is_freeform) {
      if (state.hasDesignContent()) return null;
      // Mallens bildruta är tom: visa var fotot läggs i, inte lagerlistan.
      const empty = state
        .templateLayers()
        .find((l) => l.type === "photo" && !isCustomLayerId(l.id) && !state.hiddenLayerIds[l.id] && !state.photoSources[l.id]);
      if (!empty) return { reason: "freeformEmpty", section: "lager", targets: [] };
      return { reason: "freeformEmpty", section: "bild", targets: [{ layerId: empty.id, label: (empty.name ?? "").trim() || empty.id, section: "bild" }] };
    }
    const reason = state.orderBlockReason();
    if (!reason) return null;
    const layers = state.templateLayers().filter((l) => !state.hiddenLayerIds[l.id]);
    const target = (l: TemplateLayer, section: OrderBlockTarget["section"]): OrderBlockTarget => ({
      layerId: l.id,
      label: (l.name ?? "").trim() || l.id,
      section,
    });
    const editableText = (l: TemplateLayer) =>
      l.type === "text" && !l.locks.content && !l.defaults.raceField && !l.defaults.songField && !l.defaults.birthField;

    switch (reason) {
      case "race":
      case "raceExample":
        return { reason, section: "lopp", targets: [] };
      case "song":
      case "songLyrics":
      case "songLyricsReview":
        return { reason, section: "lat", targets: [] };
      case "birth":
      case "birthFit":
        return { reason, section: "barn", targets: [] };
      case "songTexts":
        return { reason, section: "text", targets: untouchedSongTexts(state, layers) };
      case "exampleTexts": {
        const targets = untouchedExamples(exampleContext(state, layers));
        return { reason, section: targets[0]?.section ?? "text", targets };
      }
      case "starDate":
        return { reason, section: "stjarnhimmel", targets: untouchedStarDates(exampleContext(state, layers)) };
      case "demo": {
        const targets = layers
          .filter((l) => {
            const demoUrl = (l.defaults as { demoResultUrl?: string }).demoResultUrl;
            if (!demoUrl) return false;
            if (l.type === "aiPhoto") return state.aiPhotoResults[l.id] === demoUrl;
            if (l.type === "photo") return state.photoAiResults[l.id] === demoUrl;
            return false;
          })
          .map((l) => target(l, l.type === "aiPhoto" ? "forvandling" : "bild"));
        return { reason, section: targets[0]?.section ?? "bild", targets };
      }
      case "generation": {
        const targets = layers
          .filter((l) => l.type === "aiPhoto" && !state.aiPhotoResults[l.id])
          .map((l) => target(l, "forvandling"));
        return { reason, section: "forvandling", targets };
      }
      case "photo":
      case "photoMulti": {
        const photoLayers = layers.filter((l) => l.type === "photo");
        const filled = photoLayers.filter((l) => !!state.photoSources[l.id]).length;
        const missing = photoLayers.filter(
          (l) =>
            !state.photoSources[l.id] &&
            (filled === 0 || (l.type === "photo" && !!l.defaults.placeholderUrl)),
        );
        return { reason, section: "bild", targets: missing.map((l) => target(l, "bild")) };
      }
      case "customize": {
        const maps = layers.filter(
          (l) =>
            l.type === "map" &&
            !l.defaults.routeStyle &&
            (!l.locks.position || !l.locks.style || !l.locks.shape || !l.locks.visibility || !l.locks.size || !l.locks.move),
        );
        const stars = layers.filter((l) => l.type === "starmap");
        const texts = layers.filter(editableText);
        const targets = [
          ...maps.map((l) => target(l, "karta")),
          ...stars.map((l) => target(l, "stjarnhimmel")),
          ...texts.map((l) => target(l, "text")),
        ];
        return { reason, section: targets[0]?.section ?? null, targets };
      }
    }
    return { reason, section: null, targets: [] };
  },
  confirmExamples: () => {
    const details = get().orderBlockDetails();
    if (!details || !canConfirmOrderBlock(details)) return;
    const confirmed = { ...get().confirmedExamples };
    for (const x of details.targets) if (x.sig !== undefined) confirmed[x.layerId] = x.sig;
    // "customize" pekar ut hela designen: den som bor i Stockholm kan vilja ha
    // mallens karta precis som den är.
    if (details.reason === "customize") confirmed.design = "ok";
    set({ confirmedExamples: confirmed });
  },
  orderSheet: () => {
    const state = get();
    if (!state.template) return null;
    const layers = state.templateLayers().filter((l) => !state.hiddenLayerIds[l.id]);
    let targets: OrderBlockTarget[];
    let dates: OrderBlockTarget[] = [];
    if (state.config?.is_freeform) {
      const own = freeformExampleTexts(state, layers);
      if (!own) return null;
      targets = own;
    } else {
      const reason = state.orderBlockReason();
      if (reason !== "exampleTexts" && reason !== "starDate" && reason !== "songTexts") return null;
      const ctx = exampleContext(state, layers);
      dates = untouchedStarDates(ctx);
      targets = state.template.productOptions.songOptions?.enabled ? untouchedSongTexts(state, layers) : untouchedExamples(ctx);
    }
    const sheet: OrderSheet = { texts: [], dates: [] };
    for (const d of dates) {
      const v = state.layerValues[d.layerId];
      if (v?.kind !== "starmap") return null;
      sheet.dates.push({ layerId: d.layerId, label: d.label, place: v.placeName ?? "", time: v.timeHHMM });
    }
    for (const x of targets) {
      const l = layers.find((y) => y.id === x.layerId);
      const v = state.layerValues[x.layerId];
      // Personer, fångster, kartor och loppets uppgifter fylls i i sin egen flik.
      if (x.section !== "text" || x.sig === undefined || l?.type !== "text" || v?.kind !== "text" || l.locks.content) return null;
      const example = v.text || l.defaults.text;
      sheet.texts.push({ layerId: x.layerId, label: x.label, example, sig: x.sig, multiline: example.includes("\n") });
    }
    if (sheet.texts.length > MAX_SHEET_TEXTS || sheet.texts.length + sheet.dates.length === 0) return null;
    return sheet;
  },
  answerOrderSheet: ({ texts, dates }) => {
    const sheet = get().orderSheet();
    if (!sheet) return;
    // Datumet först: det skriver om texterna som hör till himlen.
    for (const d of sheet.dates) {
      const dateISO = dates[d.layerId];
      if (dateISO) get().patchStarmapLayer(d.layerId, { dateISO });
    }
    const confirmed: Record<string, string> = {};
    for (const x of sheet.texts) {
      const text = (texts[x.layerId] ?? "").trim();
      if (!text) {
        get().setLayerTextVisible(x.layerId, false);
        continue;
      }
      get().setLayerText(x.layerId, text);
      // Skriver kunden precis det som exemplet säger är det hennes egen uppgift.
      const v = get().layerValues[x.layerId];
      if (v?.kind === "text" && v.overrideText === null) confirmed[x.layerId] = x.sig;
    }
    if (Object.keys(confirmed).length > 0) set({ confirmedExamples: { ...get().confirmedExamples, ...confirmed } });
  },
  hasDesignContent: () => {
    const state = get();
    const layers = state.templateLayers();
    if (layers.length === 0) return false;
    // Skapa själv kan ha en startlayout i mallen (granskningen 2 dec, punkt 24).
    // Mallens egna lager är exempel: en synlig exempeltext som kunden inte
    // ändrat, eller en bildruta utan bild, skulle tryckas som den är. Då är
    // designen inte klar förrän kunden ändrat eller dolt lagret. Kundens egna
    // lager räknas som förut.
    let content = false;
    for (const layer of layers) {
      if (state.hiddenLayerIds[layer.id]) continue;
      const custom = isCustomLayerId(layer.id);
      const v = state.layerValues[layer.id];
      if (layer.type === "photo") {
        const src = state.photoSources[layer.id];
        if (src?.previewUrl || src?.originalUrl) content = true;
        else if (!custom) return false;
      } else if (layer.type === "aiPhoto") {
        const src = state.aiPhotoSources[layer.id];
        if (state.aiPhotoResults[layer.id] || src?.previewUrl || src?.uploadedUrl) content = true;
        else if (!custom) return false;
      } else if (layer.type === "map") {
        if (v && v.kind === "map" && v.placeName) content = true;
      } else if (layer.type === "text") {
        if (v && v.kind === "text") {
          if (custom) {
            const eff = v.overrideText ?? v.text;
            if (eff && eff.trim().length > 0) content = true;
          } else if (v.overrideText !== null && v.overrideText !== undefined) {
            if (v.overrideText.trim().length > 0) content = true;
          } else if (v.visible !== false && (v.text ?? "").trim().length > 0) {
            if (state.confirmedExamples[layer.id] !== textSig(v.text)) return false;
            content = true;
          }
        }
      }
    }
    return content;
  },
  moveLayerZ: (id, direction) => {
    const state = get();
    const tpl = state.template;
    const config = state.config;
    if (!tpl || !config) return;
    const nextTemplate = mutateActiveLayoutBlock(
      tpl,
      config.product_type,
      state.layoutId,
      state.orientation,
      (layers) => {
        const sorted = [...layers].sort((a, b) => a.zIndex - b.zIndex);
        const idx = sorted.findIndex((l) => l.id === id);
        if (idx === -1) return layers;
        const swapIdx = idx + direction;
        if (swapIdx < 0 || swapIdx >= sorted.length) return layers;
        const a = sorted[idx]!;
        const b = sorted[swapIdx]!;
        const out = layers.map((l) => {
          if (l.id === a.id) return { ...l, zIndex: b.zIndex };
          if (l.id === b.id) return { ...l, zIndex: a.zIndex };
          return l;
        });
        return out;
      },
    );
    set({ template: nextTemplate });
  },
}));


// ---------- internal helpers ----------
type SetFn = (partial: Partial<EditorState> | ((s: EditorState) => Partial<EditorState>)) => void;
type GetFn = () => EditorState;

function updateMap(set: SetFn, get: GetFn, id: string, patch: Partial<MapLayerValue>) {
  const state = get();
  const cur = state.layerValues[id];
  if (!cur || cur.kind !== "map") return;
  const next: MapLayerValue = { ...cur, ...patch };
  const layerValues = { ...state.layerValues, [id]: next };
  set({ layerValues, ...mirrorLegacy({ template: state.template, orientation: state.orientation, layerValues, config: state.config, layoutId: state.layoutId }) });
}

function updateText(set: SetFn, get: GetFn, id: string, patch: Partial<TextLayerValue>) {
  const state = get();
  const cur = state.layerValues[id];
  if (!cur || cur.kind !== "text") return;
  const next: TextLayerValue = { ...cur, ...patch };
  const layerValues = { ...state.layerValues, [id]: next };
  set({ layerValues, ...mirrorLegacy({ template: state.template, orientation: state.orientation, layerValues, config: state.config, layoutId: state.layoutId }) });
}

/** Customer-facing text setter: stores raw override and recomputes the
 *  effective `text` mirror from the linked map's current place. Empty/null
 *  override means "follow auto". */
function activeTextLayer(state: EditorState, id: string): Extract<TemplateLayer, { type: "text" }> | null {
  if (!state.template) return null;
  const layout = getActiveLayoutBlock(state.template, state.config?.product_type, state.layoutId)[state.orientation];
  const l = layout?.layers.find((x) => x.id === id);
  return l && l.type === "text" ? l : null;
}

/** Slå ihop förrådet med aktuella textvärden (aktuella vinner). */
export function stashTextValues(
  stash: EditorState["textStash"],
  values: Record<string, LayerValue>,
): EditorState["textStash"] {
  const out = { ...stash };
  for (const [id, v] of Object.entries(values)) {
    if (v.kind === "text") out[id] = { overrideText: v.overrideText, visible: v.visible };
  }
  return out;
}

/** Lägg tillbaka kundens text/synlighet på den nya stilens fält: från
 *  förrådet för fält som saknades i förra stilen, och synligheten för
 *  formulärfält som fanns i båda. Muterar `next`. */
export function restoreFromStash(
  stash: EditorState["textStash"],
  nextLayersById: Record<string, TemplateLayer>,
  prevLayersById: Record<string, TemplateLayer>,
  prevValues: Record<string, LayerValue>,
  next: Record<string, LayerValue>,
): void {
  for (const [id, val] of Object.entries(next)) {
    if (val.kind !== "text") continue;
    const layer = nextLayersById[id];
    if (!layer || layer.type !== "text") continue;
    if (!prevLayersById[id]) {
      const s = stash[id];
      if (!s) continue;
      let v = val;
      if (!layer.locks.content && v.overrideText === null && s.overrideText !== null) {
        v = { ...v, overrideText: s.overrideText, text: s.overrideText };
      }
      if (!layer.locks.visibility && !s.visible) v = { ...v, visible: false };
      next[id] = v;
    } else if (layer.defaults.formGroup && !layer.locks.visibility) {
      const old = prevValues[id];
      if (old && old.kind === "text" && !old.visible) next[id] = { ...val, visible: false };
    }
  }
}

/** Förvald text för ett textlager i någon av mallens stilar. */
function templateTextDefault(template: Template, id: string): string | null {
  for (const named of getAllLayouts(template)) {
    for (const block of [named.defaultLayout, named.canvasLayout]) {
      if (!block) continue;
      for (const l of [...block.portrait.layers, ...block.landscape.layers]) {
        if (l.id === id && l.type === "text") return l.defaults.text;
      }
    }
  }
  return null;
}

/** Räkna om summafälten (sumTimesOf) i aktiv stil från delfältens text —
 *  även delfält som inte syns i stilen (förrådet, annars mallens text).
 *  Kundens egna summor (manualSumIds) lämnas orörda. */
function recomputeTimeSums(set: SetFn, get: GetFn): void {
  const state = get();
  if (!state.template) return;
  const layout = getActiveLayoutBlock(state.template, state.config?.product_type, state.layoutId)[state.orientation];
  if (!layout) return;
  let layerValues: Record<string, LayerValue> | null = null;
  for (const l of layout.layers) {
    if (l.type !== "text" || !l.defaults.sumTimesOf?.length || l.locks.content) continue;
    if (state.manualSumIds[l.id]) continue;
    const parts = l.defaults.sumTimesOf.map((src) => {
      const v = (layerValues ?? state.layerValues)[src];
      if (v && v.kind === "text") return v.text;
      const stashed = state.textStash[src]?.overrideText;
      return stashed ?? templateTextDefault(state.template!, src) ?? "";
    });
    const total = sumDurations(parts);
    const cur = (layerValues ?? state.layerValues)[l.id];
    if (total === null || !cur || cur.kind !== "text" || cur.text === total) continue;
    layerValues = layerValues ?? { ...state.layerValues };
    layerValues[l.id] = { ...cur, text: total, overrideText: total === l.defaults.text ? null : total };
  }
  if (layerValues) {
    set({
      layerValues,
      ...mirrorLegacy({ template: state.template, orientation: state.orientation, layerValues, config: state.config, layoutId: state.layoutId }),
    });
  }
}

function setLayerOverrideText(set: SetFn, get: GetFn, id: string, raw: string) {
  const state = get();
  const cur = state.layerValues[id];
  if (!cur || cur.kind !== "text") return;
  const layout = state.template
    ? getActiveLayoutBlock(state.template, state.config?.product_type, state.layoutId)[state.orientation]
    : null;
  const layer = layout?.layers.find((l) => l.id === id);
  const linkedMapId =
    layer && layer.type === "text" ? layer.defaults.linkedMapLayerId : null;
  const mv = linkedMapId ? state.layerValues[linkedMapId] : null;
  const autoText =
    layer && layer.type === "text"
      ? mv && mv.kind === "map"
        ? buildAutoTextForLayer(
            { placeName: mv.placeName, city: mv.city, country: mv.country, center: mv.center },
            layer.defaults,
          )
        : layer.defaults.text
      : "";
  // If the customer's input matches the auto-text exactly, treat as "follow
  // auto" so future kartuppdateringar continue to flow. Otherwise persist as
  // override (including empty string — that's a deliberate clear).
  const overrideText = raw === autoText ? null : raw;
  const next: TextLayerValue = {
    ...cur,
    overrideText,
    text: overrideText ?? autoText,
  };
  const layerValues = { ...state.layerValues, [id]: next };
  set({ layerValues, ...mirrorLegacy({ template: state.template, orientation: state.orientation, layerValues, config: state.config, layoutId: state.layoutId }) });
}

function updatePhoto(
  set: SetFn,
  get: GetFn,
  id: string,
  patch: Partial<PhotoLayerValue> & Partial<AiPhotoLayerValue>,
) {
  const state = get();
  const cur = state.layerValues[id];
  if (!cur || (cur.kind !== "photo" && cur.kind !== "aiPhoto")) return;
  const next = { ...cur, ...patch } as LayerValue;
  const layerValues = { ...state.layerValues, [id]: next };
  set({ layerValues });
}

function resetPhotoOffsets(values: Record<string, LayerValue>): Record<string, LayerValue> {
  const out: Record<string, LayerValue> = { ...values };
  for (const [id, v] of Object.entries(values)) {
    if (v.kind === "photo") {
      out[id] = { ...v, offsetX: 0, offsetY: 0, zoom: 1 };
    }
  }
  return out;
}

function applyPlaceInternal(
  set: SetFn,
  get: GetFn,
  mapId: string,
  args: ApplyPlaceArgs,
  moveCenter: boolean,
) {
  const state = get();
  const cur = state.layerValues[mapId];
  if (!cur || (cur.kind !== "map" && cur.kind !== "starmap")) return;
  // Starmap har inget manuellt pan-läge — platsen flyttar alltid centrum.
  const nextVal: LayerValue =
    cur.kind === "map"
      ? {
          ...cur,
          ...(moveCenter ? { center: args.center } : {}),
          placeName: args.placeName,
          city: args.city,
          country: args.country,
        }
      : {
          ...cur,
          center: args.center,
          placeName: args.placeName,
          city: args.city,
          country: args.country,
        };

  // Update any text layers explicitly linked to this map (only when not
  // user-customised). No implicit "first map → first text" fallback — that
  // promise is upheld by the migration step in template-migrate.ts which
  // back-fills `linkedMapLayerId` for single-map+single-text templates.
  const layers = state.template
    ? getActiveLayoutBlock(state.template, state.config?.product_type, state.layoutId)[state.orientation].layers
    : [];
  const newLayerValues: Record<string, LayerValue> = {
    ...state.layerValues,
    [mapId]: nextVal,
  };
  const dateISO = nextVal.kind === "starmap" ? nextVal.dateISO : undefined;
  for (const l of layers) {
    if (l.type !== "text") continue;
    if (l.defaults.linkedMapLayerId !== mapId) continue;
    const tv = state.layerValues[l.id];
    if (!tv || tv.kind !== "text") continue;
    // Kartan vinner alltid: rensa override + skriv ny auto-text.
    newLayerValues[l.id] = {
      ...tv,
      overrideText: null,
      text: buildAutoTextForLayer({ ...args, dateISO }, l.defaults),
    };
  }

  set({
    layerValues: newLayerValues,
    ...mirrorLegacy({ template: state.template, orientation: state.orientation, layerValues: newLayerValues, config: state.config, layoutId: state.layoutId }),
  });
}

/** Patch på starmap-lagret (datum/tid/toggles). Datum påverkar [[date]]-token
 *  i länkade texter, så auto-texterna räknas om — samma "kartan vinner
 *  alltid"-regel som platsbyten. */
function patchStarmap(
  set: SetFn,
  get: GetFn,
  id: string,
  patch: Partial<Omit<StarmapLayerValue, "kind">>,
) {
  const state = get();
  const cur = state.layerValues[id];
  if (!cur || cur.kind !== "starmap") return;
  const next: StarmapLayerValue = { ...cur, ...patch };
  const newLayerValues: Record<string, LayerValue> = { ...state.layerValues, [id]: next };
  if (patch.dateISO !== undefined && patch.dateISO !== cur.dateISO) {
    const layers = state.template
      ? getActiveLayoutBlock(state.template, state.config?.product_type, state.layoutId)[state.orientation].layers
      : [];
    for (const l of layers) {
      if (l.type !== "text") continue;
      if (l.defaults.linkedMapLayerId !== id) continue;
      const tv = state.layerValues[l.id];
      if (!tv || tv.kind !== "text") continue;
      newLayerValues[l.id] = {
        ...tv,
        overrideText: null,
        text: buildAutoTextForLayer(
          {
            placeName: next.placeName,
            center: next.center,
            city: next.city,
            country: next.country,
            dateISO: next.dateISO,
          },
          l.defaults,
        ),
      };
    }
  }
  set({
    layerValues: newLayerValues,
    ...mirrorLegacy({ template: state.template, orientation: state.orientation, layerValues: newLayerValues, config: state.config, layoutId: state.layoutId }),
  });
}
