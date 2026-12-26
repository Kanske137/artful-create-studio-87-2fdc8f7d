// Raden under molekylen: vad molekylen är i vardagen. Visas i molekylväljaren
// och är förslaget på "Egen rad" när kunden väljer en annan molekyl än mallens
// (annars stod "Men först kaffe" kvar under vanillin). Kunden kan alltid skriva
// en egen rad i stället.
import type { MoleculeLang } from "./names";

type L6 = Record<MoleculeLang, string>;
const L = (sv: string, en: string, da: string, fi: string, de: string, fr: string): L6 => ({ sv, en, da, fi, de, fr });

export const MOLECULE_LINES: Record<string, L6> = {
  koffein: L("Men först kaffe", "But first, coffee", "Men først kaffe", "Mutta ensin kahvia", "Aber zuerst Kaffee", "Mais d'abord, un café"),
  teobromin: L("Choklad gör allt bättre", "Chocolate makes everything better", "Chokolade gør alting bedre", "Suklaa tekee kaikesta parempaa", "Schokolade macht alles besser", "Le chocolat rend tout meilleur"),
  dopamin: L("Kroppens egen belöning", "The body's own reward", "Kroppens egen belønning", "Kehon oma palkinto", "Die Belohnung des Körpers", "La récompense du corps"),
  serotonin: L("Balans i kropp och sinne", "Balance in body and mind", "Balance i krop og sind", "Tasapaino kehossa ja mielessä", "Balance für Körper und Geist", "L'équilibre du corps et de l'esprit"),
  oxytocin: L("Kärlekens molekyl", "The molecule of love", "Kærlighedens molekyle", "Rakkauden molekyyli", "Das Molekül der Liebe", "La molécule de l'amour"),
  adrenalin: L("Fart, spänning och äventyr", "Speed, thrills and adventure", "Fart, spænding og eventyr", "Vauhtia, jännitystä ja seikkailua", "Tempo, Nervenkitzel und Abenteuer", "Vitesse, frissons et aventure"),
  noradrenalin: L("Fokus och skärpa", "Focus and alertness", "Fokus og skarphed", "Keskittymistä ja terävyyttä", "Fokus und Wachheit", "Concentration et vivacité"),
  melatonin: L("Nattens egen molekyl", "The molecule of the night", "Nattens egen molekyle", "Yön oma molekyyli", "Das Molekül der Nacht", "La molécule de la nuit"),
  fenyletylamin: L("Förälskelsens molekyl", "The molecule of falling in love", "Forelskelsens molekyle", "Ihastumisen molekyyli", "Das Molekül der Verliebtheit", "La molécule du coup de foudre"),
  vanillin: L("Doften av vanilj", "The scent of vanilla", "Duften af vanilje", "Vaniljan tuoksu", "Der Duft von Vanille", "Le parfum de la vanille"),
  kapsaicin: L("Hettan i chilin", "The heat in chilli", "Styrken i chili", "Chilin tulisuus", "Die Schärfe der Chili", "Le piquant du piment"),
  glukos: L("Energi för hela kroppen", "Energy for the whole body", "Energi til hele kroppen", "Energiaa koko keholle", "Energie für den ganzen Körper", "L'énergie de tout le corps"),
  sukros: L("Livets söta sida", "The sweet side of life", "Livets søde side", "Elämän makea puoli", "Die süße Seite des Lebens", "La douceur de la vie"),
  vatten: L("Källan till allt liv", "The source of all life", "Kilden til alt liv", "Kaiken elämän lähde", "Die Quelle allen Lebens", "La source de toute vie"),
  kanelaldehyd: L("Doften av kanelbullar", "The scent of cinnamon buns", "Duften af kanelsnegle", "Korvapuustien tuoksu", "Der Duft von Zimtschnecken", "Le parfum de la cannelle"),
  mentol: L("Den svala smaken av mynta", "The cool taste of mint", "Den kølige smag af mynte", "Mintun viileä maku", "Der kühle Geschmack von Minze", "La fraîcheur de la menthe"),
  limonen: L("Doften av citrus", "The scent of citrus", "Duften af citrus", "Sitruksen tuoksu", "Der Duft von Zitrusfrüchten", "Le parfum des agrumes"),
  linalool: L("Doften av lavendel", "The scent of lavender", "Duften af lavendel", "Laventelin tuoksu", "Der Duft von Lavendel", "Le parfum de la lavande"),
  geraniol: L("Doften av rosor", "The scent of roses", "Duften af roser", "Ruusujen tuoksu", "Der Duft von Rosen", "Le parfum des roses"),
  eugenol: L("Doften av kryddnejlika", "The scent of cloves", "Duften af kryddernelliker", "Mausteneilikan tuoksu", "Der Duft von Gewürznelken", "Le parfum du clou de girofle"),
  askorbinsyra: L("Friskt som en apelsin", "Fresh as an orange", "Frisk som en appelsin", "Raikas kuin appelsiini", "Frisch wie eine Orange", "Frais comme une orange"),
  citronsyra: L("Det syrliga i citronen", "The tang of lemon", "Det syrlige i citronen", "Sitruunan kirpeys", "Die Säure der Zitrone", "L'acidité du citron"),
  teanin: L("Lugnet i tekoppen", "The calm in a cup of tea", "Roen i tekoppen", "Teekupillisen rauha", "Die Ruhe in der Teetasse", "Le calme d'une tasse de thé"),
  piperin: L("Hettan i svartpepparn", "The bite of black pepper", "Styrken i sort peber", "Mustapippurin tulisuus", "Die Schärfe des schwarzen Pfeffers", "Le piquant du poivre noir"),
  gaba: L("Hjärnans eget lugn", "The brain's own calm", "Hjernens egen ro", "Aivojen oma rauha", "Die innere Ruhe des Gehirns", "Le calme du cerveau"),
  tryptofan: L("Byggstenen till serotonin", "The building block of serotonin", "Byggestenen til serotonin", "Serotoniinin rakennusaine", "Der Baustein des Serotonins", "À l'origine de la sérotonine"),
};

/** "Du är mitt syre" med ett annat grundämne. Guld har en egen rad; för övriga
 *  passar "grundämne" på alla språk (syrets "mitt" stämmer inte med alla namn). */
const ELEMENT_LINES: Record<number, L6> = {
  8: L("Du är mitt syre", "You are my oxygen", "Du er min ilt", "Olet minun happeni", "Du bist mein Sauerstoff", "Tu es mon oxygène"),
  79: L("Du är mitt guld", "You are my gold", "Du er mit guld", "Olet minun kultani", "Du bist mein Gold", "Tu vaux de l'or"),
};
const ANY_ELEMENT = L("Du är mitt grundämne", "You are my element", "Du er mit grundstof", "Olet minun alkuaineeni", "Du bist mein Element", "Tu es mon élément");

export function elementLine(z: number, lang: MoleculeLang): string {
  return (ELEMENT_LINES[z] ?? ANY_ELEMENT)[lang];
}
