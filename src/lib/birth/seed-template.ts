// Färdig startmall för födelsetavlan ("Skapa mall" → Startmall: Födelsetavla).
//
// Version 1: stående, stilarna Mjuk och Linje i några bakgrundsfärger.
// Barnen ritas i skala 1:1 i figurlagret: på 50×70 står hälarna 58,8 cm ned
// och barn upp till 57 cm ryms; formaten där barnen inte ryms går inte att välja. Namn, uppgifter och raden "Ritad i
// skala 1:1" ligger i en flödesgrupp under hälarna; raden är dold som
// standard och slås på i barnpanelen.
//
// Alla stilar delar lager-id, så kundens barn och text följer med vid byte
// av stil. Texterna skrivs på svenska; översättningar ligger i
// src/i18n/template-strings (en/da/fi/de).
import { defaultLocks, type OrientationLayout, type Template, type TemplateLayer } from "@/lib/template-schema";

export const BIRTH_LAYER_IDS = {
  figure: "birth-figure",
  names: "birth-names",
  details: "birth-details",
  scale: "birth-scale",
} as const;

/** Formaten som erbjuds. Editorn låter bara kunden välja dem där barnen ryms
 *  i 1:1: 30×40 för de minsta (upp till cirka 32 cm), 40×50 upp till 41 cm,
 *  50×70 (standard) upp till 57 cm och 70×100 för långa barn och tvillingar. */
export const BIRTH_SIZES = ["30x40", "40x50", "50x70", "70x100"] as const;

/** Mallens exempeltext för uppgifterna (visas tills kunden fyllt i något). */
export const BIRTH_EXAMPLE_DETAILS = "12 mars 2026 · kl. 04.12\n3 480 g · 51 cm";

interface Style {
  key: string;
  name: string;
  figure: "mjuk" | "linje";
  bg: string;
  ink: string;
  muted: string;
}

const STYLES: Style[] = [
  { key: "sand", name: "Sand", figure: "mjuk", bg: "#F3ECE2", ink: "#2F2A26", muted: "#7A6E63" },
  { key: "salvia", name: "Salvia", figure: "mjuk", bg: "#E3E8DE", ink: "#2C312A", muted: "#6B7465" },
  { key: "rosa", name: "Rosa", figure: "mjuk", bg: "#F3E3DD", ink: "#3A2C29", muted: "#866E68" },
  { key: "dimbla", name: "Dimblå", figure: "mjuk", bg: "#DFE6EA", ink: "#28323A", muted: "#66747F" },
  { key: "linje-vit", name: "Linje – vit", figure: "linje", bg: "#FAF8F4", ink: "#2F2A26", muted: "#6F665D" },
  { key: "linje-dimbla", name: "Linje – dimblå", figure: "linje", bg: "#DCE3E6", ink: "#2F2A26", muted: "#5F6B72" },
  { key: "linje-sand", name: "Linje – sand", figure: "linje", bg: "#F3ECE2", ink: "#2F2A26", muted: "#7A6E63" },
];

export const BIRTH_STYLE_KEYS = STYLES.map((s) => s.key);

// Mått i % av framsidan (stående 50×70 cm).
const FIGURE = { xPct: 2, yPct: 2, wPct: 96, hPct: 82 }; // hälarna på 84 % = 58,8 cm
const TEXT_X = 13;
const TEXT_W = 74;
const FLOW = { id: "birth-texts", xPct: TEXT_X, yPct: 85.4, wPct: TEXT_W, hPct: 12.6, gapPct: 0.5 };

function figureLayer(s: Style): TemplateLayer {
  return {
    id: BIRTH_LAYER_IDS.figure,
    name: "Barnen",
    type: "baby",
    ...FIGURE,
    rotation: 0,
    zIndex: 5,
    locks: defaultLocks({ content: true }),
    defaults: { style: s.figure },
  };
}

function text(
  id: string,
  name: string,
  value: string,
  yPct: number,
  hPct: number,
  z: number,
  o: { font: string; sizePt: number; color: string; spacing?: number; uppercase?: boolean; lineHeight?: number },
  extra: Partial<TemplateLayer> = {},
  field: "names" | "details" | "scale",
): TemplateLayer {
  return {
    id,
    name,
    type: "text",
    xPct: TEXT_X,
    yPct,
    wPct: TEXT_W,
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

function layout(s: Style): OrientationLayout {
  const names = { yPct: 85.4, hPct: 5.2 };
  const details = { yPct: 91.1, hPct: 4.8 };
  const scale = { yPct: 96.4, hPct: 1.2 };
  return {
    aspect: "3:4",
    background: { color: s.bg },
    layers: [
      figureLayer(s),
      text(BIRTH_LAYER_IDS.names, "Namn", "Alva", names.yPct, names.hPct, 10, { font: "Fraunces", sizePt: 36, color: s.ink, lineHeight: 1.1, spacing: -0.01 }, {}, "names"),
      text(
        BIRTH_LAYER_IDS.details,
        "Uppgifter",
        BIRTH_EXAMPLE_DETAILS,
        details.yPct,
        details.hPct,
        11,
        { font: "Jost", sizePt: 9, color: s.muted, spacing: 0.16, uppercase: true, lineHeight: 1.5 },
        {},
        "details",
      ),
      // Raden är avstängd som standard; kunden slår på den i barnpanelen.
      text(
        BIRTH_LAYER_IDS.scale,
        "Ritad i skala 1:1",
        "Ritad i skala 1:1",
        scale.yPct,
        scale.hPct,
        12,
        { font: "Jost", sizePt: 6.5, color: s.muted, spacing: 0.18, uppercase: true },
        { hiddenByDefault: true, locks: defaultLocks({ content: true, visibility: false }) },
        "scale",
      ),
    ],
    flow: [
      {
        ...FLOW,
        align: "start",
        items: [{ layerId: BIRTH_LAYER_IDS.names }, { layerId: BIRTH_LAYER_IDS.details }, { layerId: BIRTH_LAYER_IDS.scale }],
      },
    ],
  };
}

// Version 1 är bara stående: liggande ritas inte (barnet ligger då på sidan,
// se plan för version 2). Blocket finns för att mallen kräver båda.
const block = (s: Style) => ({ portrait: layout(s), landscape: { ...layout(s), aspect: "4:3" as const } });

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
    orientations: ["portrait"],
    defaultOrientation: "portrait",
    defaultLayoutName: standard!.name,
    defaultLayout: block(standard!),
    extraLayouts: rest.map((s) => ({ id: `birth-${s.key}`, name: s.name, defaultLayout: block(s) })),
    contentVariants: [],
  };
}
