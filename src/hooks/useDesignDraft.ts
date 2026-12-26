// Fortsätt där du slutade: läser kundens påbörjade tavla när mallen öppnas,
// öppnar den direkt vid en omladdning och frågar annars. Se lib/design-draft.
import { useEffect, useRef, useState } from "react";
import type { ProductConfig, ProductType } from "@/lib/product-config";
import { useEditorStore } from "@/stores/editorStore";
import { track } from "@/lib/analytics";
import { deleteDraft, draftKeyFor, linkSignature, loadDraft, ownWork, pruneDrafts, restoreDraft, SAME_VISIT_MS, watchDraft, type DesignDraft, type DraftFile } from "@/lib/design-draft";

export interface DraftNotice {
  /** offer: kunden får välja. resumed: tavlan är redan tillbaka. */
  mode: "offer" | "resumed";
  savedAt: number;
  photo: Blob | null;
}

interface Args {
  config: ProductConfig | null;
  /** Av när en design öppnas från kundvagnen (?edit=). */
  enabled: boolean;
  switchType: (type: ProductType) => void;
}

export function useDesignDraft({ config, enabled, switchType }: Args) {
  const [notice, setNotice] = useState<DraftNotice | null>(null);
  const found = useRef<{ draft: DesignDraft; files: DraftFile[] } | null>(null);
  const watch = useRef<ReturnType<typeof watchDraft> | null>(null);
  const key = config && enabled ? draftKeyFor(config) : null;
  const switchRef = useRef(switchType);
  switchRef.current = switchType;

  const open = (mode: "resume" | "reload") => {
    const hit = found.current;
    const type = useEditorStore.getState().config?.product_type;
    if (!hit || !type) return;
    if (hit.draft.productType !== type) switchRef.current(hit.draft.productType as ProductType);
    try {
      restoreDraft(hit);
    } catch (e) {
      console.warn("[design-draft] kunde inte öppna", e);
      setNotice(null);
      return;
    }
    found.current = null;
    watch.current?.rebase();
    track(mode === "resume" ? "draft_resumed" : "draft_restored", { ageMin: Math.round((Date.now() - hit.draft.savedAt) / 60000) });
    setNotice({ mode: "resumed", savedAt: hit.draft.savedAt, photo: null });
  };

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    found.current = null;
    setNotice(null);
    void loadDraft(key).then((hit) => {
      if (cancelled) return;
      // Kunden har redan hunnit börja på något nytt.
      if (hit && !ownWork()) {
        found.current = hit;
        const age = Date.now() - hit.draft.savedAt;
        if (age < SAME_VISIT_MS && hit.draft.link === linkSignature()) {
          open("reload");
        } else {
          const f = hit.files[0];
          setNotice({ mode: "offer", savedAt: hit.draft.savedAt, photo: f ? new Blob([f.data], { type: f.type }) : null });
          track("draft_offered", { ageMin: Math.round(age / 60000) });
        }
      }
      void pruneDrafts();
    });
    // En ny tavla ersätter den sparade: då finns inget kvar att fråga om.
    watch.current = watchDraft(key, () => {
      found.current = null;
      setNotice((n) => (n?.mode === "offer" ? null : n));
    });
    return () => {
      cancelled = true;
      watch.current?.stop();
      watch.current = null;
    };
  }, [key]);

  return {
    notice,
    resume: () => open("resume"),
    /** Glömmer den sparade tavlan. Är den redan öppnad laddas mallen om. */
    startOver: async () => {
      track("draft_discarded", { mode: notice?.mode });
      if (key) await deleteDraft(key);
      found.current = null;
      if (notice?.mode === "resumed") window.location.reload();
      else setNotice(null);
    },
    dismiss: () => setNotice(null),
    /** Tavlan ligger i varukorgen: den behöver inte sparas här längre. */
    forget: () => {
      if (key) void deleteDraft(key);
      watch.current?.rebase();
      setNotice(null);
    },
  };
}
