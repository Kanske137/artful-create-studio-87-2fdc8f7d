// Översättning av mallinnehåll (layoutnamn, motivnamn, AI-stilar, förvalda
// texter, lagernamn och innehållsvarianter) till kundens språk.
//
// Källspråket är svenska: allt i product_configs.template skrivs på svenska i
// admin. Översättningarna slås upp på den svenska texten i tre ordlistor:
//   1. lokala exempel per marknad (template-strings/local-examples.json:
//      påhittade klubbar, arenor, namn och orter), som vinner över allt,
//   2. mallens egen `template.i18n[språk]` (redigeras i admin), och
//   3. den gemensamma ordlistan i src/i18n/template-strings (i koden).
// Saknas en översättning visas svenskan, så en mall går aldrig sönder av att
// en text är oöversatt.
//
// localizeTemplate() körs EN gång när kundeditorn laddar mallen
// (editorStore.setConfig). Allt nedströms — förhandsvisning, tryckfil,
// kundvagnsbild — läser samma översatta mall, så kunden får det hon ser.
// Admin läser alltid den svenska originalmallen.
import localExamples from "@/i18n/template-strings/local-examples.json";
import exampleTowns from "@/i18n/template-strings/example-towns.json";
import type { OrientationLayout, Template, TemplateLayer, TextSpan } from "./template-schema";

export const SOURCE_LOCALE = "sv";
export const TRANSLATION_LOCALES = ["en", "da", "fi", "de", "fr"] as const;
export type TranslationLocale = (typeof TRANSLATION_LOCALES)[number];

/** Ordlista per språk: svensk källtext → översättning. */
export type TemplateDictionary = Record<string, string>;
export type TemplateDictionaries = Partial<Record<TranslationLocale, TemplateDictionary>>;

// ---------- exempelorter i kundens land ----------
// Kart- och stjärnhimmelsmallarna öppnar på en svensk exempelort (Stockholm,
// Göteborg, Malmö). En kund på danska, finska, tyska eller franska möts i stället av
// motsvarande ort i sitt land. Ortnamnen i mallarnas texter byts i de
// gemensamma ordlistorna (template-strings), så att text och karta stämmer.

type LngLat = [number, number];

export interface LocalPlace {
  center: LngLat;
  city: string;
  country: string;
}

/** Mallarnas svenska exempelorter, i samma ordning som LOCAL_PLACES. */
export const EXAMPLE_PLACE_CENTERS: LngLat[] = [
  [18.0686, 59.3293], // Stockholm
  [11.9746, 57.7089], // Göteborg
  [13.0038, 55.605], // Malmö
];

export const LOCAL_PLACES: Partial<Record<TranslationLocale, LocalPlace[]>> = {
  da: [
    { center: [12.5683, 55.6761], city: "København", country: "Danmark" },
    { center: [10.2039, 56.1629], city: "Aarhus", country: "Danmark" },
    { center: [10.3883, 55.4038], city: "Odense", country: "Danmark" },
  ],
  fi: [
    { center: [24.9384, 60.1699], city: "Helsinki", country: "Suomi" },
    { center: [23.761, 61.4978], city: "Tampere", country: "Suomi" },
    { center: [22.2666, 60.4518], city: "Turku", country: "Suomi" },
  ],
  de: [
    { center: [13.405, 52.52], city: "Berlin", country: "Deutschland" },
    { center: [9.9937, 53.5511], city: "Hamburg", country: "Deutschland" },
    { center: [11.582, 48.1351], city: "München", country: "Deutschland" },
  ],
  fr: [
    { center: [2.3522, 48.8566], city: "Paris", country: "France" },
    { center: [4.8357, 45.764], city: "Lyon", country: "France" },
    { center: [5.3698, 43.2965], city: "Marseille", country: "France" },
  ],
};

/** "Sverige" på kundens språk, för kartor vid andra svenska orter än exempelorterna. */
export const SWEDEN_NAME: Partial<Record<TranslationLocale, string>> = {
  da: "Sverige",
  fi: "Ruotsi",
  de: "Schweden",
  fr: "Suède",
};

interface LocalHome {
  places: LocalPlace[];
  sweden: string;
}

/** Index för den svenska exempelort som ligger vid `center`, annars -1. */
export function examplePlaceIndex(center: readonly number[] | null | undefined): number {
  if (!center || center.length < 2) return -1;
  const [lng, lat] = center as [number, number];
  return EXAMPLE_PLACE_CENTERS.findIndex(([x, y]) => Math.abs(x - lng) < 0.15 && Math.abs(y - lat) < 0.08);
}

