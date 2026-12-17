// Förslag på positiva egenskaper per bokstav och språk (Namnet med
// egenskaper). Används när kunden inte har skrivit egna ord. Första ordet är
// förstahandsvalet; samma bokstav två gånger i namnet ger nästa ord.
import { toAlphabet, type KidsLang } from "./alphabet";

type Lists = Record<string, string[]>;

const SV: Lists = {
  A: ["Ambitiös", "Artig", "Aktiv"],
  B: ["Busig", "Begåvad", "Bestämd"],
  C: ["Charmig", "Cool"],
  D: ["Drömmande", "Duktig", "Driven"],
  E: ["Energisk", "Empatisk", "Eftertänksam"],
  F: ["Fantasifull", "Förtjusande", "Fin"],
  G: ["Glad", "Generös", "Go"],
  H: ["Hjälpsam", "Härlig", "Hoppfull"],
  I: ["Idérik", "Intelligent", "Innerlig"],
  J: ["Jättesnäll", "Jublande", "Jordnära"],
  K: ["Klok", "Kreativ", "Kärleksfull"],
  L: ["Lekfull", "Lugn", "Lycklig"],
  M: ["Modig", "Mysig", "Mjuk"],
  N: ["Nyfiken", "Nöjd", "Noggrann"],
  O: ["Omtänksam", "Orädd", "Optimistisk"],
  P: ["Pigg", "Positiv", "Pratglad"],
  R: ["Rolig", "Rar", "Rättvis"],
  S: ["Snäll", "Social", "Stark"],
  T: ["Tapper", "Trygg", "Tålmodig"],
  U: ["Underbar", "Uppfinningsrik", "Unik"],
  V: ["Vänlig", "Vild", "Varm"],
  Y: ["Yster", "Ypperlig"],
  Ä: ["Ärlig", "Äventyrlig", "Älskad"],
  Ö: ["Ömsint", "Öppen", "Ödmjuk"],
};

const DA: Lists = {
  A: ["Aktiv", "Ansvarlig"],
  B: ["Blid", "Begavet"],
  C: ["Charmerende", "Cool"],
  D: ["Dejlig", "Drømmende", "Dygtig"],
  E: ["Energisk", "Empatisk", "Eventyrlysten"],
  F: ["Fantasifuld", "Frisk", "Fræk"],
  G: ["Glad", "Gavmild", "God"],
  H: ["Hjælpsom", "Hjertelig", "Humoristisk"],
  I: ["Idérig", "Intelligent", "Interesseret"],
  J: ["Jublende", "Jordnær"],
  K: ["Kærlig", "Kreativ", "Klog"],
  L: ["Legesyg", "Livlig", "Lykkelig"],
  M: ["Modig", "Munter", "Mild"],
  N: ["Nysgerrig", "Nænsom"],
  O: ["Omsorgsfuld", "Optimistisk", "Opfindsom"],
  P: ["Positiv", "Pålidelig"],
  R: ["Rolig", "Rar", "Retfærdig"],
  S: ["Sød", "Sjov", "Stærk"],
  T: ["Tålmodig", "Tapper", "Tryg"],
  U: ["Unik", "Uimodståelig"],
  V: ["Venlig", "Vild", "Varm"],
  Y: ["Yndig"],
  Æ: ["Ærlig", "Ægte"],
  Ø: ["Ømhjertet"],
  Å: ["Åben", "Åndrig"],
};

const FI: Lists = {
  A: ["Aurinkoinen", "Avulias", "Avoin"],
  E: ["Energinen", "Empaattinen", "Eloisa"],
  F: ["Fiksu"],
  H: ["Hellä", "Huomaavainen", "Hauska"],
  I: ["Iloinen", "Ihana", "Innokas"],
  J: ["Juttelias", "Jalo"],
  K: ["Kiltti", "Kekseliäs", "Kaunis"],
  L: ["Leikkisä", "Lempeä", "Luova"],
  M: ["Mahtava", "Mukava", "Mielikuvituksellinen"],
  N: ["Nokkela", "Nauravainen"],
  O: ["Onnellinen", "Oivallinen"],
  P: ["Pirteä", "Positiivinen", "Päättäväinen"],
  R: ["Rohkea", "Rauhallinen", "Reipas"],
  S: ["Suloinen", "Sydämellinen", "Sinnikäs"],
  T: ["Taitava", "Tarmokas", "Toiveikas"],
  U: ["Utelias", "Urhea", "Uskollinen"],
  V: ["Valoisa", "Vilkas", "Viisas"],
  Y: ["Ystävällinen", "Yritteliäs"],
  Ä: ["Älykäs"],
};

