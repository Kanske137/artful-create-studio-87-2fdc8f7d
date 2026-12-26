// Rader i mallarna som hör ihop med kundens val. "Med hjärtat på rätt ställe"
// passar bara under ett hjärta, "Men först kaffe" bara under koffein, och namnet
// och åldern under röntgenhanden ska vara de kunden skrev under Händer. Raden
// följer valet tills kunden skriver en egen text (den ligger i layerValues och
// påverkas aldrig).
//
// Raderna känns igen på mallens svenska originaltext innan den översätts
// (markChoiceTexts körs i editorStore.setConfig), så det gäller också mallar som
// redan är publicerade. Samma funktion används av textpanelen, editorns vy,
// tryckfilen och spärren för exempeltexter.
import type { AnatomyPerson, OrientationLayout, Template, TemplateLayer } from "@/lib/template-schema";
import type { LayerValue } from "@/stores/editorStore";
import { anatomyState, type AnatomyChoice, type AnatomyLayer } from "@/lib/anatomy/apply";
import { ageIn, ageLabel, ageUnitFor, EYE_PHRASES, type AnatomyMotif, type EyeColorId } from "@/lib/anatomy/labels";
import { nearestEyeColor } from "@/lib/anatomy/eye-color";
import { shownMotif } from "@/lib/anatomy/render-anatomy";
import type { AnatomyDefaults, MoleculeDefaults } from "@/lib/template-schema";
import { moleculeDefaultsWithChoice } from "@/lib/molecules/apply";
import { elementLine, MOLECULE_LINES } from "@/lib/molecules/lines";
import { withSpeciesAltTexts } from "@/lib/nature/apply";
import type { SpeciesLang } from "@/lib/nature/species";

type TextLayer = Extract<TemplateLayer, { type: "text" }>;
type MoleculeLayer = Extract<TemplateLayer, { type: "molecule" }>;
type L6 = Record<SpeciesLang, string>;
const L = (sv: string, en: string, da: string, fi: string, de: string, fr: string): L6 => ({ sv, en, da, fi, de, fr });

export const CHOICE_TEXT_KEYS = [
  "hand-name",
  "hand-age",
  "hand-reach",
  "eye-color",
  "motif-line",
  "motif-title",
  "motif-degree",
  "own-brain-title",
  "own-brain-sub",
  "own-heart-title",
  "own-heart-sub",
  "molecule-line",
  "element-line",
] as const;
export type ChoiceTextKey = (typeof CHOICE_TEXT_KEYS)[number];

// ---------------------------------------------------------------- vilka rader

const anatomyIn = (layers: TemplateLayer[]) => layers.find((l): l is AnatomyLayer => l.type === "anatomy")?.defaults;
const moleculeIn = (layers: TemplateLayer[]) => layers.find((l): l is MoleculeLayer => l.type === "molecule")?.defaults;
const oneHand = (d: AnatomyDefaults | undefined) => d?.kind === "xray" && d.arrangement === "one";

/** Radens regel, utifrån den svenska malltexten och motivet i samma stil. */
function keyFor(text: string, layers: TemplateLayer[]): ChoiceTextKey | null {
  const t = text.replace(/\s+/g, " ").trim();
  const a = anatomyIn(layers);
  if (a) {
    if (oneHand(a)) {
      if (t === "Elsa") return "hand-name";
      if (t === "Sju år och tre månader" || t === "7 år") return "hand-age";
    }
    if (a.kind === "xray" && a.arrangement === "reach" && t.startsWith("Pappa Erik 34 år")) return "hand-reach";
    if (a.kind === "iris" && a.arrangement === "one" && t.startsWith("Blå ögon")) return "eye-color";
    if (t === "Med hjärtat på rätt ställe") return "motif-line";
    if (/^Specialist i (kardiologi|neurologi|lungmedicin)(?![\p{L}])/u.test(t)) return "motif-title";
    if (/^Läkarexamen(?![\p{L}])/u.test(t)) return "motif-degree";
    if (t === "Pappas hjärna") return "own-brain-title";
    if (t === "Ett tvärsnitt av allt han tänker på") return "own-brain-sub";
    if (t === "Mammas hjärta") return "own-heart-title";
    if (t === "Med plats för oss alla") return "own-heart-sub";
    return null;
  }
  const m = moleculeIn(layers);
  if (m) {
    if (m.layout === "atom") return t === "Du är mitt syre" ? "element-line" : null;
    if (["Mammas bränsle sedan 1987", "choklad gör allt bättre", "Men först kaffe"].includes(t)) return "molecule-line";
  }
  return null;
}