/** Standardlayoutens namn när admin inte har döpt den (se getAllLayouts). */
export const IMPLICIT_STANDARD_LAYOUT_NAME = "Standard";

export function baseLocale(lang: string | null | undefined): string {
  return (lang ?? SOURCE_LOCALE).toLowerCase().split(/[-_]/)[0] || SOURCE_LOCALE;
}

export function isTranslationLocale(lang: string): lang is TranslationLocale {
  return (TRANSLATION_LOCALES as readonly string[]).includes(lang);
}

const TOKEN_RE = /\[\[[a-z]+\]\]/g;

/** Platshållarna ([[city]], [[date]] …) i en text, sorterade. */
export function tokensOf(text: string): string {
  return (text.match(TOKEN_RE) ?? []).sort().join(",");
}

/** En översättning används bara om den är ifylld och har samma platshållare
 *  som källtexten — annars skulle t.ex. [[city]] försvinna från tavlan. */
export function isValidTranslation(source: string, target: string | undefined | null): target is string {
  if (typeof target !== "string" || target.trim() === "") return false;
  return tokensOf(source) === tokensOf(target);
}

/** Har texten något att översätta (bokstäver utanför platshållarna)? */
export function hasTranslatableText(text: string | null | undefined): text is string {
  if (!text) return false;
  return /\p{L}/u.test(text.replace(TOKEN_RE, ""));
}

/** Lokala exempel per marknad: påhittade klubbar, arenor, barnnamn, orter och
 *  koordinater i exempeltexterna (sporttavlorna). De går före mallens egna
 *  översättningar, så att en dansk kund ser "Bøgely IF" och inte den svenska
 *  exempelklubben även om mallen har sparat namnet oöversatt. Engelska har
 *  ingen hemmamarknad och behåller de svenska exemplen. */
export const LOCAL_EXAMPLES: TemplateDictionaries = localExamples as TemplateDictionaries;

/** Exempelorterna i texterna. Mallarna skrevs med Örebro överallt; kunden möter i
 *  stället olika orter, i sitt eget land där det går. Gäller även svenskan. Nyckeln
 *  är mallens originaltext. Platsmallarna rörs inte: där är orten själva motivet. */
export const EXAMPLE_TOWNS: Record<string, TemplateDictionary> = exampleTowns;

const TOWN = "Örebro";
/** Exemplen från trakten kring Örebro, som svenskan också byter. */
const OLD_EXAMPLES = /Örebro|Närke|Hjälmaren/;
/** Orten ensam i medaljongens ring. Egen nyckel, så att en karta som verkligen
 *  visar Örebro behåller sitt namn. */
const RING_TOWN = "Örebro (medaljong)";

function townsFor(template: Template, lang: string): TemplateDictionary {
  const blocks = [template.defaultLayout, template.canvasLayout, ...(template.extraLayouts ?? []).flatMap((x) => [x.defaultLayout, x.canvasLayout])];
  const isPlace = blocks.some((b) => b && [...b.portrait.layers, ...b.landscape.layers].some((l) => l.type === "place"));
  return isPlace ? {} : EXAMPLE_TOWNS[lang] ?? {};
}

/** Slå ihop gemensam ordlista, mallens egna översättningar och lokala exempel
 *  för ett språk. */
export function buildDictionary(
  lang: string,
  template: Pick<Template, "i18n"> | null | undefined,
  common: TemplateDictionaries = {},
  examples: TemplateDictionaries = LOCAL_EXAMPLES,
): TemplateDictionary {
  const base = baseLocale(lang);
  if (!isTranslationLocale(base)) return {};
  // Mallens ogiltiga översättningar (tomma, tappade platshållare) får inte
  // skugga en giltig rad i den gemensamma ordlistan.
  const own = Object.entries(template?.i18n?.[base] ?? {}).filter(([sv, v]) => isValidTranslation(sv, v));
  return { ...(common[base] ?? {}), ...Object.fromEntries(own), ...(examples[base] ?? {}) };
}

