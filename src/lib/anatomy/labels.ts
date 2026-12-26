// Anatomins etiketter: latinska namn och namnen på kundens språk för hjärtat,
// hjärnan och handens ben, platserna för egna etiketter (Egna ord), ögonfärger
// och korta texter som ritas i lagret (röntgenbildens hörn, EKG-remsan).
//
// Latinet följer Terminologia Anatomica. De svenska namnen är granskade mot
// designförslagen som Akram godkände 18–22 dec 2026. Danskan och finskan är
// kontrollerade 24 dec 2026 mot lex.dk (hånden, hjernen, hjertet, aorta), Käypä
// hoito (imk01024) och finska Wikipedia, tyskans handrotsben mot DocCheck Flexikon.
import type { SpeciesLang } from "@/lib/nature/species";
import type { P } from "@/lib/nature/draw/flowers";
import { V } from "@/lib/nature/draw/flowers";

export type AnatomyMotif = "hand" | "heart" | "lungs" | "brain" | "teeth" | "iris";
export const ANATOMY_MOTIFS: AnatomyMotif[] = ["hand", "heart", "lungs", "brain", "teeth", "iris"];

/** Djuplänkens ?motiv= (svenska ord utan prickar eller motivets id). */
const MOTIF_PARAMS: Record<string, AnatomyMotif> = {
  hjarta: "heart",
  hjarna: "brain",
  lungor: "lungs",
  lunga: "lungs",
  hand: "hand",
  hander: "hand",
  tander: "teeth",
  tand: "teeth",
  oga: "iris",
  ogon: "iris",
  iris: "iris",
};

export function motifFromParam(v: string): AnatomyMotif | null {
  const k = v
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if ((ANATOMY_MOTIFS as string[]).includes(k)) return k as AnatomyMotif;
  return MOTIF_PARAMS[k] ?? null;
}

type L7 = { la: string } & Record<SpeciesLang, string>;

export interface LabelDef {
  /** Ankaret: ett id i motivets ankarlista (hjärtat, hjärnan) eller ett ben (handen). */
  at: string;
  side: "L" | "R";
  names: L7;
}

const n = (la: string, sv: string, en: string, da: string, fi: string, de: string, fr: string): L7 => ({ la, sv, en, da, fi, de, fr });

