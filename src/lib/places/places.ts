// Platserna: namn, fakta, tidslinjer och texter på sex språk. Allt har en
// källa och inget är gissat:
//   Svampen        Länsstyrelsen i Örebro län (byggår, arkitekter, höjd, volym,
//                  hatten, grunden, byggnadsminne 2005, förebild i Kuwait och
//                  Saudiarabien), Structurae (diametern 46 m), Wikipedia (Riyadh
//                  1971, 31 torn i Kuwait 1976).
//   Örebro slott   Länsstyrelsen (1200-talet, 1573–1627, restaureringen 1897–1901
//                  av Thor Torén, Grythytteskiffer, kärntornets trappgavel,
//                  byggnadsminne 1935, Engelbrekt 1434–1436, januari 1522).
//                  Hertig Karl påbörjade ombygget 1573 och dog 1611; arbetet
//                  pågick till 1627, så han står bara som byggherre,
//                  Kungahuset (riksdagen i Örebro den 21 augusti 1810).
// Mått som vi själva har mätt i fotografierna skrivs med "ca".
// Nya städer läggs till här och i draw/ med samma uppmätta metod.
import type { L6, SpeciesLang } from "@/lib/nature/species";
import { PLACE_IDS, type PlaceId } from "./ids";

export { PLACE_IDS, type PlaceId };

export interface PlaceEvent {
  /** Året som sorterar tidslinjen. */
  at: number;
  year: L6;
  text: L6;
}

export interface PlaceDef {
  city: string;
  name: L6;
  type: L6;
  coords: string;
  years: string;
  /** Nyckeltal: stort värde och kort förklaring. */
  figures: { value: L6; label: L6 }[];
  /** Faktarutor med streck till motivet: punkt i ritmeter och sida. */
  notes: { at: [number, number]; side: "l" | "r"; text: L6 }[];
  timeline: PlaceEvent[];
  /** Rubriker på tidskriftens omslag. */
  cover: { head: L6; text: L6 }[];
  /** Ritningshuvudets rader. */
  sheet: { label: L6; value: L6 }[];
}

const same = (s: string): L6 => ({ sv: s, en: s, da: s, fi: s, de: s, fr: s });

