import { useEffect, useMemo, useRef, useState } from "react";
import { saleCampaignKey, salePercent } from "@/lib/sale";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, Palette, Type, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useResultActionsStore } from "@/stores/resultActionsStore";
import { useOrderBlockStore } from "@/stores/orderBlockStore";
import { useShopContextStore } from "@/stores/shopContextStore";
import { formatPrice, formatMoney, hasKnownRate } from "@/lib/format-price";
import { useShopifyPriceMap, priceFromMap } from "@/hooks/useShopifyPriceMap";
import { translateVariantName } from "@/lib/variant-labels";
import { useEditorStore } from "@/stores/editorStore";
import { useOnboardingStore } from "@/stores/onboardingStore";
import {
  loadAllConfigs,
  loadConfigNames,
  loadConfigsFor,
  resolveConfigForHandle,
  deriveTemplateSlug,
  getEffectiveSizes,
  type ProductConfig,
  type ProductType,
} from "@/lib/product-config";
import { MapPreview } from "@/components/editor/MapPreview";
import { UploadFirstCta } from "@/components/editor/UploadFirstCta";
import { StartHereCta } from "@/components/editor/StartHereCta";
import { EditorShell } from "@/components/editor/EditorShell";
import { EditorSkeleton } from "@/components/editor/EditorSkeleton";
import { DraftNoticeBar } from "@/components/editor/DraftNoticeBar";
import { useDesignDraft } from "@/hooks/useDesignDraft";
import { GenerationFeedback } from "@/components/editor/GenerationFeedback";
import { ReviewBadge } from "@/components/editor/ReviewBadge";
import { StickyCta } from "@/components/editor/StickyCta";
import { OrderSheetDialog } from "@/components/editor/OrderSheetDialog";
import { DeliveryTrustRow } from "@/components/editor/DeliveryTrustRow";
import { freeShippingThresholdSek } from "@/lib/delivery";
import { useOnboarding } from "@/hooks/useOnboarding";
import { MockupGallery } from "@/components/editor/MockupGallery";
import { postEditorResize } from "@/lib/iframe-resize";
import { startParentSignals } from "@/lib/parent-signals";
import type { OrderSheetAnswers } from "@/lib/order-sheet";
import { useCartStore } from "@/stores/cartStore";
import { CartDrawer } from "@/components/CartDrawer";
import { renderTemplateSnapshot } from "@/lib/template-snapshot";
import { uploadCartPreview } from "@/lib/upload-preview";
import { isAiPhotoOriginal } from "@/lib/ai-photo-original";
import { getPrintFileUrl } from "@/lib/print-pipeline";
import { resolveShopifyVariantId } from "@/lib/shopify-variant-resolver";
import { numericVariantId, productTypeLabel } from "@/lib/variant-match";
import { hangerColorFromVariant } from "@/lib/mockup-scenes";
import { FRAME_FRONT_CM, CANVAS_BLEED_CM, canvasWrapExtCm } from "@/lib/gelato-geometry";
import { buildPrintableTemplate, withTemplateAlias } from "@/lib/printable-template";
import { inkScope, inksIn, useInkStore } from "@/stores/inkStore";
import {
  RACE_CATALOG,
  RACE_TEMPLATE_ALIASES,
  categoryForDistance,
  countryForLocale,
  defaultRaceFor,
  localizeRace,
  loadCourse,
  productHandleForCategory,
  raceFromParam,
} from "@/lib/race/catalog";
import { raceLocaleFor, raceRenderInput, useRaceStore } from "@/stores/raceStore";
import { songDisplayTitle, songRenderInput, useSongStore } from "@/stores/songStore";
import { moleculeDefaultsWithChoice, moleculeTextFor } from "@/lib/molecules/apply";
import { CHEM_NAME_LAYER_ID, nameFromParam } from "@/lib/elements/name-param";
import { birdsState, catchFieldsUsed, catchState, flowersPeople, shownSpecies } from "@/lib/nature/apply";
import { anatomyState, anatomySummary, hasAnatomyFields } from "@/lib/anatomy/apply";
import { motifFromParam } from "@/lib/anatomy/labels";
import { hasPlaceFields, placeState, placeSummary } from "@/lib/places/apply";
import { placeFromParam } from "@/lib/places/places";
import { orderBlockHintKey } from "@/lib/order-block";
import { formatDate, formatLength, formatWeight, fishName, isCatchFish } from "@/lib/nature/catch";
import { shownCatches } from "@/lib/nature/render-catch";
import { birdName, isGardenBird } from "@/lib/nature/garden-birds";
import { shownBirds } from "@/lib/nature/render-birds";
import { flowerFor } from "@/lib/nature/render-flowers";
import { LANDSKAP } from "@/lib/nature/landskap";
import { isSpeciesId, speciesLangFor } from "@/lib/nature/species";
import { moleculeLangFor } from "@/lib/molecules/names";
import { useSongColorSync, useSongTextSync } from "@/lib/song/editor-actions";
import { useBirthTextSync } from "@/lib/birth/editor-actions";
import { birthRenderInput, useBirthStore } from "@/stores/birthStore";
import {
  SONG_TEMPLATE_ALIASES,
  defaultModeForHandle,
  layoutIdsForMode,
  productHandleForMode,
  songModeOfLayout,
} from "@/lib/song/products";
import {
  clientInfo,
  ensureSession,
  getSessionKey,
  track,
  watchFirstInteraction,
} from "@/lib/analytics";
import { SubscriberGateDialog } from "@/components/editor/SubscriberGateDialog";
import { toast } from "sonner";
import { editDesignIdFrom, loadDesignSnapshot, restoreDesignSnapshot, saveDesignSnapshot } from "@/lib/design-snapshot";
import { pickRequestedFrame } from "@/lib/frame-request";
import type { Template } from "@/lib/template-schema";

// OBS: värdena är identitetsnycklar för textureForHex (lib/frame-textures) —
// samma hex som frameColorFromVariant i mockup-scenes. Ändras de tappar
// editor-preview och cart-snapshot sina trätexturer.
const FRAME_COLORS: Record<string, string> = {
  Ingen: "",
  Vit: "#f5f5f2",
  Svart: "#1a1a1a",
  Ek: "#c8a371",
  Valnöt: "#5a3a26",
};
const FRAME_WIDTH_CM = FRAME_FRONT_CM;
const TEMPLATE_ALIASES: Record<string, string> = { ...RACE_TEMPLATE_ALIASES, ...SONG_TEMPLATE_ALIASES }; // Gelato frp_w12xt22-mm (12 mm front) — se lib/gelato-geometry

function normalizeType(raw: string | null): ProductType | undefined {
  if (!raw) return undefined;
  const v = raw.toLowerCase();
  if (v === "poster" || v === "posters") return "posters";
  if (v === "canvas") return "canvas";
  if (v === "aluminum" || v === "metallic") return "aluminum";
  if (v === "acrylic" || v === "akryl") return "acrylic";
  return undefined;
}

/** Mallar där kundvagnen kan få en annan produkt än sidans (drink, lopp, låt). */
const mapsToOtherProduct = (t: Template): boolean =>
  !!t.contentVariants?.length || !!t.productOptions.raceOptions?.enabled || !!t.productOptions.songOptions?.enabled;

