// Molekyltavla: kundens val (molekyl, andra molekyl eller grundämne) läggs
// in i molekyllagret, och textlager med moleculeText fylls från valet. Körs
// på samma ställen som barnlagrets val (editorns vy och tryckfilen).
import { ELEMENTS } from "@/lib/elements/data";
import type { MoleculeDefaults, TemplateLayer } from "@/lib/template-schema";
import type { LayerValue } from "@/stores/editorStore";
import { moleculeName, type MoleculeLang } from "./names";
import { prettyFormula, resolveMolecule } from "./render-molecule";

type MoleculeLayer = Extract<TemplateLayer, { type: "molecule" }>;

const LOCALES: Record<MoleculeLang, string> = {
  sv: "sv-SE",
  en: "en-GB",
  da: "da-DK",
  fi: "fi-FI",
  de: "de-DE",
  fr: "fr-FR",
};

function num(v: number, lang: MoleculeLang, min: number, max: number): string {
  return new Intl.NumberFormat(LOCALES[lang], { minimumFractionDigits: min, maximumFractionDigits: max }).format(v);
}

/** Fyll i ett textmönster ([[name]], [[formula]], [[mw]], [[element]] …) från lagrets val. */
export function moleculeTextFor(pattern: string, d: MoleculeDefaults, lang: MoleculeLang): string {
  const m1 = resolveMolecule(d.molecule);
  const m2 = resolveMolecule(d.molecule2);
  const el = ELEMENTS[d.element - 1];
  const elName = el?.names[lang] ?? el?.names.sv ?? "";
  const values: Record<string, string> = {
    name: moleculeName(m1.id, lang),
    secondname: moleculeName(m2.id, lang),
    formula: prettyFormula(m1.formula),
    secondformula: prettyFormula(m2.formula),
    mw: num(m1.mw, lang, 2, 2),
    element: elName ? elName.charAt(0).toLocaleUpperCase(LOCALES[lang]) + elName.slice(1) : "",
    symbol: el?.symbol ?? "",
    z: String(d.element),
    // Ämnen utan standardatomvikt visas med masstal inom hakparentes, som i systemet.
    weight: el ? (el.massNumber ? `[${el.massNumber}]` : num(el.weight, lang, 0, 4)) : "",
  };
  return pattern.replace(/\[\[(name|secondname|formula|secondformula|mw|element|symbol|z|weight)\]\]/g, (_, k: string) => values[k] ?? "");
}

/** Molekylvalet ur kundens värde (utelämnat fält ⇒ mallens val). */
export function moleculeDefaultsWithChoice(layer: MoleculeLayer, values?: Record<string, LayerValue>): MoleculeDefaults {
  const v = values?.[layer.id];
  const choice = v && v.kind === "molecule" && layer.defaults.customerChoices !== false ? v : null;
  if (!choice) return layer.defaults;
  return {
    ...layer.defaults,
    ...(choice.molecule ? { molecule: choice.molecule } : {}),
    ...(choice.molecule2 ? { molecule2: choice.molecule2 } : {}),
    ...(choice.element ? { element: choice.element } : {}),
  };
}

export function applyMoleculeChoices<L extends TemplateLayer>(
  layers: L[],
  values: Record<string, LayerValue> | undefined,
  lang: MoleculeLang,
): L[] {
  const mol = layers.find((l) => l.type === "molecule") as MoleculeLayer | undefined;
  if (!mol) return layers;
  const d = moleculeDefaultsWithChoice(mol, values);
  return layers.map((l) => {
    if (l.id === mol.id) return d === mol.defaults ? l : ({ ...l, defaults: d } as L);
    if (l.type === "text" && l.defaults.moleculeText) {
      return { ...l, defaults: { ...l.defaults, text: moleculeTextFor(l.defaults.text, d, lang) } } as L;
    }
    return l;
  });
}