/** Märker raderna som följer ett val. Körs på den svenska mallen. */
export function markChoiceTexts(t: Template): Template {
  let changed = false;
  const mark = (o: OrientationLayout): OrientationLayout => {
    if (!o?.layers.some((l) => l.type === "anatomy" || l.type === "molecule")) return o;
    let hit = false;
    const layers = o.layers.map((l) => {
      if (l.type !== "text" || l.locks.content) return l;
      const key = keyFor(l.defaults.text, o.layers);
      if (!key) return l;
      hit = true;
      return { ...l, defaults: { ...l.defaults, choiceText: key } } as TemplateLayer;
    });
    if (!hit) return o;
    changed = true;
    return { ...o, layers };
  };
  const fix = <B extends { portrait: OrientationLayout; landscape: OrientationLayout }>(b: B): B => ({ ...b, portrait: mark(b.portrait), landscape: mark(b.landscape) });
  const out: Template = {
    ...t,
    defaultLayout: fix(t.defaultLayout),
    ...(t.canvasLayout ? { canvasLayout: fix(t.canvasLayout) } : {}),
    extraLayouts: (t.extraLayouts ?? []).map((x) => ({ ...x, defaultLayout: fix(x.defaultLayout), ...(x.canvasLayout ? { canvasLayout: fix(x.canvasLayout) } : {}) })),
  };
  return changed ? out : t;
}

// ---------------------------------------------------------------- texterna

/** Medaljongens rad per motiv. */
export const MOTIF_LINES: Partial<Record<AnatomyMotif, L6>> = {
  heart: L("Med hjärtat på rätt ställe", "With the heart in the right place", "Med hjertet på rette sted", "Sydän oikeassa paikassa", "Das Herz am rechten Fleck", "Le cœur à la bonne place"),
  brain: L("Med huvudet på skaft", "A brilliant mind", "Et klogt hoved", "Terävä pää", "Ein kluger Kopf", "Une tête bien faite"),
  lungs: L("I varje andetag", "In every breath", "I hvert åndedrag", "Jokaisella hengenvedolla", "Mit jedem Atemzug", "À chaque souffle"),
};

/** Specialiteten som hör till motivet. Tyskan har en form för kvinnor och en för
 *  män; mallens exempelnamn avgör vilken som står, och den behålls. */
export const MOTIF_TITLES: Record<Exclude<AnatomyMotif, "iris">, [L6, L6]> = {
  heart: [
    L("Specialist i kardiologi", "Specialist in cardiology", "Speciallæge i kardiologi", "Kardiologian erikoislääkäri", "Facharzt für Kardiologie", "Cardiologue"),
    L("Specialist i kardiologi", "Specialist in cardiology", "Speciallæge i kardiologi", "Kardiologian erikoislääkäri", "Fachärztin für Kardiologie", "Cardiologue"),
  ],
  brain: [
    L("Specialist i neurologi", "Specialist in neurology", "Speciallæge i neurologi", "Neurologian erikoislääkäri", "Facharzt für Neurologie", "Neurologue"),
    L("Specialist i neurologi", "Specialist in neurology", "Speciallæge i neurologi", "Neurologian erikoislääkäri", "Fachärztin für Neurologie", "Neurologue"),
  ],
  lungs: [
    L("Specialist i lungmedicin", "Specialist in respiratory medicine", "Speciallæge i lungemedicin", "Keuhkosairauksien erikoislääkäri", "Facharzt für Pneumologie", "Pneumologue"),
    L("Specialist i lungmedicin", "Specialist in respiratory medicine", "Speciallæge i lungemedicin", "Keuhkosairauksien erikoislääkäri", "Fachärztin für Pneumologie", "Pneumologue"),
  ],
  hand: [
    L("Specialist i handkirurgi", "Specialist in hand surgery", "Speciallæge i ortopædisk kirurgi", "Käsikirurgian erikoislääkäri", "Facharzt für Orthopädie", "Spécialiste de la main"),
    L("Specialist i handkirurgi", "Specialist in hand surgery", "Speciallæge i ortopædisk kirurgi", "Käsikirurgian erikoislääkäri", "Fachärztin für Orthopädie", "Spécialiste de la main"),
  ],
  teeth: [
    L("Legitimerad tandläkare", "Dentist", "Tandlæge", "Hammaslääkäri", "Zahnarzt", "Chirurgien-dentiste"),
    L("Legitimerad tandläkare", "Dentist", "Tandlæge", "Hammaslääkäri", "Zahnärztin", "Chirurgienne-dentiste"),
  ],
};

