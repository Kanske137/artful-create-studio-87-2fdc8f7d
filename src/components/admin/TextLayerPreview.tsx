// Mini text-layer preview rendered inside the admin LayerCanvas tile and
// inside template thumbnails. Reuses the customer `TextLayerView` so admin
// sees decoration (box / side-rules), spans, pt-sizing, AND substituted
// tokens (no raw [[city]] in the preview).
import type { TemplateLayer } from "@/lib/template-schema";
import { TextLayerView } from "@/components/editor/layers/TextLayerView";
import {
  substituteTokensWithSpans,
  FALLBACK_PLACE,
  type LinkedPlace,
} from "@/lib/text-typography";
import { useTranslation } from "react-i18next";
import { moleculeTextFor } from "@/lib/molecules/apply";
import { moleculeLangFor } from "@/lib/molecules/names";
import { speciesTextFor } from "@/lib/nature/format";
import { flowersTextFor } from "@/lib/nature/render-flowers";
import { catchTextFor } from "@/lib/nature/catch";
import { shownCatches } from "@/lib/nature/render-catch";
import { birdsTextFor } from "@/lib/nature/garden-birds";
import { anatomyTextFor } from "@/lib/anatomy/labels";
import { shownMotif } from "@/lib/anatomy/render-anatomy";
import { placeTextFor } from "@/lib/places/places";
import { shownPlace } from "@/lib/places/render-place";
import { shownBirds } from "@/lib/nature/render-birds";
import { resolveSpecies, speciesLangFor } from "@/lib/nature/species";

type TextLayer = Extract<TemplateLayer, { type: "text" }>;

/** Kortsidan som förhandsvisningens text sätts på innan den skalas till rutan. */
const PREVIEW_SHORT_PX = 900;

interface Props {
  /** Full text layer (preferred) — gives us linkedTokens/decoration/etc. */
  layer?: TextLayer;
  /** Legacy entry point: just the defaults object. */
  defaults?: TextLayer["defaults"];
  /** All layers in the same layout — used to find the linked map for
   *  substitution. Optional (Stockholm fallback). */
  allLayers?: TemplateLayer[];
  /** Layer pixel height (drives legacy %-of-height font-size fallback). */
  height: number;
  /** Layer pixel width — used as `position: relative` parent so the absolute
   *  TextLayerView fills the tile. Defaults to height when not provided. */
  width?: number;
  /** Canvas SHORT side in px — used to size pt against A4. */
  canvasShortPx?: number;
}

function pickPlaceFromMap(
  allLayers: TemplateLayer[] | undefined,
  linkedMapLayerId: string | null | undefined,
): LinkedPlace | null {
  if (!allLayers) return null;
  const candidates = allLayers.filter((l) => l.type === "map") as Array<
    Extract<TemplateLayer, { type: "map" }>
  >;
  if (candidates.length === 0) return null;
  const target = (linkedMapLayerId && candidates.find((m) => m.id === linkedMapLayerId)) || candidates[0];
  return {
    placeName: target.defaults.placeName ?? "",
    city: target.defaults.city ?? null,
    country: target.defaults.country ?? null,
    center: [target.defaults.center[0]!, target.defaults.center[1]!],
  };
}

