// Per-photo-layer AI-style picker. Visible when a photo is uploaded for the
// given layer and the active product template defines `aiStyles`. Each preset
// triggers the `replicate-style` edge function which returns a `printFileUrl`
// already uploaded to the print-files bucket.
//
// Cache: results are keyed by (photoHash, presetId) where photoHash is a
// SHA-256 of the file bytes. This survives URL churn (re-uploads create new
// paths) and full page reloads, and even works across photo layers when the
// customer happens to upload the same image twice.
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ImageIcon, Loader2, Sparkles, X } from "lucide-react";
import { useEditorStore } from "@/stores/editorStore";
import { useAiBusyStore, useIsAnyAiBusy } from "@/stores/aiBusyStore";
import { usePendingAiStyleStore } from "@/stores/pendingAiStyleStore";
import { supabase } from "@/integrations/supabase/client";
import { uploadCartPreview } from "@/lib/upload-preview";
import { getSessionKey } from "@/lib/analytics";
import {
  ensureSubscriberGatePassed,
  invokeWithSubscriberGate,
  markFreeGenerationUsed,
} from "@/lib/subscriber-gate";
import { hashFile, lookupUploadHash, rememberUploadHash } from "@/lib/ai-cache-storage";
import type { AiStylePreset } from "@/lib/template-schema";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { AiProgress } from "./AiProgress";
import { GenerationFeedback } from "./GenerationFeedback";
import { invalidatePreviousResults, PreviousResults, PreviousUploads } from "./PreviousResults";

interface Props {
  presets: AiStylePreset[];
  /** Photo layer this AI section operates on. */
  layerId: string;
}

/** Convert a Blob to a JPEG dataURL via canvas (Replicate prefers HTTPS URLs,
 *  but we stage the original via uploadCartPreview which accepts a dataURL). */
async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(new Error("blobToDataUrl failed"));
    r.readAsDataURL(blob);
  });
}

/** Bilder som skapas just nu (foto + stil), så att samma bild aldrig beställs två gånger. */
const inFlight = new Set<string>();

