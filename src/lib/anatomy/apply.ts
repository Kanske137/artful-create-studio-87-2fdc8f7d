// Anatomi: kundens val läggs i stilens anatomilager, och textlager med
// anatomyText fylls från motivet ([[latin]], [[view]] …). Körs på samma
// ställen som naturtavlornas val (editorns vy, stilbilderna, tryckfilen och
// kundvagnen).
import type { AnatomyDefaults, AnatomyPerson, TemplateLayer } from "@/lib/template-schema";
import type { LayerValue } from "@/stores/editorStore";
import type { SpeciesLang } from "@/lib/nature/species";
import { LOCAL_EXAMPLES } from "@/lib/template-i18n";
import { ageLabel, anatomyTextFor, BPM_UNIT, EYE_PHRASES, MOTIF_LABELS, MOTIF_TEXT, OWN_ANCHORS, ownLabelsFor, type AnatomyMotif, type EyeColorId } from "./labels";
import { eyeLabel, nearestEyeColor } from "./eye-color";
import { shownMotif, shownPeople } from "./render-anatomy";

export type AnatomyLayer = Extract<TemplateLayer, { type: "anatomy" }>;
const isAnatomyLayer = (l: TemplateLayer): l is AnatomyLayer => l.type === "anatomy";

/** Det kunden kan ändra i panelen "Anatomi". */
export interface AnatomyChoice {
  motif?: AnatomyDefaults["motif"];
  noMotif?: boolean;
  labels?: AnatomyDefaults["labels"];
  ownLabels?: string[];
  people?: AnatomyPerson[];
  bpm?: number;
  ringTop?: string;
  ringBottom?: string;
}

/** Mallens exempelnamn på kundens marknad (Elsa → Emma på danska), som i textlagren. */
function localPeople(people: AnatomyPerson[], lang: SpeciesLang | undefined): AnatomyPerson[] {
  const dict = lang ? LOCAL_EXAMPLES[lang as keyof typeof LOCAL_EXAMPLES] : undefined;
  if (!dict) return people;
  return people.map((p) => {
    if (!p.name) return p;
    if (dict[p.name]) return { ...p, name: dict[p.name] };
    const [first, ...rest] = p.name.split(" ");
    const local = first ? dict[first] : undefined;
    return local ? { ...p, name: [local, ...rest].join(" ") } : p;
  });
}

/** Lagrets inställningar med kundens val ovanpå. Utan kundens personer visas
 *  mallens exempelnamn på kundens språk. */
export function withChoice(d0: AnatomyDefaults, c: AnatomyChoice | undefined, lang?: SpeciesLang): AnatomyDefaults {
  const d = c?.people?.length && d0.customerChoices !== false ? d0 : { ...d0, people: localPeople(d0.people, lang) };
  if (!c || d.customerChoices === false) return d;
  const next: AnatomyDefaults = { ...d };
  if (c.motif && (!d.motifs.length || d.motifs.includes(c.motif))) next.motif = c.motif;
  if (c.noMotif !== undefined && d.allowNoMotif) next.noMotif = c.noMotif;
  if (c.labels && d.labelChoice && c.labels !== "own") next.labels = c.labels;
  if (c.ownLabels && d.labels === "own") next.ownLabels = c.ownLabels.slice(0, 10);
  if (c.people?.length) next.people = c.people.slice(0, 6);
  if (c.bpm) next.bpm = Math.max(30, Math.min(220, Math.round(c.bpm)));
  if (c.ringTop !== undefined && d.medallion) next.ringTop = c.ringTop;
  if (c.ringBottom !== undefined && d.medallion) next.ringBottom = c.ringBottom;
  return next;
}

/** Kundens val (från första anatomilagret som har ett) och lagren i stilen. */
export function anatomyState(
  layers: TemplateLayer[],
  values: Record<string, LayerValue> | undefined,
  lang?: SpeciesLang,
): { layer: AnatomyLayer; choice: AnatomyChoice | undefined; merged: AnatomyDefaults } | null {
  const all = layers.filter(isAnatomyLayer);
  const first = all[0];
  if (!first) return null;
  let choice: AnatomyChoice | undefined;
  for (const l of all) {
    const v = values?.[l.id];
    if (v && v.kind === "anatomy") {
      choice = v.choice;
      break;
    }
  }
  return { layer: first, choice, merged: withChoice(first.defaults, choice, lang) };
}

/** Ett ensamt öga: mallens rad "Blå ögon" byts mot den färg kunden har valt. */
function eyeTextSwap(state: { layer: AnatomyLayer; merged: AnatomyDefaults }, lang: SpeciesLang): ((text: string) => string) | null {
  const { layer, merged } = state;
  if (merged.kind !== "iris" || merged.arrangement !== "one") return null;
  const color = (p: AnatomyPerson | undefined): EyeColorId => (p?.eyeHex ? nearestEyeColor(p.eyeHex) : ((p?.eye ?? "blue") as EyeColorId));
  const from = EYE_PHRASES[color(layer.defaults.people[0])][lang];
  const to = EYE_PHRASES[color(merged.people[0])][lang];
  return from === to ? null : (text) => text.replace(from, to);
}