/** Hjärtat framifrån (Äkta färger, Medaljong). */
export const HEART_LABELS: LabelDef[] = [
  { at: "bct", side: "L", names: n("Truncus brachiocephalicus", "Armhuvudartären", "Brachiocephalic trunk", "Truncus brachiocephalicus", "Pään ja käden valtimorunko", "Truncus brachiocephalicus", "Tronc brachiocéphalique") },
  { at: "svc", side: "L", names: n("Vena cava superior", "Övre hålvenen", "Superior vena cava", "Øvre hulvene", "Yläonttolaskimo", "Obere Hohlvene", "Veine cave supérieure") },
  { at: "rpa", side: "L", names: n("Arteria pulmonalis dextra", "Höger lungartär", "Right pulmonary artery", "Højre lungearterie", "Oikea keuhkovaltimo", "Rechte Lungenarterie", "Artère pulmonaire droite") },
  { at: "aortaAsc", side: "L", names: n("Aorta ascendens", "Aorta", "Ascending aorta", "Opadstigende aorta", "Nouseva aortta", "Aufsteigende Aorta", "Aorte ascendante") },
  { at: "rAur", side: "L", names: n("Auricula dextra", "Höger hjärtöra", "Right auricle", "Højre hjerteøre", "Oikea sydänkorvake", "Rechtes Herzohr", "Auricule droite") },
  { at: "ra", side: "L", names: n("Atrium dextrum", "Höger förmak", "Right atrium", "Højre forkammer", "Oikea eteinen", "Rechter Vorhof", "Oreillette droite") },
  { at: "rca", side: "L", names: n("Arteria coronaria dextra", "Höger kranskärl", "Right coronary artery", "Højre kranspulsåre", "Oikea sepelvaltimo", "Rechte Herzkranzarterie", "Artère coronaire droite") },
  { at: "ivc", side: "L", names: n("Vena cava inferior", "Nedre hålvenen", "Inferior vena cava", "Nedre hulvene", "Alaonttolaskimo", "Untere Hohlvene", "Veine cave inférieure") },
  { at: "lcca", side: "R", names: n("Arteria carotis communis sinistra", "Vänster halsartär", "Left common carotid artery", "Venstre fælles halspulsåre", "Vasen yhteinen kaulavaltimo", "Linke Halsschlagader", "Artère carotide commune gauche") },
  { at: "lsa", side: "R", names: n("Arteria subclavia sinistra", "Vänster nyckelbensartär", "Left subclavian artery", "Venstre arteria subclavia", "Vasen solisvaltimo", "Linke Schlüsselbeinarterie", "Artère subclavière gauche") },
  { at: "aorta", side: "R", names: n("Arcus aortae", "Aortabågen", "Aortic arch", "Aortabuen", "Aortankaari", "Aortenbogen", "Crosse de l'aorte") },
  { at: "lpa", side: "R", names: n("Arteria pulmonalis sinistra", "Vänster lungartär", "Left pulmonary artery", "Venstre lungearterie", "Vasen keuhkovaltimo", "Linke Lungenarterie", "Artère pulmonaire gauche") },
  { at: "pt", side: "R", names: n("Truncus pulmonalis", "Lungartärstammen", "Pulmonary trunk", "Lungearteriestammen", "Keuhkovaltimorunko", "Lungenarterienstamm", "Tronc pulmonaire") },
  { at: "lAur", side: "R", names: n("Auricula sinistra", "Vänster hjärtöra", "Left auricle", "Venstre hjerteøre", "Vasen sydänkorvake", "Linkes Herzohr", "Auricule gauche") },
  { at: "lad", side: "R", names: n("Ramus interventricularis anterior", "Främre kranskärlsgrenen", "Anterior interventricular artery", "Forreste interventrikulære gren", "Eteenlaskeva haara", "Vorderer Zwischenkammerast", "Artère interventriculaire antérieure") },
  { at: "rv", side: "R", names: n("Ventriculus dexter", "Höger kammare", "Right ventricle", "Højre hjertekammer", "Oikea kammio", "Rechte Herzkammer", "Ventricule droit") },
  { at: "lv", side: "R", names: n("Ventriculus sinister", "Vänster kammare", "Left ventricle", "Venstre hjertekammer", "Vasen kammio", "Linke Herzkammer", "Ventricule gauche") },
  { at: "apex", side: "R", names: n("Apex cordis", "Hjärtspetsen", "Apex of the heart", "Hjertespidsen", "Sydämen kärki", "Herzspitze", "Apex du cœur") },
];

