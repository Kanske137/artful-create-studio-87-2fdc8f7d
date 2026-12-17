// Sveriges 25 landskap med landskapsblomma, landskapsdjur och landskapsfågel
// (Tavla med landskapsblomma). Källor: Province flowers of Sweden (Wikipedia,
// listan från 1908 med ändringarna 1909), Landskapsdjur (Wikipedia) och
// Landskapsfåglar (Sveriges Ornitologiska Förening, 1995, via fageln.se).
// Där ett landskap har två blommor används den först listade (Blekinge ek,
// Dalarna blåklocka, Härjedalen mosippa, Medelpad gran).
// Landskapens namn är egennamn och står på svenska på alla språk. Blommornas,
// djurens och fåglarnas namn följer kundens språk; saknas ett vedertaget namn
// på ett språk står det latinska namnet.
import type { SpeciesLang } from "./species";

type Names = Record<SpeciesLang, string>;
const N = (sv: string, en: string, da: string, fi: string, de: string, fr: string): Names => ({ sv, en, da, fi, de, fr });

export interface Landskap {
  id: string;
  /** Landskapets namn (samma på alla språk). */
  name: string;
  /** Ritningens id i draw/flowers.ts. */
  flower: string;
  latin: string;
  flowerNames: Names;
  animal: Names;
  bird: Names;
}

const L = (id: string, name: string, flower: string, latin: string, flowerNames: Names, animal: Names, bird: Names): Landskap => ({
  id,
  name,
  flower,
  latin,
  flowerNames,
  animal,
  bird,
});

// Återkommande djur och fåglar.
const BERGUV = N("Berguv", "Eagle owl", "Stor hornugle", "Huuhkaja", "Uhu", "Grand-duc d'Europe");
const KORP = N("Korp", "Raven", "Ravn", "Korppi", "Kolkrabe", "Grand corbeau");
const FISKGJUSE = N("Fiskgjuse", "Osprey", "Fiskeørn", "Sääksi", "Fischadler", "Balbuzard pêcheur");
const HAVSORN = N("Havsörn", "White-tailed eagle", "Havørn", "Merikotka", "Seeadler", "Pygargue à queue blanche");
const TRANA = N("Trana", "Common crane", "Trane", "Kurki", "Kranich", "Grue cendrée");
const NAKTERGAL = N("Näktergal", "Thrush nightingale", "Nattergal", "Satakieli", "Sprosser", "Rossignol progné");
const KNOLSVAN = N("Knölsvan", "Mute swan", "Knopsvane", "Kyhmyjoutsen", "Höckerschwan", "Cygne tuberculé");

