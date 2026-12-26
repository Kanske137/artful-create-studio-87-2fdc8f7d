import "@testing-library/jest-dom";
import i18n from "@/i18n";
import { LOADED_TEMPLATE_STRINGS } from "@/i18n/template-strings/loaded";
import { TEMPLATE_STRINGS } from "@/i18n/template-strings";

// Alla språk finns inlästa i testerna (i editorn hämtas bara kundens).
Object.assign(LOADED_TEMPLATE_STRINGS, TEMPLATE_STRINGS);
for (const [path, m] of Object.entries(import.meta.glob<{ default: object }>("../i18n/locales/*.json", { eager: true }))) {
  i18n.addResourceBundle(path.match(/(\w+)\.json$/)![1]!, "translation", m.default);
}

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});
