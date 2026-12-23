// Faktaplansch: kundens artval läggs in i stilens artlager, och textlager med
// speciesText fylls från arten ([[name]], [[latin]], [[fun]] …). Körs på samma
// ställen som molekyltavlans val (editorns vy, tryckfilen och kundvagnen).
import type { BirdEntry, CatchEntry, FlowerPerson, SpeciesDefaults, TemplateLayer } from "@/lib/template-schema";
import type { LayerValue } from "@/stores/editorStore";
import { catchFieldsIn, catchTextFor, type CatchField } from "./catch";
import { birdsTextFor } from "./garden-birds";
import { applyAnatomyChoices } from "@/lib/anatomy/apply";
import { applyPlaceChoices } from "@/lib/places/apply";
import { shownBirds } from "./render-birds";
import { speciesTextFor } from "./format";
import { flowersTextFor } from "./render-flowers";
import { shownCatches } from "./render-catch";
import { isSpeciesId, resolveSpecies, type Species, type SpeciesLang } from "./species";

export type SpeciesLayer = Extract<TemplateLayer, { type: "species" }>;

const isSpeciesLayer = (l: TemplateLayer): l is SpeciesLayer => l.type === "species";

/** Får lagret visa arten? (Herbariearket tar bara växter.) */
export function speciesAllowed(layer: SpeciesLayer, speciesId: string): boolean {
  const g = layer.defaults.groups;
  return !g || g.includes(resolveSpecies(speciesId).group);
}

/** Kundens val: arten i det första artlagret som har ett giltigt val. */
export function speciesChoice(layers: TemplateLayer[], values: Record<string, LayerValue> | undefined): string | null {
  for (const l of layers) {
    if (!isSpeciesLayer(l) || l.defaults.customerChoices === false) continue;
    const v = values?.[l.id];
    if (v && v.kind === "species" && isSpeciesId(v.species)) return v.species!;
  }
  return null;
}

/** Arten som stilen visar: kundens val om stilen tillåter det, annars mallens. */
export function shownSpeciesId(layers: TemplateLayer[], values: Record<string, LayerValue> | undefined): string | null {
  const first = layers.find(isSpeciesLayer);
  if (!first) return null;
  const choice = speciesChoice(layers, values);
  return choice && first.defaults.customerChoices !== false && speciesAllowed(first, choice) ? choice : first.defaults.species;
}

export function shownSpecies(layers: TemplateLayer[], values: Record<string, LayerValue> | undefined): Species | null {
  const id = shownSpeciesId(layers, values);
  return id ? resolveSpecies(id) : null;
}

function withSpecies(layer: SpeciesLayer, id: string): SpeciesDefaults {
  if (layer.defaults.customerChoices === false || !speciesAllowed(layer, id) || layer.defaults.species === id) return layer.defaults;
  return { ...layer.defaults, species: id };
}

/** Egna rader med exempeltext för stilens förvalda art ("Stugans igelkott")
 *  byts mot sin artneutrala text när stilen visar en annan art. Kundens egen
 *  text (överskrivning i layerValues) påverkas inte. Används av panelen, så
 *  att textfältet visar samma förval som tavlan. */
export function withSpeciesAltTexts<L extends TemplateLayer>(
  layers: L[],
  values: Record<string, LayerValue> | undefined,
): L[] {
  if (!layers.some((l) => l.type === "text" && l.defaults.speciesAltText)) return layers;
  const tpl = (layers as TemplateLayer[]).find(isSpeciesLayer)?.defaults.species ?? null;
  const id = shownSpeciesId(layers, values);
  if (!id || id === tpl) return layers;
  return layers.map((l) =>
    l.type === "text" && l.defaults.speciesAltText
      ? ({ ...l, defaults: { ...l.defaults, text: l.defaults.speciesAltText } } as L)
      : l,
  );
}

// ------------------------------------------------------------ födelseblommor

export type FlowersLayer = Extract<TemplateLayer, { type: "flowers" }>;
const isFlowersLayer = (l: TemplateLayer): l is FlowersLayer => l.type === "flowers";