export function AiStyleSection({ presets, layerId }: Props) {
  const { t } = useTranslation();
  const source = useEditorStore((s) => s.photoSources[layerId]);
  const aiPrintFileUrl = useEditorStore((s) => s.photoAiResults[layerId] ?? null);
  const setPhotoHashFor = useEditorStore((s) => s.setPhotoHashFor);
  const setPhotoSourceFor = useEditorStore((s) => s.setPhotoSourceFor);
  const setOriginalPhotoUrlFor = useEditorStore((s) => s.setOriginalPhotoUrlFor);
  const setAiPrintFileUrlFor = useEditorStore((s) => s.setAiPrintFileUrlFor);
  const clearAiResultOnlyFor = useEditorStore((s) => s.clearAiResultOnlyFor);
  const addAiResultToCache = useEditorStore((s) => s.addAiResultToCache);
  const getCachedAiResult = useEditorStore((s) => s.getCachedAiResult);
  const listAiResultsForPhoto = useEditorStore((s) => s.listAiResultsForPhoto);
  const clearAiResult = useEditorStore((s) => s.clearAiResult);
  // Subscribe to the cache so the history list re-renders when entries change.
  const aiResultCache = useEditorStore((s) => s.aiResultCache);

  const photoFile = source?.file ?? null;
  const photoHash = source?.hash ?? null;
  const originalPhotoUrl = source?.originalUrl ?? null;

  const [busyId, setBusyId] = useState<string | null>(null);
  const [stage, setStage] = useState<string | null>(null);

  // Compute the photo hash whenever the file changes. Cheap (a few ms for
  // typical phone photos) and runs only once per upload thanks to setPhotoHash
  // bailing out when the hash is unchanged.
  useEffect(() => {
    // Hoppa över när hashen redan är känd (t.ex. ett foto ur "Dina uppladdade
    // foton" som fått originalfotots hash), annars skrivs den över.
    if (!photoFile || photoHash) return;
    let cancelled = false;
    hashFile(photoFile)
      .then((h) => {
        if (!cancelled) setPhotoHashFor(layerId, h);
      })
      .catch((e) => console.warn("[AiStyle] hashFile failed", e));
    return () => {
      cancelled = true;
    };
  }, [photoFile, photoHash, layerId, setPhotoHashFor]);

  // Foto ur "Dina uppladdade foton": använd den lagrade URL:en (ingen ny
  // uppladdning) och originalfotots hash när den är känd, så att redan skapade
  // stilar återanvänds direkt.
  const pickPreviousUpload = (f: File, url: string) => {
    setPhotoSourceFor(layerId, f, URL.createObjectURL(f));
    setOriginalPhotoUrlFor(layerId, url);
    const known = lookupUploadHash(url);
    if (known) setPhotoHashFor(layerId, known);
  };

  const ensureUploadedPhotoUrl = async (): Promise<string | null> => {
    if (originalPhotoUrl) return originalPhotoUrl;
    if (!photoFile) return null;
    try {
      const dataUrl = await blobToDataUrl(photoFile);
      const designId = `src-${(crypto as any)?.randomUUID?.() ?? Date.now()}`;
      const url = await uploadCartPreview(dataUrl, designId);
      setOriginalPhotoUrlFor(layerId, url);
      return url;
    } catch (e) {
      console.error("[AiStyle] upload failed", e);
      toast.error(t("ai.uploadFailed"));
      return null;
    }
  };

  const ensurePhotoHash = async (): Promise<string | null> => {
    if (photoHash) return photoHash;
    if (!photoFile) return null;
    try {
      const h = await hashFile(photoFile);
      setPhotoHashFor(layerId, h);
      return h;
    } catch (e) {
      console.warn("[AiStyle] hashFile failed", e);
      return null;
    }
  };

  const applyStyle = async (preset: AiStylePreset) => {
    if (!photoFile) {
      toast.error(t("ai.uploadFirstShort"));
      return;
    }
    // Gate-pre-flight FÖRE busy-overlayen: dialogen ska aldrig tävla med
    // spinnern, och flödet fortsätter automatiskt efter registrering.
    if (!(await ensureSubscriberGatePassed())) return;

    const jobId = `ai-style:${layerId}:${preset.id}`;
    const { startAiJob, updateAiJobStage, endAiJob } = useAiBusyStore.getState();
    setBusyId(preset.id);
    setStage(t("ai.stagePrep"));
    startAiJob(jobId, { label: t("ai.creatingImage"), expectedSeconds: 40, stage: t("ai.stagePrep") });
    try {
      // Resolve a stable cache key first (the hash) — never the upload URL.
      const hash = await ensurePhotoHash();
      if (hash) {
        const cached = getCachedAiResult(hash, preset.id);
        if (cached) {
          setAiPrintFileUrlFor(layerId, cached);
          toast.success(t("ai.styleReused", { name: preset.label }));
          return;
        }
      }

      // Cache miss → ensure the photo is uploaded so Replicate can fetch it.
      setStage(t("ai.stageUpload"));
      updateAiJobStage(jobId, t("ai.stageUpload"));
      const imageUrl = await ensureUploadedPhotoUrl();
      if (!imageUrl) return;
      if (hash) rememberUploadHash(imageUrl, hash);

      const designId = (crypto as any)?.randomUUID?.() ?? `${Date.now()}`;
      setStage(t("ai.stageCreate"));
      updateAiJobStage(jobId, t("ai.stageCreate"));
      const res = await invokeWithSubscriberGate<{ printFileUrl?: string }>("replicate-style", {
        imageUrl,
        prompt: preset.prompt,
        designId,
        sessionKey: getSessionKey(),
        styleId: preset.id,
        styleLabel: preset.label,
      });
      if (res.handled) return;
      const { data, error } = res;
      if (error) throw error;
      setStage(t("ai.stageFetch"));
      updateAiJobStage(jobId, t("ai.stageFetch"));
      const printFileUrl = (data as { printFileUrl?: string })?.printFileUrl;
      if (!printFileUrl) throw new Error(t("ai.noResult"));
      setAiPrintFileUrlFor(layerId, printFileUrl);
      if (hash) addAiResultToCache(hash, preset.id, preset.label, printFileUrl);
      markFreeGenerationUsed();
      invalidatePreviousResults({
        output_image_url: printFileUrl,
        subject_kind: "style",
        input_image_url: imageUrl,
        style_id: preset.id,
        style_label: preset.label,
      });
      toast.success(t("ai.styleApplied", { name: preset.label }));
    } catch (e) {
      const msg = e instanceof Error ? e.message : t("common.unknownError");
      console.error("[AiStyle] failed", e);
      toast.error(t("ai.styleFailed"), { description: msg });
    } finally {
      setBusyId(null);
      setStage(null);
      endAiJob(jobId);
    }
  };

  const pendingPresetId = usePendingAiStyleStore((st) => st.byLayer[layerId] ?? null);
  const setPendingPreset = usePendingAiStyleStore((st) => st.setPending);

  // Originalfoto (11 dec 2026): kundens eget foto trycks som det är, utan
  // AI-stil. Alltid ett eget val i rutnätet, så att ingen tror att AI krävs.
  const chooseOriginal = () => {
    setPendingPreset(layerId, null);
    clearAiResultOnlyFor(layerId);
  };

  const visiblePresets = presets.filter((p) => p.enabled !== false);
  const singlePreset = visiblePresets.length === 1 ? visiblePresets[0] : null;
  // Stil som kunden valde före uppladdningen (AiStylePrePicker).
  const pendingPreset = pendingPresetId ? visiblePresets.find((p) => p.id === pendingPresetId) ?? null : null;
  const autoPreset = singlePreset ?? pendingPreset;
  const autoAppliedRef = useRef<string | null>(null);

  // När bara EN stil är aktiverad, eller kunden valde stil före uppladdningen:
  // applicera stilen automatiskt så fort bilden finns (cache används om möjligt).
  useEffect(() => {
    if (!autoPreset) return;
    if (!photoFile || !photoHash) return;
    if (aiPrintFileUrl) return;
    if (busyId) return;
    const key = `${photoHash}::${autoPreset.id}`;
    if (autoAppliedRef.current === key || inFlight.has(key)) return;
    autoAppliedRef.current = key;
    if (!singlePreset) setPendingPreset(layerId, null);
    inFlight.add(key);
    void applyStyle(autoPreset).finally(() => inFlight.delete(key));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPreset?.id, photoFile, photoHash, aiPrintFileUrl, busyId]);

  if (!photoFile) {
    return (
      <div className="space-y-3">
        <p className="text-xs text-muted-foreground">
          {t("ai.uploadFirst")}
        </p>
        {/* Tidigare uppladdade foton — klick använder fotot här direkt. */}
        <PreviousUploads onPick={pickPreviousUpload} />
      </div>
    );
  }


  if (visiblePresets.length === 0) return null;
  if (singlePreset) {
    // Visa endast progress vid auto-körning; ingen väljare/historik.
    return (
      <AiProgress
        active={busyId !== null}
        expectedSeconds={40}
        label={t("ai.creatingImage")}
        stage={stage}
      />
    );
  }

  // History for the active photo (driven by hash, not URL).
  const history = photoHash ? listAiResultsForPhoto(photoHash) : [];
  // Ingen AI-stil vald: fotot trycks som det är.
  const originalActive = !aiPrintFileUrl;
  // Cheap subscription tickle (avoid lint warning for unused var).
  void aiResultCache;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
        <Sparkles className="h-3 w-3" />
        {t("ai.chooseStyle")}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          disabled={!!busyId}
          onClick={chooseOriginal}
          aria-pressed={originalActive}
          className={cn(
            "group relative aspect-square rounded-xl overflow-hidden ring-1 ring-border bg-muted hover:-translate-y-0.5 transition disabled:opacity-50 disabled:translate-y-0",
            originalActive && "ring-2 ring-primary",
          )}
        >
          {source?.previewUrl ? (
            <img src={source.previewUrl} alt={t("aiStyle.original")} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ImageIcon className="h-5 w-5 text-muted-foreground" />
            </div>
          )}
          {originalActive && (
            <span className="absolute top-1 right-1 bg-primary text-primary-foreground text-[9px] font-semibold px-1.5 py-0.5 rounded-full leading-none">
              ✓
            </span>
          )}
          <span className="absolute bottom-0 inset-x-0 bg-background/85 backdrop-blur-sm text-[10px] py-1 text-center font-medium">
            {t("aiStyle.original")}
          </span>
        </button>
        {visiblePresets.map((p) => {
          const busy = busyId === p.id;
          const cachedUrl = photoHash ? getCachedAiResult(photoHash, p.id) : null;
          const isActive = !!cachedUrl && aiPrintFileUrl === cachedUrl;
          return (
            <button
              key={p.id}
              type="button"
              disabled={!!busyId}
              onClick={() => applyStyle(p)}
              aria-pressed={isActive}
              className={cn(
                "group relative aspect-square rounded-xl overflow-hidden ring-1 ring-border bg-muted hover:-translate-y-0.5 transition disabled:opacity-50 disabled:translate-y-0",
                isActive && "ring-2 ring-primary",
              )}
            >
              {p.thumbnailUrl ? (
                <img
                  src={p.thumbnailUrl}
                  alt={p.label}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-muted to-accent/30 flex items-center justify-center">
                  <Sparkles className="h-5 w-5 text-muted-foreground" />
                </div>
              )}
              {busy && (
                <div className="absolute inset-0 bg-background/70 backdrop-blur-sm flex items-center justify-center">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              )}
              {cachedUrl && !busy && (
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
      </div>

      {originalActive && !busyId && (
        <p className="text-[10px] text-muted-foreground">{t("ai.originalActive")}</p>
      )}

      <AiProgress
        active={busyId !== null}
        expectedSeconds={40}
        label={t("ai.creatingImage")}
        stage={stage}
      />

      {history.length > 0 && (
        <div className="space-y-2 pt-1">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {t("ai.yourTried")}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {history.map((entry) => {
              const isActive = aiPrintFileUrl === entry.url;
              return (
                <div key={entry.presetId} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setAiPrintFileUrlFor(layerId, entry.url);
                      toast.success(t("ai.styleReused", { name: entry.presetLabel }));
                    }}
                    className={cn(
                      "block w-16 h-16 rounded-lg overflow-hidden ring-1 ring-border bg-muted hover:-translate-y-0.5 transition",
                      isActive && "ring-2 ring-primary",
                    )}
                    title={entry.presetLabel}
                  >
                    <img
                      src={entry.url}
                      alt={entry.presetLabel}
                      className="w-full h-full object-cover"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearAiResult(entry.photoHash, entry.presetId);
                    }}
                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-background/90 ring-1 ring-border flex items-center justify-center text-muted-foreground hover:text-foreground"
                    aria-label={t("ai.removeFromHistory")}
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {aiPrintFileUrl && <GenerationFeedback resultUrl={aiPrintFileUrl} />}

      {/* Tidigare AI-stilresultat + uppladdade foton (sparade på servern). */}
      <PreviousResults
        subjectKinds={["style"]}
        activeUrl={aiPrintFileUrl}
        onPick={(url) => setAiPrintFileUrlFor(layerId, url)}
      />
      <PreviousUploads
        onPick={pickPreviousUpload}
      />
    </div>
  );
}
