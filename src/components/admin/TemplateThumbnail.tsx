import { BackdropLayerView } from "@/components/editor/layers/BackdropLayerView";
// Tiny non-interactive preview of a template's layout.
// Renders inside admin config cards AND inside the "Stilar"-picker (admin +
// kundvy). Reuses MapLayerPreview / TextLayerPreview so the visual matches
// the editable canvas. Two sizing modes:
//
//   • Default: pass `width` + `height` (px). Component is fixed-size.
//   • `fill`: component takes the full size of its parent (use with a
//     wrapper that sets `aspect-ratio`). `width`/`height` then act only as
//     resolution hints for Mapbox/text scaling (default 240×320).
import { ElementsLayerView } from "@/components/editor/layers/ElementsLayerView";
import { KidsLayerView } from "@/components/editor/layers/KidsLayerView";
import { MoleculeLayerView } from "@/components/editor/layers/MoleculeLayerView";
import { kidsLangOf, kidsSourceTexts } from "@/lib/kids/render-kids";
import { applyMoleculeChoices } from "@/lib/molecules/apply";
import { moleculeLangFor } from "@/lib/molecules/names";
import { SpeciesLayerView } from "@/components/editor/layers/SpeciesLayerView";
import { FlowersLayerView } from "@/components/editor/layers/FlowersLayerView";
import { CatchLayerView } from "@/components/editor/layers/CatchLayerView";
import { BirdsLayerView } from "@/components/editor/layers/BirdsLayerView";
import { AnatomyLayerView } from "@/components/editor/layers/AnatomyLayerView";
import { PlaceLayerView } from "@/components/editor/layers/PlaceLayerView";
import { applySpeciesChoices, speciesChoice } from "@/lib/nature/apply";
import { speciesLangFor } from "@/lib/nature/species";
import { elementsSourceText } from "@/lib/elements/render-elements";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { studBackgroundCss } from "@/lib/acrylic-stud";
import type { Orientation, Template } from "@/lib/template-schema";
import MapLayerPreview from "./MapLayerPreview";
import TextLayerPreview from "./TextLayerPreview";
import { ShapeLayerView } from "@/components/editor/layers/ShapeLayerView";
import StarmapLayerView from "@/components/editor/layers/StarmapLayerView";
import { RaceElevationView, RaceSplitsView, RaceStatsView } from "@/components/editor/layers/RaceLayerViews";
import { SAMPLE_ELEVATION, SAMPLE_SPLITS, SAMPLE_STATS } from "@/lib/race/sample";
import { LyricsView, WaveformView } from "@/components/editor/layers/SongLayerViews";
import { SAMPLE_LYRICS, SAMPLE_SONG } from "@/lib/song/sample";
import { BabyLayerView } from "@/components/editor/layers/BabyLayerView";
import { birthRenderInput, useBirthStore } from "@/stores/birthStore";
import { placeBirthLayout } from "@/lib/birth/placement";
import { birthSkyFor, composeBirthLayers } from "@/lib/birth/layout";
import { applyFlowLayout } from "@/lib/flow-layout";
import { useEditorStore } from "@/stores/editorStore";

type LayoutOverride = {
  defaultLayout: Template["defaultLayout"];
  canvasLayout?: Template["canvasLayout"];
};

interface Props {
  template: Template | null;
  width?: number;
  height?: number;
  /** When true, the outer container fills its parent (use a wrapper with
   *  `aspect-ratio` set). `width`/`height` are only used as resolution hints. */
  fill?: boolean;
  /** Which orientation block to render. Defaults to "portrait". */
  orientation?: Orientation;
  /** Render this layout block instead of `template.defaultLayout/canvasLayout`.
   *  Useful for previewing one of `template.extraLayouts` without rebuilding
   *  a full Template object. */
  layoutOverride?: LayoutOverride;
  /** "poster" | "canvas" | "aluminum" | "acrylic" */
  productType?: string | null;
}

