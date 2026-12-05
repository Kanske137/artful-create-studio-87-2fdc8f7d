// Födelsetavlans editoråtgärder som delas mellan barnpanelen och EditorPage.
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useEditorStore } from "@/stores/editorStore";
import { birthRenderInput, useBirthStore } from "@/stores/birthStore";
import { birthDetailsText, birthLocale, birthNamesText } from "./text";
import { birthLayoutForLayers, type BirthLayout } from "./layout";
import type { TemplateLayer } from "@/lib/template-schema";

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
  const { i18n } = useTranslation();

  useEffect(() => {
    if (!enabled) return;
    const loc = birthLocale(i18n.language);
    const state = useEditorStore.getState();
    for (const l of state.templateLayers()) {
      if (l.type !== "text") continue;
      const field = l.defaults.birthField;
      if (field !== "names" && field !== "details") continue;
      const value = field === "names" ? birthNamesText(children) : birthDetailsText(children, place, loc);
      // Samma text som mallens ⇒ setLayerText lagrar null (följ mallen).
      const want = value.trim() ? value : l.defaults.text;
      const v = state.layerValues[l.id];
      const stored = want === l.defaults.text ? null : want;
      if (v?.kind === "text" && v.overrideText === stored) continue;
      state.setLayerText(l.id, want);
    }
  }, [enabled, children, place, i18n.language, layoutId, orientation, template]);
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
    state.templateLayers(),
    birthRenderInput(useBirthStore.getState()),
    state.size,
    state.orientation,
    state.posterBgColor,
  );
}
