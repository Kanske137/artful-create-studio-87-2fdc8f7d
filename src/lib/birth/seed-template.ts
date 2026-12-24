// Färdig startmall för födelsetavlan ("Skapa mall" → Startmall: Födelsetavla).
//
// Version 3 (julafton 2026): barnet på sidan i linje, skiss, en obruten linje,
// akvarell och siluett (line-art.ts). Linje på vitt är standard; de tecknade
// barnen från version 1 och 2 ligger sist. Liggande format: ett eller två barn
// ligger med huvudet åt vänster, tre står bredvid varandra. Befintliga mallar
// uppdateras med upgradeBirthTemplate (admin → Stilar → "Uppdatera från
// startmallen").
// Barnen ritas i skala 1:1 i figurlagret. Figuren, namnet, uppgifterna,
// kundens egen rad och raden "Ritad i skala 1:1" ligger i EN flödesgrupp över
// hela höjden där figurrutan växer (grow): dolda rader (egen rad och skalraden
// är dolda tills kunden vill ha dem) ger barnen mer plats. På 50×70 står
// hälarna då 59,2 cm ned och barn upp till 57 cm ryms; med båda raderna
// synliga cirka 54,5 cm. Format där barnen inte ryms går inte att välja.
//
// Marginaler: 2,5 % upptill och 3,5 % nertill (1,75 och 2,45 cm på 50×70),
// 3 % på sidorna, så att en ram aldrig täcker figur eller text.
//
// Alla stilar delar lager-id, så kundens barn och text följer med vid byte
// av stil. Texterna skrivs på svenska; översättningar ligger i
// src/i18n/template-strings (en/da/fi/de).
import { defaultLocks, type OrientationLayout, type Template, type TemplateLayer } from "@/lib/template-schema";
import type { FigureStyle } from "./figure";
import type { WashKey } from "./line-art";

export const BIRTH_LAYER_IDS = {
  figure: "birth-figure",
  names: "birth-names",
  details: "birth-details",
  custom: "birth-custom",
  scale: "birth-scale",
} as const;

/** Formaten som erbjuds. Editorn låter bara kunden välja dem där barnen ryms
 *  i 1:1: 30×40 för de minsta (upp till cirka 32 cm), 40×50 upp till 41 cm,
 *  50×70 (standard) upp till 57 cm och 70×100 för långa barn och tvillingar. */
export const BIRTH_SIZES = ["30x40", "40x50", "50x70", "70x100"] as const;

/** Mallens exempeltext för uppgifterna (visas tills kunden fyllt i något). */
export const BIRTH_EXAMPLE_DETAILS = "12 mars 2026 · kl. 04.12\n3 480 g · 51 cm";

/** Exempeltext för kundens egna rad (raden är dold tills kunden skriver). */
export const BIRTH_EXAMPLE_CUSTOM = "Välkommen till världen";

interface Style {
  key: string;
  name: string;
  figure: FigureStyle;
  bg: string;
  ink: string;
  muted: string;
  /** Siluett: figurens färg. Linjestilarna: linjens färg (utelämnad = svart). */
  solid?: string;
  /** Akvarell: färgen tills kunden väljer en egen. */
  wash?: WashKey;
  /** Natthimmel: stjärnornas och månens färg. */
  stars?: string;
}

const NIGHT = { bg: "#1F2B45", ink: "#F3EBDD", muted: "#B8C1D3", stars: "#F2E2B3" };

const PAPER = { bg: "#FAF8F4", ink: "#2F2A26", muted: "#6F665D" };
const SAND = { bg: "#F3ECE2", ink: "#2F2A26", muted: "#7A6E63" };
const MIST = { bg: "#DCE3E6", ink: "#2F2A26", muted: "#5F6B72" };