/** Hjärnan från vänster sida (Skolplansch · Cerebrum). */
export const BRAIN_LABELS: LabelDef[] = [
  { at: "frontal", side: "L", names: n("Lobus frontalis", "Pannloben", "Frontal lobe", "Pandelappen", "Otsalohko", "Stirnlappen", "Lobe frontal") },
  { at: "precentral", side: "L", names: n("Gyrus precentralis", "Främre centralvindlingen", "Precentral gyrus", "Forreste centralvinding", "Etukeskipoimu", "Vordere Zentralwindung", "Gyrus précentral") },
  { at: "lateral", side: "L", names: n("Sulcus lateralis", "Laterala fåran", "Lateral sulcus", "Sidefuren", "Sivu-uurre", "Seitliche Hirnfurche", "Sillon latéral") },
  { at: "temporal", side: "L", names: n("Lobus temporalis", "Tinningloben", "Temporal lobe", "Tindingelappen", "Ohimolohko", "Schläfenlappen", "Lobe temporal") },
  { at: "stem", side: "L", names: n("Truncus encephali", "Hjärnstammen", "Brainstem", "Hjernestammen", "Aivorunko", "Hirnstamm", "Tronc cérébral") },
  { at: "central", side: "R", names: n("Sulcus centralis", "Centralfåran", "Central sulcus", "Centralfuren", "Keskiuurre", "Zentralfurche", "Sillon central") },
  { at: "postcentral", side: "R", names: n("Gyrus postcentralis", "Bakre centralvindlingen", "Postcentral gyrus", "Bageste centralvinding", "Takakeskipoimu", "Hintere Zentralwindung", "Gyrus postcentral") },
  { at: "parietal", side: "R", names: n("Lobus parietalis", "Hjässloben", "Parietal lobe", "Isselappen", "Päälakilohko", "Scheitellappen", "Lobe pariétal") },
  { at: "occipital", side: "R", names: n("Lobus occipitalis", "Nackloben", "Occipital lobe", "Nakkelappen", "Takaraivolohko", "Hinterhauptslappen", "Lobe occipital") },
  { at: "cerebellum", side: "R", names: n("Cerebellum", "Lillhjärnan", "Cerebellum", "Lillehjernen", "Pikkuaivot", "Kleinhirn", "Cervelet") },
];

/** Handens ben sett från ovansidan (Anatomibok). Ankarna är benens id i hand.ts. */
export const HAND_LABELS: LabelDef[] = [
  { at: "dp2", side: "L", names: n("Phalanx distalis", "Ytterfalangen", "Distal phalanx", "Yderfalanks", "Kärkijäsen", "Endglied", "Phalange distale") },
  { at: "mp2", side: "L", names: n("Phalanx media", "Mellanfalangen", "Middle phalanx", "Midtfalanks", "Keskijäsen", "Mittelglied", "Phalange moyenne") },
  { at: "pp2", side: "L", names: n("Phalanx proximalis", "Grundfalangen", "Proximal phalanx", "Grundfalanks", "Tyvijäsen", "Grundglied", "Phalange proximale") },
  { at: "sesamoid-r", side: "L", names: n("Ossa sesamoidea", "Sesambenen", "Sesamoid bones", "Sesamknoglerne", "Seesamiluut", "Sesambeine", "Os sésamoïdes") },
  { at: "mc1", side: "L", names: n("Os metacarpi I", "Första mellanhandsbenet", "First metacarpal", "Første mellemhåndsknogle", "Ensimmäinen kämmenluu", "Erster Mittelhandknochen", "Premier métacarpien") },
  { at: "trapezium", side: "L", names: n("Os trapezium", "Stora månghörningsbenet", "Trapezium", "Store mangekantede ben", "Iso monikulmaluu", "Großes Vieleckbein", "Trapèze") },
  { at: "trapezoid", side: "L", names: n("Os trapezoideum", "Lilla månghörningsbenet", "Trapezoid", "Lille mangekantede ben", "Pieni monikulmaluu", "Kleines Vieleckbein", "Trapézoïde") },
  { at: "scaphoid", side: "L", names: n("Os scaphoideum", "Båtbenet", "Scaphoid", "Bådbenet", "Veneluu", "Kahnbein", "Scaphoïde") },
  { at: "radius", side: "L", names: n("Radius", "Strålbenet", "Radius", "Spolebenet", "Värttinäluu", "Speiche", "Radius") },
  { at: "mc4", side: "R", names: n("Ossa metacarpi", "Mellanhandsbenen", "Metacarpals", "Mellemhåndsknoglerne", "Kämmenluut", "Mittelhandknochen", "Métacarpiens") },
  { at: "capitate", side: "R", names: n("Os capitatum", "Huvudbenet", "Capitate", "Hovedbenet", "Iso ranneluu", "Kopfbein", "Capitatum") },
  { at: "hamate", side: "R", names: n("Os hamatum", "Hakbenet", "Hamate", "Hagebenet", "Hakaluu", "Hakenbein", "Hamatum") },
  { at: "pisiform", side: "R", names: n("Os pisiforme", "Ärtbenet", "Pisiform", "Ærtebenet", "Herneluu", "Erbsenbein", "Pisiforme") },
  { at: "triquetrum", side: "R", names: n("Os triquetrum", "Trekantsbenet", "Triquetrum", "Pyramidebenet", "Kolmioluu", "Dreiecksbein", "Triquetrum") },
  { at: "lunate", side: "R", names: n("Os lunatum", "Månbenet", "Lunate", "Månebenet", "Puolikuuluu", "Mondbein", "Lunatum") },
  { at: "ulna", side: "R", names: n("Ulna", "Armbågsbenet", "Ulna", "Albuebenet", "Kyynärluu", "Elle", "Ulna") },
];

