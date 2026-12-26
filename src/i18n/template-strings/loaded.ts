// Mallarnas ordlistor som är inlästa just nu. Kundeditorn hämtar bara kundens
// språk (loadLanguage i src/i18n); admin och testerna läser alla på en gång
// från index.ts.
import type { TemplateDictionaries, TemplateDictionary } from "@/lib/template-i18n";

export const LOADED_TEMPLATE_STRINGS: TemplateDictionaries = {};

const LOADERS: Record<string, () => Promise<{ default: TemplateDictionary }>> = {
  en: () => import("./en.json"),
  da: () => import("./da.json"),
  fi: () => import("./fi.json"),
  de: () => import("./de.json"),
  fr: () => import("./fr.json"),
};

export async function loadTemplateStrings(lang: string): Promise<void> {
  const key = lang as keyof TemplateDictionaries;
  const load = LOADERS[lang];
  if (!load || LOADED_TEMPLATE_STRINGS[key]) return;
  LOADED_TEMPLATE_STRINGS[key] = (await load()).default;
}