// Olika uttryck först, så att de syns utan att kunden behöver bläddra.
const STYLES: Style[] = [
  { key: "linje-vit", name: "Linje – vit", figure: "penna", ...PAPER },
  { key: "akvarell-hud", name: "Akvarell – hudton", figure: "akvarell", wash: "s1", ...PAPER },
  { key: "enlinje-sand", name: "En linje – sand", figure: "enlinje", ...SAND },
  { key: "skiss-vit", name: "Skiss – vit", figure: "skiss", ...PAPER },
  { key: "akvarell-salvia", name: "Akvarell – salvia", figure: "flack", wash: "salvia", ...PAPER },
  { key: "natthimmel-linje", name: "Natthimmel – linje", figure: "penna", solid: "#F3EBDD", ...NIGHT },
  { key: "akvarell-gra", name: "Akvarell – grå", figure: "flack", wash: "gra", ...PAPER },
  { key: "akvarell-dimbla", name: "Akvarell – dimblå", figure: "flack", wash: "dimbla", ...PAPER },
  { key: "akvarell-rosa", name: "Akvarell – rosa", figure: "flack", wash: "rosa", ...PAPER },
  { key: "linje-sand", name: "Linje – sand", figure: "penna", ...SAND },
  { key: "linje-dimbla", name: "Linje – dimblå", figure: "penna", ...MIST },
  { key: "siluett-sand", name: "Siluett – sand", figure: "form", solid: "#8A6F5C", ...SAND },
  { key: "siluett-dimbla", name: "Siluett – dimblå", figure: "form", solid: "#4E6478", bg: "#DFE6EA", ink: "#28323A", muted: "#66747F" },
  { key: "natthimmel-siluett", name: "Natthimmel – siluett", figure: "form", solid: "#EFE3C8", ...NIGHT },
  { key: "sand", name: "Tecknad – sand", figure: "mjuk", ...SAND },
  { key: "salvia", name: "Tecknad – salvia", figure: "mjuk", bg: "#E3E8DE", ink: "#2C312A", muted: "#6B7465" },
  { key: "rosa", name: "Tecknad – rosa", figure: "mjuk", bg: "#F3E3DD", ink: "#3A2C29", muted: "#866E68" },
  { key: "dimbla", name: "Tecknad – dimblå", figure: "mjuk", bg: "#DFE6EA", ink: "#28323A", muted: "#66747F" },
];

export const BIRTH_STYLE_KEYS = STYLES.map((s) => s.key);

// Mått i % av framsidan. Liggande har samma mått i centimeter som stående på
// samma format (50×70 blir 70 brett och 50 högt): höjderna är 70/50 = 1,4
// gånger större i procent, och texten skalas med kortsidan precis som stående.
interface Geometry {
  top: number;
  bottom: number;
  gap: number;
  /** Luft mellan hälarna och namnet, inne i figurrutan. */
  footGap: number;
  textX: number;
  textW: number;
  h: { names: number; details: number; custom: number; scale: number };
}

const PORTRAIT: Geometry = {
  top: 2.5,
  bottom: 96.5,
  gap: 0.4,
  footGap: 1.4,
  textX: 13,
  textW: 74,
  h: { names: 5, details: 4.8, custom: 1.9, scale: 1.2 },
};

const K = 1.4;
const LANDSCAPE: Geometry = {
  top: 3.5,
  bottom: 95.5,
  gap: PORTRAIT.gap * K,
  footGap: PORTRAIT.footGap * K,
  textX: 13,
  textW: 74,
  h: { names: PORTRAIT.h.names * K, details: PORTRAIT.h.details * K, custom: PORTRAIT.h.custom * K, scale: PORTRAIT.h.scale * K },
};

/** Lagrens egna lägen = flödet med alla rader synliga (admin ser då allt). */
function positions(g: Geometry) {
  const figH = g.bottom - g.top - (g.h.names + g.h.details + g.h.custom + g.h.scale) - 4 * g.gap;
  const names = g.top + figH + g.gap;
  const details = names + g.h.names + g.gap;
  const custom = details + g.h.details + g.gap;
  const scale = custom + g.h.custom + g.gap;
  return { figH, y: { names, details, custom, scale } };
}

function figureLayer(s: Style, g: Geometry, figH: number, lying: boolean): TemplateLayer {
  return {
    id: BIRTH_LAYER_IDS.figure,
    name: "Barnen",
    type: "baby",
    xPct: 3,
    yPct: g.top,
    wPct: 94,
    hPct: figH,
    rotation: 0,
    zIndex: 5,
    locks: defaultLocks({ content: true }),
    defaults: {
      style: s.figure,
      footGapPct: g.footGap,
      ...(s.solid ? { solidColor: s.solid } : {}),
      ...(s.wash ? { wash: s.wash } : {}),
      ...(lying ? { lying: true } : {}),
      ...(s.stars ? { stars: { color: s.stars } } : {}),
    },
  };
}

function text(
  id: string,
  name: string,
  value: string,
  g: Geometry,
  yPct: number,
  hPct: number,
  z: number,
  o: { font: string; sizePt: number; color: string; spacing?: number; uppercase?: boolean; lineHeight?: number },
  extra: Partial<TemplateLayer> = {},
  field: "names" | "details" | "custom" | "scale",
): TemplateLayer {
  return {
    id,
    name,
    type: "text",
    xPct: g.textX,
    yPct,
    wPct: g.textW,
    hPct,
    rotation: 0,
    zIndex: z,
    locks: defaultLocks({ content: true }),
    ...extra,
    defaults: {
      text: value,
      font: o.font,
      fontSizePt: o.sizePt,
      align: "left",
      valign: "top",
      color: o.color,
      letterSpacingEm: o.spacing ?? 0,
      ...(o.lineHeight ? { lineHeight: o.lineHeight } : {}),
      ...(o.uppercase ? { uppercase: true } : {}),
      // Långa namn och tvillingrader krymper hellre än radbryts.
      fitWidth: true,
      birthField: field,
    },
  } as TemplateLayer;
}