/** I svensk bokstavsordning (å, ä, ö sist), som i kundens lista. */
export const LANDSKAP: Landskap[] = [
  L("blekinge", "Blekinge", "ek", "Quercus robur",
    N("Ek", "Pedunculate oak", "Stilk-eg", "Metsätammi", "Stieleiche", "Chêne pédonculé"),
    N("Ekoxe", "Stag beetle", "Eghjort", "Tammihärkä", "Hirschkäfer", "Lucane cerf-volant"),
    N("Nötväcka", "Nuthatch", "Spætmejse", "Pähkinänakkeli", "Kleiber", "Sittelle torchepot")),
  L("bohuslan", "Bohuslän", "vildkaprifol", "Lonicera periclymenum",
    N("Vildkaprifol", "Honeysuckle", "Almindelig gedeblad", "Kuusama", "Wald-Geißblatt", "Chèvrefeuille des bois"),
    N("Knubbsäl", "Harbour seal", "Spættet sæl", "Kirjohylje", "Seehund", "Phoque veau-marin"),
    N("Strandskata", "Oystercatcher", "Strandskade", "Meriharakka", "Austernfischer", "Huîtrier pie")),
  L("dalarna", "Dalarna", "blaklocka", "Campanula rotundifolia",
    N("Blåklocka", "Harebell", "Liden klokke", "Kissankello", "Rundblättrige Glockenblume", "Campanule à feuilles rondes"),
    BERGUV, BERGUV),
  L("dalsland", "Dalsland", "forgatmigej", "Myosotis scorpioides",
    N("Förgätmigej", "Water forget-me-not", "Eng-forglemmigej", "Luhtalemmikki", "Sumpf-Vergissmeinnicht", "Myosotis des marais"),
    KORP, KORP),
  L("gotland", "Gotland", "murgrona", "Hedera helix",
    N("Murgröna", "Ivy", "Almindelig vedbend", "Muratti", "Gemeiner Efeu", "Lierre grimpant"),
    N("Igelkott", "Hedgehog", "Pindsvin", "Siili", "Igel", "Hérisson"),
    N("Halsbandsflugsnappare", "Collared flycatcher", "Hvidhalset fluesnapper", "Sepelsieppo", "Halsbandschnäpper", "Gobemouche à collier")),
  L("gastrikland", "Gästrikland", "liljekonvalj", "Convallaria majalis",
    N("Liljekonvalj", "Lily of the valley", "Liljekonval", "Kielo", "Maiglöckchen", "Muguet"),
    N("Tjäder", "Capercaillie", "Tjur", "Metso", "Auerhuhn", "Grand tétras"),
    N("Storlom", "Black-throated diver", "Sortstrubet lom", "Kuikka", "Prachttaucher", "Plongeon arctique")),
  L("halland", "Halland", "harginst", "Genista pilosa",
    N("Hårginst", "Hairy greenweed", "Håret visse", "Genista pilosa", "Behaarter Ginster", "Genêt poilu"),
    N("Lax", "Atlantic salmon", "Laks", "Lohi", "Lachs", "Saumon atlantique"),
    N("Pilgrimsfalk", "Peregrine falcon", "Vandrefalk", "Muuttohaukka", "Wanderfalke", "Faucon pèlerin")),
  L("halsingland", "Hälsingland", "lin", "Linum usitatissimum",
    N("Lin", "Flax", "Hør", "Pellava", "Saat-Lein", "Lin cultivé"),
    N("Lodjur", "Lynx", "Los", "Ilves", "Luchs", "Lynx boréal"),
    N("Slaguggla", "Ural owl", "Slagugle", "Viirupöllö", "Habichtskauz", "Chouette de l'Oural")),
  L("harjedalen", "Härjedalen", "mosippa", "Pulsatilla vernalis",
    N("Mosippa", "Spring pasqueflower", "Vår-kobjælde", "Kangasvuokko", "Frühlings-Kuhschelle", "Pulsatille printanière"),
    N("Brunbjörn", "Brown bear", "Brun bjørn", "Karhu", "Braunbär", "Ours brun"),
    N("Kungsörn", "Golden eagle", "Kongeørn", "Maakotka", "Steinadler", "Aigle royal")),
  L("jamtland", "Jämtland", "brunkulla", "Gymnadenia nigra",
    N("Brunkulla", "Black vanilla orchid", "Gymnadenia nigra", "Gymnadenia nigra", "Schwarzes Kohlröschen", "Nigritelle noire"),
    N("Älg", "Moose", "Elg", "Hirvi", "Elch", "Élan"),
    N("Hökuggla", "Northern hawk-owl", "Høgeugle", "Hiiripöllö", "Sperbereule", "Chouette épervière")),
  L("lappland", "Lappland", "fjallsippa", "Dryas octopetala",
    N("Fjällsippa", "Mountain avens", "Rypelyng", "Lapinvuokko", "Weiße Silberwurz", "Dryade à huit pétales"),
    N("Fjällräv", "Arctic fox", "Polarræv", "Naali", "Polarfuchs", "Renard polaire"),
    N("Blåhake", "Bluethroat", "Blåhals", "Sinirinta", "Blaukehlchen", "Gorgebleue à miroir")),
  L("medelpad", "Medelpad", "gran", "Picea abies",
    N("Gran", "Norway spruce", "Rødgran", "Metsäkuusi", "Gemeine Fichte", "Épicéa commun"),
    N("Skogshare", "Mountain hare", "Snehare", "Metsäjänis", "Schneehase", "Lièvre variable"),
    N("Mindre korsnäbb", "Common crossbill", "Lille korsnæb", "Pikkukäpylintu", "Fichtenkreuzschnabel", "Bec-croisé des sapins")),
  L("norrbotten", "Norrbotten", "akerbar", "Rubus arcticus",
    N("Åkerbär", "Arctic raspberry", "Agerbær", "Mesimarja", "Arktische Himbeere", "Ronce arctique"),
    N("Lavskrika", "Siberian jay", "Lavskrige", "Kuukkeli", "Unglückshäher", "Mésangeai imitateur"),
    N("Sångsvan", "Whooper swan", "Sangsvane", "Laulujoutsen", "Singschwan", "Cygne chanteur")),
  L("narke", "Närke", "gullviva", "Primula veris",
    N("Gullviva", "Cowslip", "Hulkravet kodriver", "Kevätesikko", "Echte Schlüsselblume", "Primevère officinale"),
    N("Hasselmus", "Hazel dormouse", "Hasselmus", "Pähkinähiiri", "Haselmaus", "Muscardin"),
    N("Gulsparv", "Yellowhammer", "Gulspurv", "Keltasirkku", "Goldammer", "Bruant jaune")),
  L("skane", "Skåne", "prastkrage", "Leucanthemum vulgare",
    N("Prästkrage", "Oxeye daisy", "Hvid okseøje", "Päivänkakkara", "Wiesen-Margerite", "Marguerite commune"),
    N("Kronhjort", "Red deer", "Krondyr", "Saksanhirvi", "Rothirsch", "Cerf élaphe"),
    N("Röd glada", "Red kite", "Rød glente", "Isohaarahaukka", "Rotmilan", "Milan royal")),
  L("smaland", "Småland", "linnea", "Linnaea borealis",
    N("Linnea", "Twinflower", "Linnæa", "Vanamo", "Moosglöckchen", "Linnée boréale"),
    N("Utter", "Otter", "Odder", "Saukko", "Fischotter", "Loutre d'Europe"),
    N("Taltrast", "Song thrush", "Sangdrossel", "Laulurastas", "Singdrossel", "Grive musicienne")),
  L("sodermanland", "Södermanland", "naeckros", "Nymphaea alba",
    N("Vit näckros", "White water lily", "Hvid åkande", "Valkolumme", "Weiße Seerose", "Nénuphar blanc"),
    FISKGJUSE, FISKGJUSE),
  L("uppland", "Uppland", "kungsangslilja", "Fritillaria meleagris",
    N("Kungsängslilja", "Snake's head fritillary", "Vibeæg", "Kirjopikarililja", "Schachbrettblume", "Fritillaire pintade"),
    HAVSORN, HAVSORN),
  L("varmland", "Värmland", "skogsstjarna", "Trientalis europaea",
    N("Skogsstjärna", "Chickweed wintergreen", "Skovstjerne", "Metsätähti", "Siebenstern", "Trientale d'Europe"),
    N("Varg", "Wolf", "Ulv", "Susi", "Wolf", "Loup gris"),
    N("Smålom", "Red-throated diver", "Rødstrubet lom", "Kaakkuri", "Sterntaucher", "Plongeon catmarin")),
  L("vasterbotten", "Västerbotten", "kungkarlsspira", "Pedicularis sceptrum-carolinum",
    N("Kung Karls spira", "Moor-king", "Pedicularis sceptrum-carolinum", "Kuninkaanvaleka", "Karlszepter", "Pedicularis sceptrum-carolinum"),
    N("Storspov", "Curlew", "Storspove", "Kuovi", "Großer Brachvogel", "Courlis cendré"),
    N("Blå kärrhök", "Hen harrier", "Blå kærhøg", "Sinisuohaukka", "Kornweihe", "Busard Saint-Martin")),
  L("vastergotland", "Västergötland", "ljung", "Calluna vulgaris",
    N("Ljung", "Heather", "Hedelyng", "Kanerva", "Besenheide", "Callune"),
    TRANA, TRANA),
  L("vastmanland", "Västmanland", "mistel", "Viscum album",
    N("Mistel", "Mistletoe", "Mistelten", "Misteli", "Laubholz-Mistel", "Gui"),
    N("Rådjur", "Roe deer", "Rådyr", "Metsäkauris", "Reh", "Chevreuil"),
    N("Tofsmes", "Crested tit", "Topmejse", "Töyhtötiainen", "Haubenmeise", "Mésange huppée")),
  L("angermanland", "Ångermanland", "styvmorsviol", "Viola tricolor",
    N("Styvmorsviol", "Wild pansy", "Almindelig stedmoderblomst", "Keto-orvokki", "Wildes Stiefmütterchen", "Pensée sauvage"),
    N("Bäver", "Beaver", "Bæver", "Majava", "Biber", "Castor"),
    N("Gråspett", "Grey-headed woodpecker", "Gråspætte", "Harmaapäätikka", "Grauspecht", "Pic cendré")),
  L("oland", "Öland", "solvanda", "Helianthemum oelandicum",
    N("Ölandssolvända", "Hoary rock-rose", "Helianthemum oelandicum", "Helianthemum oelandicum", "Öland-Sonnenröschen", "Hélianthème d'Öland"),
    NAKTERGAL, NAKTERGAL),
  L("ostergotland", "Östergötland", "blaklint", "Centaurea cyanus",
    N("Blåklint", "Cornflower", "Kornblomst", "Ruiskaunokki", "Kornblume", "Bleuet"),
    KNOLSVAN, KNOLSVAN),
];

const BY_ID = new Map(LANDSKAP.map((l) => [l.id, l]));

/** Landskapet med id (okänt eller saknat ⇒ Närke). */
export function landskapById(id: string | null | undefined): Landskap {
  return (id && BY_ID.get(id)) || BY_ID.get("narke")!;
}
