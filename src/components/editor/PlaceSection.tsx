// Kundpanelen för platserna: landmärket med en liten bild, och det som stilen
// har mer att välja: en egen händelse på faktaplanschens tidslinje och datumet
// i vykortets stämpel. Tavlan ritas om direkt.
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useEditorStore } from "@/stores/editorStore";
import { placeDefaultsSchema } from "@/lib/template-schema";
import { createLayer } from "@/lib/layer-utils";
import { placeFields, placeState, type PlaceLayer } from "@/lib/places/apply";
import { placeFieldId } from "@/lib/places/examples";
import { PLACES, type PlaceId } from "@/lib/places/places";
import { CARD_DATE, OWN_EVENT, shownPlace } from "@/lib/places/render-place";
import { speciesLangFor, type SpeciesLang } from "@/lib/nature/species";
import { PlaceLayerView } from "./layers/PlaceLayerView";

const inputCls = "min-w-0 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm";

/** Landmärket i miniatyr, i affischstilen. */
function PlaceThumb({ id, lang }: { id: PlaceId; lang: SpeciesLang }) {
  const layer = useMemo(
    () => ({ ...createLayer("place", []), defaults: placeDefaultsSchema.parse({ kind: "scene", place: id, look: "retro", top: 0.06, bottom: 0.99 }) }) as PlaceLayer,
    [id],
  );
  return <PlaceLayerView layer={layer} lang={lang} canvasShortPx={0} />;
}

export function PlaceSection() {
  const { t, i18n } = useTranslation();
  const templateLayers = useEditorStore((s) => s.templateLayers);
  const layerValues = useEditorStore((s) => s.layerValues);
  const setPlace = useEditorStore((s) => s.setPlace);
  const orientation = useEditorStore((s) => s.orientation);
  // Prenumerera på stilbyte så att rätt fält visas.
  useEditorStore((s) => s.layoutId);
  const lang = speciesLangFor(i18n.language);

  const layers = templateLayers();
  const placeLayers = layers.filter((l): l is PlaceLayer => l.type === "place" && l.defaults.customerChoices !== false);
  const state = placeState(layers, layerValues);
  if (!placeLayers.length || !state) return null;
  const d = state.merged;
  const f = placeFields(d, orientation !== "landscape");
  const ids = placeLayers.map((l) => l.id);
  const shown = shownPlace(d);

  return (
    <div className="space-y-5">
      {f.places.length > 1 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">{t("place.title")}</h3>
          <div className="grid grid-cols-2 gap-2">
            {f.places.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={shown === id}
                className={`overflow-hidden rounded-lg border text-left transition ${shown === id ? "border-foreground ring-1 ring-foreground" : "border-border hover:border-foreground/50"}`}
                onClick={() => setPlace(ids, { place: id })}
              >
                <span className="block aspect-[4/3] w-full bg-muted">
                  <PlaceThumb id={id} lang={lang} />
                </span>
                <span className="block px-2.5 py-2">
                  <span className="block text-sm font-medium">{PLACES[id].name[lang]}</span>
                  <span className="block text-xs text-muted-foreground">{PLACES[id].type[lang]}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {f.own && (
        <div className="space-y-2" data-layer-id={placeFieldId(ids[0]!, "own")}>
          <div>
            <h3 className="text-sm font-medium">{t("place.ownTitle")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{t("place.ownHint")}</p>
          </div>
          <div className="flex gap-2">
            <label className="block w-24 shrink-0 text-xs text-muted-foreground">
              {t("place.ownYear")}
              <input className={`${inputCls} mt-1`} inputMode="numeric" maxLength={12} value={d.ownYear ?? OWN_EVENT.year} onChange={(e) => setPlace(ids, { ownYear: e.target.value })} />
            </label>
            <label className="block min-w-0 flex-1 text-xs text-muted-foreground">
              {t("place.ownText")}
              <input className={`${inputCls} mt-1`} maxLength={60} value={d.ownText ?? OWN_EVENT.text[lang]} onChange={(e) => setPlace(ids, { ownText: e.target.value })} />
            </label>
          </div>
        </div>
      )}

      {f.date && (
        <label className="block space-y-1" data-layer-id={placeFieldId(ids[0]!, "date")}>
          <span className="block text-sm font-medium">{t("place.dateTitle")}</span>
          <span className="block text-xs text-muted-foreground">{t("place.dateHint")}</span>
          <input className={inputCls} maxLength={10} value={d.date ?? CARD_DATE} onChange={(e) => setPlace(ids, { date: e.target.value })} />
        </label>
      )}
    </div>
  );
}
