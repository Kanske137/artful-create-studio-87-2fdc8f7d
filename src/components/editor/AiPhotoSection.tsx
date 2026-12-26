// Customer-side face-swap section. One instance per `aiPhoto` layer.
//
// Three modes (driven by layer.defaults.subjectKind):
//   "human"            → admin reference + customer face → cdingram/face-swap
//   "pet"              → admin reference + customer pet  → Nano Banana 2
//   "removeBackground" → no reference; customer photo gets background removed
//                        and a colorful watercolor/dot ring around the
//                        subject. Customer can additionally pick one of the
//                        template's enabled AI style presets and that style
//                        is applied to the SUBJECT only — the background
//                        stays white-with-dots regardless of style.
//
// Results are cached in localStorage keyed by (layerId, faceHash, refSlot)
// where refSlot is the admin reference URL for human/pet, and a synthetic
// "no-ref::style:<id>" string for removeBackground so each style picks
// caches separately.
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ImageIcon, Loader2, Sparkles, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useEditorStore } from "@/stores/editorStore";
import { useAiBusyStore } from "@/stores/aiBusyStore";
import { supabase } from "@/integrations/supabase/client";
import { uploadCartPreview, uploadPrintFileBlob } from "@/lib/upload-preview";
import { ORIGINAL_STYLE_ID, isAiPhotoOriginal, prepareOriginalUpload } from "@/lib/ai-photo-original";
import { checkPhoto, queueAutoCreate, takeAutoCreate } from "@/lib/auto-create";
import { getSessionKey, track } from "@/lib/analytics";
import {
  ensureSubscriberGatePassed,
  invokeWithSubscriberGate,
  markFreeGenerationUsed,
} from "@/lib/subscriber-gate";
import { hashFile, lookupUploadHash, rememberUploadHash } from "@/lib/ai-cache-storage";
import type { TemplateLayer, AiStylePreset } from "@/lib/template-schema";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { AiProgress } from "./AiProgress";
import { invalidatePreviousResults, PreviousResults, PreviousUploads } from "./PreviousResults";
import { AI_ENGINE_OVERRIDE } from "@/lib/portrait-engine";

type AiPhotoLayer = Extract<TemplateLayer, { type: "aiPhoto" }>;

interface Props {
  layer: AiPhotoLayer;
  /** Heading shown when there are multiple aiPhoto layers in one template. */
  heading?: string | null;
  /** Template-level AI style presets. Only `enabled !== false` ones are shown,
   *  and only when the layer is in "removeBackground" mode. */
  aiStylePresets?: AiStylePreset[];
}

const ACCEPT = "image/jpeg,image/png,image/webp,image/heic";
const MAX_BYTES = 25 * 1024 * 1024;

// Subject hints moved to i18n (aiPhoto.subjectHint*).

// Admin-test: ?aiEngine=nbpro|nb2|seedream|current (se lib/portrait-engine).
// Motorn ingår i cache-nyckeln så att samma foto kan jämföras mellan motorerna.

/** Cache slot used in place of the admin reference URL for removeBackground.
 *  Including the style id keeps each style pick cached separately. When
 *  simpleStyleMode is on we append a tag so simple-mode results don't collide
 *  with legacy results for the same style id. */
function refSlotFor(
  subjectKind: string,
  refUrl: string | null,
  styleId: string | null,
  simpleMode?: boolean,
  wholeImage?: boolean,
  sceneMode?: boolean,
): string {
  if (subjectKind === "removeBackground") {
    let base = `no-ref::style:${styleId ?? "none"}`;
    if (sceneMode) return `${base}::scene:1`;
    if (simpleMode) base += `::simple:1`;
    if (wholeImage) base += `::whole:1`;
    return base;
  }
  const slot = refUrl ?? "";
  return subjectKind === "human" && AI_ENGINE_OVERRIDE ? `${slot}::engine:${AI_ENGINE_OVERRIDE}` : slot;
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(new Error("blobToDataUrl failed"));
    r.readAsDataURL(blob);
  });
}