export default function EditorPage() {
  const [params, setParams] = useSearchParams();
  const handleParam = params.get("handle") ?? "personlig-karta-poster";
  const typeParam = normalizeType(params.get("type"));
  // "Redigera design" från kundvagnen: temat skickar radens _design_id som ?edit=.
  const editId = editDesignIdFrom(params.get("edit"));
  // Ram som tillägg från varukorgen (?frame=Svart): väljs när designen öppnats.
  const frameParam = params.get("frame");
  const editAttempted = useRef(false);
  const [editRestored, setEditRestored] = useState(false);
  const [configs, setConfigs] = useState<ProductConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const {
    config,
    template,
    layoutId,
    layerValues,
    layerTransforms,
    whiteMarginEnabled,
    setConfig,
    currentPrice,
    currentLayout,
    mapStyleId,
    mapCenter,
    mapZoom,
    text,
    textFont,
    textVisible,
    showLabels,
    mapShape,
    orientation,
    size,
    variant,
    posterBgColor,
    designSource,
    aiPrintFileUrl,
    aiPhotoResults,
    aiPhotoOriginalUrls,
    photoSources,
    shopifyVariantId,
    shopifyVariantResolving,
    setShopifyVariantId,
    setShopifyVariantResolving,
  } = useEditorStore();
  const { t, i18n } = useTranslation();
  const shopCtx = useShopContextStore();
  const addItem = useCartStore((s) => s.addItem);
  const isAdding = useCartStore((s) => s.isLoading);
  const openSection = useResultActionsStore((s) => s.openSection);
  const templateLayers = useEditorStore((s) => s.templateLayers);
  const [isPreparing, setIsPreparing] = useState(false);
  const { map: shopifyPriceMap, derivedFx } = useShopifyPriceMap();
  const { activeHintSection } = useOnboarding();
  const showCartHint = activeHintSection === null;
  const livePrice = priceFromMap(shopifyPriceMap, size, variant);
  // Utan Shopify-pris och utan känd växelkurs (DKK/EUR-marknader) visas
  // inget belopp än — hellre "…" en sekund än ett SEK-belopp med fel valuta.
  const displayPrice = livePrice
    ? formatMoney(livePrice.amount, livePrice.currencyCode, shopCtx.locale)
    : derivedFx
      ? formatMoney(currentPrice() * derivedFx.rate, derivedFx.currencyCode, shopCtx.locale)
      : hasKnownRate(shopCtx)
        ? formatPrice(currentPrice(), shopCtx)
        : "…";
  // Rea-läge: Shopifys compareAtPrice (jämförpris) > pris → visa överstruket
  // ordinarie pris + REA-badge i CTA:n. Styrs helt från Shopify — ta bort
  // jämförpriserna där så försvinner rean här automatiskt.
  const salePct = salePercent(livePrice?.amount, livePrice?.compareAt);
  const compareAtDisplay = livePrice?.compareAt && salePct
    ? formatMoney(livePrice.compareAt, livePrice.currencyCode, shopCtx.locale)
    : null;

  // All configs that belong to the same template (same template_slug). Passed
  // down so FormatSection can render its poster/canvas toggle without having
  // to re-derive the relationship.
  const sameTemplateConfigs = useMemo(() => {
    if (!config) return [] as ProductConfig[];
    const slug = config.template_slug ?? deriveTemplateSlug(config.shopify_handle);
    return configs.filter((c) => (c.template_slug ?? deriveTemplateSlug(c.shopify_handle)) === slug);
  }, [configs, config]);

  // Resolve real Shopify variant ID whenever handle/size/variant changes.
  useEffect(() => {
    if (!config || !size || !variant) {
      setShopifyVariantId(null);
      return;
    }
    let cancelled = false;
    setShopifyVariantResolving(true);
    resolveShopifyVariantId(config.shopify_handle, size, variant, config.product_type)
      .then((id) => {
        if (cancelled) return;
        setShopifyVariantId(id);
      })
      .finally(() => {
        if (!cancelled) setShopifyVariantResolving(false);
      });
    return () => {
      cancelled = true;
    };
  }, [config, size, variant, setShopifyVariantId, setShopifyVariantResolving]);

  // Initial laddning: bara produktens egen mall. Hittas den inte (gamla länkar)
  // hämtas alla, som reserv.
  useEffect(() => {
    (async () => {
      setLoading(true);
      const alias = TEMPLATE_ALIASES[handleParam];
      const own = await loadConfigsFor(handleParam, alias ? [alias] : []);
      setConfigs(resolveConfigForHandle(own, handleParam, typeParam) ? own : await loadAllConfigs());
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Namnen på butikens övriga produkter behövs först i kundvagnen, men hämtas
  // i förväg så att köpknappen inte behöver vänta.
  const namesRef = useRef<Promise<ProductConfig[]> | null>(null);
  const productNames = () => (namesRef.current ??= loadConfigNames());
  useEffect(() => {
    if (template && mapsToOtherProduct(template)) void productNames();
  }, [template]);

  // Analytics: registrera sessionen + logga editor-öppning per mall/produkttyp.
  useEffect(() => {
    if (!config) return;
    ensureSession({
      locale: shopCtx.locale,
      country: shopCtx.country ?? undefined,
      handle: config.shopify_handle,
    });
    track("editor_opened", {
      handle: config.shopify_handle,
      productType: config.product_type,
      freeform: Boolean(config.is_freeform),
      ...clientInfo(),
    });
    watchFirstInteraction(config.shopify_handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config?.shopify_handle, config?.product_type]);

  // Iframe-höjdkommunikation: rapportera .editor-root verkliga höjd.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.self === window.top) return;
    if (loading || !config) return;
    let timer: number | null = null;
    let ro: ResizeObserver | null = null;
    const imgCleanups: Array<() => void> = [];
    const attach = () => {
      const root = document.querySelector(".editor-root");
      if (!root) {
        requestAnimationFrame(attach);
        return;
      }
      postEditorResize();
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(() => postEditorResize());
        // Observera HELA app-roten (header + editor-root + mockup-galleri)
        // och vart och ett av dess barn — annars fångas inte när
        // MockupGallery växer (den ligger utanför .editor-root).
        const appRoot = (root.parentElement ?? root) as HTMLElement;
        ro.observe(appRoot);
        Array.from(appRoot.children).forEach((child) => ro!.observe(child));
      }
      // Mockup-bilder laddar asynkront och ändrar höjden efter mount.
      // Rapportera om när varje bild blivit klar.
      Array.from(document.querySelectorAll("img")).forEach((img) => {
        if (!img.complete) {
          const onDone = () => postEditorResize();
          img.addEventListener("load", onDone, { once: true });
          img.addEventListener("error", onDone, { once: true });
          imgCleanups.push(() => {
            img.removeEventListener("load", onDone);
            img.removeEventListener("error", onDone);
          });
        }
      });
    };
    const r1 = requestAnimationFrame(() => {
      const r2 = requestAnimationFrame(attach);
      (attach as any)._r2 = r2;
    });
    const onResize = () => {
      if (timer != null) window.clearTimeout(timer);
      timer = window.setTimeout(() => postEditorResize(), 100);
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(r1);
      window.removeEventListener("resize", onResize);
      if (timer != null) window.clearTimeout(timer);
      if (ro) ro.disconnect();
      imgCleanups.forEach((fn) => fn());
    };
  }, [loading, config]);

  // Butikens sida får veta när kunden designar, och vi får veta om tavlan inte
  // kom i varukorgen (temat visar felet för kunden).
  useEffect(() => {
    const stop = startParentSignals();
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { type?: string; reason?: string } | null;
      if (d?.type !== "ADD_TO_CART_FAILED") return;
      track("order_failed", { step: "cart", reason: String(d.reason ?? "").slice(0, 160), handle: useEditorStore.getState().config?.shopify_handle });
    };
    window.addEventListener("message", onMessage);
    return () => {
      stop();
      window.removeEventListener("message", onMessage);
    };
  }, []);

  // Resolva aktiv config från redan laddade configs när URL-params ändras.
  // Detta undviker omladdning/spinner vid produkttyp-byte i konsoliderade mallar.
  useEffect(() => {
    if (configs.length === 0) return;
    const active = resolveConfigForHandle(configs, handleParam, typeParam);
    if (active) {
      setNotFound(false);
      // Maratontavla/Halvmaratontavla läser layouten från Löpartavla,
      // Låttext-tavla från Vår låt.
      setConfig(withTemplateAlias(active, configs, TEMPLATE_ALIASES));
    } else {
      setNotFound(true);
    }
  }, [configs, handleParam, typeParam, setConfig]);

  const onProductChange = (newHandle: string, newType?: import("@/lib/product-config").ProductType) => {
    // Konsoliderad mall: alla virtuella configs delar samma handle, så vi
    // måste matcha även på product_type. Falla tillbaka till äldre beteende
    // (matcha bara på handle) för icke-konsoliderade mallar.
    const next = newType
      ? configs.find((c) => c.shopify_handle === newHandle && c.product_type === newType)
      : configs.find((c) => c.shopify_handle === newHandle);
    if (!next) return;
    const nextTypeParam: string = next.product_type === "posters" ? "poster" : next.product_type;
    setShopifyVariantId(null);
    const nextParams = new URLSearchParams(window.location.search);
    nextParams.set("handle", newHandle);
    nextParams.set("type", nextTypeParam);
    setParams(nextParams, { replace: true });
    setConfig(withTemplateAlias(next, configs, TEMPLATE_ALIASES));
    // Ny mall → börja om onboarding-guidningen.
    useOnboardingStore.getState().reset();
  };

  const frameColor = config?.product_type === "posters" ? FRAME_COLORS[variant ?? "Ingen"] : "";
  const hangerColor = config?.product_type === "posters" ? hangerColorFromVariant(variant) : null;
  const isCanvas = config?.product_type === "canvas";
  const canvasDepthCm = isCanvas ? (variant?.match(/(\d+)/)?.[1] ? parseInt(variant!.match(/(\d+)/)![1], 10) : 2) : 0;

  const orientationLabel = orientation === "portrait" ? t("orientation.portrait") : t("orientation.landscape");
  const translatedVariant = translateVariantName(variant, t);
  // "Ingen" betyder utan ram på posters men läses som ett fel i prisraden.
  const isNoFrame = config?.product_type === "posters" && (variant ?? "").trim().toLowerCase() === "ingen";
  const variantLabel =
    config?.product_type === "canvas"
      ? `${translatedVariant} ${t("format.depth").toLowerCase()}`
      : isNoFrame
        ? t("frame.noneSummary")
        : translatedVariant;
  const summary = [size ? `${size} cm` : null, variantLabel.trim() ? variantLabel : null, orientationLabel]
    .filter(Boolean)
    .join(" · ");

  const hiddenLayerIds = useEditorStore((s) => s.hiddenLayerIds);
  const hasDesignContent = useEditorStore((s) => s.hasDesignContent);
  const orderBlockReason = useEditorStore((s) => s.orderBlockReason);
  const isFreeform = Boolean(config?.is_freeform);
  // Beställningsspärr: freeform kräver innehåll; vanliga mallar kräver att
  // designen faktiskt personaliserats (ingen exempel-/defaultdesign i tryck).
  // Lopptavla: spärren beror på raceStore — prenumerera så CTA:n uppdateras.
  useRaceStore((s) => s.route);
  useRaceStore((s) => s.autoSelected);
  useSongStore((s) => s.song);
  useSongStore((s) => s.lyrics);
  useSongStore((s) => s.lyricsConfirmed);
  // Födelsetavla: spärren beror på barnens namn och längd.
  useBirthStore((s) => s.children);
  useBirthStore((s) => s.placement);
  // Låttavla: titel/artist/längd-lagren följer vald låt, färgerna kundens val.
  useSongTextSync();
  useSongColorSync();
  useBirthTextSync();
  const blockReason = isFreeform ? null : orderBlockReason();
  const canAddToCart = (!isFreeform || hasDesignContent()) && blockReason === null;
  const blockHint = blockReason
    ? t(orderBlockHintKey(blockReason))
    : isFreeform && !hasDesignContent()
      ? t("cartAdd.freeformEmpty")
      : undefined;
  // Återstår bara exempeltexter eller himlens datum fyller kunden i dem i en
  // ruta när hon trycker på Beställ (lib/order-sheet), och tavlan läggs i
  // varukorgen i samma steg.
  const orderSheet = useEditorStore((s) => s.orderSheet)();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [orderQueued, setOrderQueued] = useState(false);

  // Beställ. Knappen är aldrig grå: saknas något visar trycket vad.
  const handleOrder = () => {
    track("order_clicked", {
      handle: config?.shopify_handle,
      block: orderSheet ? "sheet" : (blockReason ?? (canAddToCart ? null : "freeformEmpty")),
    });
    if (canAddToCart) {
      void handleAddToCart();
      return;
    }
    if (orderSheet) {
      track("order_sheet_shown", { handle: config?.shopify_handle, texts: orderSheet.texts.length, dates: orderSheet.dates.length });
      setSheetOpen(true);
      return;
    }
    handleBlockedClick();
  };
  const submitSheet = (answers: OrderSheetAnswers) => {
    const filled = Object.values(answers.texts).filter((x) => x.trim()).length;
    track("order_sheet_done", { handle: config?.shopify_handle, filled, empty: (orderSheet?.texts.length ?? 0) - filled });
    useEditorStore.getState().answerOrderSheet(answers);
    setSheetOpen(false);
    // Tavlan läggs i varukorgen när sidan har ritats om med kundens svar.
    setOrderQueued(true);
  };

  // Tryck på den gråa beställ-knappen: visa rutan "Innan du kan beställa"
  // överst i panelen, öppna fliken där det saknas något och markera fälten.
  const handleBlockedClick = () => {
    const details = useEditorStore.getState().orderBlockDetails();
    if (!details) return;
    useOrderBlockStore.getState().show(details);
    if (details.section) openSection(details.section);
    track("order_blocked_click", {
      reason: details.reason,
      fields: details.targets.length,
      handle: config?.shopify_handle,
    });
  };

  // Återställ sparad design när rätt mall och material är laddade. Byter
  // först till radens material om sidan öppnades med ett annat.
  useEffect(() => {
    if (!editId || editAttempted.current || !config || configs.length === 0) return;
    const snap = loadDesignSnapshot(editId);
    if (!snap) {
      editAttempted.current = true;
      toast.error(t("editRestore.failed"));
      return;
    }
    if (snap.productType && snap.productType !== config.product_type) {
      const target = configs.find(
        (c) => c.shopify_handle === config.shopify_handle && c.product_type === snap.productType,
      );
      if (target) {
        onProductChange(target.shopify_handle, target.product_type);
        return;
      }
    }
    editAttempted.current = true;
    // Sonner lägger till nya toasts först i nästa tick men tar bort direkt.
    // Går återställningen fort (designer utan foton) hinner dismiss före
    // tillägget, och "Öppnar din design…" snurrar kvar för evigt. Därför
    // ersätts toasten via sitt id, eller tas bort först i nästa tick.
    const toastId = toast.loading(t("editRestore.loading"));
    restoreDesignSnapshot(snap)
      .then(() => {
        setEditRestored(true);
        const st = useEditorStore.getState();
        const frame = st.config
          ? pickRequestedFrame({
              frame: frameParam,
              productType: st.config.product_type,
              size: st.size,
              currentVariant: st.variant,
              sizes: getEffectiveSizes(st.config, st.productOptions),
            })
          : null;
        if (frame) {
          st.setVariant(frame);
          useResultActionsStore.getState().openSection("format");
          toast.success(t("editRestore.frameAdded"), { id: toastId });
        } else {
          setTimeout(() => toast.dismiss(toastId), 0);
        }
      })
      .catch((err) => {
        console.error("[edit-design] restore failed", err);
        toast.error(t("editRestore.failed"), { id: toastId });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, config, configs]);

  // Lopptavla: visa ett lopp direkt i stället för en tom tavla. Djuplänk
  // (?race=<id>, t.ex. från loppartiklarna) går före produktens exempellopp.
  // Förvalet räknas inte som kundens val: beställningen spärras tills kunden
  // väljer lopp, laddar upp en fil eller fyller i något (raceStore.autoSelected).
  const raceParam = params.get("race");
  const raceTemplate = useEditorStore((s) => s.template);
  const racePreselectDone = useRef(false);
  useEffect(() => {
    if (racePreselectDone.current || editId || !config) return;
    if (!raceTemplate?.productOptions.raceOptions?.enabled) return;
    racePreselectDone.current = true;
    if (useRaceStore.getState().route) return;
    // Exempelloppet kommer från kundens land (Shopify country, annars språket).
    const shop = useShopContextStore.getState();
    const countries = [shop.country, countryForLocale(i18n.language)];
    const found = raceFromParam(raceParam) ?? defaultRaceFor(config.shopify_handle, countries);
    if (!found) return;
    const race = localizeRace(found, i18n.language);
    loadCourse(race)
      .then((course) => {
        // Kunden hann välja själv medan banan laddades.
        if (useRaceStore.getState().route) return;
        useRaceStore.getState().setFromCatalog(race, course, null, { auto: true });
      })
      .catch((err) => console.warn("[race] preselect failed", err));
  }, [config, editId, raceParam, raceTemplate, i18n.language]);

  // Faktaplansch: djuplänk ?art=<id> (t.ex. från artsidor, bloggen eller Pinterest)
  // väljer arten i stilens artlager. Kunden kan sedan byta art som vanligt.
  const artParam = params.get("art");
  const artDone = useRef(false);
  useEffect(() => {
    if (artDone.current || editId || !config || !artParam) return;
    const id = artParam.trim().toLowerCase();
    if (!isSpeciesId(id)) {
      artDone.current = true;
      return;
    }
    const st = useEditorStore.getState();
    const ids = st
      .templateLayers()
      .filter((l) => l.type === "species" && l.defaults.customerChoices !== false)
      .map((l) => l.id);
    // Mallen är inte inläst än: försök igen när den finns.
    if (!ids.length) return;
    artDone.current = true;
    st.setSpeciesChoice(ids, id);
  }, [config, editId, artParam, raceTemplate]);

  // Tavla med landskapsblomma: djuplänk ?landskap=<id> (t.ex. från guiden om
  // landskapsblommor) väljer landskapet för den första personen.
  const landskapParam = params.get("landskap");
  const landskapDone = useRef(false);
  useEffect(() => {
    if (landskapDone.current || editId || !config || !landskapParam) return;
    const id = landskapParam.trim().toLowerCase();
    if (!LANDSKAP.some((l) => l.id === id)) {
      landskapDone.current = true;
      return;
    }
    const st = useEditorStore.getState();
    const layers = st.templateLayers();
    const flowerLayers = layers.filter((l) => l.type === "flowers" && l.defaults.customerChoices !== false && l.defaults.source === "region");
    // Mallen är inte inläst än: försök igen när den finns.
    if (!flowerLayers.length) return;
    landskapDone.current = true;
    const people = flowersPeople(layers, st.layerValues) ?? [];
    const next = people.length ? people.map((p, i) => (i === 0 ? { ...p, region: id } : p)) : [{ name: "", month: 1, region: id }];
    st.setFlowersPeople(flowerLayers.map((l) => l.id), next);
  }, [config, editId, landskapParam, raceTemplate]);

  // Fångsttavla: djuplänk ?fisk=<id> (t.ex. från guiden om fiskar) väljer
  // fisken för den första fångsten.
  const fiskParam = params.get("fisk");
  const fiskDone = useRef(false);
  useEffect(() => {
    if (fiskDone.current || editId || !config || !fiskParam) return;
    const id = fiskParam.trim().toLowerCase();
    if (!isCatchFish(id)) {
      fiskDone.current = true;
      return;
    }
    const st = useEditorStore.getState();
    const layers = st.templateLayers();
    const catchLayers = layers.filter((l) => l.type === "catch" && l.defaults.customerChoices !== false);
    // Mallen är inte inläst än: försök igen när den finns.
    if (!catchLayers.length) return;
    fiskDone.current = true;
    const state = catchState(layers, st.layerValues);
    const catches = state?.catches.length ? state.catches.map((c, i) => (i === 0 ? { ...c, species: id } : c)) : [{ species: id }];
    st.setCatch(catchLayers.map((l) => l.id), catches, state?.angler ?? "");
  }, [config, editId, fiskParam, raceTemplate]);

  // Fågelplansch: djuplänk ?fagel=<id> (t.ex. från guiden om fåglarna vid
  // fågelbordet) sätter fågeln först på tavlan.
  const fagelParam = params.get("fagel");
  const fagelDone = useRef(false);
  useEffect(() => {
    if (fagelDone.current || editId || !config || !fagelParam) return;
    const id = fagelParam.trim().toLowerCase();
    if (!isGardenBird(id)) {
      fagelDone.current = true;
      return;
    }
    const st = useEditorStore.getState();
    const layers = st.templateLayers();
    const birdLayers = layers.filter((l) => l.type === "birds" && l.defaults.customerChoices !== false);
    // Mallen är inte inläst än: försök igen när den finns.
    if (!birdLayers.length) return;
    fagelDone.current = true;
    const birds = birdsState(layers, st.layerValues)?.birds ?? [{ species: "talgoxe" }];
    // Finns fågeln redan flyttas den först, annars byter den första fågeln art.
    const at = birds.findIndex((b) => b.species === id);
    const next = at >= 0 ? [birds[at]!, ...birds.filter((_, k) => k !== at)] : birds.map((b, k) => (k === 0 ? { ...b, species: id } : b));
    st.setBirds(birdLayers.map((l) => l.id), next);
  }, [config, editId, fagelParam, raceTemplate]);

  // Anatomi: djuplänk ?motiv=hjarta (eller heart, hjarna, lungor, hand, tander,
  // oga) väljer motivet när stilen har det.
  const motivParam = params.get("motiv");
  const motivDone = useRef(false);
  useEffect(() => {
    if (motivDone.current || editId || !config || !motivParam) return;
    const motif = motifFromParam(motivParam);
    if (!motif) {
      motivDone.current = true;
      return;
    }
    const st = useEditorStore.getState();
    const layers = st.templateLayers();
    const anatomyLayers = layers.filter((l) => l.type === "anatomy" && l.defaults.customerChoices !== false);
    // Mallen är inte inläst än: försök igen när den finns.
    if (!anatomyLayers.length) return;
    motivDone.current = true;
    st.setAnatomy(anatomyLayers.map((l) => l.id), { motif, noMotif: false });
  }, [config, editId, motivParam, raceTemplate]);

  // Platser: djuplänk ?plats=orebro-slott (eller svampen) väljer landmärket
  // när produkten har det.
  const platsParam = params.get("plats");
  const platsDone = useRef(false);
  useEffect(() => {
    if (platsDone.current || editId || !config || !platsParam) return;
    const place = placeFromParam(platsParam);
    if (!place) {
      platsDone.current = true;
      return;
    }
    const st = useEditorStore.getState();
    const placeLayers = st.templateLayers().filter((l) => l.type === "place" && l.defaults.customerChoices !== false);
    // Mallen är inte inläst än: försök igen när den finns.
    if (!placeLayers.length) return;
    platsDone.current = true;
    st.setPlace(placeLayers.map((l) => l.id), { place });
  }, [config, editId, platsParam, raceTemplate]);

  // Periodiska systemet: djuplänk ?namn=Alice (från sidan "Skriv ditt namn med
  // grundämnen") skriver namnet på tavlan.
  const namnParam = params.get("namn");
  const namnDone = useRef(false);
  useEffect(() => {
    if (namnDone.current || editId || !config || !namnParam) return;
    const name = nameFromParam(namnParam);
    if (!name) {
      namnDone.current = true;
      return;
    }
    const st = useEditorStore.getState();
    // Mallen är inte inläst än (eller saknar namnfältet): försök igen när den finns.
    if (!st.templateLayers().some((l) => l.id === CHEM_NAME_LAYER_ID && l.type === "text")) return;
    namnDone.current = true;
    st.setLayerText(CHEM_NAME_LAYER_ID, name, { fromLink: true });
  }, [config, editId, namnParam, raceTemplate]);

  // Låttavla: produktsidan bestämmer startläget (Låttext-tavla → låttext,
  // Vår låt → ljudvåg). Kunden kan sedan växla fritt i editorn.
  const songModeDone = useRef(false);
  useEffect(() => {
    if (songModeDone.current || editId || !config) return;
    const tpl = raceTemplate;
    if (!tpl?.productOptions.songOptions?.enabled) return;
    songModeDone.current = true;
    const mode = defaultModeForHandle(config.shopify_handle);
    useSongStore.getState().setMode(mode);
    const { layoutId, setLayoutId } = useEditorStore.getState();
    if (songModeOfLayout(tpl, config.product_type, layoutId) === mode) return;
    const first = layoutIdsForMode(tpl, config.product_type, mode)[0];
    if (first) setLayoutId(first);
  }, [config, editId, raceTemplate]);

  // Fortsätt där du slutade: den påbörjade tavlan sparas i kundens webbläsare.
  const draft = useDesignDraft({
    config,
    enabled: !editId && !loading,
    switchType: (type) => {
      const handle = config?.shopify_handle;
      if (handle && configs.some((c) => c.shopify_handle === handle && c.product_type === type)) onProductChange(handle, type);
    },
  });

  const handleAddToCart = async () => {
    if (!config || !size || !variant) return;
    if (isFreeform && !hasDesignContent()) {
      toast.error(t("cartAdd.freeformEmpty"), {
        description: t("cartAdd.freeformEmptyHint"),
      });
      return;
    }
    // Skyddsnät utöver disabled-knappen — designen får aldrig beställas
    // opersonaliserad (exempel-/defaultinnehåll i tryckfilen).
    if (blockReason) {
      if (blockHint) toast.error(blockHint);
      return;
    }
    const inIframe = window.self !== window.top;
    const designId = (crypto as any)?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    if (!template) return;

    // Drink-väljaren: kundvagnen ska få den VALDA drinkens huvudprodukt, inte
    // den sida kunden råkar stå på. Finns en dedikerad produkt för vald
    // contentVariant (handle = "<slug>-tavla") används den; annars sidans
    // handle. För icke-drinkmallar matchar inget → oförändrat beteende.
    const selectedVariantId = useEditorStore.getState().contentVariantId;
    let products = configs;
    if (mapsToOtherProduct(template)) {
      setIsPreparing(true);
      products = await productNames();
    }
    const dedicatedConfig = selectedVariantId
      ? products.find((c) => c.shopify_handle === `${selectedVariantId}-tavla`)
      : undefined;
    // Lopptavla: kundvagnen får produkten som matchar loppets kategori
    // (maraton → Maratontavla osv.), oavsett vilken produktsida kunden kom från.
    const isRaceTemplate = !!template.productOptions.raceOptions?.enabled;
    const raceState = useRaceStore.getState();
    const raceCategory = isRaceTemplate && raceState.route
      ? (raceState.source === "catalog"
          ? RACE_CATALOG.find((r) => r.id === raceState.raceId)?.category
          : undefined) ?? categoryForDistance(raceState.route.distanceKm)
      : null;
    const raceConfig = raceCategory
      ? products.find((c) => c.shopify_handle === productHandleForCategory(raceCategory))
      : undefined;
    // Låttavla: kundvagnen får produkten som hör till läget (ljudvåg → Vår
    // låt, låttext → Låttext-tavla), oavsett produktsida.
    const isSongTemplate = !!template.productOptions.songOptions?.enabled;
    const songState = useSongStore.getState();
    const songMode = isSongTemplate
      ? songModeOfLayout(template, config.product_type, useEditorStore.getState().layoutId) ?? songState.mode
      : "wave";
    const songConfig = isSongTemplate
      ? products.find(
          (c) => c.shopify_handle === productHandleForMode(songMode) && c.product_type === config.product_type,
        ) ?? products.find((c) => c.shopify_handle === productHandleForMode(songMode))
      : undefined;
    const effectiveHandle =
      raceConfig?.shopify_handle ?? songConfig?.shopify_handle ?? dedicatedConfig?.shopify_handle ?? config.shopify_handle;
    const effectiveTitle = raceConfig?.title ?? songConfig?.title ?? dedicatedConfig?.title ?? config.title;

    // Strip hidden layers from the template before snapshot/print so the
    // customer's "öga av"-val faktiskt syns i tryckfilen och kundvagnsbilden.
    const printableTemplate = buildPrintableTemplate(
      template,
      config.product_type,
      layoutId,
      orientation,
      hiddenLayerIds,
      isRaceTemplate ? raceState : null,
      inksIn(useInkStore.getState(), inkScope(config.shopify_handle, config.product_type, layoutId, orientation)),
    );
    const baseTemplateInput = {
      template: printableTemplate,
      locale: i18n.language,
      orientation,
      productType: config?.product_type,
      layoutId,
      contentVariantId: useEditorStore.getState().contentVariantId,
      size,
      layerValues,
      layerTransforms,
      whiteMarginEnabled,
      livePosterBgColor: posterBgColor,
      liveMapCenter: mapCenter,
      liveMapZoom: mapZoom,
      liveMapStyleId: mapStyleId,
      liveMapShape: mapShape,
      liveShowLabels: showLabels,
      liveText: text,
      liveTextFont: textFont,
      liveTextVisible: textVisible,
      // Gelatos canvas-filspec: wrap = djup + baksidesvik (3,4/4,0 cm) + 1,5 cm
      // bleed per sida. coordWrapCm = djupet (editorytan) för fullArea-layouter.
      wrapCm: isCanvas ? canvasWrapExtCm(canvasDepthCm) : 0,
      bleedCm: isCanvas ? CANVAS_BLEED_CM : 0,
      coordWrapCm: isCanvas ? canvasDepthCm : undefined,
      photoOverlays: useEditorStore.getState().getPhotoOverlays(),
      aiPhotoResults,
      aiPhotoSelectedRefUrl: useEditorStore.getState().aiPhotoSelectedRefUrl,
      aiPhotoOriginalUrls: useEditorStore.getState().aiPhotoOriginalUrls,
      race: isRaceTemplate ? raceRenderInput(raceLocaleFor(i18n.language)) : null,
      song: isSongTemplate ? songRenderInput() : null,
      birth: template.productOptions.birthOptions?.enabled ? birthRenderInput() : null,
    };

    setIsPreparing(true);
    // Tider per steg skickas med add_to_cart så att vi ser vad som tar tid
    // (granskningen 2 dec: cirka 12 sekunder på mobil).
    const tStart = performance.now();
    let printMs = 0;
    let thumbMs = 0;
    // Spara designen för "Redigera design" i kundvagnen parallellt med
    // tryckfilen. Misslyckas den får raden bara ingen redigera-länk.
    const snapshotSaved = saveDesignSnapshot(designId);
    let previewUrl = "";
    let printFileUrl = "";
    try {
      // 1) Print file via dispatcher (always full multi-layer composite).
      printFileUrl = await getPrintFileUrl({
        source: designSource,
        designId,
        templateInput: baseTemplateInput,
      });
      printMs = Math.round(performance.now() - tStart);

      // 2) Thumbnail for cart display — multi-layer snapshot WITH frame/wrap
      //    overlay so the cart preview matches the editor exactly. INGET
      //    vattenmärke här (Akrams beslut 2026-07-21): kundvagns-/orderbilden
      //    ska vara ren. Vattenmärket finns kvar i editor + mockups/3D.
      const thumbDataUrl = await renderTemplateSnapshot({
        ...baseTemplateInput,
        frameColor: !isCanvas ? frameColor : undefined,
        frameWidthCm: !isCanvas ? FRAME_WIDTH_CM : undefined,
        hangerColor: hangerColor ?? undefined,
        canvasWrap: isCanvas,
        acrylicCorners: config?.product_type === "acrylic",
      });
      previewUrl = await uploadCartPreview(thumbDataUrl, designId);
      thumbMs = Math.round(performance.now() - tStart) - printMs;
    } catch (err) {
      console.error("[print-pipeline] failed", err);
      const msg = err instanceof Error ? err.message : t("common.unknownError");
      track("order_failed", {
        step: printFileUrl ? "preview" : "print",
        reason: msg.slice(0, 160),
        handle: effectiveHandle,
        productType: config.product_type,
        size,
        ms: Math.round(performance.now() - tStart),
      });
      toast.error(t("cartAdd.prepareFailed"), { description: msg });
      setIsPreparing(false);
      return; // ABORT — do NOT add a broken item to the cart.
    } finally {
      setIsPreparing(false);
    }

    const properties: Record<string, string> = {
      // Synlig egenskap på kundens språk. Ordersystemet läser _orientation.
      [t("cartProps.orientation")]: t(orientation === "portrait" ? "orientation.portrait" : "orientation.landscape"),
      _map_style: mapStyleId,
      _map_center: `${mapCenter[1].toFixed(6)},${mapCenter[0].toFixed(6)}`,
      _map_zoom: mapZoom.toFixed(2),
      _size: size,
      _variant: variant,
      _bg_color: posterBgColor,
      _orientation: orientation,
      _product_handle: effectiveHandle,
      _product_type: config.product_type,
      _design_id: designId,
      _map_shape: mapShape,
      _show_labels: showLabels ? "true" : "false",
      _text_visible: textVisible ? "true" : "false",
      _text_font: textFont,
      _text: text,
      _design_source: designSource,
      _preview_image: previewUrl,
      _print_file_url: printFileUrl,
      _session_id: getSessionKey(),
    };
    if (await snapshotSaved) properties._edit_snapshot = "1";
    // Kartrutans bredd i editorn: med center/zoom räcker den för att återskapa
    // exakt det område kunden såg (support/omtryck).
    const firstMapValue = Object.values(layerValues ?? {}).find((v) => v?.kind === "map");
    if (firstMapValue && firstMapValue.kind === "map" && firstMapValue.viewWidthPx) {
      properties._map_view_w = String(Math.round(firstMapValue.viewWidthPx));
    }
    if (isRaceTemplate && raceState.route) {
      // Synligt i kundvagn/order — underlättar support.
      properties[t("cartProps.race")] = raceState.fields.title || (raceState.source === "gpx" ? t("cartProps.ownGpx") : "");
      properties._race_source = raceState.source ?? "";
      if (raceState.raceId) properties._race_id = raceState.raceId;
    }
    if (isSongTemplate && songState.song) {
      // Synligt i kundvagn/order — underlättar support.
      properties[t("cartProps.song")] = [songDisplayTitle(songState.song), songState.song.artist]
        .filter((x) => x && x.trim())
        .join(" – ");
      properties._song_source = songState.song.source;
      properties._song_mode = songMode;
    }

    // Molekyltavla: kundens molekyl (eller grundämne) synligt i kundvagn/order.
    const moleculeLayer = useEditorStore.getState().templateLayers().find((l) => l.type === "molecule");
    if (moleculeLayer && moleculeLayer.type === "molecule") {
      const md = moleculeDefaultsWithChoice(moleculeLayer, layerValues);
      const lang = moleculeLangFor(i18n.language);
      if (md.layout === "atom") properties[t("cartProps.element")] = moleculeTextFor("[[element]] ([[symbol]])", md, lang);
      else properties[t("cartProps.molecule")] = moleculeTextFor(md.layout === "pair" ? "[[name]] + [[secondname]]" : "[[name]]", md, lang);
    }

    // Faktaplansch: kundens art synlig i kundvagn/order. Dold kopia med artens
    // id: på en artsida (egen produkt med custom.template_slug) lägger temat
    // sidans produkt i kundvagnen bara när kunden har kvar sidans art.
    const species = shownSpecies(useEditorStore.getState().templateLayers(), layerValues);
    if (species) {
      properties[t("cartProps.species")] = species.names[speciesLangFor(i18n.language)];
      properties._species = species.id;
    }

    // Födelseblommor och landskapsblommor: namn, månad eller landskap och
    // blomma för personerna som tavlan visar.
    const flowerLayers = useEditorStore.getState().templateLayers();
    const people = flowersPeople(flowerLayers, layerValues);
    if (people) {
      const max = flowerLayers.find((l) => l.type === "flowers")?.defaults;
      const lang = speciesLangFor(i18n.language);
      const region = !!max && "source" in max && max.source === "region";
      const shownList = people.slice(0, max && "maxPeople" in max ? max.maxPeople : people.length);
      properties[t(region ? "cartProps.landskap" : "cartProps.flowers")] = shownList
        .map((p) => {
          const f = flowerFor(p, region ? "region" : "month", lang);
          return p.name.trim() ? `${p.name.trim()} (${f.sub}, ${f.name})` : `${f.sub} (${f.name})`;
        })
        .join(", ");
    }

    // Fångsttavla: fiskaren och fångsterna som tavlan visar.
    // Bara det som stilen visar (mallens exempelvärden i andra fält tas inte med).
    const catchLayersAll = useEditorStore.getState().templateLayers();
    const catchInfo = catchState(catchLayersAll, layerValues);
    if (catchInfo) {
      const lang = speciesLangFor(i18n.language);
      const used = catchFieldsUsed(catchLayersAll);
      const lines = shownCatches({ catches: catchInfo.catches, maxCatches: catchInfo.max }).map((c) =>
        [
          fishName(c.species, lang),
          used.has("weight") ? formatWeight(c.weight, lang) : "",
          used.has("length") ? formatLength(c.length, lang) : "",
          used.has("date") ? formatDate(c.date, lang) : "",
          used.has("place") ? c.place?.trim() : "",
        ]
          .filter(Boolean)
          .join(", "),
      );
      const who = used.has("angler") ? catchInfo.angler.trim() : "";
      properties[t("cartProps.catch")] = `${who ? `${who}: ` : ""}${lines.join(" | ")}`;
    }

    // Fågelplansch: fåglarna som tavlan visar, i ordning (på grenen med namnen).
    const birdsInfo = birdsState(catchLayersAll, layerValues);
    if (birdsInfo) {
      const lang = speciesLangFor(i18n.language);
      properties[t("cartProps.birds")] = shownBirds({ birds: birdsInfo.birds, maxBirds: birdsInfo.max })
        .map((b, i) => {
          const who = birdsInfo.named ? b.name?.trim() : "";
          return `${i + 1}. ${birdName(b.species, lang)}${who ? ` (${who})` : ""}`;
        })
        .join(", ");
    }

    // Anatomi: motivet, personerna eller pulsen som tavlan visar.
    const anatomyLang = speciesLangFor(i18n.language);
    const anatomyInfo = anatomyState(catchLayersAll, layerValues, anatomyLang);
    if (anatomyInfo && hasAnatomyFields(anatomyInfo.layer.defaults)) {
      const summary = anatomySummary(anatomyInfo.merged, anatomyLang);
      if (summary) properties[t("cartProps.anatomy")] = summary;
    }

    // Platser: landmärket och kundens egen händelse.
    const placeInfo = placeState(catchLayersAll, layerValues);
    if (placeInfo && hasPlaceFields(placeInfo.layer.defaults)) {
      properties[t("cartProps.place")] = placeSummary(placeInfo.merged, anatomyLang, orientation !== "landscape");
    }

    track("add_to_cart", {
      designId,
      handle: effectiveHandle,
      productType: config.product_type,
      size,
      variant,
      orientation,
      source: designSource,
      priceSek: currentPrice(),
      printMs,
      thumbMs,
    });

    // Resolve real variant ID (storlek + utförande + material). Fall back to a
    // fresh lookup if not yet cached (race when user clicks before the effect
    // resolves). Den cachade shopifyVariantId gäller sidans produkt; om vald
    // drink har en annan huvudprodukt måste vi slå upp DEN produktens variant.
    let variantGid = effectiveHandle === config.shopify_handle ? shopifyVariantId : null;
    if (!variantGid) {
      variantGid = await resolveShopifyVariantId(effectiveHandle, size, variant, config.product_type);
      if (variantGid && effectiveHandle === config.shopify_handle) setShopifyVariantId(variantGid);
    }

    if (inIframe) {
      // Temat lägger i varukorgen. Skicka exakt variant + material så att det
      // aldrig behöver gissa (Metallposter och Plexiglas delar storlek och
      // utförande — se variant-match.ts). Temat matchar själv på material om
      // variantId saknas.
      window.parent.postMessage(
        {
          type: "ADD_TO_CART",
          handle: effectiveHandle,
          size,
          variant,
          variantId: numericVariantId(variantGid),
          productTypeLabel: productTypeLabel(config.product_type),
          quantity: 1,
          properties,
          // Temat byter ut kundvagnsraden (?line=) bara när designen faktiskt
          // återställdes; annars läggs en ny rad till som vanligt.
          replaceLine: editRestored,
        },
        "*",
      );
      toast.success(t(editRestored ? "cartAdd.updated" : "cartAdd.added"));
      draft.forget();
      return;
    }

    if (!variantGid) {
      track("order_failed", { step: "variant", handle: effectiveHandle, productType: config.product_type, size, variant });
      toast.error(t("cartAdd.variantUnavailable"), {
        description: t("cartAdd.variantUnavailableHint", { size, variant, handle: effectiveHandle }),
      });
      return;
    }

    await addItem({
      variantId: variantGid,
      productTitle: effectiveTitle,
      variantTitle: `${size} · ${variant}`,
      imageUrl: previewUrl,
      price: { amount: String(currentPrice()), currencyCode: "SEK" },
      quantity: 1,
      attributes: Object.entries(properties).map(([key, value]) => ({ key, value: String(value) })),
    });
    draft.forget();
  };

  // Svaren från beställrutan ligger nu i designen: lägg den i varukorgen.
  useEffect(() => {
    if (!orderQueued) return;
    setOrderQueued(false);
    if (canAddToCart) void handleAddToCart();
    else handleBlockedClick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderQueued]);

  if (!loading && notFound) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center bg-background gap-2 p-6 text-center">
        <h2 className="text-lg font-semibold">{t("editorError.templateNotFoundTitle")}</h2>
        <p className="text-sm text-muted-foreground max-w-md">{t("editorError.templateNotFoundBody")}</p>
      </div>
    );
  }

  if (loading || !config) {
    // Startvyn medan mallen läses in, samma som i index.html.
    return <EditorSkeleton />;
  }

  const previewNode = (
    // relative-wrapper för Steg 1-CTA:n som ligger ovanpå förhandsvisningen
    // tills första fotot laddats upp (tratt-data: panelfliken hittas inte).
    <div className="relative w-full">
      <MapPreview
        frameColor={frameColor}
        frameWidthCm={FRAME_WIDTH_CM}
        hangerColor={hangerColor ?? undefined}
        wrapCm={canvasDepthCm}
        layersIncludeWrap={isCanvas && template?.canvasLayout?.coordSpace === "fullArea"}
      />
      <UploadFirstCta />
      <StartHereCta />
    </div>
  );


  // Fri frakt-tröskeln kommer från fraktpolicyn (SEK) och formateras i kundens
  // valuta med samma Shopify-rate som alla andra priser i editorn (formatPrice),
  // så beloppet är konsekvent med det kunden ser i övrigt. null (DK/FI) → dölj raden.
  // Visas bara när beloppet går att räkna om korrekt. Marknader med egen
  // valuta (Danmark, Finland) saknar växelkurs i editorn, och kassan räknar om
  // 599 kr med Shopifys dagskurs — då visar vi hellre ingen gräns än fel belopp.
  const freeShipThreshold = freeShippingThresholdSek(shopCtx.country);
  const freeShipDisplay =
    freeShipThreshold != null && hasKnownRate(shopCtx) ? formatPrice(freeShipThreshold, shopCtx) : undefined;
  // Vald drinks/generering-resultat: visa 👍/👎-feedback PROMINENT precis under
  // förhandsvisningen (i CTA-blocket, alltid synligt — ej gömt i mobil-drawern),
  // så vi faktiskt fångar om kunden gillar resultatet (Akram: gömd tidigare).
  const firstAiResult = Object.values(aiPhotoResults).find(Boolean) ?? null;
  // 👍/👎 gäller AI-bilder, inte kundens eget originalfoto.
  const feedbackAiResult =
    Object.entries(aiPhotoResults).find(
      ([id, url]) => !!url && !isAiPhotoOriginal(id, aiPhotoResults, aiPhotoOriginalUrls),
    )?.[1] ?? null;
  // "Byt stil" visas bara på stiliserings-mallar (removeBackground-lager där
  // kunden faktiskt väljer stil), INTE på face-swap (kung/drottning/husdjur =
  // subjectKind human/pet). OBS: antalet aiStyles duger EJ som signal — temat
  // injicerar DEFAULT_AI_STYLES i ALLA mallar (template-migrate.ts), så det är
  // >1 överallt. Det avgörande är att det finns ett removeBackground-lager.
  const hasStyleLayer = templateLayers().some(
    (l) => l.type === "aiPhoto" && l.defaults.subjectKind === "removeBackground",
  );
  // Fotot räcker för de tavlor som inte görs om av AI.
  const photoLayers = templateLayers().filter((l) => l.type === "photo");
  const isRace = Boolean(template?.productOptions.raceOptions?.enabled);
  const photoDone = !isRace && photoLayers.length > 0 && photoLayers.every((l) => !!photoSources[l.id]);
  const examplesLeft = blockReason === "exampleTexts" || (isFreeform && orderSheet !== null);
  const hasTextTab = templateLayers().some((l) => l.type === "text" && !l.locks.content);
  const ctaNode = (
    <div className="w-full">
      {(firstAiResult || photoDone) && (
        <div className="px-4 pt-3 pb-3 space-y-2">
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Check className="h-4 w-4 text-green-600" />
            {t("result.done", { defaultValue: "Done! Here's your poster." })}
          </p>
          <div className="flex flex-wrap gap-2">
            {examplesLeft && hasTextTab && (
              <Button type="button" size="sm" className="gap-1.5" onClick={() => openSection("text")}>
                <Type className="h-3.5 w-3.5" />
                {t("result.writeText")}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => openSection(firstAiResult && !photoDone ? "forvandling" : "bild")}
            >
              <Upload className="h-3.5 w-3.5" />
              {t("result.changePhoto", { defaultValue: "Change photo" })}
            </Button>
            {hasStyleLayer && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => openSection("forvandling")}
              >
                <Palette className="h-3.5 w-3.5" />
                {t("result.changeStyle", { defaultValue: "Change style" })}
              </Button>
            )}
          </div>
        </div>
      )}
      {/* Beställraden direkt under tavlan och flikarna. Förut låg leverans och
          kampanj emellan, så att knappen hamnade nedanför telefonens skärm. */}
      <StickyCta
        price={displayPrice}
        compareAtPrice={compareAtDisplay}
        salePercent={salePct}
        summary={summary}
        loading={isAdding || isPreparing}
        loadingText={isPreparing ? t("cart.preparing") : undefined}
        blocked={!canAddToCart && !orderSheet}
        blockedHint={blockHint}
        onOrder={handleOrder}
        showCartHint={showCartHint}
        isUpdate={editRestored}
      />
      {shopCtx.reviewCount ? (
        <ReviewBadge
          rating={shopCtx.reviewRating ?? 0}
          count={shopCtx.reviewCount}
          className="mt-2"
        />
      ) : null}
      <DeliveryTrustRow
        productType={config.product_type}
        country={shopCtx.country}
        freeShippingDisplay={freeShipDisplay}
      />
      {compareAtDisplay && (
        <div className="mx-4 mb-2 rounded-md bg-red-50 border border-red-200 px-3 py-1.5 text-center text-xs font-semibold text-red-700">
          {t(saleCampaignKey(), { pct: salePct })}
        </div>
      )}
      {feedbackAiResult && (
        <GenerationFeedback resultUrl={feedbackAiResult} className="mx-4 mt-3 mb-2" />
      )}
      <OrderSheetDialog
        sheet={orderSheet}
        open={sheetOpen}
        price={displayPrice}
        maxChars={config.text_config?.maxChars ?? 160}
        onSubmit={submitSheet}
        onClose={() => {
          track("order_sheet_closed", { handle: config.shopify_handle });
          setSheetOpen(false);
        }}
        onEditSky={() => {
          setSheetOpen(false);
          openSection("stjarnhimmel");
        }}
      />
    </div>
  );

  const standalone = window.self === window.top;
  return (
    <div className="flex flex-col bg-background">
      {/* Top bar (only outside iframe) */}
      {standalone && (
        <header className="border-b bg-background sticky top-0 z-30">
          <div className="px-4 py-3 flex items-center justify-between">
            <h1 className="font-serif-display text-xl md:text-2xl font-semibold">{config.title}</h1>
            <CartDrawer />
          </div>
        </header>
      )}

      {draft.notice && (
        <DraftNoticeBar notice={draft.notice} onResume={draft.resume} onStartOver={() => void draft.startOver()} onDismiss={draft.dismiss} />
      )}

      <EditorShell
        configs={configs}
        activeHandle={config.shopify_handle}
        activeProductType={config.product_type}
        onProductChange={onProductChange}
        preview={previewNode}
        cta={ctaNode}
      />

      {/* Mockup gallery */}
      <MockupGallery />

      {/* Prenumerant-gate (Fas 4): e-postdialog efter första gratisgenereringen */}
      <SubscriberGateDialog />
    </div>
  );
}
