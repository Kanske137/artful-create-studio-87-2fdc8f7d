// Platser: kundens val läggs i stilens platslager, och textlager med placeText
// fylls från landmärket ([[name]], [[type]], [[coords]] …). Körs på samma
// ställen som naturtavlornas val (editorns vy, stilbilderna, tryckfilen och
// kundvagnen).
import type { PlaceDefaults, TemplateLayer } from "@/lib/template-schema";
import type { LayerValue } from "@/stores/editorStore";
import type { SpeciesLang } from "@/lib/nature/species";
import { PLACES, placeTextFor, type PlaceId } from "./places";
import { CARD_DATE, OWN_EVENT, shownPlace } from "./render-place";

export type PlaceLayer = Extract<TemplateLayer, { type: "place" }>;
const isPlaceLayer = (l: TemplateLayer): l is PlaceLayer => l.type === "place";

/** Det kunden kan ändra i panelen "Plats". */
export interface PlaceChoice {
  place?: PlaceId;
  /** Kundens egen händelse på tidslinjen. */
  ownYear?: string;
  ownText?: string;
  /** Datumet i vykortets stämpel. */
  date?: string;
}

/** Lagrets inställningar med kundens val ovanpå. */
export function withPlaceChoice(d: PlaceDefaults, c: PlaceChoice | undefined): PlaceDefaults {
  if (!c || d.customerChoices === false) return d;
  const next: PlaceDefaults = { ...d };
  if (c.place && (!d.places.length || d.places.includes(c.place))) next.place = c.place;
  if (c.ownYear !== undefined) next.ownYear = c.ownYear.slice(0, 12);
  if (c.ownText !== undefined) next.ownText = c.ownText.slice(0, 80);
  if (c.date !== undefined) next.date = c.date.slice(0, 12);
  return next;
}

/** Kundens val (från första platslagret som har ett) och lagret i stilen. */
export function placeState(layers: TemplateLayer[], values: Record<string, LayerValue> | undefined): { layer: PlaceLayer; choice: PlaceChoice | undefined; merged: PlaceDefaults } | null {
  const all = layers.filter(isPlaceLayer);
  const first = all[0];
  if (!first) return null;
  let choice: PlaceChoice | undefined;
  for (const l of all) {
    const v = values?.[l.id];
    if (v && v.kind === "place") {
      choice = v.choice;
      break;
    }
  }
  return { layer: first, choice, merged: withPlaceChoice(first.defaults, choice) };
}

/** Lägger kundens val i platslagren och fyller textlagren med placeText. */
export function applyPlaceChoices<L extends TemplateLayer>(layers: L[], values: Record<string, LayerValue> | undefined, lang: SpeciesLang): L[] {
  const state = placeState(layers, values);
  if (!state) return layers;
  const id = shownPlace(state.merged);
  return layers.map((l) => {
    if (isPlaceLayer(l)) return { ...l, defaults: withPlaceChoice(l.defaults, state.choice) } as L;
    if (l.type === "text" && l.defaults.placeText) return { ...l, defaults: { ...l.defaults, text: placeTextFor(l.defaults.text, id, lang) } } as L;
    return l;
  });
}

/** Vad kunden kan välja i stilen (panelen visar bara de fälten). */
export interface PlaceFields {
  places: PlaceId[];
  /** Egen händelse på tidslinjen (faktaplanschen). */
  own: boolean;
  /** Datumet i stämpeln (vykortets baksida, bara stående). */
  date: boolean;
}

export function placeFields(d: PlaceDefaults, portrait = true): PlaceFields {
  return {
    places: d.places.length > 1 ? d.places : [],
    own: d.kind === "facts",
    date: d.kind === "card" && portrait,
  };
}

/** Har stilen något för kunden att välja? */
export function hasPlaceFields(d: PlaceDefaults): boolean {
  if (d.customerChoices === false) return false;
  const f = placeFields(d);
  return f.places.length > 1 || f.own || f.date;
}

/** Kundvagnens rad: landmärket och kundens egen händelse. */
export function placeSummary(d: PlaceDefaults, lang: SpeciesLang, portrait = true): string {
  const f = placeFields(d, portrait);
  const parts = [PLACES[shownPlace(d)].name[lang]];
  if (f.own) parts.push([d.ownYear ?? OWN_EVENT.year, d.ownText ?? OWN_EVENT.text[lang]].map((s) => s.trim()).filter(Boolean).join(" "));
  if (f.date) parts.push((d.date ?? CARD_DATE).trim());
  return parts.filter(Boolean).join(" · ");
}
