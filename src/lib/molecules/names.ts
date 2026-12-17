// Molekylernas namn på butikens sex språk. Id:n är desamma som i data.ts.
export type MoleculeLang = "sv" | "en" | "da" | "fi" | "de" | "fr";

export const MOLECULE_NAMES: Record<string, Record<MoleculeLang, string>> = {
  koffein: { sv: "Koffein", en: "Caffeine", da: "Koffein", fi: "Kofeiini", de: "Koffein", fr: "Caféine" },
  teobromin: { sv: "Teobromin", en: "Theobromine", da: "Theobromin", fi: "Teobromiini", de: "Theobromin", fr: "Théobromine" },
  dopamin: { sv: "Dopamin", en: "Dopamine", da: "Dopamin", fi: "Dopamiini", de: "Dopamin", fr: "Dopamine" },
  serotonin: { sv: "Serotonin", en: "Serotonin", da: "Serotonin", fi: "Serotoniini", de: "Serotonin", fr: "Sérotonine" },
  oxytocin: { sv: "Oxytocin", en: "Oxytocin", da: "Oxytocin", fi: "Oksitosiini", de: "Oxytocin", fr: "Ocytocine" },
  adrenalin: { sv: "Adrenalin", en: "Adrenaline", da: "Adrenalin", fi: "Adrenaliini", de: "Adrenalin", fr: "Adrénaline" },
  noradrenalin: { sv: "Noradrenalin", en: "Noradrenaline", da: "Noradrenalin", fi: "Noradrenaliini", de: "Noradrenalin", fr: "Noradrénaline" },
  melatonin: { sv: "Melatonin", en: "Melatonin", da: "Melatonin", fi: "Melatoniini", de: "Melatonin", fr: "Mélatonine" },
  fenyletylamin: { sv: "Fenyletylamin", en: "Phenethylamine", da: "Phenethylamin", fi: "Fenetyyliamiini", de: "Phenethylamin", fr: "Phényléthylamine" },
  vanillin: { sv: "Vanillin", en: "Vanillin", da: "Vanillin", fi: "Vanilliini", de: "Vanillin", fr: "Vanilline" },
  kapsaicin: { sv: "Kapsaicin", en: "Capsaicin", da: "Capsaicin", fi: "Kapsaisiini", de: "Capsaicin", fr: "Capsaïcine" },
  glukos: { sv: "Glukos", en: "Glucose", da: "Glukose", fi: "Glukoosi", de: "Glukose", fr: "Glucose" },
  sukros: { sv: "Sukros", en: "Sucrose", da: "Sukrose", fi: "Sakkaroosi", de: "Saccharose", fr: "Saccharose" },
  vatten: { sv: "Vatten", en: "Water", da: "Vand", fi: "Vesi", de: "Wasser", fr: "Eau" },
  kanelaldehyd: { sv: "Kanelaldehyd", en: "Cinnamaldehyde", da: "Kanelaldehyd", fi: "Kanelialdehydi", de: "Zimtaldehyd", fr: "Cinnamaldéhyde" },
  mentol: { sv: "Mentol", en: "Menthol", da: "Menthol", fi: "Mentoli", de: "Menthol", fr: "Menthol" },
  limonen: { sv: "Limonen", en: "Limonene", da: "Limonen", fi: "Limoneeni", de: "Limonen", fr: "Limonène" },
  linalool: { sv: "Linalool", en: "Linalool", da: "Linalool", fi: "Linalooli", de: "Linalool", fr: "Linalol" },
  geraniol: { sv: "Geraniol", en: "Geraniol", da: "Geraniol", fi: "Geranioli", de: "Geraniol", fr: "Géraniol" },
  eugenol: { sv: "Eugenol", en: "Eugenol", da: "Eugenol", fi: "Eugenoli", de: "Eugenol", fr: "Eugénol" },
  askorbinsyra: { sv: "C-vitamin", en: "Vitamin C", da: "C-vitamin", fi: "C-vitamiini", de: "Vitamin C", fr: "Vitamine C" },
  citronsyra: { sv: "Citronsyra", en: "Citric acid", da: "Citronsyre", fi: "Sitruunahappo", de: "Zitronensäure", fr: "Acide citrique" },
  teanin: { sv: "L-teanin", en: "L-theanine", da: "L-theanin", fi: "L-teaniini", de: "L-Theanin", fr: "L-théanine" },
  piperin: { sv: "Piperin", en: "Piperine", da: "Piperin", fi: "Piperiini", de: "Piperin", fr: "Pipérine" },
  gaba: { sv: "GABA", en: "GABA", da: "GABA", fi: "GABA", de: "GABA", fr: "GABA" },
  tryptofan: { sv: "Tryptofan", en: "Tryptophan", da: "Tryptofan", fi: "Tryptofaani", de: "Tryptophan", fr: "Tryptophane" },
};

export function moleculeLangFor(locale: string | undefined): MoleculeLang {
  const l = (locale ?? "sv").slice(0, 2).toLowerCase();
  if (l === "nb" || l === "no") return "da";
  return (["sv", "en", "da", "fi", "de", "fr"] as const).includes(l as MoleculeLang) ? (l as MoleculeLang) : "en";
}

export function moleculeName(id: string, lang: MoleculeLang): string {
  return MOLECULE_NAMES[id]?.[lang] ?? MOLECULE_NAMES[id]?.sv ?? id;
}