function layout(s: Style, orientation: "portrait" | "landscape"): OrientationLayout {
  const g = orientation === "portrait" ? PORTRAIT : LANDSCAPE;
  const { figH, y } = positions(g);
  return {
    aspect: orientation === "portrait" ? "3:4" : "4:3",
    background: { color: s.bg },
    layers: [
      figureLayer(s, g, figH, orientation === "landscape"),
      text(BIRTH_LAYER_IDS.names, "Namn", "Alva", g, y.names, g.h.names, 10, { font: "Fraunces", sizePt: 36, color: s.ink, lineHeight: 1.1, spacing: -0.01 }, {}, "names"),
      text(
        BIRTH_LAYER_IDS.details,
        "Uppgifter",
        BIRTH_EXAMPLE_DETAILS,
        g,
        y.details,
        g.h.details,
        11,
        { font: "Jost", sizePt: 9, color: s.muted, spacing: 0.16, uppercase: true, lineHeight: 1.5 },
        {},
        "details",
      ),
      // Kundens egen rad: dold tills kunden skriver något i barnpanelen.
      text(
        BIRTH_LAYER_IDS.custom,
        "Egen rad",
        BIRTH_EXAMPLE_CUSTOM,
        g,
        y.custom,
        g.h.custom,
        12,
        { font: "Fraunces", sizePt: 13, color: s.ink, lineHeight: 1.2 },
        { hiddenByDefault: true },
        "custom",
      ),
      // Raden är avstängd som standard; kunden slår på den i barnpanelen.
      text(
        BIRTH_LAYER_IDS.scale,
        "Ritad i skala 1:1",
        "Ritad i skala 1:1",
        g,
        y.scale,
        g.h.scale,
        13,
        { font: "Jost", sizePt: 6.5, color: s.muted, spacing: 0.18, uppercase: true },
        { hiddenByDefault: true, locks: defaultLocks({ content: true, visibility: false }) },
        "scale",
      ),
    ],
    flow: [
      {
        id: "birth-flow",
        xPct: 3,
        yPct: g.top,
        wPct: 94,
        hPct: g.bottom - g.top,
        gapPct: g.gap,
        align: "start",
        items: [
          { layerId: BIRTH_LAYER_IDS.figure, grow: true },
          { layerId: BIRTH_LAYER_IDS.names },
          { layerId: BIRTH_LAYER_IDS.details },
          { layerId: BIRTH_LAYER_IDS.custom },
          { layerId: BIRTH_LAYER_IDS.scale },
        ],
      },
    ],
  };
}

// Stående: barnen står med hälarna mot texten. Liggande: ett eller två barn
// ligger med huvudet åt vänster, tre eller fyra står bredvid varandra.
const block = (s: Style) => ({ portrait: layout(s, "portrait"), landscape: layout(s, "landscape") });

/** Lägg födelsetavlans stilar och inställningar på en mall med valda produkttyper. */
export function applyBirthSeed(base: Template): Template {
  const [standard, ...rest] = STYLES;
  const onlyBirthSizes = <T extends { allowedSizes?: string[] }>(o: T | undefined): T | undefined =>
    o ? { ...o, allowedSizes: (o.allowedSizes ?? []).filter((s) => (BIRTH_SIZES as readonly string[]).includes(s)) } : o;
  const po = base.productOptions;
  return {
    ...base,
    productOptions: {
      ...po,
      ...(po.poster ? { poster: onlyBirthSizes(po.poster) } : {}),
      ...(po.canvas ? { canvas: onlyBirthSizes(po.canvas) } : {}),
      ...(po.aluminum ? { aluminum: onlyBirthSizes(po.aluminum) } : {}),
      ...(po.acrylic ? { acrylic: onlyBirthSizes(po.acrylic) } : {}),
      birthOptions: { enabled: true },
    },
    orientations: ["portrait", "landscape"],
    defaultOrientation: "portrait",
    defaultLayoutName: standard!.name,
    defaultLayout: block(standard!),
    extraLayouts: rest.map((s) => ({ id: `birth-${s.key}`, name: s.name, defaultLayout: block(s) })),
    contentVariants: [],
  };
}

/** Uppdaterar en befintlig födelsetavla till startmallens stilar och format
 *  (version 2). Produktval, översättningar och övriga inställningar behålls;
 *  stilarna byts ut mot startmallens, så att egna ändringar i stilarna skrivs
 *  över. Stilarnas id är desamma som tidigare, så sparade designer hittar sin stil. */
export function upgradeBirthTemplate(t: Template): Template {
  const seeded = applyBirthSeed(t);
  return { ...seeded, productOptions: t.productOptions, defaultOrientation: t.defaultOrientation ?? "portrait" };
}