export function translateString(source: string, dict: TemplateDictionary): string {
  const hit = dict[source];
  if (isValidTranslation(source, hit)) return hit;
  // Tolerera skillnad i omgivande blanksteg (vanligt efter kopiering i admin).
  const trimmed = source.trim();
  if (trimmed !== source) {
    const hit2 = dict[trimmed];
    if (isValidTranslation(trimmed, hit2)) return source.replace(trimmed, hit2);
  }
  return source;
}

function lineBounds(text: string): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let pos = 0;
  for (const line of text.split("\n")) {
    out.push([pos, pos + line.length]);
    pos += line.length + 1;
  }
  return out;
}

/** Flytta textens stilavsnitt (spans) till den översatta texten.
 *  - Avsnitt som täcker hela texten täcker hela översättningen.
 *  - Avsnitt som täcker hela rader följer raden, om radantalet är detsamma.
 *  - Övriga avsnitt kan inte flyttas säkert och släpps (texten får lagrets
 *    grundstil i stället för fel stil på fel tecken). */
export function remapSpans(
  spans: TextSpan[] | undefined,
  source: string,
  target: string,
): TextSpan[] | undefined {
  if (!spans || spans.length === 0 || source === target) return spans;
  const srcLines = lineBounds(source);
  const dstLines = lineBounds(target);
  const out: TextSpan[] = [];
  for (const s of spans) {
    if (s.start <= 0 && s.end >= source.length) {
      if (target.length > 0) out.push({ ...s, start: 0, end: target.length });
      continue;
    }
    if (srcLines.length === dstLines.length) {
      const startLine = srcLines.findIndex(([a]) => a === s.start);
      const endLine = srcLines.findIndex(([, e]) => e === s.end || e + 1 === s.end);
      if (startLine >= 0 && endLine >= startLine) {
        const start = dstLines[startLine]![0];
        const end = dstLines[endLine]![1] + (srcLines[endLine]![1] + 1 === s.end ? 1 : 0);
        if (end > start) out.push({ ...s, start, end: Math.min(end, target.length) });
      }
    }
  }
  return out;
}

function localizeLayer(
  layer: TemplateLayer,
  dict: TemplateDictionary,
  home?: LocalHome,
): TemplateLayer {
  const name = translateString(layer.name, dict);
  if (layer.type === "text") {
    // Formulärgruppens rubrik (kundpanelen) översätts som lagernamnen.
    const d0 = layer.defaults;
    const formGroup = d0.formGroup ? translateString(d0.formGroup, dict) : d0.formGroup;
    // Faktaplansch: den artneutrala reservtexten översätts som texten.
    const alt = d0.speciesAltText ? translateString(d0.speciesAltText, dict) : d0.speciesAltText;
    let d = d0;
    if (formGroup !== d0.formGroup) d = { ...d, formGroup };
    if (alt !== d0.speciesAltText) d = { ...d, speciesAltText: alt };
    const base = d === d0 ? layer : { ...layer, defaults: d };
    if (d.mirrorTextLayerId || !hasTranslatableText(d.text)) {
      return name === layer.name ? base : { ...base, name };
    }
    const text = translateString(d.text, dict);
    if (text === d.text) return name === layer.name ? base : { ...base, name };
    return { ...layer, name, defaults: { ...d, text, spans: remapSpans(d.spans, d.text, text) } };
  }
  if (layer.type === "aiPhoto") {
    const d = layer.defaults;
    return {
      ...layer,
      name,
      defaults: {
        ...d,
        referenceImages: (d.referenceImages ?? []).map((r) =>
          r.label ? { ...r, label: translateString(r.label, dict) } : r,
        ),
        multiFaceSwap: d.multiFaceSwap
          ? {
              ...d.multiFaceSwap,
              slots: d.multiFaceSwap.slots.map((s) => ({ ...s, label: translateString(s.label, dict) })),
            }
          : d.multiFaceSwap,
      },
    };
  }
  if (layer.type === "map" || layer.type === "starmap") {
    // Förvald plats (t.ex. "Stockholm, Sverige") visas på tavlan via [[city]]
    // och [[country]] tills kunden söker en egen plats.
    const d = layer.defaults as { center?: number[]; placeName?: string; city?: string; country?: string };
    // Svensk exempelort → motsvarande ort i kundens land (se LOCAL_PLACES).
    const local = home?.places[examplePlaceIndex(d.center)];
    if (local) {
      const moved = {
        center: [...local.center] as LngLat,
        city: local.city,
        country: local.country,
        ...(d.placeName ? { placeName: `${local.city}, ${local.country}` } : {}),
      };
      return { ...layer, name, defaults: { ...layer.defaults, ...moved } } as TemplateLayer;
    }
    const place = {
      ...(d.placeName ? { placeName: translateString(d.placeName, dict) } : {}),
      ...(d.city ? { city: translateString(d.city, dict) } : {}),
      // Ordlistan gör "Sverige" till kundens land (för texter bredvid en
      // flyttad karta); en karta som står kvar i Sverige ska heta Sverige.
      ...(d.country
        ? { country: home && d.country === "Sverige" ? home.sweden : translateString(d.country, dict) }
        : {}),
    };
    return { ...layer, name, defaults: { ...layer.defaults, ...place } } as TemplateLayer;
  }
  if (layer.type === "anatomy" && (layer.defaults.ringTop || layer.defaults.ringBottom)) {
    // Texten runt medaljongen.
    const ring = (text: string) => (text === TOWN ? dict[RING_TOWN] ?? text : translateString(text, dict));
    return { ...layer, name, defaults: { ...layer.defaults, ringTop: ring(layer.defaults.ringTop), ringBottom: ring(layer.defaults.ringBottom) } };
  }
  return name === layer.name ? layer : { ...layer, name };
}