export default function TextLayerPreview({
  layer,
  defaults,
  allLayers,
  height,
  width,
  canvasShortPx,
}: Props) {
  const { i18n } = useTranslation();
  const raw = layer?.defaults ?? defaults!;
  if (!raw) return null;
  // Molekyltavla: visa molekylens namn och formel i stället för [[name]] …
  // (bara i förhandsvisningen; mallen sparar mönstret).
  const molecule = raw.moleculeText ? allLayers?.find((l) => l.type === "molecule") : undefined;
  // Faktaplansch: visa artens namn, fakta … i stället för [[name]] … på samma sätt.
  const speciesLayer = raw.speciesText ? allLayers?.find((l) => l.type === "species") : undefined;
  // Födelseblommor: visa mallens exempelnamn i stället för [[names]] ….
  const flowersLayer = raw.flowersText ? allLayers?.find((l) => l.type === "flowers") : undefined;
  // Fångsttavla: visa mallens exempelfångst i stället för [[title]] ….
  const catchLayer = raw.catchText ? allLayers?.find((l) => l.type === "catch") : undefined;
  // Fågelplansch: visa mallens exempelfåglar i stället för [[figs]] ….
  const birdsLayer = raw.birdsText ? allLayers?.find((l) => l.type === "birds") : undefined;
  // Anatomi: visa mallens motiv i stället för [[latin]] ….
  const anatomyLayer = raw.anatomyText ? allLayers?.find((l) => l.type === "anatomy") : undefined;
  // Platser: visa mallens landmärke i stället för [[name]] ….
  const placeLayer = raw.placeText ? allLayers?.find((l) => l.type === "place") : undefined;
  const d =
    molecule && molecule.type === "molecule"
      ? { ...raw, text: moleculeTextFor(raw.text, molecule.defaults, moleculeLangFor(i18n.language)) }
      : speciesLayer && speciesLayer.type === "species"
        ? { ...raw, text: speciesTextFor(raw.text, resolveSpecies(speciesLayer.defaults.species), speciesLangFor(i18n.language)) }
        : flowersLayer && flowersLayer.type === "flowers"
          ? { ...raw, text: flowersTextFor(raw.text, flowersLayer.defaults.people.slice(0, flowersLayer.defaults.maxPeople), speciesLangFor(i18n.language), flowersLayer.defaults.source) }
          : catchLayer && catchLayer.type === "catch"
            ? { ...raw, text: catchTextFor(raw.text, shownCatches(catchLayer.defaults), catchLayer.defaults.angler, speciesLangFor(i18n.language)) }
            : birdsLayer && birdsLayer.type === "birds"
              ? { ...raw, text: birdsTextFor(raw.text, shownBirds(birdsLayer.defaults), speciesLangFor(i18n.language)) }
              : anatomyLayer && anatomyLayer.type === "anatomy"
                ? { ...raw, text: anatomyTextFor(raw.text, shownMotif(anatomyLayer.defaults), anatomyLayer.defaults.bpm, speciesLangFor(i18n.language)) }
                : placeLayer && placeLayer.type === "place"
                  ? { ...raw, text: placeTextFor(raw.text, shownPlace(placeLayer.defaults), speciesLangFor(i18n.language)) }
                  : raw;
  const w = width ?? height;
  const shortPx = canvasShortPx && canvasShortPx > 0 ? canvasShortPx : Math.min(w, height) * 3;
  const place = pickPlaceFromMap(allLayers, d.linkedMapLayerId) ?? FALLBACK_PLACE;
  const { text: effectiveText, spans: effectiveSpans } = substituteTokensWithSpans(d, place);

  // Synthesize a minimal layer wrapper if only `defaults` was passed (legacy).
  const synthetic: TextLayer = layer ?? ({
    id: "__preview__",
    name: "preview",
    type: "text",
    xPct: 0,
    yPct: 0,
    wPct: 100,
    hPct: 100,
    zIndex: 0,
    locks: {} as TextLayer["locks"],
    defaults: d,
  } as TextLayer);

  // Texten sätts på en tavla i full storlek och skalas ner. I en miniatyr på
  // 90 px skulle minsta teckenstorleken (4 px) annars göra småtexten för stor,
  // och raderna skulle klippas.
  const k = Math.min(1, shortPx / PREVIEW_SHORT_PX);
  const box = { w: w / k, h: height / k };

  return (
    <div className="relative w-full h-full">
      <div style={{ position: "absolute", left: 0, top: 0, width: box.w, height: box.h, transform: `scale(${k})`, transformOrigin: "0 0" }}>
        <TextLayerView
          layer={synthetic}
          effectiveText={effectiveText}
          effectiveFont={d.font}
          effectiveSpans={effectiveSpans}
          canvasShortPx={shortPx / k}
          layerHeightPx={box.h}
          boxPx={box}
        />
      </div>
    </div>
  );
}
