// Födelsetavlans editoråtgärder som delas mellan barnpanelen och EditorPage.
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useEditorStore } from "@/stores/editorStore";
import { birthRenderInput, useBirthStore } from "@/stores/birthStore";
import { birthDetailsText, birthLocale, birthNamesText } from "./text";
import { birthLayoutForLayers, type BirthLayout } from "./layout";
import type { ProductOptions, TemplateLayer } from "@/lib/template-schema";
import { getEffectiveSizes, type ProductConfig } from "@/lib/product-config";

type TextLayer = Extract<TemplateLayer, { type: "text" }>;

/** Håller textlagren med defaults.birthField i synk med barnens uppgifter —
 *  även efter stilbyte. Tomt värde ⇒ mallens exempeltext (beställningen
 *  spärras ändå tills namn och längd finns). */
export function useBirthTextSync(): void {
  const enabled = useEditorStore((s) => !!s.template?.productOptions.birthOptions?.enabled);
  const layoutId = useEditorStore((s) => s.layoutId);
  const orientation = useEditorStore((s) => s.orientation);
  const template = useEditorStore((s) => s.template);
  const children = useBirthStore((s) => s.children);
  const place = useBirthStore((s) => s.place);
  const customLine = useBirthStore((s) => s.customLine);
  const { i18n } = useTranslation();

  useEffect(() => {
    if (!enabled) return;
    const loc = birthLocale(i18n.language);
    const state = useEditorStore.getState();
    for (const l of state.templateLayers()) {
      if (l.type !== "text") continue;
      const field = l.defaults.birthField;
      if (field === "custom") {
        // Egen rad: synlig med kundens text, dold (utan lucka) när den är tom.
        const text = customLine.trim();
        const hidden = !!useEditorStore.getState().hiddenLayerIds[l.id];
        if (!text) {
          if (!hidden) state.setLayerVisible(l.id, false);
          continue;
        }
        const v = useEditorStore.getState().layerValues[l.id];
        const stored = text === l.defaults.text ? null : text;
        if (!(v?.kind === "text" && v.overrideText === stored)) state.setLayerText(l.id, text);
        if (hidden || (v?.kind === "text" && !v.visible)) state.setLayerTextVisible(l.id, true);
        continue;
      }
      if (field !== "names" && field !== "details") continue;
      const value = field === "names" ? birthNamesText(children) : birthDetailsText(children, place, loc);
      // Samma text som mallens ⇒ setLayerText lagrar null (följ mallen).
      const want = value.trim() ? value : l.defaults.text;
      const v = state.layerValues[l.id];
      const stored = want === l.defaults.text ? null : want;
      if (v?.kind === "text" && v.overrideText === stored) continue;
      state.setLayerText(l.id, want);
    }
  }, [enabled, children, place, customLine, i18n.language, layoutId, orientation, template]);
}

/** Lagret med raden "Ritad i skala 1:1" i aktiv stil (om stilen har ett). */
export function scaleLineLayer(layers: TemplateLayer[]): TextLayer | null {
  const l = layers.find((x): x is TextLayer => x.type === "text" && x.defaults.birthField === "scale");
  return l ?? null;
}

/** Barnens placering i aktiv stil och format (för panelens varningar och spärren). */
export function currentBirthLayout(): BirthLayout | null {
  const state = useEditorStore.getState();
  if (!state.template?.productOptions.birthOptions?.enabled) return null;
  return birthLayoutForLayers(
    state.birthFitLayers().filter((l) => !state.hiddenLayerIds[l.id]),
    birthRenderInput(useBirthStore.getState()),
    state.size,
    state.orientation,
    state.posterBgColor,
  );
}

/** Formaten kunden kan välja för produkttypen (samma urval som Format-fliken). */
export function birthAllowedSizes(config: ProductConfig | null, productOptions: ProductOptions | null): string[] {
  if (!config) return [];
  const t = config.product_type;
  const allowed =
    t === "canvas"
      ? productOptions?.canvas?.allowedSizes
      : t === "aluminum"
        ? productOptions?.aluminum?.allowedSizes
        : t === "acrylic"
          ? productOptions?.acrylic?.allowedSizes
          : productOptions?.poster?.allowedSizes;
  return getEffectiveSizes(config, productOptions ?? undefined)
    .map((s) => s.size)
    .filter((s) => !allowed || allowed.length === 0 || allowed.includes(s));
}

const area = (size: string) => {
  const m = size.match(/(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)/i);
  return m ? parseFloat(m[1]!.replace(",", ".")) * parseFloat(m[2]!.replace(",", ".")) : 0;
};

/** Om barnen ryms i 1:1 på varje format (null när mallen inte är en födelsetavla).
 *  Formaten sorteras från minst till störst. */
export function useBirthSizeFits(): Array<{ size: string; fits: boolean }> | null {
  const enabled = useEditorStore((s) => !!s.template?.productOptions.birthOptions?.enabled);
  const config = useEditorStore((s) => s.config);
  const productOptions = useEditorStore((s) => s.productOptions);
  const birthFitLayers = useEditorStore((s) => s.birthFitLayers);
  const template = useEditorStore((s) => s.template);
  const layoutId = useEditorStore((s) => s.layoutId);
  const orientation = useEditorStore((s) => s.orientation);
  const bg = useEditorStore((s) => s.posterBgColor);
  const hiddenLayerIds = useEditorStore((s) => s.hiddenLayerIds);
  const children = useBirthStore((s) => s.children);
  const placement = useBirthStore((s) => s.placement);
  return useMemo(() => {
    if (!enabled) return null;
    // Passformen räknas på mallens ocentrerade rutor (samma för alla format).
    const layers = birthFitLayers().filter((l) => !hiddenLayerIds[l.id]);
    const input = birthRenderInput({ children, placement });
    return birthAllowedSizes(config, productOptions)
      .sort((a, b) => area(a) - area(b))
      .map((size) => {
        const fit = birthLayoutForLayers(layers, input, size, orientation, bg);
        return { size, fits: !fit || (fit.tooLong.length === 0 && !fit.tooWide) };
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, config, productOptions, template, layoutId, orientation, bg, hiddenLayerIds, children, placement, birthFitLayers]);
}
