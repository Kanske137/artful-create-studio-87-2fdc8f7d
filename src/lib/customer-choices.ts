// Kundens alla val på ett ställe: barntavlornas djur och färg, molekylen, arten,
// blommorna, fångsten, fåglarna, anatomin och platsen läggs i mallens lager, och
// raderna som hör ihop med valet följer med. Samma funktion används av editorns
// vy, tryckfilen och stilbilderna, så att alla tre alltid visar samma sak.
import type { TemplateLayer } from "@/lib/template-schema";
import type { LayerValue } from "@/stores/editorStore";
import { withChoiceTexts } from "@/lib/choice-texts";
import { applyKidsChoices } from "@/lib/kids/render-kids";
import { applyMoleculeChoices } from "@/lib/molecules/apply";
import { moleculeLangFor } from "@/lib/molecules/names";
import { applySpeciesChoices } from "@/lib/nature/apply";
import { speciesLangFor } from "@/lib/nature/species";

export function applyCustomerChoices<L extends TemplateLayer>(layers: L[], values: Record<string, LayerValue> | undefined, locale: string | undefined): L[] {
  const lang = speciesLangFor(locale);
  // Raderna först: de jämför kundens val med mallens, som skrivs över sedan.
  const linked = withChoiceTexts(layers, values, lang);
  return applySpeciesChoices(applyMoleculeChoices(applyKidsChoices(linked, values), values, moleculeLangFor(locale)), values, lang);
}