function localizeOrientationLayout(
  layout: OrientationLayout,
  dict: TemplateDictionary,
  home?: LocalHome,
): OrientationLayout {
  return { ...layout, layers: layout.layers.map((l) => localizeLayer(l, dict, home)) };
}

function localizeBlock<B extends { portrait: OrientationLayout; landscape: OrientationLayout }>(
  block: B,
  dict: TemplateDictionary,
  home?: LocalHome,
): B {
  return {
    ...block,
    portrait: localizeOrientationLayout(block.portrait, dict, home),
    landscape: localizeOrientationLayout(block.landscape, dict, home),
  };
}

/** Översätt mallen till `lang`. Språk utan ordlista ger tillbaka samma objekt,
 *  och det gör svenskan också om mallen inte har någon exempelort att byta. */
export function localizeTemplate(
  template: Template,
  lang: string | null | undefined,
  common: TemplateDictionaries = {},
): Template {
  const base = baseLocale(lang);
  if (base === SOURCE_LOCALE && !OLD_EXAMPLES.test(JSON.stringify(template))) return template;
  const dict = { ...buildDictionary(base, template, common), ...townsFor(template, base) };
  if (Object.keys(dict).length === 0) return template;
  const tr = (s: string) => translateString(s, dict);
  const places = isTranslationLocale(base) ? LOCAL_PLACES[base] : undefined;
  const sweden = isTranslationLocale(base) ? SWEDEN_NAME[base] : undefined;
  const home: LocalHome | undefined = places && sweden ? { places, sweden } : undefined;

  const standardSource = template.defaultLayoutName?.trim() || IMPLICIT_STANDARD_LAYOUT_NAME;
  const standardName = tr(standardSource);
  const aiStyles = template.productOptions.aiStyles?.map((a) => {
    const label = tr(a.label);
    return label === a.label ? a : { ...a, label, sourceLabel: a.label };
  });

  return {
    ...template,
    defaultLayoutName:
      template.defaultLayoutName || standardName !== standardSource ? standardName : template.defaultLayoutName,
    productOptions: aiStyles ? { ...template.productOptions, aiStyles } : template.productOptions,
    contentVariantLabel: template.contentVariantLabel ? tr(template.contentVariantLabel) : template.contentVariantLabel,
    contentVariants: (template.contentVariants ?? []).map((v) => ({
      ...v,
      name: tr(v.name),
      overrides: Object.fromEntries(
        Object.entries(v.overrides ?? {}).map(([layerId, ov]) => [
          layerId,
          ov.text && hasTranslatableText(ov.text) ? { ...ov, text: tr(ov.text) } : ov,
        ]),
      ),
    })),
    defaultLayout: localizeBlock(template.defaultLayout, dict, home),
    canvasLayout: template.canvasLayout ? localizeBlock(template.canvasLayout, dict, home) : template.canvasLayout,
    extraLayouts: (template.extraLayouts ?? []).map((x) => ({
      ...x,
      name: tr(x.name),
      defaultLayout: localizeBlock(x.defaultLayout, dict, home),
      canvasLayout: x.canvasLayout ? localizeBlock(x.canvasLayout, dict, home) : x.canvasLayout,
    })),
  };
}