export const MOTIF_LABELS: Partial<Record<AnatomyMotif, LabelDef[]>> = {
  heart: HEART_LABELS,
  brain: BRAIN_LABELS,
  hand: HAND_LABELS,
};

/** Platser för egna etiketter (mm i motivets koordinater). Kunden skriver
 *  texterna i panelen i den här ordningen; tomma rader hoppas över. */
export interface OwnAnchor {
  p: P;
  side: "L" | "R";
}
export const OWN_ANCHORS: Partial<Record<AnatomyMotif, OwnAnchor[]>> = {
  brain: [
    { p: V(-34, -56), side: "L" },
    { p: V(-62, -24), side: "L" },
    { p: V(-22, 34), side: "L" },
    { p: V(12, 86), side: "L" },
    { p: V(40, -46), side: "R" },
    { p: V(74, 2), side: "R" },
    { p: V(64, 62), side: "R" },
  ],
  heart: [
    { p: V(-31, -84), side: "L" },
    { p: V(-4, -54), side: "L" },
    { p: V(-38, 4), side: "L" },
    { p: V(-24, 12), side: "L" },
    { p: V(-33, 54), side: "L" },
    { p: V(17, -82), side: "R" },
    { p: V(58, -65), side: "R" },
    { p: V(50, 30), side: "R" },
    { p: V(44, 68), side: "R" },
  ],
};

/** Latinska bildtexter i Samlingen (samma på alla språk). */
export const COLLECTION_CAPTIONS: Record<AnatomyMotif, string> = {
  hand: "Fig. I — Manus",
  heart: "Fig. II — Cor",
  lungs: "Fig. III — Pulmones",
  brain: "Fig. IV — Cerebrum",
  iris: "Fig. V — Iris",
  teeth: "Fig. VI — Dentes",
};

export type EyeColorId = "blue" | "green" | "brown" | "hazel" | "gray";
export const EYE_COLORS: EyeColorId[] = ["blue", "green", "brown", "hazel", "gray"];

/** Ögonfärgen under ögat (Familjens ögon). */
export const EYE_COLOR_NAMES: Record<EyeColorId, Record<SpeciesLang, string>> = {
  blue: { sv: "Blå", en: "Blue", da: "Blå", fi: "Siniset", de: "Blau", fr: "Bleus" },
  green: { sv: "Gröna", en: "Green", da: "Grønne", fi: "Vihreät", de: "Grün", fr: "Verts" },
  brown: { sv: "Bruna", en: "Brown", da: "Brune", fi: "Ruskeat", de: "Braun", fr: "Marron" },
  hazel: { sv: "Nötbruna", en: "Hazel", da: "Nøddebrune", fi: "Pähkinänruskeat", de: "Haselnussbraun", fr: "Noisette" },
  gray: { sv: "Grå", en: "Grey", da: "Grå", fi: "Harmaat", de: "Grau", fr: "Gris" },
};