const DEGREE: L6 = L("Läkarexamen", "Medical degree", "Lægeeksamen", "Lääkärin tutkinto", "Medizinisches Staatsexamen", "Diplôme de médecine");
const DENTAL_DEGREE: L6 = L("Tandläkarexamen", "Dental degree", "Tandlægeeksamen", "Hammaslääkärin tutkinto", "Zahnmedizinisches Staatsexamen", "Diplôme de chirurgie dentaire");

/** Egna ord: rubriken och raden under när kunden byter hjärna mot hjärta. */
const OWN: Record<"own-brain-title" | "own-brain-sub" | "own-heart-title" | "own-heart-sub", L6> = {
  "own-brain-title": L("Pappas hjärta", "Dad's heart", "Fars hjerte", "Isän sydän", "Papas Herz", "Le cœur de papa"),
  "own-brain-sub": L("Med plats för oss alla", "With room for all of us", "Med plads til os alle", "Tilaa meille kaikille", "Mit Platz für uns alle", "Avec de la place pour nous tous"),
  "own-heart-title": L("Mammas hjärna", "Mum's brain", "Mors hjerne", "Äidin aivot", "Mamas Gehirn", "Le cerveau de maman"),
  "own-heart-sub": L("Ett tvärsnitt av allt hon tänker på", "A cross-section of everything on her mind", "Et tværsnit af alt, hun tænker på", "Poikkileikkaus kaikesta, mitä hän ajattelee", "Ein Querschnitt durch alles, woran sie denkt", "Une coupe de tout ce qui lui passe par la tête"),
};

/** Pappans ålder i "Pappa Erik 34 år · Elsa 2 veckor" (engelskan skriver bara talet). */
const REACH_YEARS: Record<SpeciesLang, (y: number) => string> = {
  sv: (y) => `${y} år`,
  en: (y) => `${y}`,
  da: (y) => `${y} år`,
  fi: (y) => `${y} v`,
  de: (y) => `${y}`,
  fr: (y) => (y === 1 ? "1 an" : `${y} ans`),
};
function reachAge(p: AnatomyPerson | undefined, adult: boolean, lang: SpeciesLang): string | null {
  if (p?.age === undefined) return null;
  const unit = p.ageUnit ?? ageUnitFor(p.age);
  return adult && unit === "years" ? REACH_YEARS[lang](ageIn(p.age, "years")) : ageLabel(p.age, lang, unit);
}

interface Resolved {
  text: string;
  /** Raden är fylld med kundens egna uppgifter eller passar alla: den är inget exempel längre. */
  fits: boolean;
}

interface Context {
  lang: SpeciesLang;
  anatomy: { tpl: AnatomyDefaults; now: AnatomyDefaults; choice: AnatomyChoice | undefined } | null;
  molecule: { tpl: MoleculeDefaults; now: MoleculeDefaults } | null;
}