const EN: Lists = {
  A: ["Adventurous", "Amazing", "Awesome"],
  B: ["Brave", "Bright", "Bubbly"],
  C: ["Curious", "Cheerful", "Creative"],
  D: ["Daring", "Delightful", "Dreamy"],
  E: ["Energetic", "Exciting", "Empathetic"],
  F: ["Friendly", "Funny", "Fearless"],
  G: ["Gentle", "Generous", "Giggly"],
  H: ["Happy", "Helpful", "Honest"],
  I: ["Imaginative", "Inventive", "Incredible"],
  J: ["Joyful", "Jolly"],
  K: ["Kind", "Kindhearted"],
  L: ["Lovable", "Lively", "Loving"],
  M: ["Magical", "Merry", "Mighty"],
  N: ["Nifty", "Noble", "Nice"],
  O: ["Optimistic", "Outgoing", "Original"],
  P: ["Playful", "Polite", "Patient"],
  Q: ["Quick", "Quirky"],
  R: ["Radiant", "Resourceful", "Respectful"],
  S: ["Sweet", "Smart", "Strong"],
  T: ["Thoughtful", "Thankful", "Talented"],
  U: ["Unique", "Upbeat"],
  V: ["Vibrant", "Valiant"],
  W: ["Wonderful", "Witty", "Wise"],
  Y: ["Youthful"],
  Z: ["Zesty"],
};

const DE: Lists = {
  A: ["Abenteuerlustig", "Aufgeweckt", "Achtsam"],
  B: ["Bezaubernd", "Begabt", "Bärenstark"],
  C: ["Charmant", "Cool"],
  D: ["Dankbar"],
  E: ["Einfühlsam", "Ehrlich", "Energiegeladen"],
  F: ["Fröhlich", "Fantasievoll", "Freundlich"],
  G: ["Großzügig", "Gutherzig", "Geduldig"],
  H: ["Hilfsbereit", "Herzlich", "Humorvoll"],
  I: ["Ideenreich", "Intelligent", "Interessiert"],
  J: ["Jubelnd"],
  K: ["Kreativ", "Klug", "Kuschelig"],
  L: ["Lustig", "Liebevoll", "Lebhaft"],
  M: ["Mutig", "Munter", "Mitfühlend"],
  N: ["Neugierig", "Nett", "Natürlich"],
  O: ["Offen", "Optimistisch", "Originell"],
  P: ["Pfiffig", "Phantasievoll", "Positiv"],
  Q: ["Quirlig"],
  R: ["Rücksichtsvoll", "Ruhig"],
  S: ["Süß", "Stark", "Sonnig"],
  T: ["Tapfer", "Treu", "Temperamentvoll"],
  U: ["Unternehmungslustig", "Umsichtig"],
  V: ["Verspielt", "Vertrauensvoll"],
  W: ["Wunderbar", "Wild", "Witzig"],
  Z: ["Zauberhaft", "Zärtlich", "Zuverlässig"],
  Ü: ["Überraschend", "Übermütig"],
};

const FR: Lists = {
  A: ["Adorable", "Aimable", "Attentionné"],
  B: ["Brave", "Bienveillant"],
  C: ["Calme", "Câlin", "Curieux"],
  D: ["Drôle", "Doux", "Dynamique"],
  E: ["Énergique", "Enjoué", "Espiègle"],
  F: ["Fantastique", "Fier", "Farceur"],
  G: ["Généreux", "Gentil", "Gai"],
  H: ["Honnête", "Heureux", "Habile"],
  I: ["Inoubliable", "Imaginatif", "Intelligent"],
  J: ["Joyeux", "Joueur", "Jovial"],
  L: ["Libre", "Ludique", "Lumineux"],
  M: ["Magique", "Malin", "Mignon"],
  N: ["Noble", "Naturel"],
  O: ["Optimiste", "Original", "Ouvert"],
  P: ["Pétillant", "Patient", "Poli"],
  R: ["Rêveur", "Rieur", "Rigolo"],
  S: ["Sage", "Souriant", "Sensible"],
  T: ["Tendre", "Tranquille", "Talentueux"],
  U: ["Unique", "Utile"],
  V: ["Vif", "Valeureux"],
  Z: ["Zen"],
};

export const TRAITS: Record<KidsLang, Lists> = { sv: SV, da: DA, fi: FI, en: EN, de: DE, fr: FR };

/** Förslag för bokstaven; occurrence = hur många gånger den redan använts. */
export function suggestTrait(letter: string, lang: KidsLang, occurrence = 0): string {
  const lists = TRAITS[lang];
  const key = lists[letter.toLocaleUpperCase(lang)] ? letter.toLocaleUpperCase(lang) : toAlphabet(letter, lang);
  const list = (key && lists[key]) || [];
  return list.length ? list[occurrence % list.length]! : "";
}

/** Ett ord per bokstav: kundens egna ord där de finns, annars förslag. */
export function traitsFor(letters: string[], custom: string[], lang: KidsLang): string[] {
  const seen = new Map<string, number>();
  return letters.map((l, i) => {
    const own = (custom[i] ?? "").trim();
    const n = seen.get(l) ?? 0;
    seen.set(l, n + 1);
    return own || suggestTrait(l, lang, n);
  });
}