// ---------- insamling (för admin och kontroller) ----------

export type TranslatableKind =
  | "layout"
  | "aiStyle"
  | "motif"
  | "slot"
  | "variantLabel"
  | "variant"
  | "text"
  | "place"
  | "layerName";

export const TRANSLATABLE_KIND_ORDER: TranslatableKind[] = [
  "layout",
  "aiStyle",
  "motif",
  "slot",
  "variantLabel",
  "variant",
  "text",
  "place",
  "layerName",
];

export interface TranslatableString {
  source: string;
  kind: TranslatableKind;
}

/** Lager vars namn kunden kan se (rubrik i panelen när mallen har flera). */
function customerSeesLayerName(layer: TemplateLayer): boolean {
  if (layer.type === "text") {
    const l = layer.locks;
    if (layer.defaults.mirrorTextLayerId) return false;
    return !l.content || !l.font || !l.visibility || !l.size || !l.move;
  }
  return ["map", "photo", "aiPhoto", "starmap", "elevation", "raceStats", "splits", "waveform", "lyrics"].includes(layer.type);
}

/** Alla svenska texter i mallen som kunden kan se, en gång var, i den
 *  ordning admin bör översätta dem. */
export function collectTranslatableStrings(template: Template): TranslatableString[] {
  const seen = new Map<string, TranslatableString>();
  const add = (kind: TranslatableKind, s: string | null | undefined, requireLetters = true) => {
    if (!s || !s.trim()) return;
    if (requireLetters && !hasTranslatableText(s)) return;
    const key = `${kind}\u0000${s}`;
    if (!seen.has(key)) seen.set(key, { source: s, kind });
  };

  add("layout", template.defaultLayoutName?.trim() || IMPLICIT_STANDARD_LAYOUT_NAME);
  for (const x of template.extraLayouts ?? []) add("layout", x.name);
  for (const a of template.productOptions.aiStyles ?? []) if (a.enabled !== false) add("aiStyle", a.label);
  add("variantLabel", template.contentVariantLabel);
  for (const v of template.contentVariants ?? []) {
    add("variant", v.name);
    for (const ov of Object.values(v.overrides ?? {})) add("text", ov.text);
  }

  const blocks: OrientationLayout[] = [];
  const pushBlock = (b?: { portrait: OrientationLayout; landscape: OrientationLayout }) => {
    if (b) blocks.push(b.portrait, b.landscape);
  };
  pushBlock(template.defaultLayout);
  pushBlock(template.canvasLayout);
  for (const x of template.extraLayouts ?? []) {
    pushBlock(x.defaultLayout);
    pushBlock(x.canvasLayout);
  }
  for (const layout of blocks) {
    for (const layer of layout.layers) {
      if (layer.type === "text" && !layer.defaults.mirrorTextLayerId) {
        add("text", layer.defaults.text);
        add("text", layer.defaults.speciesAltText);
      }
      if (layer.type === "aiPhoto") {
        for (const r of layer.defaults.referenceImages ?? []) add("motif", r.label);
        for (const s of layer.defaults.multiFaceSwap?.slots ?? []) add("slot", s.label);
      }
      if (layer.type === "map" || layer.type === "starmap") {
        const d = layer.defaults as { placeName?: string; city?: string; country?: string };
        add("place", d.placeName);
        add("place", d.city);
        add("place", d.country);
      }
      if (customerSeesLayerName(layer)) {
        add("layerName", layer.name);
        if (layer.type === "text") add("layerName", layer.defaults.formGroup);
      }
    }
  }

  const order = new Map(TRANSLATABLE_KIND_ORDER.map((k, i) => [k, i]));
  return [...seen.values()].sort((a, b) => order.get(a.kind)! - order.get(b.kind)!);
}

export type TranslationStatus = "template" | "common" | "same" | "missing";

/** Var översättningen kommer ifrån: mallen, den gemensamma ordlistan, en
 *  text som är likadan på alla språk (namn, engelska, latin) eller saknas. */
export function translationStatus(
  source: string,
  lang: TranslationLocale,
  template: Pick<Template, "i18n">,
  common: TemplateDictionaries,
  sameInAll: ReadonlySet<string>,
): TranslationStatus {
  if (isValidTranslation(source, template.i18n?.[lang]?.[source])) return "template";
  if (isValidTranslation(source, common[lang]?.[source])) return "common";
  if (sameInAll.has(source)) return "same";
  return "missing";
}