/** Lägger kundens val i anatomilagren och fyller textlagren med anatomyText. */
export function applyAnatomyChoices<L extends TemplateLayer>(layers: L[], values: Record<string, LayerValue> | undefined, lang: SpeciesLang): L[] {
  const state = anatomyState(layers, values, lang);
  if (!state) return layers;
  const motif = shownMotif(state.merged);
  const eyes = eyeTextSwap(state, lang);
  return layers.map((l) => {
    if (isAnatomyLayer(l)) return { ...l, defaults: withChoice(l.defaults, state.choice, lang) } as L;
    if (eyes && l.type === "text") return { ...l, defaults: { ...l.defaults, text: eyes(l.defaults.text) } } as L;
    if (l.type === "text" && l.defaults.anatomyText) {
      return { ...l, defaults: { ...l.defaults, text: anatomyTextFor(l.defaults.text, motif, state.merged.bpm, lang) } } as L;
    }
    return l;
  });
}

/** Vad kunden kan välja i stilen (panelen visar bara de fälten). */
export interface AnatomyFields {
  /** Motiven att välja bland (minst två för att väljaren ska visas). */
  motifs: AnatomyMotif[];
  noMotif: boolean;
  /** Latin, kundens språk eller inga namn. */
  labels: boolean;
  /** Antal egna etiketter (0 = inga). */
  own: number;
  ring: boolean;
  people: null | {
    max: number;
    /** Antalet är givet av stilen (två händer, två ögon). */
    fixed: boolean;
    name: boolean;
    age: boolean;
    eye: boolean;
  };
  bpm: boolean;
}

export function anatomyFields(d: AnatomyDefaults): AnatomyFields {
  const motif = shownMotif(d);
  const none: AnatomyFields = { motifs: [], noMotif: false, labels: false, own: 0, ring: false, people: null, bpm: false };
  switch (d.kind) {
    case "plate":
      return {
        ...none,
        motifs: d.motifs.length > 1 ? d.motifs : [],
        labels: !d.medallion && d.labelChoice && d.labels !== "own" && !!MOTIF_LABELS[motif],
        own: d.labels === "own" ? (OWN_ANCHORS[motif]?.length ?? 0) : 0,
        ring: d.medallion,
      };
    case "xray":
      if (d.arrangement === "row") return { ...none, people: { max: Math.max(1, Math.min(6, d.maxPeople)), fixed: false, name: true, age: true, eye: false } };
      if (d.arrangement === "reach") return { ...none, people: { max: 2, fixed: true, name: false, age: true, eye: false } };
      return { ...none, people: { max: 1, fixed: true, name: d.xrayText, age: true, eye: false } };
    case "iris":
      if (d.arrangement === "grid") return { ...none, people: { max: Math.max(1, Math.min(6, d.maxPeople)), fixed: false, name: true, age: false, eye: true } };
      return { ...none, people: { max: d.arrangement === "duo" ? 2 : 1, fixed: true, name: false, age: false, eye: true } };
    case "ecg":
      return { ...none, bpm: true };
    case "wreath":
      return {
        ...none,
        motifs: d.motifs.length > 1 ? d.motifs : [],
        noMotif: d.allowNoMotif,
        people: motif === "iris" && !(d.noMotif && d.allowNoMotif) ? { max: 1, fixed: true, name: false, age: false, eye: true } : null,
      };
    default:
      return none;
  }
}

/** Har stilen något för kunden att välja? (Annars visas ingen anatomipanel.) */
export function hasAnatomyFields(d: AnatomyDefaults): boolean {
  if (d.customerChoices === false) return false;
  const f = anatomyFields(d);
  return f.motifs.length > 1 || f.noMotif || f.labels || f.own > 0 || f.ring || !!f.people || f.bpm;
}

/** Kundvagnens rad: det tavlan visar (motivet, personerna, pulsen …). */
export function anatomySummary(d: AnatomyDefaults, lang: SpeciesLang): string {
  const f = anatomyFields(d);
  const motif = shownMotif(d);
  const parts: string[] = [];
  if (f.motifs.length > 1 && !(d.noMotif && d.allowNoMotif)) parts.push(MOTIF_TEXT[motif].name[lang]);
  if (f.own > 0) parts.push(ownLabelsFor(motif, d.ownLabels, lang).map((s) => s.trim()).filter(Boolean).join(" / "));
  if (f.ring) parts.push([d.ringTop, d.ringBottom].map((s) => s.replace(/\[\[latin\]\]/g, MOTIF_TEXT[motif].latin).trim()).filter(Boolean).join(" / "));
  const pf = f.people;
  if (pf) {
    const people = d.kind === "wreath" ? d.people.slice(0, 1) : shownPeople(d);
    parts.push(
      people
        .map((p) => {
          const bits = [pf.name ? p.name?.trim() : "", pf.age && p.age !== undefined ? ageLabel(p.age, lang, p.ageUnit) : "", pf.eye ? eyeLabel(p, lang) : ""].filter(Boolean);
          return bits.join(" ");
        })
        .filter(Boolean)
        .join(", "),
    );
  }
  if (f.bpm) parts.push(`${d.bpm} ${BPM_UNIT[lang]}`);
  return parts.filter(Boolean).join(" · ");
}