/** Födelseblommor: kundens lista (från första blomlagret med ett val), annars
 *  mallens exempel. null om stilen saknar blomlager. */
export function flowersPeople(layers: TemplateLayer[], values: Record<string, LayerValue> | undefined): FlowerPerson[] | null {
  const first = layers.find(isFlowersLayer);
  if (!first) return null;
  for (const l of layers) {
    if (!isFlowersLayer(l) || l.defaults.customerChoices === false) continue;
    const v = values?.[l.id];
    if (v && v.kind === "flowers" && v.people?.length) return v.people;
  }
  return first.defaults.people;
}

/** Kundens personer läggs i stilens blomlager och textlager med flowersText
 *  fylls (namn, månader och blommor på kundens språk). */
export function applyFlowersChoices<L extends TemplateLayer>(
  layers: L[],
  values: Record<string, LayerValue> | undefined,
  lang: SpeciesLang,
): L[] {
  const people = flowersPeople(layers, values);
  if (!people) return layers;
  const first = (layers as TemplateLayer[]).find(isFlowersLayer)!;
  const shown = people.slice(0, Math.max(1, first.defaults.maxPeople));
  return layers.map((l) => {
    if (isFlowersLayer(l)) {
      return l.defaults.customerChoices === false ? l : ({ ...l, defaults: { ...l.defaults, people } } as L);
    }
    if (l.type === "text" && l.defaults.flowersText) {
      return { ...l, defaults: { ...l.defaults, text: flowersTextFor(l.defaults.text, shown, lang, first.defaults.source) } } as L;
    }
    return l;
  });
}

// ------------------------------------------------------------ fångsttavla

export type CatchLayer = Extract<TemplateLayer, { type: "catch" }>;
const isCatchLayer = (l: TemplateLayer): l is CatchLayer => l.type === "catch";

export interface CatchState {
  catches: CatchEntry[];
  angler: string;
  /** Högst så många fångster i stilen. */
  max: number;
}

/** Fångsttavla: kundens fångster och namn (från första fångstlagret med ett
 *  val), annars mallens exempel. null om stilen saknar fångstlager. */
export function catchState(layers: TemplateLayer[], values: Record<string, LayerValue> | undefined): CatchState | null {
  const first = layers.find(isCatchLayer);
  if (!first) return null;
  const max = Math.max(...layers.filter(isCatchLayer).map((l) => l.defaults.maxCatches));
  for (const l of layers) {
    if (!isCatchLayer(l) || l.defaults.customerChoices === false) continue;
    const v = values?.[l.id];
    if (v && v.kind === "catch" && v.catches?.length) return { catches: v.catches, angler: v.angler ?? first.defaults.angler, max };
  }
  return { catches: first.defaults.catches, angler: first.defaults.angler, max };
}

/** Fälten stilen använder (för kundpanelen): texter med [[weight]] …, och lager
 *  som visar mått, plats eller namn. */
export function catchFieldsUsed(layers: TemplateLayer[]): Set<CatchField> {
  const out = new Set<CatchField>();
  for (const l of layers) {
    if (l.type === "text" && l.defaults.catchText) catchFieldsIn(l.defaults.text).forEach((f) => out.add(f));
    if (isCatchLayer(l)) {
      const lay = l.defaults.layout;
      if (lay === "ruler") out.add("length");
      if (lay === "stats") ["weight", "length", "date"].forEach((f) => out.add(f as CatchField));
      if (lay === "list") ["weight", "length", "date", "place"].forEach((f) => out.add(f as CatchField));
      if (lay === "table") ["angler", "weight", "length", "date", "place"].forEach((f) => out.add(f as CatchField));
    }
  }
  return out;
}

/** Kundens fångst läggs i stilens fångstlager och textlager med catchText
 *  fylls (fisken, måtten, datumet och platsen på kundens språk). */