/** "Blå ögon" som löpande text, så att exempelraden under ögat följer den valda färgen. */
export const EYE_PHRASES: Record<EyeColorId, Record<SpeciesLang, string>> = {
  blue: { sv: "Blå ögon", en: "Blue eyes", da: "Blå øjne", fi: "Siniset silmät", de: "Blaue Augen", fr: "Yeux bleus" },
  green: { sv: "Gröna ögon", en: "Green eyes", da: "Grønne øjne", fi: "Vihreät silmät", de: "Grüne Augen", fr: "Yeux verts" },
  brown: { sv: "Bruna ögon", en: "Brown eyes", da: "Brune øjne", fi: "Ruskeat silmät", de: "Braune Augen", fr: "Yeux marron" },
  hazel: { sv: "Nötbruna ögon", en: "Hazel eyes", da: "Nøddebrune øjne", fi: "Pähkinänruskeat silmät", de: "Haselnussbraune Augen", fr: "Yeux noisette" },
  gray: { sv: "Grå ögon", en: "Grey eyes", da: "Grå øjne", fi: "Harmaat silmät", de: "Graue Augen", fr: "Yeux gris" },
};

export type AgeUnit = "years" | "months" | "weeks";

/** Enheten som en ålder visas i om kunden inte har valt: veckor för de minsta, månader under ett år, annars år. */
export function ageUnitFor(age: number): AgeUnit {
  return age < 0.15 ? "weeks" : age < 1 ? "months" : "years";
}

/** Åldern i enheten (hela veckor, månader eller år). Bebisar räknas som minst 1. */
export function ageIn(age: number, unit: AgeUnit): number {
  if (unit === "weeks") return Math.max(1, Math.round(age * 52));
  if (unit === "months") return Math.max(1, Math.round(age * 12));
  return Math.max(0, Math.floor(age + 1e-9));
}

/** Ålder i år från ett antal veckor, månader eller år. */
export function ageFrom(value: number, unit: AgeUnit): number {
  return unit === "weeks" ? value / 52 : unit === "months" ? value / 12 : value;
}

/** Ålder som på en röntgenbild, i kundens enhet eller efter åldern. */
export function ageLabel(age: number, lang: SpeciesLang, unit?: AgeUnit): string {
  const u = unit ?? ageUnitFor(age);
  const w = ageIn(age, "weeks");
  const m = ageIn(age, "months");
  const y = ageIn(age, "years");
  const pick = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  if (u === "weeks") {
    return { sv: pick(w, "vecka", "veckor"), en: pick(w, "week", "weeks"), da: pick(w, "uge", "uger"), fi: pick(w, "viikko", "viikkoa"), de: pick(w, "Woche", "Wochen"), fr: pick(w, "semaine", "semaines") }[lang];
  }
  if (u === "months") {
    return { sv: pick(m, "månad", "månader"), en: pick(m, "month", "months"), da: pick(m, "måned", "måneder"), fi: pick(m, "kuukausi", "kuukautta"), de: pick(m, "Monat", "Monate"), fr: pick(m, "mois", "mois") }[lang];
  }
  return { sv: pick(y, "år", "år"), en: pick(y, "year", "years"), da: pick(y, "år", "år"), fi: pick(y, "vuosi", "vuotta"), de: pick(y, "Jahr", "Jahre"), fr: pick(y, "an", "ans") }[lang];
}

/** Röntgenbildens hörntext och blymarkör (höger hand ritas; vänster speglas). */
export const XRAY_TEXT: Record<SpeciesLang, { hand: string; right: string; left: string; markR: string; markL: string }> = {
  sv: { hand: "HAND PA", right: "HÖGER", left: "VÄNSTER", markR: "H", markL: "V" },
  en: { hand: "HAND PA", right: "RIGHT", left: "LEFT", markR: "R", markL: "L" },
  da: { hand: "HÅND PA", right: "HØJRE", left: "VENSTRE", markR: "H", markL: "V" },
  fi: { hand: "KÄSI PA", right: "OIKEA", left: "VASEN", markR: "O", markL: "V" },
  de: { hand: "HAND PA", right: "RECHTS", left: "LINKS", markR: "R", markL: "L" },
  fr: { hand: "MAIN PA", right: "DROITE", left: "GAUCHE", markR: "D", markL: "G" },
};