export default function TemplateThumbnail({
  template,
  width: hintWidth = 120,
  height: hintHeight = 160,
  fill = false,
  orientation = "portrait",
  layoutOverride,
  productType,
}: Props) {
  // Låttextstilarnas exempeltext på kundens språk (admin visar svenska).
  const { t, i18n } = useTranslation();
  const sampleLyrics = t("song.sampleLyrics", { defaultValue: SAMPLE_LYRICS });
  // I fill-läget styrs storleken av föräldern: mät den, så att text och
  // linjer skalas mot miniatyrens verkliga bredd (annars blev texten för
  // stor i små miniatyrer, t.ex. stilväljaren).
  const boxRef = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    if (!fill) return;
    const el = boxRef.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setMeasured({ w: r.width, h: r.height });
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fill]);
  const width = fill && measured ? measured.w : hintWidth;
  const height = fill && measured ? measured.h : hintHeight;
  const isCanvas = productType === "canvas";
  const isAcrylic = productType === "acrylic";

  const source = layoutOverride ?? (template
    ? { defaultLayout: template.defaultLayout, canvasLayout: template.canvasLayout }
    : null);

  const useCanvasLayout = isCanvas && !!source?.canvasLayout;
  const layoutBlock = useCanvasLayout ? source?.canvasLayout : source?.defaultLayout;
  const layout = layoutBlock ? layoutBlock[orientation] : null;
  // Födelsetavla: stilbilderna visar kundens textplacering.
  // Dolda rader (t.ex. "Ritad i skala 1:1") visas inte och flödet stänger luckan.
  const placement = useBirthStore((s) => s.placement);
  const hiddenLayerIds = useEditorStore((s) => s.hiddenLayerIds);
  const isBirth = !!template?.productOptions.birthOptions?.enabled;
  const birthChildren = useBirthStore((s) => s.children);
  const birth = useMemo(() => birthRenderInput({ children: birthChildren }), [birthChildren]);
  // Miniatyren är en 50 cm bred tavla i sina egna proportioner (liggande
  // 70 cm bred, så att ett barn i normal längd får plats liggande).
  const birthFrontWcm = width > height ? 70 : 50;
  const birthFrontHcm = width > 0 ? (birthFrontWcm * height) / width : 70;
  // Molekyltavla: stilbilderna visar kundens molekyl (samma lager-id i alla stilar).
  const moleculeId = layout?.layers.find((l) => l.type === "molecule")?.id;
  const moleculeValue = useEditorStore((s) => (moleculeId ? s.layerValues[moleculeId] : undefined));
  const moleculeLang = moleculeLangFor(i18n.language);
  // Faktaplansch: stilbilderna visar kundens art (samma lager-id i alla stilar).
  const speciesPick = useEditorStore((s) => (layout ? speciesChoice(layout.layers, s.layerValues) : null));
  const speciesLang = speciesLangFor(i18n.language);
  // Födelseblommor: stilbilderna visar kundens personer (samma lager-id i alla stilar).
  const flowersId = layout?.layers.find((l) => l.type === "flowers")?.id;
  const flowersValue = useEditorStore((s) => (flowersId ? s.layerValues[flowersId] : undefined));
  // Fångsttavla: stilbilderna visar kundens fångst (samma lager-id i alla stilar).
  const catchId = layout?.layers.find((l) => l.type === "catch")?.id;
  const catchValue = useEditorStore((s) => (catchId ? s.layerValues[catchId] : undefined));
  // Fågelplansch: stilbilderna visar kundens fåglar (samma lager-id i alla stilar).
  const birdsId = layout?.layers.find((l) => l.type === "birds")?.id;
  const birdsValue = useEditorStore((s) => (birdsId ? s.layerValues[birdsId] : undefined));
  // Anatomi: stilbilderna visar kundens val (samma lager-id i alla stilar).
  const anatomyId = layout?.layers.find((l) => l.type === "anatomy")?.id;
  const anatomyValue = useEditorStore((s) => (anatomyId ? s.layerValues[anatomyId] : undefined));
  // Platser: stilbilderna visar kundens landmärke (samma lager-id i alla stilar).
  const placeId = layout?.layers.find((l) => l.type === "place")?.id;
  const placeValue = useEditorStore((s) => (placeId ? s.layerValues[placeId] : undefined));
  const layers = useMemo(() => {
    if (!layout) return [];
    let base = layout.layers;
    if (moleculeId) {
      base = applyMoleculeChoices(base, moleculeValue ? { [moleculeId]: moleculeValue } : undefined, moleculeLang);
    }
    if (base.some((l) => l.type === "species")) {
      const values = speciesPick
        ? Object.fromEntries(base.filter((l) => l.type === "species").map((l) => [l.id, { kind: "species" as const, species: speciesPick }]))
        : undefined;
      base = applySpeciesChoices(base, values, speciesLang);
    }
    if (flowersId) {
      base = applySpeciesChoices(base, flowersValue ? { [flowersId]: flowersValue } : undefined, speciesLang);
    }
    if (catchId) {
      base = applySpeciesChoices(base, catchValue ? { [catchId]: catchValue } : undefined, speciesLang);
    }
    if (birdsId) {
      base = applySpeciesChoices(base, birdsValue ? { [birdsId]: birdsValue } : undefined, speciesLang);
    }
    if (anatomyId) {
      base = applySpeciesChoices(base, anatomyValue ? { [anatomyId]: anatomyValue } : undefined, speciesLang);
    }
    if (placeId) {
      base = applySpeciesChoices(base, placeValue ? { [placeId]: placeValue } : undefined, speciesLang);
    }
    if (isBirth) {
      const placed = placeBirthLayout(layout.layers, layout.flow, placement, birthChildren.length);
      const hidden = (id: string) => !!hiddenLayerIds[id];
      const flowed = applyFlowLayout(placed.layers, placed.flow, hidden).filter((l) => !hidden(l.id));
      // Samma centrering av barn och text som i editorn och trycket.
      base = composeBirthLayers(flowed, birth, birthFrontWcm, birthFrontHcm, layout.background.color);
    }
    return [...base].sort((a, b) => a.zIndex - b.zIndex);
  }, [layout, isBirth, placement, hiddenLayerIds, birth, birthChildren.length, birthFrontWcm, birthFrontHcm, moleculeId, moleculeValue, moleculeLang, speciesPick, speciesLang, flowersId, flowersValue, catchId, catchValue, birdsId, birdsValue, anatomyId, anatomyValue, placeId, placeValue]);

  const containerStyle: React.CSSProperties = fill
    ? { background: layout?.background.color }
    : { width, height, background: layout?.background.color };
  const containerClass = fill
    ? "relative w-full h-full overflow-hidden shrink-0"
    : "relative rounded border overflow-hidden shadow-sm shrink-0";

  if (!layout) {
    return (
      <div
        className={
          fill
            ? "w-full h-full bg-muted flex items-center justify-center text-[10px] text-muted-foreground"
            : "rounded border border-dashed bg-muted flex items-center justify-center text-[10px] text-muted-foreground"
        }
        style={fill ? undefined : { width, height }}
      >
        Tom
      </div>
    );
  }

  return (
    <div ref={boxRef} className={containerClass} style={containerStyle}>
      {layers.map((layer) => {
        const style: React.CSSProperties = {
          position: "absolute",
          left: `${layer.xPct}%`,
          top: `${layer.yPct}%`,
          width: `${layer.wPct}%`,
          height: `${layer.hPct}%`,
          zIndex: layer.zIndex,
        };
        const w = (layer.wPct / 100) * width;
        const h = (layer.hPct / 100) * height;
        if (layer.type === "map") {
          return (
            <div key={layer.id} style={style}>
              <MapLayerPreview defaults={layer.defaults} width={w} height={h} />
            </div>
          );
        }
        if (layer.type === "text") {
          return (
            <div key={layer.id} style={style}>
              <TextLayerPreview
                layer={layer}
                allLayers={layers}
                height={h}
                width={w}
                canvasShortPx={Math.min(width, height)}
              />
            </div>
          );
        }
        if (layer.type === "waveform") {
          return (
            <div key={layer.id} style={style}>
              <WaveformView layer={layer} song={SAMPLE_SONG} canvasShortPx={Math.min(width, height)} />
            </div>
          );
        }
        if (layer.type === "baby") {
          // Födelsetavla: kundens barn (eller exempelbarnet) över hela framsidan,
          // på en 50 cm bred tavla i miniatyrens proportioner.
          return (
            <div key={layer.id} style={{ position: "absolute", inset: 0, zIndex: layer.zIndex }}>
              <BabyLayerView
                layer={layer}
                birth={birth}
                frontWcm={birthFrontWcm}
                frontHcm={birthFrontHcm}
                bg={layout.background.color}
                sky={birthSkyFor(layer, layers)}
                coarse
              />
            </div>
          );
        }
        if (layer.type === "backdrop") {
          return (
            <div key={layer.id} style={style}>
              <BackdropLayerView layer={layer} canvasShortPx={Math.min(width, height)} />
            </div>
          );
        }
        if (layer.type === "molecule") {
          return (
            <div key={layer.id} style={style}>
              <MoleculeLayerView layer={layer} />
            </div>
          );
        }
        if (layer.type === "species") {
          return (
            <div key={layer.id} style={style}>
              <SpeciesLayerView layer={layer} lang={speciesLang} canvasShortPx={Math.min(width, height)} />
            </div>
          );
        }
        if (layer.type === "flowers") {
          return (
            <div key={layer.id} style={style}>
              <FlowersLayerView layer={layer} lang={speciesLang} canvasShortPx={Math.min(width, height)} />
            </div>
          );
        }
        if (layer.type === "catch") {
          return (
            <div key={layer.id} style={style}>
              <CatchLayerView layer={layer} lang={speciesLang} canvasShortPx={Math.min(width, height)} />
            </div>
          );
        }
        if (layer.type === "anatomy") {
          return (
            <div key={layer.id} style={style}>
              <AnatomyLayerView layer={layer} lang={speciesLang} canvasShortPx={Math.min(width, height)} />
            </div>
          );
        }
        if (layer.type === "place") {
          return (
            <div key={layer.id} style={style}>
              <PlaceLayerView layer={layer} lang={speciesLang} canvasShortPx={Math.min(width, height)} />
            </div>
          );
        }
        if (layer.type === "birds") {
          return (
            <div key={layer.id} style={style}>
              <BirdsLayerView layer={layer} lang={speciesLang} canvasShortPx={Math.min(width, height)} />
            </div>
          );
        }
        if (layer.type === "kids") {
          const src = kidsSourceTexts(layer, layers);
          return (
            <div key={layer.id} style={style}>
              <KidsLayerView
                layer={layer}
                name={src.name}
                list={src.list}
                lang={kidsLangOf(layer.defaults, i18n.language)}
              />
            </div>
          );
        }
        if (layer.type === "elements") {
          return (
            <div key={layer.id} style={style}>
              <ElementsLayerView
                layer={layer}
                text={elementsSourceText(layer, layers)}
                lang="sv"
                canvasShortPx={Math.min(width, height)}
              />
            </div>
          );
        }
        if (layer.type === "lyrics") {
          return (
            <div key={layer.id} style={style}>
              <LyricsView layer={layer} text={sampleLyrics} canvasShortPx={Math.min(width, height)} />
            </div>
          );
        }
        if (layer.type === "elevation") {
          return (
            <div key={layer.id} style={style}>
              <RaceElevationView layer={layer} series={SAMPLE_ELEVATION} routeColor="#FC4C02" canvasShortPx={Math.min(width, height)} />
            </div>
          );
        }
        if (layer.type === "splits") {
          return (
            <div key={layer.id} style={style}>
              <RaceSplitsView layer={layer} splits={SAMPLE_SPLITS} routeColor="#FC4C02" canvasShortPx={Math.min(width, height)} />
            </div>
          );
        }
        if (layer.type === "raceStats") {
          return (
            <div key={layer.id} style={style}>
              <RaceStatsView
                layer={layer}
                items={SAMPLE_STATS.filter((it) => layer.defaults.items.includes(it.key)).slice(0, 3)}
                canvasShortPx={Math.min(width, height)}
              />
            </div>
          );
        }
        if (layer.type === "starmap") {
          return (
            <div key={layer.id} style={style}>
              <StarmapLayerView
                layer={layer}
                center={layer.defaults.center}
                dateISO={layer.defaults.dateISO}
                timeHHMM={layer.defaults.timeHHMM}
                showConstellations={layer.defaults.showConstellations}
                showGrid={layer.defaults.showGrid}
              />
            </div>
          );
        }
        if (layer.type === "line") {
          return (
            <div
              key={layer.id}
              style={{ ...style, background: layer.defaults.color }}
            />
          );
        }
        if (layer.type === "margin") {
          const pct = layer.defaults.thicknessPct;
          return (
            <div
              key={layer.id}
              style={{
                ...style,
                border: `${Math.max(1, pct / 4)}px solid ${layer.defaults.color}`,
                background: "transparent",
              }}
            />
          );
        }
        if (layer.type === "shape") {
          return (
            <div key={layer.id} style={style}>
              <ShapeLayerView layer={layer} canvasShortPx={Math.min(width, height)} />
            </div>
          );
        }
        if (layer.type === "image") {
          return (
            <div key={layer.id} style={style}>
              {layer.defaults.url ? (
                <img
                  src={layer.defaults.url}
                  alt=""
                  className="w-full h-full"
                  style={{ objectFit: layer.defaults.fit }}
                  draggable={false}
                />
              ) : (
                <div className="w-full h-full bg-muted/40" />
              )}
            </div>
          );
        }
        if (layer.type === "photo") {
          const clipPath =
            layer.defaults.shape === "circle" ? "circle(50% at 50% 50%)" : undefined;
          const src = layer.defaults.placeholderUrl;
          return (
            <div key={layer.id} style={{ ...style, overflow: "hidden", clipPath }}>
              {src ? (
                <img
                  src={src}
                  alt=""
                  className={`w-full h-full ${
                    layer.defaults.fit === "contain" ? "object-contain" : "object-cover"
                  }`}
                  draggable={false}
                />
              ) : (
                <div className="w-full h-full bg-muted/40 border border-dashed border-foreground/20" />
              )}
            </div>
          );
        }
        if (layer.type === "aiPhoto") {
          const clipPath =
            layer.defaults.shape === "circle" ? "circle(50% at 50% 50%)" : undefined;
          // Prefer an orientation-matching reference when available so the
          // thumbnail mirrors what the customer will see in that orientation.
          const refs = layer.defaults.referenceImages ?? [];
          const orientMatch =
            refs.find((r) => (r.orientation ?? "any") === orientation) ??
            refs.find((r) => (r.orientation ?? "any") === "any") ??
            refs[0];
          const src = orientMatch?.url ?? layer.defaults.referenceImageUrl;
          return (
            <div key={layer.id} style={{ ...style, overflow: "hidden", clipPath }}>
              {src ? (
                <img
                  src={src}
                  alt=""
                  className={`w-full h-full ${
                    layer.defaults.fit === "contain" ? "object-contain" : "object-cover"
                  }`}
                  draggable={false}
                />
              ) : (
                <div className="w-full h-full bg-accent/40 border border-dashed border-primary/30" />
              )}
            </div>
          );
        }
        return null;
      })}
      {isAcrylic && (
        <>
          {[
            { top: "6%", left: "6%" },
            { top: "6%", right: "6%" },
            { bottom: "6%", left: "6%" },
            { bottom: "6%", right: "6%" },
          ].map((pos, i) => (
            <div
              key={i}
              className="absolute rounded-full pointer-events-none"
              style={{
                width: "8%",
                height: "6%",
                ...pos,
                background: studBackgroundCss(),
                boxShadow: "0 0.5px 1px rgba(0,0,0,0.4), inset 0 0 0 0.5px rgba(28,31,34,0.7)",
              }}
              aria-hidden
            />
          ))}
        </>
      )}
    </div>
  );
}