export function applyCatchChoices<L extends TemplateLayer>(
  layers: L[],
  values: Record<string, LayerValue> | undefined,
  lang: SpeciesLang,
): L[] {
  const state = catchState(layers, values);
  if (!state) return layers;
  const shown = shownCatches({ catches: state.catches, maxCatches: state.max });
  return layers.map((l) => {
    if (isCatchLayer(l)) {
      return l.defaults.customerChoices === false ? l : ({ ...l, defaults: { ...l.defaults, catches: state.catches, angler: state.angler } } as L);
    }
    if (l.type === "text" && l.defaults.catchText) {
      return { ...l, defaults: { ...l.defaults, text: catchTextFor(l.defaults.text, shown, state.angler, lang) } } as L;
    }
    return l;
  });
}

// ------------------------------------------------------------ fågelplansch

export type BirdsLayer = Extract<TemplateLayer, { type: "birds" }>;
const isBirdsLayer = (l: TemplateLayer): l is BirdsLayer => l.type === "birds";

export interface BirdsState {
  birds: BirdEntry[];
  /** Högst så många fåglar i stilen. */
  max: number;
  /** Stilen visar namn och storlek per fågel (Familjen på grenen). */
  named: boolean;
}

/** Fågelplansch: kundens fåglar (från första fågellagret med ett val), annars
 *  mallens exempel. null om stilen saknar fågellager. */
export function birdsState(layers: TemplateLayer[], values: Record<string, LayerValue> | undefined): BirdsState | null {
  const all = layers.filter(isBirdsLayer);
  const first = all[0];
  if (!first) return null;
  const max = Math.max(...all.map((l) => l.defaults.maxBirds));
  const named = all.some((l) => l.defaults.layout === "branch");
  for (const l of all) {
    if (l.defaults.customerChoices === false) continue;
    const v = values?.[l.id];
    if (v && v.kind === "birds" && v.birds?.length) return { birds: v.birds, max, named };
  }
  return { birds: first.defaults.birds, max, named };
}

/** Kundens fåglar läggs i stilens fågellager och textlager med birdsText
 *  fylls ([[figs]] och [[birds]] på kundens språk). */
export function applyBirdsChoices<L extends TemplateLayer>(
  layers: L[],
  values: Record<string, LayerValue> | undefined,
  lang: SpeciesLang,
): L[] {
  const state = birdsState(layers, values);
  if (!state) return layers;
  const shown = shownBirds({ birds: state.birds, maxBirds: state.max });
  return layers.map((l) => {
    if (isBirdsLayer(l)) {
      return l.defaults.customerChoices === false ? l : ({ ...l, defaults: { ...l.defaults, birds: state.birds } } as L);
    }
    if (l.type === "text" && l.defaults.birdsText) {
      return { ...l, defaults: { ...l.defaults, text: birdsTextFor(l.defaults.text, shown, lang) } } as L;
    }
    return l;
  });
}

/** Kundens val i naturtavlorna: födelseblommornas personer, fångsttavlans
 *  fångst, fågelplanschens fåglar och faktaplanschens art. */
export function applySpeciesChoices<L extends TemplateLayer>(
  layers0: L[],
  values: Record<string, LayerValue> | undefined,
  lang: SpeciesLang,
): L[] {
  const layers = applyPlaceChoices(applyAnatomyChoices(applyBirdsChoices(applyCatchChoices(applyFlowersChoices(layers0, values, lang), values, lang), values, lang), values, lang), values, lang);
  const id = shownSpeciesId(layers, values);
  if (!id) return layers;
  const s = resolveSpecies(id);
  return withSpeciesAltTexts(layers, values).map((l) => {
    if (isSpeciesLayer(l)) {
      const d = withSpecies(l, id);
      return d === l.defaults ? l : ({ ...l, defaults: d } as L);
    }
    if (l.type === "text" && l.defaults.speciesText) {
      return { ...l, defaults: { ...l.defaults, text: speciesTextFor(l.defaults.text, s, lang) } } as L;
    }
    return l;
  });
}