/** EKG-remsans rubrik: pulsen. */
export const BPM_UNIT: Record<SpeciesLang, string> = {
  sv: "slag/min",
  en: "bpm",
  da: "slag/min",
  fi: "lyöntiä/min",
  de: "Schläge/min",
  fr: "batt./min",
};

export function labelName(def: LabelDef, mode: "latin" | "local", lang: SpeciesLang): string {
  return mode === "latin" ? def.names.la : def.names[lang];
}

/** Motivets namn: latin för rubriker och på kundens språk ([[motif]], [[view]]). */
export const MOTIF_TEXT: Record<AnatomyMotif, { latin: string; latinView: string; name: Record<SpeciesLang, string>; view: Record<SpeciesLang, string> }> = {
  hand: {
    latin: "Ossa manus",
    latinView: "Facies dorsalis",
    name: { sv: "Handen", en: "The hand", da: "Hånden", fi: "Käsi", de: "Die Hand", fr: "La main" },
    view: { sv: "Handens ben sedda ovanifrån", en: "The bones of the hand, dorsal view", da: "Håndens knogler set ovenfra", fi: "Käden luut ylhäältä", de: "Die Knochen der Hand von oben", fr: "Les os de la main, face dorsale" },
  },
  heart: {
    latin: "Cor",
    latinView: "Facies sternocostalis",
    name: { sv: "Hjärtat", en: "The heart", da: "Hjertet", fi: "Sydän", de: "Das Herz", fr: "Le cœur" },
    view: { sv: "Hjärtat sett framifrån", en: "The heart, anterior view", da: "Hjertet set forfra", fi: "Sydän edestä", de: "Das Herz von vorn", fr: "Le cœur, vue antérieure" },
  },
  lungs: {
    latin: "Pulmones",
    latinView: "Arbor bronchialis",
    name: { sv: "Lungorna", en: "The lungs", da: "Lungerne", fi: "Keuhkot", de: "Die Lunge", fr: "Les poumons" },
    view: { sv: "Lungorna och luftvägsträdet", en: "The lungs and the bronchial tree", da: "Lungerne og bronkietræet", fi: "Keuhkot ja keuhkoputkisto", de: "Die Lunge und der Bronchialbaum", fr: "Les poumons et l'arbre bronchique" },
  },
  brain: {
    latin: "Cerebrum",
    latinView: "Hemisphaerium sinistrum, facies lateralis",
    name: { sv: "Hjärnan", en: "The brain", da: "Hjernen", fi: "Aivot", de: "Das Gehirn", fr: "Le cerveau" },
    view: { sv: "Hjärnan sedd från vänster", en: "The brain from the left", da: "Hjernen set fra venstre", fi: "Aivot vasemmalta", de: "Das Gehirn von links", fr: "Le cerveau, vue latérale gauche" },
  },
  teeth: {
    latin: "Dentes",
    latinView: "Dentes permanentes",
    name: { sv: "Tänderna", en: "The teeth", da: "Tænderne", fi: "Hampaat", de: "Die Zähne", fr: "Les dents" },
    view: { sv: "De permanenta tänderna", en: "The permanent teeth", da: "De blivende tænder", fi: "Pysyvät hampaat", de: "Die bleibenden Zähne", fr: "Les dents définitives" },
  },
  iris: {
    latin: "Iris",
    latinView: "Iris oculi",
    name: { sv: "Ögat", en: "The eye", da: "Øjet", fi: "Silmä", de: "Das Auge", fr: "L'œil" },
    view: { sv: "Ögats regnbågshinna", en: "The iris of the eye", da: "Øjets regnbuehinde", fi: "Silmän värikalvo", de: "Die Regenbogenhaut des Auges", fr: "L'iris de l'œil" },
  },
};