export function AiPhotoSection({ layer, heading, aiStylePresets }: Props) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const sources = useEditorStore((s) => s.aiPhotoSources);
  const results = useEditorStore((s) => s.aiPhotoResults);
  const setAiPhotoSource = useEditorStore((s) => s.setAiPhotoSource);
  const setAiPhotoHash = useEditorStore((s) => s.setAiPhotoHash);
  const setAiPhotoUploadedUrl = useEditorStore((s) => s.setAiPhotoUploadedUrl);
  const setAiPhotoResult = useEditorStore((s) => s.setAiPhotoResult);
  const clearAiPhoto = useEditorStore((s) => s.clearAiPhoto);
  const addFaceSwapToCache = useEditorStore((s) => s.addFaceSwapToCache);
  const getCachedFaceSwap = useEditorStore((s) => s.getCachedFaceSwap);
  const aiPhotoSelectedRefUrl = useEditorStore((s) => s.aiPhotoSelectedRefUrl);
  const setAiPhotoSelectedRef = useEditorStore((s) => s.setAiPhotoSelectedRef);
  const aiPhotoOriginalUrls = useEditorStore((s) => s.aiPhotoOriginalUrls);
  // Subscribe to the cache so thumbnails re-render when new swaps complete.
  const faceSwapCache = useEditorStore((s) => s.faceSwapCache);
  void faceSwapCache;

  const source = sources[layer.id];
  const result = results[layer.id] ?? null;
  const subjectKind = layer.defaults.subjectKind ?? "human";
  const swapPrompt = layer.defaults.swapPrompt;
  const isRemoveBg = subjectKind === "removeBackground";

  // Resolve admin-configured reference subjects. Falls back to the legacy
  // single `referenceImageUrl` so old templates keep working unchanged.
  const allReferenceImages = (() => {
    const list = layer.defaults.referenceImages ?? [];
    if (list.length > 0) return list;
    if (layer.defaults.referenceImageUrl) {
      return [{ id: "legacy", url: layer.defaults.referenceImageUrl, label: undefined, orientation: "any" as const }];
    }
    return [];
  })();

  // Filter by current canvas orientation. Refs tagged "any" (or missing the
  // field on legacy data) show in both. The face-swap cache is already keyed
  // by refUrl, so flipping orientation → different refUrl → automatically
  // either re-uses a cached swap or shows the unswapped landscape/portrait ref.
  const editorOrientation = useEditorStore((s) => s.orientation);
  const referenceImages = allReferenceImages.filter((r) => {
    const o = (r as { orientation?: string }).orientation ?? "any";
    return o === "any" || o === editorOrientation;
  });
  const showSubjectPicker = !isRemoveBg && referenceImages.length >= 2;

  // Customer-selected reference. Defaults to the first one on mount/change.
  const selectedRefUrlFromStore = aiPhotoSelectedRefUrl[layer.id] ?? null;
  const selectedRef =
    referenceImages.find((r) => r.url === selectedRefUrlFromStore) ?? referenceImages[0] ?? null;
  const refUrl = selectedRef?.url ?? layer.defaults.referenceImageUrl ?? null;

  useEffect(() => {
    // Initialize / heal the store's selection when references or orientation change.
    if (isRemoveBg) return;
    if (referenceImages.length === 0) return;
    const stored = aiPhotoSelectedRefUrl[layer.id];
    if (!stored || !referenceImages.some((r) => r.url === stored)) {
      setAiPhotoSelectedRef(layer.id, referenceImages[0].url);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layer.id, isRemoveBg, editorOrientation, referenceImages.map((r) => r.url).join("|")]);

  // Sync the visible swap result to whatever reference subject is currently
  // selected. If we have a cached swap for (face, ref) → show it instantly.
  // Otherwise clear the stale result so the editor falls back to the newly
  // selected reference image (the customer can then tap "Skapa" to swap).
  useEffect(() => {
    if (isRemoveBg) return;
    if (!refUrl) return;
    const hash = source?.hash;
    if (!hash) return;
    const slot = refSlotFor(subjectKind, refUrl, null);
    const cached = getCachedFaceSwap(layer.id, hash, slot);
    if (cached) {
      if (results[layer.id] !== cached) setAiPhotoResult(layer.id, cached);
    } else if (results[layer.id]) {
      setAiPhotoResult(layer.id, "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layer.id, isRemoveBg, refUrl, source?.hash, subjectKind]);

  // Style picker state — only relevant for removeBackground mode.
  const visibleStyles = (aiStylePresets ?? []).filter((p) => p.enabled !== false);
  const [selectedStyleId, setSelectedStyleId] = useState<string | null>(null);
  // Speglar valet så att en pågående uppladdning av originalfotot ser det
  // senaste valet (kunden kan byta stil medan fotot laddas upp).
  const selectedStyleRef = useRef<string | null>(null);
  const selectStyle = (id: string | null) => {
    selectedStyleRef.current = id;
    setSelectedStyleId(id);
  };
  // Originalfoto: sista rutan i stilväljaren. Kundens foto trycks som det är,
  // utan AI (fullupplöst uppladdning, ingen generering, inget vattenmärke).
  const offerOriginal = isRemoveBg && visibleStyles.length > 1;
  const isOriginalSelected = offerOriginal && selectedStyleId === ORIGINAL_STYLE_ID;
  const originalUrl = aiPhotoOriginalUrls[layer.id] ?? null;
  const [preparingOriginal, setPreparingOriginal] = useState(false);
  const originalJobRef = useRef<File | null>(null);
  // Den valda stilens (eller referensens) sparade bild för det här fotot. Knappen
  // skapar en ny bild bara när den redan visas (ny variant); annars används den
  // sparade bilden, så ett stilbyte fram och tillbaka aldrig kostar en ny generering.
  const selectedCachedUrl = (() => {
    const h = source?.hash;
    if (!h) return null;
    const slot = refSlotFor(
      subjectKind,
      refUrl,
      selectedStyleId,
      isRemoveBg && layer.defaults.simpleStyleMode === true,
      isRemoveBg && layer.defaults.wholeImage === true,
      isRemoveBg && layer.defaults.sceneMode === true,
    );
    return getCachedFaceSwap(layer.id, h, slot);
  })();
  const showingSelectedCached = !!result && !!selectedCachedUrl && result === selectedCachedUrl;

  // Auto-select the first available style when none is picked yet (the
  // "Ingen stil"/no-style option has been removed — customers must pick one).
  useEffect(() => {
    if (!isRemoveBg) return;
    if (selectedStyleId) return;
    if (visibleStyles.length === 0) return;
    // Återöppnad design som visar originalfotot → Originalfoto markerat.
    if (offerOriginal && isAiPhotoOriginal(layer.id, results, aiPhotoOriginalUrls)) {
      selectStyle(ORIGINAL_STYLE_ID);
      return;
    }
    selectStyle(visibleStyles[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRemoveBg, selectedStyleId, visibleStyles]);

  // Visar kundens originalfoto. Laddas upp i full upplösning en gång per foto
  // (utskriften behöver hela filen, inte förhandsvisningens förminskning).
  const applyOriginal = async () => {
    const known = useEditorStore.getState().aiPhotoOriginalUrls[layer.id];
    if (known) {
      setAiPhotoResult(layer.id, known);
      return;
    }
    const file = source?.file;
    if (!file) return;
    if (originalJobRef.current === file) return; // redan på väg upp
    originalJobRef.current = file;
    setPreparingOriginal(true);
    try {
      const { blob, ext } = await prepareOriginalUpload(file);
      const id = `original-${(crypto as { randomUUID?: () => string }).randomUUID?.() ?? Date.now()}`;
      const url = await uploadPrintFileBlob(blob, id, ext);
      const st = useEditorStore.getState();
      // Kunden kan ha bytt foto medan fotot laddades upp.
      if (st.aiPhotoSources[layer.id]?.file !== file) return;
      st.setAiPhotoOriginalUrl(layer.id, url);
      if (selectedStyleRef.current === ORIGINAL_STYLE_ID) st.setAiPhotoResult(layer.id, url);
    } catch (e) {
      console.error("[AiPhoto] original upload failed", e);
      toast.error(t("ai.uploadFailed"));
    } finally {
      if (originalJobRef.current === file) originalJobRef.current = null;
      setPreparingOriginal(false);
    }
  };

  // Nytt foto medan Originalfoto är valt → visa det direkt, utan knapptryck.
  useEffect(() => {
    if (!isOriginalSelected || !source?.file) return;
    void applyOriginal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source?.file]);

  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<string | null>(null);
  // Human kör hybrid-kedjan cdingram → NB2 i 4K (~11s + ~35s + overhead);
  // pet är ett NB2 4K-anrop (~35-40s); removeBackground går oftast flux-vägen
  // (~25s). 4K sedan 2026-08-09 — tryckkvalitet stora format + digitalt.
  const expectedSeconds = subjectKind === "human" ? 60 : subjectKind === "pet" ? 45 : 25;

  // Hash the face photo whenever it changes.
  useEffect(() => {
    if (!source?.file || source.hash) return;
    let cancelled = false;
    hashFile(source.file)
      .then((h) => { if (!cancelled) setAiPhotoHash(layer.id, h); })
      .catch((e) => console.warn("[AiPhoto] hashFile failed", e));
    return () => { cancelled = true; };
  }, [source?.file, source?.hash, layer.id, setAiPhotoHash]);

  const onFiles = (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    if (!f.type.match(/^image\//)) {
      toast.error(t("photo.errorOnlyImages"));
      return;
    }
    if (f.size > MAX_BYTES) {
      toast.error(t("photo.errorTooLarge"), { description: t("photo.errorTooLargeHint") });
      return;
    }
    queueAutoCreate(f);
    setAiPhotoSource(layer.id, f, URL.createObjectURL(f));
  };

  const ensureUploadedUrl = async (): Promise<string | null> => {
    if (source?.uploadedUrl) return source.uploadedUrl;
    if (!source?.file) return null;
    try {
      const dataUrl = await blobToDataUrl(source.file);
      const designId = `face-${(crypto as { randomUUID?: () => string }).randomUUID?.() ?? Date.now()}`;
      const url = await uploadCartPreview(dataUrl, designId);
      setAiPhotoUploadedUrl(layer.id, url);
      return url;
    } catch (e) {
      console.error("[AiPhoto] upload failed", e);
      toast.error(t("ai.uploadFailed"));
      return null;
    }
  };

  const ensureHash = async (): Promise<string | null> => {
    if (source?.hash) return source.hash;
    if (!source?.file) return null;
    try {
      const h = await hashFile(source.file);
      setAiPhotoHash(layer.id, h);
      return h;
    } catch {
      return null;
    }
  };

  const runSwap = async (opts: { force?: boolean } = {}) => {
    // Originalfoto genereras aldrig (knappen visas inte, men för säkerhets skull).
    if (selectedStyleRef.current === ORIGINAL_STYLE_ID) return;
    // human/pet need a reference image; removeBackground does NOT.
    if (!isRemoveBg && !refUrl) {
      toast.error(t("aiPhoto.missingReference"));
      return;
    }
    if (!source?.file) {
      toast.error(t("ai.uploadFirstShort"));
      return;
    }
    // Gate-pre-flight FÖRE busy-overlayen: dialogen ska aldrig tävla med
    // spinnern, och flödet fortsätter automatiskt efter registrering.
    if (!(await ensureSubscriberGatePassed())) return;
    setBusy(true);
    setStage(t("ai.stagePrep"));
    const jobId = `ai-photo:${layer.id}`;
    const { startAiJob, updateAiJobStage, endAiJob } = useAiBusyStore.getState();
    startAiJob(jobId, { label: t("ai.creatingImage"), expectedSeconds, stage: t("ai.stagePrep") });
    try {
      const hash = await ensureHash();
      const simpleStyleMode = isRemoveBg && layer.defaults.simpleStyleMode === true;
      const wholeImage = isRemoveBg && layer.defaults.wholeImage === true;
      const sceneMode = isRemoveBg && layer.defaults.sceneMode === true;
      const cacheRefSlot = refSlotFor(
        subjectKind,
        refUrl,
        selectedStyleId,
        simpleStyleMode,
        wholeImage,
        sceneMode,
      );
      // Only use cache when the user hasn't explicitly asked for a regenerate.
      if (!opts.force && hash) {
        const cached = getCachedFaceSwap(layer.id, hash, cacheRefSlot);
        if (cached) {
          setAiPhotoResult(layer.id, cached);
          toast.success(t("aiPhoto.ready"));
          return;
        }
      }
      setStage(t("ai.stageUpload"));
      updateAiJobStage(jobId, t("ai.stageUpload"));
      const faceImageUrl = await ensureUploadedUrl();
      if (!faceImageUrl) return;
      if (hash) rememberUploadHash(faceImageUrl, hash);
      const designId = `swap-${(crypto as { randomUUID?: () => string }).randomUUID?.() ?? Date.now()}`;

      const selectedPreset = isRemoveBg && selectedStyleId
        ? visibleStyles.find((p) => p.id === selectedStyleId) ?? null
        : null;

      console.info("[AiPhoto] invoking face-swap", {
        layerId: layer.id,
        referenceImageUrl: refUrl,
        faceImageUrl,
        subjectKind,
        removeBackgroundStyleId: selectedPreset?.id ?? null,
        simpleStyleMode,
        force: !!opts.force,
      });
      // Layer aspect ratio (visual width / height in CM) — passed to the
      // edge function so Nano Banana can try to render the removeBackground
      // output in the same shape as the layer it will land in. Best-effort
      // only; the real safety net is contain-rendering on the client.
      const { size: editorSize, orientation: editorOrientation } =
        useEditorStore.getState();
      let targetAspectRatio: number | null = null;
      if (editorSize && layer.wPct > 0 && layer.hPct > 0) {
        const m = editorSize.match(/(\d+)\s*x\s*(\d+)/i);
        if (m) {
          const a = parseInt(m[1], 10);
          const b = parseInt(m[2], 10);
          // size is "WxH" in cm. orientation flips which dimension is wider.
          const [canvasW, canvasH] =
            editorOrientation === "portrait"
              ? [Math.min(a, b), Math.max(a, b)]
              : [Math.max(a, b), Math.min(a, b)];
          const layerWcm = (layer.wPct / 100) * canvasW;
          const layerHcm = (layer.hPct / 100) * canvasH;
          if (layerWcm > 0 && layerHcm > 0) {
            targetAspectRatio = layerWcm / layerHcm;
          }
        }
      }

      // Human-hybriden (~50s) och pet-4K (~40s) tar upp mot en minut —
      // informera kunden om väntetiden i stället för att undersälja den.
      const createStage =
        subjectKind === "human" || subjectKind === "pet" ? t("ai.stageCreateLong") : t("ai.stageCreate");
      setStage(createStage);
      updateAiJobStage(jobId, createStage);
      const res = await invokeWithSubscriberGate<{
        printFileUrl?: string;
        error?: string;
        fallback?: boolean;
        userMessage?: string;
        usedReferenceImageUrl?: string;
        usedFaceImageUrl?: string;
        replicateOutputUrl?: string;
      }>("replicate-face-swap", {
        referenceImageUrl: refUrl,
        faceImageUrl,
        prompt: swapPrompt,
        subjectKind,
        designId,
        sessionKey: getSessionKey(),
        removeBackgroundStyleId: selectedPreset?.id ?? null,
        removeBackgroundStylePrompt: selectedPreset?.prompt ?? null,
        // Svenska originalnamnet: funktionen tolkar stilnamnet (t.ex. "akvarell").
        removeBackgroundStyleLabel: selectedPreset?.sourceLabel ?? selectedPreset?.label ?? null,
        targetAspectRatio,
        backdropColor: layer.defaults.backdropColor ?? null,
        fillFrame: layer.defaults.fillFrame ?? null,
        preserveSubjectColors: layer.defaults.preserveSubjectColors ?? null,
        fluxStylePrompt: layer.defaults.fluxStylePrompt ?? null,
        simpleStyleMode,
        wholeImage,
        sceneMode,
        vehicleKind: sceneMode ? (layer.defaults.vehicleKind ?? "car") : null,
        styleInstruction: selectedPreset?.styleInstruction ?? null,
        humanEngine: subjectKind === "human" ? AI_ENGINE_OVERRIDE : null,
      });
      if (res.handled) return;
      const { data, error } = res;
      if (error) throw error;
      setStage(t("ai.stageFetch"));
      updateAiJobStage(jobId, t("ai.stageFetch"));
      const payload = data as {
        printFileUrl?: string;
        error?: string;
        fallback?: boolean;
        userMessage?: string;
        usedReferenceImageUrl?: string;
        usedFaceImageUrl?: string;
        replicateOutputUrl?: string;
      };
      if (payload?.error) {
        const friendly = payload.userMessage ?? t("aiPhoto.friendlyFailed");
        toast.error(t("aiPhoto.failed"), { description: friendly });
        return;
      }
      const printFileUrl = payload?.printFileUrl;
      if (!printFileUrl) throw new Error(t("ai.noResult"));
      console.info("[AiPhoto] face-swap result", {
        layerId: layer.id,
        printFileUrl,
        replicateOutputUrl: payload.replicateOutputUrl,
        usedReferenceImageUrl: payload.usedReferenceImageUrl,
        usedFaceImageUrl: payload.usedFaceImageUrl,
      });
      setAiPhotoResult(layer.id, printFileUrl);
      if (hash) addFaceSwapToCache(layer.id, hash, cacheRefSlot, printFileUrl);
      markFreeGenerationUsed();
      invalidatePreviousResults({
        output_image_url: printFileUrl,
        subject_kind: subjectKind,
        reference_image_url: isRemoveBg ? null : refUrl ?? null,
        input_image_url: faceImageUrl,
        style_id: selectedPreset?.id ?? null,
        style_label: selectedPreset?.label ?? null,
      });
      toast.success(t("aiPhoto.ready"));
    } catch (e) {
      const msg = e instanceof Error ? e.message : t("common.unknownError");
      console.error("[AiPhoto] swap failed", e);
      toast.error(t("aiPhoto.failed"), { description: msg });
    } finally {
      setBusy(false);
      setStage(null);
      endAiJob(jobId);
    }
  };

  // Bilden skapas direkt när kunden har valt ett foto. Är fotot litet eller
  // suddigt får hon ett råd först och trycker Skapa själv.
  const sourceFile = source?.file ?? null;
  const readyToCreate = isRemoveBg ? !!selectedStyleId || visibleStyles.length === 0 : !!refUrl;
  const runSwapRef = useRef(runSwap);
  runSwapRef.current = runSwap;
  useEffect(() => {
    if (!sourceFile || !readyToCreate || busy) return;
    const next = takeAutoCreate(sourceFile);
    if (!next || isOriginalSelected) return;
    void checkPhoto(sourceFile, (key, q) => toast.warning(t(key, { width: q.width, height: q.height }))).then((good) => {
      if (next !== "create" || !good) return;
      // Kunden kan ha bytt foto eller valt Originalfoto under kontrollen.
      if (useEditorStore.getState().aiPhotoSources[layer.id]?.file !== sourceFile) return;
      track("ai_auto_create", { layerId: layer.id, subjectKind });
      void runSwapRef.current();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceFile, readyToCreate]);

  // Disabled state for the create button. Reference image is only required
  // for non-removeBackground modes.
  const disabledCreate = !source || busy || (!isRemoveBg && !refUrl);

  return (
    <div className="space-y-3">
      {heading && (
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-foreground">
          {heading}
        </h4>
      )}

      {/* Stegindikator — gör flödet självklart, särskilt på mobil. */}
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
        {t(isRemoveBg && visibleStyles.length > 1 ? "steps.flowStyle" : "steps.flow")}
      </p>

      {!isRemoveBg && !refUrl && (
        <p className="text-xs text-destructive">
          {t("aiPhoto.notConfigured")}
        </p>
      )}

      {showSubjectPicker && (
        <div className="space-y-2">
          <Label className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {t("aiPhoto.chooseSubject")}
          </Label>
          <div className="grid grid-cols-3 gap-2">
            {referenceImages.map((r) => {
              const isActive = (selectedRef?.url ?? null) === r.url;
              const cachedUrl = source?.hash
                ? getCachedFaceSwap(layer.id, source.hash, refSlotFor(subjectKind, r.url, null))
                : null;
              const thumbSrc = cachedUrl ?? r.url;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setAiPhotoSelectedRef(layer.id, r.url)}
                  className={cn(
                    "relative aspect-square rounded-xl overflow-hidden ring-1 ring-border bg-muted transition hover:-translate-y-0.5",
                    isActive && "ring-2 ring-primary",
                  )}
                >
                  <img src={thumbSrc} alt={r.label ?? ""} className="w-full h-full object-cover" />
                  {cachedUrl && (
                    <span className="absolute top-1 right-1 bg-primary text-primary-foreground text-[9px] font-semibold px-1.5 py-0.5 rounded-full leading-none">
                      ✓
                    </span>
                  )}
                  {r.label && (
                    <span className="absolute bottom-0 inset-x-0 bg-background/85 backdrop-blur-sm text-[10px] py-1 text-center font-medium">
                      {r.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Stilväljaren först (före uppladdningen): kunden väljer stil och laddar sedan upp fotot. */}
      {isRemoveBg && visibleStyles.length > 1 && (
        <div className="space-y-2">
          <Label className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {t("aiPhoto.chooseStyle")}
          </Label>
          <div className="grid grid-cols-3 gap-2">
            {visibleStyles.map((p) => {
              const isActive = selectedStyleId === p.id;
              const simpleStyleMode = layer.defaults.simpleStyleMode === true;
              const wholeImage = layer.defaults.wholeImage === true;
              const sceneMode = layer.defaults.sceneMode === true;
              const cachedUrl = source?.hash
                ? getCachedFaceSwap(layer.id, source.hash, refSlotFor("removeBackground", null, p.id, simpleStyleMode, wholeImage, sceneMode))
                : null;
              const thumbSrc = cachedUrl ?? p.thumbnailUrl ?? null;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={busy}
                  aria-pressed={isActive}
                  onClick={() => {
                    if (busy) return;
                    selectStyle(p.id);
                    if (cachedUrl) setAiPhotoResult(layer.id, cachedUrl);
                  }}
                  className={cn(
                    "relative aspect-square rounded-xl overflow-hidden ring-1 ring-border bg-muted transition hover:-translate-y-0.5 disabled:opacity-50 disabled:translate-y-0 disabled:cursor-not-allowed",
                    isActive && "ring-2 ring-primary",
                  )}
                >
                  {thumbSrc ? (
                    <img src={thumbSrc} alt={p.label} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-muted to-accent/30 flex items-center justify-center">
                      <Sparkles className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                  {cachedUrl && (
                    <span className="absolute top-1 right-1 bg-primary text-primary-foreground text-[9px] font-semibold px-1.5 py-0.5 rounded-full leading-none">
                      ✓
                    </span>
                  )}
                  <span className="absolute bottom-0 inset-x-0 bg-background/85 backdrop-blur-sm text-[10px] py-1 text-center font-medium">
                    {p.label}
                  </span>
                </button>
              );
            })}
            {offerOriginal && (
              <button
                type="button"
                disabled={busy || preparingOriginal}
                aria-pressed={isOriginalSelected}
                data-testid="ai-photo-original"
                onClick={() => {
                  if (busy || preparingOriginal) return;
                  selectStyle(ORIGINAL_STYLE_ID);
                  track("ai_style_original", { layerId: layer.id });
                  void applyOriginal();
                }}
                className={cn(
                  "relative aspect-square rounded-xl overflow-hidden ring-1 ring-border bg-muted transition hover:-translate-y-0.5 disabled:opacity-50 disabled:translate-y-0 disabled:cursor-not-allowed",
                  isOriginalSelected && "ring-2 ring-primary",
                )}
              >
                {source?.previewUrl ?? originalUrl ? (
                  <img
                    src={(source?.previewUrl ?? originalUrl) as string}
                    alt={t("aiStyle.original")}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-muted to-accent/30 flex items-center justify-center">
                    <ImageIcon className="h-5 w-5 text-muted-foreground" />
                  </div>
                )}
                {preparingOriginal ? (
                  <span className="absolute inset-0 flex items-center justify-center bg-background/60">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </span>
                ) : (
                  originalUrl && (
                    <span className="absolute top-1 right-1 bg-primary text-primary-foreground text-[9px] font-semibold px-1.5 py-0.5 rounded-full leading-none">
                      ✓
                    </span>
                  )
                )}
                <span className="absolute bottom-0 inset-x-0 bg-background/85 backdrop-blur-sm text-[10px] py-1 text-center font-medium">
                  {t("aiStyle.original")}
                </span>
              </button>
            )}
          </div>
          {!isOriginalSelected && (
            <p className="text-[10px] text-muted-foreground">
              {layer.defaults.sceneMode === true
                ? t("aiPhoto.styleHintScene")
                : layer.defaults.wholeImage === true
                  ? t("aiPhoto.styleHintWholeImage")
                  : t("aiPhoto.styleHintBackgroundOnly")}
            </p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <Label className="text-[11px] uppercase tracking-wider text-muted-foreground">
          {t("aiPhoto.yourImage")}
        </Label>
        {!source ? (
          <button
            type="button"
            onClick={() => {
              track("photo_picker_opened");
              inputRef.current?.click();
            }}
            className={cn(
              "w-full h-28 rounded-2xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-1.5 transition hover:bg-accent/30",
            )}
          >
            <Upload className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm font-medium">{t("photo.uploadCta")}</span>
            <span className="text-[10px] text-muted-foreground px-3 text-center">
              {subjectKind === "pet"
                ? t("aiPhoto.subjectHintPet")
                : subjectKind === "removeBackground"
                  ? layer.defaults.sceneMode === true
                    ? t("aiPhoto.subjectHintScene")
                    : layer.defaults.wholeImage === true
                      ? t("aiPhoto.subjectHintWholeImage")
                      : t("aiPhoto.subjectHintRemoveBg")
                  : t("aiPhoto.subjectHintHuman")}
            </span>
          </button>
        ) : (
          <div className="space-y-2">
            <div className="relative rounded-xl overflow-hidden border bg-muted aspect-square w-24">
              <img src={source.previewUrl} alt={t("aiPhoto.yourImage")} className="w-full h-full object-cover" />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
              track("photo_picker_opened");
              inputRef.current?.click();
            }}
                className="flex-1"
              >
                <Upload className="h-3.5 w-3.5 mr-1.5" />
                {t("photo.swap")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => clearAiPhoto(layer.id)}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => onFiles(e.target.files)}
        />
      </div>

      {isOriginalSelected ? (
        <p className="text-xs text-muted-foreground" data-testid="ai-photo-original-hint">
          {preparingOriginal ? t("aiPhoto.originalPreparing") : t("aiPhoto.originalHint")}
        </p>
      ) : (
        <Button
          type="button"
          onClick={() => runSwap({ force: showingSelectedCached })}
          disabled={disabledCreate}
          className="w-full"
        >
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              {t("aiPhoto.creating")}
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 mr-2" />
              {showingSelectedCached ? t("aiPhoto.newVariant") : t("aiPhoto.create")}
            </>
          )}
        </Button>
      )}

      {/* 👍/👎-feedback flyttad till CTA-blocket (EditorPage) så den syns
          prominent under förhandsvisningen på alla enheter. */}

      {/* Tidigare bilder för samma referenser — klick återanvänder gratis. */}
      <PreviousResults
        referenceUrls={[...referenceImages.map((r) => r.url), ...(refUrl ? [refUrl] : [])]}
        activeUrl={result}
        onPick={(url) => {
          // En tidigare AI-bild ersätter originalfotot → släpp Originalfoto-valet.
          if (selectedStyleRef.current === ORIGINAL_STYLE_ID) selectStyle(null);
          setAiPhotoResult(layer.id, url);
        }}
      />

      {/* Tidigare uppladdade foton — klick använder fotot i denna mall. */}
      <PreviousUploads
        onPick={(f, url) => {
          // Lagrad URL (ingen ny uppladdning) + originalfotots hash när den är
          // känd, så att redan skapade bilder för fotot återanvänds direkt.
          queueAutoCreate(f);
          setAiPhotoSource(layer.id, f, URL.createObjectURL(f));
          setAiPhotoUploadedUrl(layer.id, url);
          const known = lookupUploadHash(url);
          if (known) setAiPhotoHash(layer.id, known);
        }}
      />

      <AiProgress
        active={busy}
        expectedSeconds={expectedSeconds}
        label={t("ai.creatingImage")}
        stage={stage}
      />
    </div>
  );
}