export const PLACES: Record<PlaceId, PlaceDef> = {
  svampen: {
    city: "Örebro",
    name: same("Svampen"),
    type: { sv: "Vattentornet i Örebro", en: "The water tower in Örebro", da: "Vandtårnet i Örebro", fi: "Örebron vesitorni", de: "Der Wasserturm in Örebro", fr: "Le château d’eau d’Örebro" },
    coords: "59°17′17″N  15°13′31″E",
    years: "1954–1958",
    figures: [
      { value: same("58 m"), label: { sv: "högt", en: "tall", da: "højt", fi: "korkea", de: "hoch", fr: "de haut" } },
      { value: same("46 m"), label: { sv: "hattens bredd", en: "width of the cap", da: "hattens bredde", fi: "lakin leveys", de: "Breite des Huts", fr: "largeur du chapeau" } },
      { value: { sv: "9 000 m³", en: "9,000 m³", da: "9.000 m³", fi: "9 000 m³", de: "9.000 m³", fr: "9 000 m³" }, label: { sv: "reservoarens volym", en: "reservoir volume", da: "reservoirets volumen", fi: "säiliön tilavuus", de: "Volumen des Speichers", fr: "volume du réservoir" } },
    ],
    notes: [
      { at: [16.6, 53], side: "r", text: { sv: "Hatten göts på marken och hissades upp", en: "The cap was cast on the ground and hoisted up", da: "Hatten blev støbt på jorden og hejst op", fi: "Lakki valettiin maassa ja nostettiin ylös", de: "Der Hut wurde am Boden gegossen und hochgezogen", fr: "Le chapeau a été coulé au sol puis hissé" } },
      { at: [-13.5, 41.2], side: "l", text: { sv: "16 veck löper från marken till kanten", en: "16 folds run from the ground to the rim", da: "16 folder løber fra jorden til kanten", fi: "16 poimua kulkee maasta reunaan asti", de: "16 Falten laufen vom Boden bis zum Rand", fr: "16 plis montent du sol jusqu’au bord" } },
      { at: [5.2, 22], side: "r", text: { sv: "Betong i två grå toner", en: "Concrete in two shades of grey", da: "Beton i to grå nuancer", fi: "Betonia kahdessa harmaan sävyssä", de: "Beton in zwei Grautönen", fr: "Du béton en deux tons de gris" } },
      { at: [-5.2, 1.2], side: "l", text: { sv: "Grunden går 10 meter ner i berget", en: "The foundation goes 10 metres into the rock", da: "Fundamentet går 10 meter ned i klippen", fi: "Perustus ulottuu 10 metriä kallioon", de: "Das Fundament reicht 10 Meter in den Fels", fr: "Les fondations descendent à 10 mètres dans la roche" } },
    ],
    timeline: [
      { at: 1954, year: same("1954"), text: { sv: "Bygget börjar", en: "Construction begins", da: "Byggeriet begynder", fi: "Rakentaminen alkaa", de: "Baubeginn", fr: "Début du chantier" } },
      { at: 1958, year: same("1958"), text: { sv: "Svampen invigs i maj", en: "Svampen opens in May", da: "Svampen indvies i maj", fi: "Svampen vihitään käyttöön toukokuussa", de: "Svampen wird im Mai eingeweiht", fr: "Inauguration de Svampen en mai" } },
      { at: 1971, year: same("1971"), text: { sv: "Ett torn med Svampen som förebild i Riyadh", en: "A tower modelled on Svampen in Riyadh", da: "Et tårn med Svampen som forbillede i Riyadh", fi: "Svampenin mallin mukainen torni Riadiin", de: "Ein Turm nach dem Vorbild von Svampen in Riad", fr: "Une tour inspirée de Svampen à Riyad" } },
      { at: 1976, year: same("1976"), text: { sv: "31 vattentorn i Kuwait", en: "31 water towers in Kuwait", da: "31 vandtårne i Kuwait", fi: "31 vesitornia Kuwaitiin", de: "31 Wassertürme in Kuwait", fr: "31 châteaux d’eau au Koweït" } },
      { at: 2005, year: same("2005"), text: { sv: "Svampen blir byggnadsminne", en: "Svampen becomes a listed building", da: "Svampen bliver fredet", fi: "Svampen suojellaan", de: "Svampen wird Baudenkmal", fr: "Svampen est classé" } },
    ],
    cover: [
      { head: { sv: "58 meter", en: "58 metres", da: "58 meter", fi: "58 metriä", de: "58 Meter", fr: "58 mètres" }, text: { sv: "högt över Örebro", en: "high above Örebro", da: "højt over Örebro", fi: "Örebron yllä", de: "hoch über Örebro", fr: "au-dessus d’Örebro" } },
      { head: { sv: "Hatten som lyfte", en: "The cap that rose", da: "Hatten, der lettede", fi: "Lakki joka nousi", de: "Der Hut, der abhob", fr: "Le chapeau qui s’éleva" }, text: { sv: "Göts på marken, hissades mot himlen", en: "Cast on the ground, hoisted to the sky", da: "Støbt på jorden, hejst mod himlen", fi: "Valettu maassa, nostettu taivaalle", de: "Am Boden gegossen, in den Himmel gezogen", fr: "Coulé au sol, hissé vers le ciel" } },
      { head: { sv: "Från Örebro till Riyadh", en: "From Örebro to Riyadh", da: "Fra Örebro til Riyadh", fi: "Örebrosta Riadiin", de: "Von Örebro nach Riad", fr: "D’Örebro à Riyad" }, text: { sv: "Så blev Svampen förebild", en: "How Svampen became a model", da: "Sådan blev Svampen forbillede", fi: "Näin Svampenista tuli esikuva", de: "Wie Svampen zum Vorbild wurde", fr: "Comment Svampen est devenu un modèle" } },
      { head: { sv: "9 000 m³", en: "9,000 m³", da: "9.000 m³", fi: "9 000 m³", de: "9.000 m³", fr: "9 000 m³" }, text: { sv: "Tornet som gav staden vatten", en: "The tower that gave the city water", da: "Tårnet, der gav byen vand", fi: "Torni joka antoi kaupungille vettä", de: "Der Turm, der die Stadt mit Wasser versorgte", fr: "La tour qui donna de l’eau à la ville" } },
    ],
    sheet: [
      { label: { sv: "Arkitekter", en: "Architects", da: "Arkitekter", fi: "Arkkitehdit", de: "Architekten", fr: "Architectes" }, value: same("Sune Lindström, Poul Kyhl") },
      { label: { sv: "Byggt", en: "Built", da: "Bygget", fi: "Rakennettu", de: "Gebaut", fr: "Construit" }, value: same("1954–1958") },
      { label: { sv: "Volym", en: "Volume", da: "Volumen", fi: "Tilavuus", de: "Volumen", fr: "Volume" }, value: { sv: "9 000 m³", en: "9,000 m³", da: "9.000 m³", fi: "9 000 m³", de: "9.000 m³", fr: "9 000 m³" } },
    ],
  },
  slottet: {
    city: "Örebro",
    name: { sv: "Örebro slott", en: "Örebro Castle", da: "Örebro Slot", fi: "Örebron linna", de: "Schloss Örebro", fr: "Château d’Örebro" },
    type: { sv: "Slottet vid Svartån", en: "The castle on the Svartån river", da: "Slottet ved Svartån", fi: "Linna Svartån-joen varrella", de: "Das Schloss am Fluss Svartån", fr: "Le château au bord du Svartån" },
    coords: "59°16′26″N  15°12′55″E",
    years: "1573–1627",
    figures: [
      { value: same("4"), label: { sv: "runda torn", en: "round towers", da: "runde tårne", fi: "pyöreää tornia", de: "runde Türme", fr: "tours rondes" } },
      { value: { sv: "54 år", en: "54 years", da: "54 år", fi: "54 vuotta", de: "54 Jahre", fr: "54 ans" }, label: { sv: "tog bygget", en: "to build", da: "tog byggeriet", fi: "rakentamista", de: "Bauzeit", fr: "de construction" } },
      { value: { sv: "1200-tal", en: "1200s", da: "1200-tallet", fi: "1200-luku", de: "13. Jh.", fr: "XIIIe s." }, label: { sv: "äldsta delen", en: "oldest part", da: "ældste del", fi: "vanhin osa", de: "ältester Teil", fr: "partie la plus ancienne" } },
    ],
    notes: [
      { at: [-22.6, 35], side: "l", text: { sv: "Tornens huvar tillkom 1897–1901", en: "The tower roofs were added in 1897–1901", da: "Tårnenes huer kom til 1897–1901", fi: "Tornien huiput lisättiin 1897–1901", de: "Die Turmhauben entstanden 1897–1901", fr: "Les toits des tours datent de 1897–1901" } },
      { at: [7.6, 29.6], side: "r", text: { sv: "Skiffer från Grythyttan", en: "Slate from Grythyttan", da: "Skifer fra Grythyttan", fi: "Liuskekiveä Grythyttanista", de: "Schiefer aus Grythyttan", fr: "Ardoise de Grythyttan" } },
      { at: [18.8, 28.6], side: "r", text: { sv: "Trappgaveln markerar det gamla kärntornet", en: "The stepped gable marks the old keep", da: "Trappegavlen markerer det gamle kernetårn", fi: "Porraspääty merkitsee vanhan päätornin paikkaa", de: "Der Treppengiebel markiert den alten Bergfried", fr: "Le pignon à redents marque l’ancien donjon" } },
      { at: [-31.2, 19.6], side: "l", text: { sv: "Murar av natursten, länge putsade", en: "Natural stone walls, long hidden by plaster", da: "Mure af natursten, længe pudsede", fi: "Luonnonkivimuurit, pitkään rapattuina", de: "Mauern aus Naturstein, lange verputzt", fr: "Murs en pierre, longtemps enduits" } },
    ],
    timeline: [
      { at: 1275, year: { sv: "1200-talet", en: "1200s", da: "1200-tallet", fi: "1200-luku", de: "13. Jh.", fr: "XIIIe s." }, text: { sv: "En borg byggs på holmen i Svartån", en: "A fortress is built on the islet in the river", da: "En borg bygges på holmen i Svartån", fi: "Linnoitus rakennetaan joen saarelle", de: "Eine Burg entsteht auf der Insel im Fluss", fr: "Une forteresse s’élève sur l’îlot" } },
      { at: 1434, year: same("1434"), text: { sv: "Engelbrekt intar borgen", en: "Engelbrekt takes the fortress", da: "Engelbrekt indtager borgen", fi: "Engelbrekt valtaa linnoituksen", de: "Engelbrekt nimmt die Burg ein", fr: "Engelbrekt prend la forteresse" } },
      { at: 1573, year: same("1573–1627"), text: { sv: "Borgen byggs om till slott", en: "The fortress is rebuilt as a castle", da: "Borgen bygges om til et slot", fi: "Linnoituksesta rakennetaan linna", de: "Die Burg wird zum Schloss umgebaut", fr: "La forteresse est transformée en château" } },
      { at: 1810, year: same("1810"), text: { sv: "Riksdagen i Örebro väljer Bernadotte", en: "Parliament in Örebro elects Bernadotte", da: "Rigsdagen i Örebro vælger Bernadotte", fi: "Örebron valtiopäivät valitsevat Bernadotten", de: "Der Reichstag in Örebro wählt Bernadotte", fr: "Le parlement réuni à Örebro élit Bernadotte" } },
      { at: 1897, year: same("1897–1901"), text: { sv: "Slottet får sitt utseende av i dag", en: "The castle gets the look it has today", da: "Slottet får sit nuværende udseende", fi: "Linna saa nykyisen ulkoasunsa", de: "Das Schloss erhält sein heutiges Aussehen", fr: "Le château prend son aspect actuel" } },
    ],
    cover: [
      { head: { sv: "54 år", en: "54 years", da: "54 år", fi: "54 vuotta", de: "54 Jahre", fr: "54 ans" }, text: { sv: "tog det att bygga slottet", en: "to build the castle", da: "tog det at bygge slottet", fi: "kesti linnan rakentaminen", de: "dauerte der Bau des Schlosses", fr: "pour bâtir le château" } },
      { head: { sv: "Fyra torn", en: "Four towers", da: "Fire tårne", fi: "Neljä tornia", de: "Vier Türme", fr: "Quatre tours" }, text: { sv: "Ett i varje hörn av borggården", en: "One at each corner of the courtyard", da: "Et i hvert hjørne af borggården", fi: "Yksi sisäpihan jokaisessa kulmassa", de: "Einer an jeder Ecke des Hofes", fr: "Une à chaque angle de la cour" } },
      { head: { sv: "Örebro 1810", en: "Örebro 1810", da: "Örebro 1810", fi: "Örebro 1810", de: "Örebro 1810", fr: "Örebro 1810" }, text: { sv: "Här valdes Bernadotte", en: "Where Bernadotte was elected", da: "Her blev Bernadotte valgt", fi: "Täällä Bernadotte valittiin", de: "Hier wurde Bernadotte gewählt", fr: "Ici fut élu Bernadotte" } },
      { head: { sv: "Holmen i Svartån", en: "The islet in the river", da: "Holmen i Svartån", fi: "Saari joessa", de: "Die Insel im Fluss", fr: "L’îlot du Svartån" }, text: { sv: "Borgen som blev slott", en: "The fortress that became a castle", da: "Borgen, der blev et slot", fi: "Linnoituksesta linnaksi", de: "Die Burg, die ein Schloss wurde", fr: "La forteresse devenue château" } },
    ],
    sheet: [
      { label: { sv: "Byggherre", en: "Built by", da: "Bygherre", fi: "Rakennuttaja", de: "Bauherr", fr: "Commanditaire" }, value: { sv: "Hertig Karl", en: "Duke Charles", da: "Hertug Karl", fi: "Herttua Kaarle", de: "Herzog Karl", fr: "Le duc Charles" } },
      { label: { sv: "Byggt", en: "Built", da: "Bygget", fi: "Rakennettu", de: "Gebaut", fr: "Construit" }, value: same("1573–1627") },
      { label: { sv: "Restaurerat", en: "Restored", da: "Restaureret", fi: "Restauroitu", de: "Restauriert", fr: "Restauré" }, value: same("1897–1901, Thor Torén") },
    ],
  },
};