const eyeOf = (p: AnatomyPerson | undefined): EyeColorId => (p?.eyeHex ? nearestEyeColor(p.eyeHex) : ((p?.eye ?? "blue") as EyeColorId));
const same = (a: string | undefined, b: string | undefined) => (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

function resolve(key: ChoiceTextKey, text: string, c: Context): Resolved | null {
  const { lang } = c;
  if (key === "molecule-line") {
    if (!c.molecule || c.molecule.now.molecule === c.molecule.tpl.molecule) return null;
    const line = MOLECULE_LINES[c.molecule.now.molecule]?.[lang];
    return line ? { text: line, fits: true } : null;
  }
  if (key === "element-line") {
    if (!c.molecule || c.molecule.now.element === c.molecule.tpl.element) return null;
    return { text: elementLine(c.molecule.now.element, lang), fits: true };
  }
  if (!c.anatomy) return null;
  const { tpl, now, choice } = c.anatomy;
  const swap = (from: string, to: string, fits: boolean): Resolved | null => (from !== to && text.includes(from) ? { text: text.replace(from, to), fits } : null);
  const motif = shownMotif(now);
  const was = shownMotif(tpl);
  switch (key) {
    case "hand-name": {
      const name = choice?.people?.[0]?.name?.trim();
      if (!name || same(name, tpl.people[0]?.name)) return null;
      // Tavlans stora namn är förnamnet; hela namnet står i röntgenbildens hörn.
      return { text: name.split(/\s+/)[0]!, fits: true };
    }
    case "hand-age": {
      const p = choice?.people?.[0];
      const q = tpl.people[0];
      if (p?.age === undefined || (p.age === q?.age && (p.ageUnit ?? "") === (q?.ageUnit ?? ""))) return null;
      return { text: ageLabel(p.age, lang, p.ageUnit), fits: true };
    }
    case "hand-reach": {
      let out = text;
      [true, false].forEach((adult, i) => {
        const from = reachAge(tpl.people[i], adult, lang);
        const to = reachAge(now.people[i], adult, lang);
        if (from && to) out = out.replace(from, to);
      });
      return out === text ? null : { text: out, fits: false };
    }
    case "eye-color":
      return swap(EYE_PHRASES[eyeOf(tpl.people[0])][lang], EYE_PHRASES[eyeOf(now.people[0])][lang], false);
    case "motif-line": {
      const line = motif === was ? null : MOTIF_LINES[motif]?.[lang];
      return line ? { text: line, fits: true } : null;
    }
    case "motif-title": {
      if (motif === was || motif === "iris" || was === "iris") return null;
      const i = MOTIF_TITLES[was].findIndex((x) => text.includes(x[lang]));
      return i < 0 ? null : swap(MOTIF_TITLES[was][i as 0 | 1][lang], MOTIF_TITLES[motif][i as 0 | 1][lang], false);
    }
    case "motif-degree":
      return motif === "teeth" ? swap(DEGREE[lang], DENTAL_DEGREE[lang], false) : null;
    case "own-brain-title":
    case "own-brain-sub":
      return motif === "heart" ? { text: OWN[key][lang], fits: true } : null;
    case "own-heart-title":
    case "own-heart-sub":
      return motif === "brain" ? { text: OWN[key][lang], fits: true } : null;
  }
}

const isLinked = (l: TemplateLayer): l is TextLayer => l.type === "text" && !!l.defaults.choiceText;

/** Lagren med raderna som följer kundens val ifyllda på kundens språk. */
export function withChoiceTexts<T extends TemplateLayer>(layers0: T[], values: Record<string, LayerValue> | undefined, lang: SpeciesLang): T[] {
  const layers = withSpeciesAltTexts(layers0, values);
  if (!layers.some(isLinked)) return layers;
  const state = anatomyState(layers, values, lang);
  // Mallens egna uppgifter, med exempelnamnen på kundens marknad.
  const tpl = state ? anatomyState(layers, undefined, lang)!.merged : null;
  const molecule = (layers as TemplateLayer[]).find((l): l is MoleculeLayer => l.type === "molecule");
  const c: Context = {
    lang,
    anatomy: state && tpl ? { tpl, now: state.merged, choice: state.choice } : null,
    molecule: molecule ? { tpl: molecule.defaults, now: moleculeDefaultsWithChoice(molecule, values) } : null,
  };
  return layers.map((l) => {
    if (!isLinked(l)) return l;
    const r = resolve(l.defaults.choiceText as ChoiceTextKey, l.defaults.text, c);
    return r ? ({ ...l, defaults: { ...l.defaults, text: r.text, ...(r.fits ? { exampleText: false } : {}) } } as T) : l;
  });
}
