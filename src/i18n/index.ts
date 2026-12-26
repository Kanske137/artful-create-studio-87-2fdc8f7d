// i18n bootstrap. Svenskan ligger i koden; övriga språk laddas innan editorn
// visas (startLanguage i main.tsx), så att varje kund bara hämtar sitt språk.
// Language is set explicitly by useShopContextBootstrap() — we never autodetect
// from the browser inside an iframe because the Shopify theme is the source of
// truth.
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { loadTemplateStrings } from "./template-strings/loaded";

import sv from "./locales/sv.json";

type Texts = { default: Record<string, unknown> };
const LOADERS: Record<string, () => Promise<Texts>> = {
  en: () => import("./locales/en.json"),
  de: () => import("./locales/de.json"),
  no: () => import("./locales/no.json"),
  da: () => import("./locales/da.json"),
  fi: () => import("./locales/fi.json"),
  fr: () => import("./locales/fr.json"),
  es: () => import("./locales/es.json"),
  it: () => import("./locales/it.json"),
  nl: () => import("./locales/nl.json"),
  pl: () => import("./locales/pl.json"),
};

void i18n
  .use(initReactI18next)
  .init({
    resources: { sv: { translation: sv } },
    lng: "sv",
    fallbackLng: "sv",
    interpolation: { escapeValue: false },
    returnNull: false,
  });

/** Läser in språkets texter och mallarnas ordlista. Går det inte att hämta
 *  dem (tappad uppkoppling) visas svenskan, och nästa försök hämtar igen. */
export async function loadLanguage(lang: string): Promise<void> {
  const load = LOADERS[lang];
  if (!load) return;
  const texts = i18n.hasResourceBundle(lang, "translation")
    ? Promise.resolve()
    : load().then((m) => void i18n.addResourceBundle(lang, "translation", m.default));
  try {
    await Promise.all([texts, loadTemplateStrings(lang)]);
  } catch (e) {
    console.error("[i18n] språket kunde inte laddas:", lang, e);
  }
}

/** Byter språk när texterna är inlästa. */
export async function setLanguage(lang: string): Promise<void> {
  await loadLanguage(lang);
  await i18n.changeLanguage(lang);
}

export default i18n;