/** Mått vi själva har mätt skrivs med "ca". */
export const ABOUT: L6 = { sv: "ca", en: "approx.", da: "ca.", fi: "n.", de: "ca.", fr: "env." };

/** Rubrikerna på ritningen. */
export const SHEET_TEXT: Record<"elevation" | "west" | "view" | "plan" | "scale" | "river", L6> = {
  river: { sv: "Höjder från Svartåns yta", en: "Heights from the river level", da: "Højder fra åens overflade", fi: "Korkeudet joen pinnasta", de: "Höhen über dem Flusspegel", fr: "Hauteurs depuis la rivière" },
  elevation: { sv: "Fasad", en: "Elevation", da: "Facade", fi: "Julkisivu", de: "Ansicht", fr: "Élévation" },
  west: { sv: "Fasad mot väster", en: "West elevation", da: "Facade mod vest", fi: "Julkisivu länteen", de: "Westansicht", fr: "Façade ouest" },
  view: { sv: "Perspektiv", en: "Perspective", da: "Perspektiv", fi: "Perspektiivi", de: "Perspektive", fr: "Perspective" },
  plan: { sv: "Plan", en: "Plan", da: "Plan", fi: "Pohjapiirros", de: "Grundriss", fr: "Plan" },
  scale: { sv: "meter", en: "metres", da: "meter", fi: "metriä", de: "Meter", fr: "mètres" },
};

/** Texten i textlager med placeText: [[name]], [[place]], [[type]], [[city]],
 *  [[coords]], [[years]] och [[sheet]] (ritningshuvudets rader). */
export function placeTextFor(pattern: string, id: PlaceId, lang: SpeciesLang): string {
  const p = PLACES[id];
  const map: Record<string, string> = {
    name: p.name[lang],
    // Namnet med orten, när orten inte redan står i namnet.
    place: p.name[lang].includes(p.city.slice(0, 5)) ? p.name[lang] : `${p.name[lang]}, ${p.city}`,
    type: p.type[lang],
    city: p.city,
    coords: p.coords,
    years: p.years,
    sheet: p.sheet.map((x) => `${x.label[lang]}: ${x.value[lang]}`).join("\n"),
  };
  return pattern.replace(/\[\[([a-z]+)\]\]/g, (m, k: string) => map[k] ?? m);
}

/** Djuplänk ?plats=svampen eller ?plats=orebro-slott. */
export function placeFromParam(raw: string | null | undefined): PlaceId | undefined {
  const s = (raw ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z]/g, "");
  if (!s) return undefined;
  if (s.includes("svamp")) return "svampen";
  if (s.includes("slott") || s.includes("castle")) return "slottet";
  return undefined;
}