/** Egna ord: mallens exempel på kundens språk (tills kunden skriver egna). */
export const OWN_DEFAULTS: Partial<Record<AnatomyMotif, Record<SpeciesLang, string[]>>> = {
  brain: {
    sv: ["Fotboll", "Familjen (störst)", "Pappaskämt", "Kaffe", "Var är fjärrisen?", "Grillning", "Dansmoves"],
    en: ["Football", "Family (the biggest part)", "Dad jokes", "Coffee", "Where's the remote?", "Barbecue", "Dance moves"],
    da: ["Fodbold", "Familien (størst)", "Farjokes", "Kaffe", "Hvor er fjernbetjeningen?", "Grill", "Dansemoves"],
    fi: ["Jalkapallo", "Perhe (suurin)", "Isävitsit", "Kahvi", "Missä kaukosäädin?", "Grillaus", "Tanssiliikkeet"],
    de: ["Fußball", "Familie (am größten)", "Papa-Witze", "Kaffee", "Wo ist die Fernbedienung?", "Grillen", "Tanzschritte"],
    fr: ["Football", "La famille (en premier)", "Blagues de papa", "Café", "Où est la télécommande ?", "Barbecue", "Pas de danse"],
  },
  heart: {
    sv: ["Tålamod", "Godnattsagor", "Lite envishet", "Bästa råden", "Skjuts till träningen", "Kanelbullar", "Varma kramar", "Plats för alla", "Oändlig kärlek"],
    en: ["Patience", "Bedtime stories", "A little stubbornness", "The best advice", "Lifts to practice", "Cinnamon buns", "Warm hugs", "Room for everyone", "Endless love"],
    da: ["Tålmodighed", "Godnathistorier", "Lidt stædighed", "De bedste råd", "Kørsel til træning", "Kanelsnegle", "Varme kram", "Plads til alle", "Uendelig kærlighed"],
    fi: ["Kärsivällisyys", "Iltasadut", "Ripaus jääräpäisyyttä", "Parhaat neuvot", "Kyydit treeneihin", "Korvapuustit", "Lämpimät halaukset", "Tilaa kaikille", "Loputon rakkaus"],
    de: ["Geduld", "Gutenachtgeschichten", "Ein bisschen Sturheit", "Die besten Ratschläge", "Fahrdienst zum Training", "Zimtschnecken", "Warme Umarmungen", "Platz für alle", "Unendliche Liebe"],
    fr: ["Patience", "Histoires du soir", "Un brin d'entêtement", "Les meilleurs conseils", "Taxi pour l'entraînement", "Brioches à la cannelle", "Câlins", "De la place pour tous", "Amour infini"],
  },
};

/** Kundens egna etiketter, annars mallens exempel på kundens språk. */
export function ownLabelsFor(motif: AnatomyMotif, own: string[], lang: SpeciesLang): string[] {
  const n = OWN_ANCHORS[motif]?.length ?? 0;
  const defaults = OWN_DEFAULTS[motif]?.[lang] ?? [];
  if (!own.length) return defaults.slice(0, n);
  return Array.from({ length: n }, (_, i) => own[i] ?? "");
}

/** Fyller [[latin]], [[latinview]], [[motif]], [[view]] och [[bpm]]. */
export function anatomyTextFor(text: string, motif: AnatomyMotif, bpm: number, lang: SpeciesLang): string {
  const m = MOTIF_TEXT[motif];
  return text
    .replace(/\[\[latin\]\]/g, m.latin)
    .replace(/\[\[latinview\]\]/g, m.latinView)
    .replace(/\[\[motif\]\]/g, m.name[lang])
    .replace(/\[\[view\]\]/g, m.view[lang])
    .replace(/\[\[bpm\]\]/g, String(bpm));
}
