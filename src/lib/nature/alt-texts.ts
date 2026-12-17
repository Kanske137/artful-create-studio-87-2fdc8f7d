// Faktaplansch: egna rader vars exempeltext bara passar stilens förvalda art,
// med den artneutrala text som visas när kunden valt en annan art
// (speciesAltText). Startmallen läser härifrån, och mallar som skapades före
// speciesAltText får texterna när de laddas (template-migrate).
// Översättningar: src/i18n/template-strings.
export const SPECIES_ALT_TEXTS: Readonly<Record<string, string>> = {
  "Stugans igelkott · sommaren 2026": "Sommaren vid stugan · 2026",
  "Elsas fjärilar · Gotland 2026": "Elsas favorit · Gotland 2026",
  "Eriks första gädda": "Eriks favorit",
  "Fågelbordet hos farmor": "I farmors trädgård",
};
