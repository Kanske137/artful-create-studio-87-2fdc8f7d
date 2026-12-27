// Zod schema + TS types for the modular design template stored in
// `product_configs.template`. See `.lovable/plan.md` for the high-level model.
//
// Coordinate system: layer position/size are PERCENT of the FRONT zone of the
// design canvas. Marginal/line thickness is in millimetres so the print-file
// pipeline can convert them via PX_PER_CM.
import { z } from "zod";
import { KIDS_ANIMAL_IDS, KIDS_DESIGN_IDS, KIDS_PALETTE_IDS, KIDS_PATTERN_IDS } from "./kids/ids";
import { PLACE_IDS } from "./places/ids";

// ---------- shared ----------
export const orientationSchema = z.enum(["portrait", "landscape"]);
export type Orientation = z.infer<typeof orientationSchema>;

export const aspectSchema = z.enum(["3:4", "4:3", "1:1"]);
export type Aspect = z.infer<typeof aspectSchema>;

export const productTypeSchema = z.enum(["poster", "canvas", "aluminum", "acrylic"]);
export type TemplateProductType = z.infer<typeof productTypeSchema>;

export const mapShapeSchema = z.enum(["rect", "circle", "heart", "star"]);
export type MapShape = z.infer<typeof mapShapeSchema>;

export const imageFitSchema = z.enum(["cover", "contain"]);
export const imageShapeSchema = z.enum(["rect", "square", "circle"]);
export const textAlignSchema = z.enum(["left", "center", "right"]);
export const lineOrientationSchema = z.enum(["horizontal", "vertical"]);

// Hex string `#RRGGBB`. We keep this loose on purpose — the editor enforces
// the picker, so a free-form hex is enough at the schema level.
export const hexColorSchema = z
  .string()
  .regex(/^#([0-9a-fA-F]{6})$/u, "Must be a #RRGGBB hex colour");

// ---------- locks ----------
// Every layer carries the same lock surface. Defaults are set per layer-type
// where it makes sense (e.g. text font usually stays admin-controlled).
export const layerLocksSchema = z.object({
  position: z.boolean(),
  move: z.boolean().default(true),
  size: z.boolean(),
  shape: z.boolean(),
  content: z.boolean(),
  font: z.boolean(),
  visibility: z.boolean(),
  style: z.boolean(),
});
export type LayerLocks = z.infer<typeof layerLocksSchema>;

export const defaultLocks = (overrides: Partial<LayerLocks> = {}): LayerLocks => ({
  position: true,
  move: true,
  size: true,
  shape: true,
  content: false,
  font: true,
  visibility: true,
  style: true,
  ...overrides,
});

// ---------- per-type defaults ----------
export const mapDefaultsSchema = z.object({
  shape: mapShapeSchema,
  styleId: z.string().min(1),
  center: z.tuple([z.number(), z.number()]), // [lng, lat]
  zoom: z.number().min(0).max(22),
  showLabels: z.boolean(),
  // Optional admin-set default place metadata (used to hydrate "Vald plats" and
  // auto-build linked text content on customer-side load).
  placeName: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  /** Lopptavla: när satt är detta en ruttkarta. Rutten (från loppkatalogen
   *  eller kundens GPX) ritas som linjelager i själva Mapbox-kartan, och
   *  tryckfilen återskapar exakt det utsnitt kunden såg (viewBounds). */
  routeStyle: z
    .object({
      /** Standardfärg — kunden kan byta via productOptions.raceOptions.routeColors. */
      color: hexColorSchema.default("#FC4C02"),
      /** A4-relativa mm (samma skalning som text/linjer): växer med tavlan. */
      thicknessMm: z.number().positive().max(20).default(1.6),
      /** Ljus kontur runt linjen — för mörka kartstilar. */
      casing: z.boolean().default(false),
      casingColor: hexColorSchema.default("#FFFFFF"),
      /** Luft runt banan när kartan anpassas (% av kartans höjd/bredd).
       *  Större uppe/nere när text ligger ovanpå kartan. */
      fitPaddingPct: z
        .object({
          top: z.number().min(0).max(45),
          right: z.number().min(0).max(45),
          bottom: z.number().min(0).max(45),
          left: z.number().min(0).max(45),
        })
        .optional(),
    })
    .optional(),
});
export type MapDefaults = z.infer<typeof mapDefaultsSchema>;
export type RouteStyle = NonNullable<MapDefaults["routeStyle"]>;

export const imageDefaultsSchema = z.object({
  url: z.string().url().optional(),
  fit: imageFitSchema,
  shape: imageShapeSchema,
});
export type ImageDefaults = z.infer<typeof imageDefaultsSchema>;

// Photo layer = a customer-fillable image placeholder. Distinct from `image`
// (which is admin-static art). Shape is shared with the map shape vocabulary
// + a plain rectangle.
export const photoShapeSchema = z.enum(["rect", "circle", "heart", "star"]);
export type PhotoShape = z.infer<typeof photoShapeSchema>;

export const photoDefaultsSchema = z.object({
  shape: photoShapeSchema,
  fit: imageFitSchema,
  /** Optional placeholder image URL the admin can supply for preview only. */
  placeholderUrl: z.string().url().optional(),
  /** Valfritt förberett demo-resultat ("Prova med exempelbild", Paket D2).
   *  Visas via demo-knappen i editorn och spärras alltid från beställning. */
  demoResultUrl: z.string().url().optional(),
});
export type PhotoDefaults = z.infer<typeof photoDefaultsSchema>;

// Customer-uploads-a-face layer used for AI face-swap onto an admin-curated
// reference image (king/princess/etc). Same surface as `photo` (shape/fit) so
// it renders identically, but distinct semantics: customer uploads a FACE,
// the swap happens server-side, and the swapped result is shown in place of
// the placeholder/reference.
// "human" → Replicate cdingram/face-swap (dedicated face-swap model)
// "pet"   → Nano Banana 2 multi-image edit (works for both cats and dogs)
// "removeBackground" → Nano Banana 2 single-image edit; no reference needed.
//                      The customer's photo gets its background removed and
//                      replaced with a clean white backdrop + a colorful
//                      watercolor/dot ring around the subject. An optional
//                      AI style preset (from productOptions.aiStyles) can
//                      be applied to the SUBJECT while the background stays
//                      white-with-dots regardless.
export const aiPhotoSubjectKindSchema = z.enum(["human", "pet", "removeBackground"]);
export type AiPhotoSubjectKind = z.infer<typeof aiPhotoSubjectKindSchema>;

export const aiPhotoDefaultsSchema = z.object({
  shape: photoShapeSchema,
  fit: imageFitSchema,
  /** Valfritt förberett demo-resultat ("Prova med exempelbild", Paket D2) —
   *  främst för removeBackground-mallar utan referensbild. Spärras alltid
   *  från beställning. */
  demoResultUrl: z.string().url().optional(),
  /** Admin-uploaded reference image (the king/princess/etc body+outfit).
   *  Legacy: kept in sync with `referenceImages[0]?.url` when the admin uses
   *  the multi-reference list, so snapshot/print pipelines stay unchanged. */
  referenceImageUrl: z.string().url().optional(),
  /** One or more admin-uploaded reference subjects. The customer can pick
   *  which one face-swaps onto. When empty/single, no picker is shown. */
  referenceImages: z
    .array(
      z.object({
        id: z.string().min(1),
        url: z.string().url(),
        label: z.string().optional(),
        /** Which canvas orientation(s) this reference is valid for.
         *  "any" (default) = shown in both portrait & landscape — keeps
         *  legacy templates working without admin intervention. */
        orientation: z.enum(["portrait", "landscape", "any"]).default("any"),
        /** Admin-chosen focal point for the cover-fit reference image,
         *  expressed as percent of the layer box. Same semantics as
         *  `offsetX/offsetY` on photo layers (0 = centered, range -50..50).
         *  Applied to both the reference preview and the face-swapped result
         *  (which has the same dimensions as the reference). */
        focalX: z.number().min(-50).max(50).optional(),
        focalY: z.number().min(-50).max(50).optional(),
      }),
    )
    .default([]),
  /** Free-text prompt sent to the face-swap model. Edited by admin. */
  swapPrompt: z.string().min(1).default(
    "Replace only the face/head onto the reference subject. Preserve the reference outfit, hair contour, lighting, pose and background.",
  ),
  /** removeBackground + FLUX_REMOVEBG_ENABLED only: motif/isolation instruction
   *  forwarded to Flux Kontext Pro before background-removal. Must be
   *  STYLE-NEUTRAL — no artistic style words. Style comes solely from the
   *  customer's chosen AI style preset. Absent/empty ⇒ stay on the legacy
   *  Nano-Banana path. */
  fluxStylePrompt: z.string().optional(),
  /** Helps admin pick a sensible default prompt; also forwarded to the
   *  edge function so it can pick the best swap-mode for animals vs humans. */
  subjectKind: aiPhotoSubjectKindSchema.default("human"),
  /** removeBackground only: backdrop color sent to the model.
   *  Default = white (#FFFFFF) to preserve legacy behaviour. */
  backdropColor: z.string().regex(/^#([0-9a-fA-F]{6})$/).optional(),
  /** removeBackground only: when false, instruct the model to preserve the
   *  subject's original framing/scale/position instead of scaling it up to
   *  fill 90-95% of the output. Default = true (legacy behaviour). */
  fillFrame: z.boolean().optional(),
  /** removeBackground only: when true (default) inject an early, high-priority
   *  instruction to preserve the subject's original colors/hue so applied art
   *  styles act as a surface treatment only. */
  preserveSubjectColors: z.boolean().optional(),
  /** removeBackground only. When true the edge function bypasses the long
   *  Nano-Banana / Flux prompt pipeline and runs a single `flux-kontext-pro`
   *  call with the chosen preset's `styleInstruction` as the ONLY text input
   *  (no base prompt, no motif/isolation rules, no negative prompt). The
   *  result is then fed through `851-labs/background-remover` to strip the
   *  background, exactly as the existing Flux path does. Empirically Kontext
   *  preserves geometry and applies style perfectly when prompts are kept
   *  short — long prompts trigger geometry drift. When false/absent the
   *  legacy behaviour is unchanged. */
  simpleStyleMode: z.boolean().optional(),
  /** Foto till konst (7 dec 2026): måla om HELA fotot i vald stil, med
   *  bakgrund och omgivning, i stället för att frilägga motivet. Bara för
   *  subjectKind "removeBackground". Landskap och stadsvyer behåller då sitt
   *  innehåll. */
  wholeImage: z.boolean().optional(),
  /** Bil- och MC-postern (8 dec 2026): hel scen runt kundens eget fordon i ett
   *  steg, utan friläggning. Stilens prompt beskriver scenen ({v} = fordonet).
   *  Bara för subjectKind "removeBackground". */
  sceneMode: z.boolean().optional(),
  /** Fordonstyp för scenläget: styr ordvalet i prompten. */
  vehicleKind: z.enum(["car", "mc"]).optional(),
  /** OPTIONAL multi-face mode. Strictly additive: when `enabled !== true`
   *  the layer behaves EXACTLY like a single-face aiPhoto (same UI, same
   *  edge function, same cache, same render). When enabled the customer
   *  uploads one portrait per slot and the new `multi-face-swap` edge
   *  function runs Nano Banana 2 with reference + N portraits in a single
   *  call. The result is written to the same `aiPhotoResults[layerId]`
   *  store field so preview/snapshot/print/cart pipelines stay unchanged.
   *  Pre-existing templates without this field are unaffected. */
  multiFaceSwap: z
    .object({
      enabled: z.boolean(),
      slots: z
        .array(
          z.object({
            id: z.string().min(1),
            label: z.string().min(1),
            position: z.string().min(1),
          }),
        )
        .min(2)
        .max(4),
    })
    .optional(),
});
export type AiPhotoDefaults = z.infer<typeof aiPhotoDefaultsSchema>;

// Token used in linked text: city / country / coords / date. Maps to
// placeholder `[[city]]`, `[[country]]`, `[[coords]]`, `[[date]]` in the text.
// The renderer replaces these at runtime with the linked layer's place data —
// source is a map layer or a starmap layer ("date" resolves only from
// starmap; a map source leaves it empty).
export const linkedTextTokenSchema = z.enum(["city", "country", "coordinates", "date"]);
export type LinkedTextToken = z.infer<typeof linkedTextTokenSchema>;

// Rich-text span: applies optional style overrides to a [start,end) range of
// the layer's plain `text` (utf-16 indices). Spans must be sorted and
// non-overlapping. Empty array = single style for the whole text.
export const textSpanSchema = z.object({
  start: z.number().int().nonnegative(),
  end: z.number().int().positive(),
  font: z.string().min(1).optional(),
  fontSizePt: z.number().positive().max(400).optional(),
  color: hexColorSchema.optional(),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
});
export type TextSpan = z.infer<typeof textSpanSchema>;

// Decoration drawn around the text content (auto-fits to text bbox, not the
// layer rect). "side-rules" = two horizontal lines flanking the text.
export const textDecorationSchema = z.object({
  kind: z.enum(["none", "box", "side-rules"]),
  thicknessMm: z.number().positive().max(20).default(0.5),
  color: hexColorSchema.default("#000000"),
  paddingMm: z.number().min(0).max(50).default(2),
  gapMm: z.number().min(0).max(50).optional(),
  /** side-rules: fixed length per rule in mm. When omitted, rules expand
   *  elastically to fill the layer width. */
  ruleLengthMm: z.number().positive().max(300).optional(),
  /** side-rules: where the rule starts. "text-edge" (default) → next to the
   *  text and extends outward; "layer-edge" → from the layer edge inward. */
  ruleAlign: z.enum(["text-edge", "layer-edge"]).optional(),
});
export type TextDecoration = z.infer<typeof textDecorationSchema>;

export const textDefaultsSchema = z.object({
  text: z.string(),
  font: z.string().min(1),
  // Legacy: font size as % of the layer's HEIGHT. Kept for backwards
  // compatibility with existing templates. New templates should use
  // `fontSizePt` (true typographic size against an A4 short-side reference)
  // so "12 pt" looks like 12 pt in MS Word on A4 regardless of canvas.
  fontSizePct: z.number().positive().max(100).optional(),
  fontSizePt: z.number().positive().max(400).optional(),
  // Multiplier of the resolved font size, Word-style (default 1.15).
  lineHeight: z.number().min(0.5).max(3).optional(),
  // Letter spacing in em units (default 0).
  letterSpacingEm: z.number().min(-0.2).max(1).optional(),
  align: textAlignSchema,
  color: hexColorSchema,
  // Optional background colour for the entire text-layer rect. When omitted
  // or empty, the background is transparent (default for all legacy layers).
  backgroundColor: z.string().optional(),
  // Rich-text style overrides (per character range).
  spans: z.array(textSpanSchema).optional(),
  // Decoration around the text content.
  decoration: textDecorationSchema.optional(),
  // Mjuk skugga runt text som ligger på en bild med både ljusa och mörka ytor.
  // Sätts av editorn (readable-ink.ts), inte av mallen.
  halo: z.enum(["dark", "light"]).optional(),
  // Blend mode against underlying layers. "multiply" låter underliggande
  // tyg/skuggor lysa igenom texten — tryckt-i-tyget-känsla för t.ex.
  // tröjnummer. Default normal.
  blendMode: z.enum(["normal", "multiply"]).optional(),
  // Spegellager: renderar ett ANNAT textlagers effektiva text (t.ex. litet
  // bröstnummer som följer kundens stora nummertext). Spegeln ska vara
  // content-låst — den läser källan vid render och har inget eget värde.
  mirrorTextLayerId: z.string().optional(),
  // Fält utan egen ritning: kunden skriver här, men texten visas bara genom
  // ett annat lager (t.ex. grundämnesrutorna). Ritas aldrig i tryck eller vy.
  inputOnly: z.boolean().optional(),
  // When set, this text auto-updates to match the selected place of the
  // referenced map layer (city/country/coords). Customer manual edits override
  // the auto-text until the field is cleared.
  linkedMapLayerId: z.string().nullable().optional(),
  // New token-based linking. The order of tokens is the visible order. Use
  // placeholders `[[city]]`, `[[country]]`, `[[coords]]` in `text` to control
  // exact position + line-grouping; tokens not present in `text` are appended
  // on their own lines in order.
  linkedTokens: z.array(linkedTextTokenSchema).optional(),
  // Lopptavla: texten styrs av loppets data (titel, ort · år, löparens namn,
  // datum, egen rad) via loppanelen i stället för att kunden skriver i lagret.
  // Tomt värde ⇒ mallens placeholder-text visas.
  raceField: z.enum(["title", "subtitle", "runnerName", "date", "customLine", "finishTime"]).optional(),
  /** Skriv loppvärdet med versaler (t.ex. "STOCKHOLM MARATHON"). */
  raceFieldUppercase: z.boolean().optional(),
  /** Låttavla: lagret fylls i med vald låts titel/artist/längd. Kunden
   *  ändrar formuleringen i låtpanelen (lagret visas inte i textpanelen). */
  songField: z.enum(["title", "artist", "duration"]).optional(),
  /** Födelsetavla: lagret fylls från barnpanelen — barnens namn, uppgifts-
   *  raderna (datum, klockslag, vikt, längd, ort), kundens egen rad (dold när
   *  den är tom) eller raden "Ritad i skala 1:1" (mallens text; kunden slår på
   *  den i panelen). Visas inte i textpanelen. */
  birthField: z.enum(["names", "details", "custom", "scale"]).optional(),
  /** Barntavlor: textfärgen följer kundens färgval på barnlagret (bläck,
   *  dämpat bläck eller accent). Utan val behåller texten mallens färg. */
  kidsInk: z.enum(["ink", "soft", "accent"]).optional(),
  /** Molekyltavla: texten är ett mönster som fylls från molekylvalet —
   *  [[name]], [[secondname]], [[formula]], [[secondformula]], [[mw]],
   *  [[element]], [[symbol]], [[z]] och [[weight]]. Lagret ska vara
   *  innehållslåst (kunden ändrar valet i molekylpanelen, inte texten). */
  moleculeText: z.boolean().optional(),
  /** Faktaplansch: texten är ett mönster som fylls från artvalet — [[name]],
   *  [[latin]], [[family]], [[group]], [[fun]], [[funlabel]], [[months]],
   *  [[when]] och [[size]]. Lagret ska vara innehållslåst (kunden väljer art
   *  i artpanelen, inte texten). */
  speciesText: z.boolean().optional(),
  /** Faktaplansch: egen rad vars exempeltext bara passar stilens förvalda art
   *  (t.ex. "Stugans igelkott"). Har kunden valt en annan art visas den här
   *  artneutrala texten i stället, tills kunden skriver en egen rad. */
  speciesAltText: z.string().optional(),
  /** Födelseblommor: texten är ett mönster som fylls från kundens lista —
   *  [[names]] (Anna · Erik), [[namesand]] (Anna, Erik och Elsa), [[months]],
   *  [[name]], [[month]] och [[flower]] (första personen). Lagret ska vara
   *  innehållslåst (kunden skriver namnen i panelen "Blommor"). */
  flowersText: z.boolean().optional(),
  /** Fångsttavla: texten är ett mönster som fylls från kundens fångst —
   *  [[title]] (Eriks gädda), [[fish]], [[latin]], [[name]], [[weight]],
   *  [[length]], [[date]], [[daymonth]], [[year]] och [[place]]. Lagret ska
   *  vara innehållslåst (kunden fyller i fångsten i panelen "Fångst"). */
  catchText: z.boolean().optional(),
  /** Fågelplansch: texten är ett mönster som fylls från kundens fåglar —
   *  [[figs]] (figurernas nummer, "1–4") och [[birds]] ("talgoxe, blåmes och
   *  domherre"). Lagret ska vara innehållslåst om det bara består av mönstret. */
  birdsText: z.boolean().optional(),
  /** Anatomi: texten är ett mönster som fylls från anatomilagret — [[latin]]
   *  (Cor, Cerebrum …), [[latinview]], [[motif]] och [[view]] på kundens språk
   *  och [[bpm]] (pulsen). Lagret ska vara innehållslåst. */
  anatomyText: z.boolean().optional(),
  /** Platser: texten är ett mönster som fylls från platslagret — [[name]]
   *  (Svampen, Örebro slott …), [[type]], [[city]], [[coords]] och [[years]].
   *  Lagret ska vara innehållslåst. */
  placeText: z.boolean().optional(),
  /** Personligt exempel ("Familjen Lindgren"): får aldrig tryckas orört. Kunden
   *  skriver egen text eller döljer raden innan beställning (places/examples.ts). */
  exampleText: z.boolean().optional(),
  /** Raden hör ihop med ett val i produktpanelen och följer det ("Med hjärtat på
   *  rätt ställe" under ett hjärta). Sätts bara i kundeditorn (choice-texts.ts). */
  choiceText: z.string().max(40).optional(),
  /** Lodrät placering i lagret. Utelämnad ⇒ mitten (tidigare beteende).
   *  "top" behövs för rubriker vars radantal varierar (ett eller två rader). */
  valign: z.enum(["top", "middle", "bottom"]).optional(),
  /** Visa texten med versaler (kunden skriver som vanligt, t.ex. "Anna
   *  Lindqvist" → ANNA LINDQVIST). Ändrar bara visningen, inte värdet. */
  uppercase: z.boolean().optional(),
  /** Krymp texten så att längsta raden får plats i lagrets bredd i stället
   *  för att radbrytas (långa namn och tider). Krymper till som minst 40 %. */
  fitWidth: z.boolean().optional(),
  /** Kundpanelens formulär: fält med samma grupp visas tillsammans under
   *  gruppnamnet som kompakta enradsfält (lagrets namn = fältets etikett).
   *  Utelämnad ⇒ vanlig textruta per lager. */
  formGroup: z.string().optional(),
  /** Formulärfältet tar halva bredden (två fält per rad). */
  formHalf: z.boolean().optional(),
  /** Summafält: texten räknas ut som summan av tiderna (h:mm:ss eller m:ss)
   *  i de angivna textlagren tills kunden skriver en egen text i fältet. */
  sumTimesOf: z.array(z.string()).optional(),
  // DEPRECATED — kept for back-compat. Migrated to `linkedTokens`.
  linkedMapFields: z
    .object({
      city: z.boolean().default(true),
      country: z.boolean().default(true),
      coordinates: z.boolean().default(true),
    })
    .optional(),
});
export type TextDefaults = z.infer<typeof textDefaultsSchema>;

export const lineDefaultsSchema = z.object({
  orientation: lineOrientationSchema,
  thicknessMm: z.number().positive().max(50),
  color: hexColorSchema,
});
export type LineDefaults = z.infer<typeof lineDefaultsSchema>;

export const marginDefaultsSchema = z.object({
  /** Margin thickness as % of the canvas SHORT side. Symmetric on all sides. */
  thicknessPct: z.number().min(0).max(40),
  color: hexColorSchema,
});
export type MarginDefaults = z.infer<typeof marginDefaultsSchema>;

// ---------- shape layer ----------
// Generic admin-only decoration: lines (h/v) and frames (rect, oval, double,
// rounded, decorative-corners). Strokes are in mm just like the legacy line
// layer so print + editor + 3D match exactly.
export const shapeKindSchema = z.enum([
  "line-horizontal",
  "line-vertical",
  "frame-rect",
  "frame-oval",
  "frame-double",
  "frame-rounded",
  "frame-corners",
]);
export type ShapeKind = z.infer<typeof shapeKindSchema>;

export const shapeDefaultsSchema = z.object({
  kind: shapeKindSchema,
  /** Stroke thickness in mm — true print measurement, identical formula
   *  to legacy line.thicknessMm so the editor visualises 1:1 with print. */
  strokeMm: z.number().positive().max(50),
  color: hexColorSchema,
  /** frame-rounded: corner radius as % of the shape's short side. */
  cornerRadiusPct: z.number().min(0).max(50).optional(),
  /** frame-double: gap (mm) between inner and outer stroke. */
  gapMm: z.number().min(0).max(50).optional(),
  /** frame-corners: which corner motif to draw. */
  cornerStyle: z.enum(["bracket", "art-deco", "floral"]).optional(),
});
export type ShapeDefaults = z.infer<typeof shapeDefaultsSchema>;

// ---------- starmap layer ----------
// Stjärnhimmel beräknad ur datum/klockslag/plats (lokal siderisk tid +
// ekvatoriella→horisontella koordinater), ritad deterministiskt på canvas av
// src/lib/starmap-render.ts — identisk i editor och tryck-snapshot.
export const starmapDefaultsSchema = z.object({
  /** Lokalt datum "YYYY-MM-DD" (t.ex. födelsedag/bröllopsdag). */
  dateISO: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** Lokal tid "HH:MM". Utelämnad ⇒ 22:00. */
  timeHHMM: z.string().regex(/^\d{1,2}:\d{2}$/).optional(),
  /** [lng, lat] — samma konvention som map-lagret/editorStore. */
  center: z
    .tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)])
    // zod 4 löser ut tuple med checks som [number?, number?, ...unknown[]];
    // transform låser output till [number, number] så render-vägar kan använda den.
    .transform(([lng, lat]) => [lng, lat] as [number, number]),
  /** Visningsnamn för platsen — källa för [[city]]-token i länkad text. */
  placeName: z.string().optional(),
  bgColor: hexColorSchema,
  starColor: hexColorSchema,
  lineColor: hexColorSchema,
  gridColor: hexColorSchema.optional(),
  showConstellations: z.boolean().default(true),
  showGrid: z.boolean().default(false),
  /** Magnitudgräns 2–6.5 (default 5.8 = allt blotta ögat ser). */
  magLimit: z.number().min(2).max(6.5).optional(),
  /** "circle" (default) = inskriven cirkel med horisontring.
   *  "rect" = heltäckande himmel kant till kant utan ring. */
  shape: z.enum(["circle", "rect"]).optional(),
});
export type StarmapDefaults = z.infer<typeof starmapDefaultsSchema>;

// ---------- lopptavla: höjdprofil + statistikrad ----------
// Ritas av delade canvas-funktioner (src/lib/race/render-*.ts) — identiska i
// editor och tryckfil, samma princip som stjärnkartan.
export const elevationDefaultsSchema = z.object({
  /** "area" = fylld kurva, "line" = bara linje, "bars" = staplar. */
  style: z.enum(["area", "line", "bars"]).default("area"),
  /** Linjefärg. Utelämnad ⇒ ruttens färg (följer kundens val). */
  color: hexColorSchema.optional(),
  /** Ytans färg under kurvan. Utelämnad ⇒ samma som linjen. */
  fillColor: hexColorSchema.optional(),
  fillOpacity: z.number().min(0).max(1).default(0.18),
  /** A4-relativa mm. */
  thicknessMm: z.number().positive().max(10).default(0.6),
});
export type ElevationDefaults = z.infer<typeof elevationDefaultsSchema>;

export const raceStatKeySchema = z.enum(["distance", "time", "pace", "bib", "placement"]);
export type RaceStatKey = z.infer<typeof raceStatKeySchema>;

export const raceStatsDefaultsSchema = z.object({
  /** Ordning på värdena. Kunden slår av/på enskilda via loppanelen. */
  items: z.array(raceStatKeySchema).min(1).default(["distance", "time", "pace", "bib", "placement"]),
  valueFont: z.string().min(1),
  labelFont: z.string().min(1),
  valueSizePt: z.number().positive().max(200),
  labelSizePt: z.number().positive().max(100),
  color: hexColorSchema,
  labelColor: hexColorSchema.optional(),
  letterSpacingEm: z.number().min(-0.2).max(1).default(0.08),
  /** Tunna avdelare mellan värdena. */
  dividers: z.boolean().default(true),
  dividerColor: hexColorSchema.optional(),
  /** "row" = sida vid sida, "column" = lista uppifrån, "auto" = rad om
   *  lagret är bredare än det är högt. */
  arrange: z.enum(["row", "column", "auto"]).default("auto"),
  /** Rad: "spread" = jämnt fördelat över bredden, "start"/"end" = tätt
   *  packat mot vänster/höger kant (diskret statistik under en rubrik). */
  align: z.enum(["spread", "start", "end"]).default("spread"),
});
export type RaceStatsDefaults = z.infer<typeof raceStatsDefaultsSchema>;

// Kilometertider: liggande staplar uppifrån och ned, km för km (bara när
// kundens GPX har tidsstämplar). Stapelns längd = fart (längre = snabbare).
export const splitsDefaultsSchema = z.object({
  /** Stapelfärg. Utelämnad ⇒ ruttens färg. */
  color: hexColorSchema.optional(),
  labelColor: hexColorSchema,
  font: z.string().min(1),
  labelSizePt: z.number().positive().max(40),
  /** Stapelns tjocklek som andel av radens höjd. */
  barFill: z.number().min(0.15).max(0.95).default(0.55),
  /** Visa tempot vid varje stapel. */
  showPace: z.boolean().default(true),
  /** Streckad linje vid snittempot. */
  showAverage: z.boolean().default(true),
  /** Per km, per 5 km, eller automatiskt (per 5 km över 25 rader). */
  group: z.enum(["auto", "1", "5"]).default("auto"),
});
export type SplitsDefaults = z.infer<typeof splitsDefaultsSchema>;

// ---------- låttavlor: ljudvåg + låttext ----------
// Ritas av src/lib/song/render-*.ts — identiska i editor och tryckfil.
// Vågen är stiliserad (räknas fram ur titel, artist och längd), se
// src/lib/song/waveform.ts.
export const waveformStyleSchema = z.enum(["bars", "mirror", "line", "dots", "circle", "heart", "player"]);
export type WaveformStyle = z.infer<typeof waveformStyleSchema>;

export const waveformDefaultsSchema = z.object({
  style: waveformStyleSchema.default("mirror"),
  color: hexColorSchema,
  /** Spelarstilen: färgen på den ospelade delen. Utelämnad ⇒ `color` med 30 % opacitet. */
  trackColor: hexColorSchema.optional(),
  /** Antal staplar/linjer. */
  bars: z.number().int().min(12).max(400).default(96),
  /** Mellanrum som andel av varje stapels fack (0 = inga mellanrum). */
  gapRatio: z.number().min(0).max(0.9).default(0.45),
  /** Lägsta stapelhöjd som andel av höjden, så tysta partier syns. */
  minHeightPct: z.number().min(0).max(0.5).default(0.06),
  roundCaps: z.boolean().default(true),
  /** Cirkel: mittcirkelns radie som andel av ytterradien. */
  innerRadiusPct: z.number().min(0.1).max(0.9).default(0.42),
  /** Spelare: var uppspelningen står (0–1). */
  progress: z.number().min(0).max(1).default(0.38),
  /** Spelare: visa tider och knappar. */
  showControls: z.boolean().default(true),
  font: z.string().min(1).optional(),
  labelSizePt: z.number().positive().max(60).optional(),
});
export type WaveformDefaults = z.infer<typeof waveformDefaultsSchema>;

export const lyricsDefaultsSchema = z.object({
  style: z.enum(["spiral", "heart", "block"]).default("spiral"),
  font: z.string().min(1),
  color: hexColorSchema,
  /** Största tillåtna teckenstorlek i pt (A4-relativ). Texten krymper för att få plats. */
  maxSizePt: z.number().positive().max(120).default(14),
  /** Minsta teckenstorlek i pt — under den kapas texten hellre än blir oläslig. */
  minSizePt: z.number().positive().max(40).default(3.2),
  lineHeight: z.number().min(0.8).max(3).default(1.25),
  letterSpacingEm: z.number().min(-0.1).max(0.5).default(0),
  uppercase: z.boolean().default(false),
  /** Spiral: mittcirkelns radie som andel av ytterradien. */
  innerRadiusPct: z.number().min(0.1).max(0.8).default(0.32),
  /** Spiral: mittcirkelns färg (som etiketten på en skiva). Utelämnad ⇒ ingen cirkel. */
  discColor: hexColorSchema.optional(),
  /** Spiral: hålet i mitten. Utelämnad ⇒ inget hål. */
  holeColor: hexColorSchema.optional(),
  /** Platshållartext när kunden inte valt låt eller skrivit egen text. */
  placeholder: z.string().optional(),
});
export type LyricsDefaults = z.infer<typeof lyricsDefaultsSchema>;

/** Födelsetavla: barnen i skala 1:1. Rutan är ytan barnen får ta: hälarna
 *  står på underkanten, barnen centreras i bredden och hjässan får inte gå
 *  över överkanten. Figurens höjd = barnets längd i cm på riktiga tavlan. */
export const babyDefaultsSchema = z.object({
  /** Ritstil. Barnet på sidan i linje: penna, skiss (blyerts), enlinje (en
   *  obruten linje), akvarell (tusch med lavyr), flack (linje på en
   *  akvarellfläck), form (siluett med ljusa linjer). Tecknat barn uppifrån: mjuk (tonade konturer), linje
   *  (bläckkontur), tecknad, siluett. */
  style: z.enum(["mjuk", "linje", "tecknad", "siluett", "penna", "skiss", "enlinje", "akvarell", "flack", "form"]).default("mjuk"),
  /** Siluett och form: figurens färg. De andra linjestilarna: linjens färg. */
  solidColor: hexColorSchema.optional(),
  /** Akvarell och fläck: färgen tills kunden väljer en egen. */
  wash: z.enum(["salvia", "dimbla", "rosa", "senap", "lera", "marin", "gra", "s1", "s2", "s3", "s4", "s5", "s6"]).optional(),
  /** Luft under hälarna inne i rutan (% av framsidans höjd), så att texten
   *  under barnen inte ligger an mot fötterna när rutan växer i ett flöde. */
  footGapPct: z.number().min(0).max(20).optional(),
  /** Liggande: ett eller två barn ritas liggande med huvudet åt vänster
   *  (längden centreras i rutans bredd). Tre eller fyra barn står bredvid
   *  varandra. Används i födelsetavlans liggande format. */
  lying: z.boolean().optional(),
  /** Natthimmel: dekorativa stjärnor och en måne i den här färgen bakom
   *  barnen (inte himlen en viss natt). */
  stars: z.object({ color: hexColorSchema }).optional(),
});
export type BabyDefaults = z.infer<typeof babyDefaultsSchema>;

/** Periodiska systemet: grundämnesrutor. Texten hämtas från ett textlager
 *  (kundens namn), så kunden skriver i ett vanligt textfält. Lägen:
 *  - table: hela systemet, namnets grundämnen markerade
 *  - spell: namnet stavat med grundämnen; bokstäver utan grundämne blir egna rutor
 *  - single: ett stort grundämne (atomnummer, namn eller t.ex. "Silverbröllop")
 *  - custom: varje rad blir ett eget grundämne ("Akram 1990-05-12"), familj och par
 *  - numbers: talen i texten som grundämnen (datum: 14.02.2027 ⇒ Si He Ca Co)
 *  - atoms: namnets grundämnen som atommodeller (Bohr) med elektronskal
 *  - molecule: en person per rad som atomer i en molekyl; två personer binds
 *    ihop med överlappande banor och ett hjärta
 *  - caption: en textrad härledd ur namnet (grundämnenas namn, symboler,
 *    reaktionsformel eller protonsumma) */
export const elementsDefaultsSchema = z.object({
  mode: z.enum(["table", "spell", "single", "custom", "numbers", "atoms", "molecule", "caption"]).default("table"),
  /** Textlager vars text stavas eller markeras. Utelämnat ⇒ placeholder. */
  sourceTextLayerId: z.string().optional(),
  /** Text när källan saknas eller är tom (även i mallbyggaren). */
  placeholder: z.string().optional(),
  /** Grundämnesnamnens språk. "auto" ⇒ butikens språk. */
  nameLang: z.enum(["auto", "sv", "en", "da", "fi", "de", "fr"]).default("auto"),
  /** classic: färg per kategori · tone: en ton · outline: bara kontur. */
  theme: z.enum(["classic", "vintage", "tone", "outline"]).default("classic"),
  font: z.string().min(1),
  /** Text och konturer. */
  inkColor: hexColorSchema,
  /** Markerade rutor (namnets grundämnen, ensamt grundämne). */
  accentColor: hexColorSchema,
  /** Text på markerade rutor. */
  accentInkColor: hexColorSchema,
  /** Omarkerade rutor i temat tone. */
  mutedColor: hexColorSchema.optional(),
  /** Bokstäver som inte är grundämnen. Utelämnad ⇒ accentfärgen (behövs när
   *  accentfärgen är samma som papperet, t.ex. konturrutor). */
  letterColor: hexColorSchema.optional(),
  /** Visa namn och atomvikt när rutan är minst så här stor på tavlan (mm). */
  detailMinMm: z.number().min(4).max(80).default(14),
  /** Mellanrum mellan rutor, andel av rutans sida. */
  gapPct: z.number().min(0).max(40).default(8),
  /** Hörnradie, andel av rutans sida. */
  radiusPct: z.number().min(0).max(50).default(10),
  /** spell: bokstäver utan grundämne ritas som ruta, som bokstav eller inte alls. */
  unmatched: z.enum(["tile", "letter", "skip"]).default("tile"),
  /** spell: högst så många rader. */
  maxRows: z.number().int().min(1).max(4).default(3),
  /** spell: vilken av uppdelningarna med lika många träffar (0 = bästa). */
  choice: z.number().int().min(0).max(999).default(0),
  /** table: platshållarrutor 57–71 och 89–103 i grupp 3. */
  showPlaceholders: z.boolean().default(true),
  /** custom: talet i rutan — ålder, födelsedag, födelseår eller ordning. */
  customNumber: z.enum(["age", "day", "year", "order"]).default("age"),
  /** custom: tecken mellan rutorna (par). */
  separator: z.enum(["none", "plus", "heart"]).default("none"),
  /** Rutornas utförande: platt färg, boktryck (dubbla linjer) eller folie (metallglans). */
  tileStyle: z.enum(["flat", "letterpress", "foil"]).default("flat"),
  /** Folie: metallens färg. */
  foil: z.enum(["gold", "silver", "copper", "rose"]).default("gold"),
  /** Elektronskalen (2 · 8 · 18 …) längs rutans högerkant, som i riktiga tabeller. */
  showShells: z.boolean().default(false),
  /** Typsnitt för nummer, namn och små texter. Utelämnat ⇒ samma som font. */
  labelFont: z.string().optional(),
  /** Symbolens vikt (300 tunn … 700 fet). */
  symbolWeight: z.number().int().min(100).max(900).default(700),
  /** atoms/molecule: linjefärg för banor och bindningar. Utelämnad ⇒ inkColor. */
  lineColor: hexColorSchema.optional(),
  /** caption: raden under motivet — namnen, symbolerna, en "reaktionsformel"
   *  (Kr + I + S → Kristina) eller summan av protonerna. */
  captionStyle: z.enum(["names", "symbols", "equation", "protons"]).default("names"),
  /** caption: bokstavsavstånd (em). */
  letterSpacingEm: z.number().min(0).max(1).default(0.08),
});
export type ElementsDefaults = z.infer<typeof elementsDefaultsSchema>;

/** Bakgrundsdekor ritad i kod (inga bildfiler): papper med struktur och
 *  vinjett, rutpapper, ram med hörnornament eller atombanor. Skarp i alla
 *  storlekar, lika i förhandsvisning och tryck. */
export const backdropDefaultsSchema = z.object({
  kind: z.enum(["paper", "grid", "frame", "orbits"]),
  color: hexColorSchema,
  opacity: z.number().min(0).max(1).default(0.5),
  /** grid: rutstorlek på tavlan i mm (var femte linje kraftigare). */
  spacingMm: z.number().min(1).max(50).optional(),
  /** frame: avstånd från kanten, andel av kortsidan. */
  insetPct: z.number().min(0).max(0.3).optional(),
});
export type BackdropDefaults = z.infer<typeof backdropDefaultsSchema>;

/** Barntavlor (bokstavslagret): ett av tio barnmotiv med designade
 *  bokstäver, djur och detaljer, ritat i kod. Bokstäverna hämtas från ett
 *  textlager (namnet); ett andra textlager ger syskonrader, egna egenskaper
 *  eller hälsningen. Kunden väljer djur, mönster och färg i kundpanelen. */
export const kidsDefaultsSchema = z.object({
  design: z.enum(KIDS_DESIGN_IDS).default("meadow"),
  /** Textlager med namnet (bokstäverna). */
  sourceTextLayerId: z.string().optional(),
  /** Textlager med syskonrader, egna egenskaper eller hälsningen. */
  listTextLayerId: z.string().optional(),
  /** Namn när källan saknas eller är tom. */
  placeholder: z.string().optional(),
  palette: z.enum(KIDS_PALETTE_IDS).default("salvia"),
  pattern: z.enum(KIDS_PATTERN_IDS).default("flowers"),
  /** Motiv med flera bokstäver: alla bokstäver får mönstret (kundens val).
   *  Utelämnat ⇒ mönstren växlar mellan bokstäverna, med pattern först. */
  onePattern: z.boolean().optional(),
  /** Syskonmotivet: alla barns bokstäver får palettens färger (kundens val).
   *  Utelämnat ⇒ varje barn har sin egen färg. */
  onePalette: z.boolean().optional(),
  animal: z.enum(KIDS_ANIMAL_IDS).default("nalle"),
  /** Alfabetet (ABC-motiven). "auto" ⇒ butikens språk. */
  alphabetLang: z.enum(["auto", "sv", "da", "fi", "en", "de", "fr"]).default("auto"),
  /** Kunden får välja djur, mönster och färg. */
  customerChoices: z.boolean().default(true),
});
export type KidsDefaults = z.infer<typeof kidsDefaultsSchema>;

/** Molekyltavla: en eller två molekyler (strukturformel eller kulor och
 *  pinnar) eller en atom (skalmodell), ritade i kod. Kunden väljer molekyl
 *  eller grundämne i kundpanelen; textlager med moleculeText fylls från valet. */
export const moleculeDefaultsSchema = z.object({
  layout: z.enum(["single", "pair", "atom"]).default("single"),
  /** Molekylens id (src/lib/molecules/data.ts). */
  molecule: z.string().min(1).default("koffein"),
  /** Andra molekylen (layout "pair"). */
  molecule2: z.string().min(1).default("serotonin"),
  /** Grundämnets atomnummer (layout "atom"). */
  element: z.number().int().min(1).max(118).default(8),
  mode: z.enum(["skeletal", "ballstick"]).default("skeletal"),
  line: hexColorSchema.default("#2B2A28"),
  label: hexColorSchema.default("#2B2A28"),
  labelFont: z.string().min(1).default("Montserrat"),
  labelWeight: z.number().int().min(100).max(900).default(500),
  /** Etikettfärger för syre, kväve och svavel (utelämnad ⇒ label). */
  oxygen: hexColorSchema.optional(),
  nitrogen: hexColorSchema.optional(),
  sulfur: hexColorSchema.optional(),
  /** Linjebredd som andel av bindningslängden. */
  lineW: z.number().min(0.01).max(0.2).optional(),
  /** Största bindningslängd som andel av lagrets kortsida. */
  maxBondPct: z.number().min(0.02).max(0.5).optional(),
  /** Vrid molekylerna (grader). */
  rotate: z.number().min(-180).max(180).default(0),
  /** Kulor och pinnar: bokstäver i kulorna och kulornas kant. */
  ballText: hexColorSchema.optional(),
  ballStroke: hexColorSchema.optional(),
  /** Akvarellfläckar bakom molekylen. */
  wash: z.array(hexColorSchema).max(6).optional(),
  /** Hjärta mellan molekylerna (layout "pair"). */
  heart: hexColorSchema.optional(),
  /** Atomen: banor, elektroner, kärna och symbol. */
  orbit: hexColorSchema.default("#22303C"),
  electron: hexColorSchema.default("#B4532A"),
  nucleus: hexColorSchema.default("#22303C"),
  symbolColor: hexColorSchema.default("#F3EEE6"),
  /** Kunden får välja molekyl eller grundämne. */
  customerChoices: z.boolean().default(true),
});
export type MoleculeDefaults = z.infer<typeof moleculeDefaultsSchema>;

/** Faktaplansch med valfri art: arten ritad i kod och dess fakta. Kunden
 *  väljer art i panelen "Art"; alla artlager i stilen visar samma art och
 *  textlager med speciesText fylls från valet. */
export const speciesGroupSchema = z.enum(["flower", "bird", "fish", "mammal", "insect"]);
export const speciesDefaultsSchema = z.object({
  /** figure: bilden. facts: faktarutor. months: månadsrad. card: etikettkort
   *  (fyllning och kant). icons: tre rundlar med ikon och fakta (barnrum).
   *  arch: valv med himmel eller vatten och bilden (barnrum). */
  layout: z.enum(["figure", "facts", "months", "card", "icons", "arch"]).default("figure"),
  /** Artens id (src/lib/nature/species.ts). */
  species: z.string().min(1).default("igelkott"),
  /** Grupper kunden får välja bland i stilen (utelämnat ⇒ alla). */
  groups: z.array(speciesGroupSchema).min(1).optional(),
  mode: z.enum(["color", "line", "vintage", "pressed"]).default("color"),
  /** alt: skolplanschens andra figur (fjärilens undersida, blomman i närbild,
   *  annars djuret som linjeteckning). */
  variant: z.enum(["main", "alt"]).default("main"),
  /** true: verklig storlek (1:1, annars 1:2, 1:5 …). */
  scaleMode: z.enum(["fit", "true"]).default("fit"),
  /** Linjal med skala under bilden. */
  ruler: z.boolean().default(false),
  /** Måttstreck bredvid bilden (höjd för växter, annars längd) med måttet i text. */
  sizeBar: z.boolean().default(false),
  valign: z.enum(["top", "middle", "bottom"]).default("middle"),
  /** Papperets färg (akvarellen täcker det som ligger bakom). */
  paper: hexColorSchema.default("#F5F1E8"),
  /** Tusch, text och linjal. */
  ink: hexColorSchema.default("#33302C"),
  /** Etiketter, linjer och tomma månader. */
  soft: hexColorSchema.default("#7A716A"),
  /** Månadsradens markerade månader. */
  accent: hexColorSchema.default("#D9B23A"),
  /** grid: rutnät. list: etikett över värdet, under varandra. inline: etikett
   *  och värde på samma rad. */
  factsStyle: z.enum(["grid", "list", "inline"]).default("grid"),
  /** Fakta som inte visas i rutorna (de syns på annat ställe i stilen). */
  skip: z.array(z.enum(["height", "shoulder", "length", "wingspan", "weight", "months", "life", "habitat", "food", "winter", "color", "described", "family"])).optional(),
  cols: z.number().int().min(1).max(4).default(3),
  maxFacts: z.number().int().min(1).max(6).default(6),
  labelFont: z.string().min(1).default("Montserrat"),
  labelWeight: z.number().int().min(100).max(900).default(500),
  valueFont: z.string().min(1).default("Cormorant Garamond"),
  valueWeight: z.number().int().min(100).max(900).default(500),
  valueItalic: z.boolean().default(false),
  /** Storlekar i pt på en A4-stor tavla (som textlagren). */
  labelPt: z.number().positive().max(60).default(7),
  valuePt: z.number().positive().max(120).default(17),
  /** Lodräta linjer mellan faktarutorna. */
  rules: z.boolean().default(true),
  /** Kort och valv: fyllning och kant. */
  fill: hexColorSchema.default("#FBF8F0"),
  border: hexColorSchema.default("#463A2C"),
  /** Ikonrundlarnas färger (barnrum). */
  circles: z.array(hexColorSchema).max(3).optional(),
  customerChoices: z.boolean().default(true),
});
export type SpeciesDefaults = z.infer<typeof speciesDefaultsSchema>;

/** Födelseblommor: en person och hennes födelsemånad (månadens blomma). */
export const flowerPersonSchema = z.object({
  name: z.string().max(40).default(""),
  month: z.number().int().min(1).max(12),
  /** Landskapets id (src/lib/nature/landskap.ts) när lagret visar landskapsblommor. */
  region: z.string().max(40).optional(),
});
export type FlowerPerson = z.infer<typeof flowerPersonSchema>;

/** Födelseblommor: blommorna för kundens personer, ritade i kod (akvarell och
 *  tusch). Kunden skriver namn och väljer månad i panelen "Blommor"; alla
 *  blomlager i stilen visar samma lista och textlager med flowersText fylls
 *  från den. */
export const flowersDefaultsSchema = z.object({
  /** bouquet: bukett med rosett. vase: buketten i en vas. row: blommor på rad
   *  med namn och månad. wreath: krans. single: en blomma. herbarium:
   *  numrerade rutor med namn, latin och person. pressed: pressade blommor med
   *  tejp och etiketter. pair: två blommor som korsar varandra (två landskap). */
  layout: z.enum(["bouquet", "vase", "row", "wreath", "single", "herbarium", "pressed", "pair"]).default("bouquet"),
  mode: z.enum(["color", "line", "vintage"]).default("color"),
  /** month: födelseblomman för personens månad. region: landskapsblomman för
   *  personens landskap (Tavla med landskapsblomma). */
  source: z.enum(["month", "region"]).default("month"),
  /** Mallens exempel (kunden ändrar i panelen). */
  people: z.array(flowerPersonSchema).min(1).max(12).default([
    { name: "Anna", month: 6 },
    { name: "Erik", month: 8 },
    { name: "Elsa", month: 5 },
  ]),
  /** Högst så många personer (blommor) i stilen. */
  maxPeople: z.number().int().min(1).max(12).default(8),
  /** Papperets färg (akvarellen täcker det som ligger bakom). */
  paper: hexColorSchema.default("#FBF8F2"),
  /** Tusch och namn. */
  ink: hexColorSchema.default("#3B3430"),
  /** Månader, latinska namn och linjer. */
  soft: hexColorSchema.default("#7A6F66"),
  /** Linjeteckningens tusch (bara mode line). */
  lineColor: hexColorSchema.optional(),
  /** Buketten: rosettens färg; utelämnad ⇒ ingen rosett. */
  ribbon: hexColorSchema.optional(),
  /** Vasens ränder. */
  vase: hexColorSchema.default("#5E7FB8"),
  /** Namn och månad under blommorna (rad, herbarium och pressade blommor). */
  labels: z.boolean().default(true),
  nameFont: z.string().min(1).default("Cormorant Garamond"),
  nameWeight: z.number().int().min(100).max(900).default(500),
  nameItalic: z.boolean().default(true),
  labelFont: z.string().min(1).default("Montserrat"),
  labelWeight: z.number().int().min(100).max(900).default(500),
  /** Storlekar i pt på en A4-stor tavla (som textlagren). */
  namePt: z.number().positive().max(120).default(24),
  labelPt: z.number().positive().max(60).default(8.6),
  customerChoices: z.boolean().default(true),
});
export type FlowersDefaults = z.infer<typeof flowersDefaultsSchema>;

/** Fångsttavla: en fångst (art, vikt, längd, datum och plats). */
export const catchEntrySchema = z.object({
  /** Fiskens id i src/lib/nature/catch.ts (gadda, abborre …). */
  species: z.string().min(1).max(40).default("gadda"),
  /** Vikt i kg. */
  weight: z.number().min(0).max(500).optional(),
  /** Längd i cm. */
  length: z.number().min(0).max(500).optional(),
  /** Datum ÅÅÅÅ-MM-DD. */
  date: z.string().max(10).optional(),
  place: z.string().max(60).optional(),
});
export type CatchEntry = z.infer<typeof catchEntrySchema>;

/** Fångsttavla: kundens fångst ritad i kod (akvarell och tusch). Kunden fyller
 *  i fångsten i panelen "Fångst"; alla fångstlager i stilen visar samma
 *  fångst och textlager med catchText fylls från den. */
export const catchDefaultsSchema = z.object({
  /** single: fisken stort. ruler: fisken på en linjal i rätt skala. list:
   *  flera fångster under varandra med en rad under varje. stats: vikt, längd
   *  och dag i kolumner. table: fångstbevis med etiketter och värden. */
  layout: z.enum(["single", "ruler", "list", "stats", "table"]).default("single"),
  mode: z.enum(["color", "line", "vintage"]).default("color"),
  /** Mallens exempel (kunden ändrar i panelen). */
  catches: z.array(catchEntrySchema).min(1).max(6).default([{ species: "gadda", weight: 11.4, length: 108, date: "2027-05-14", place: "Vänern" }]),
  /** Fiskarens namn (rubriken och fångstbeviset). */
  angler: z.string().max(40).default("Erik"),
  /** Högst så många fångster i stilen. */
  maxCatches: z.number().int().min(1).max(6).default(1),
  paper: hexColorSchema.default("#F7F4EE"),
  /** Tusch, värden och siffror. */
  ink: hexColorSchema.default("#2E3236"),
  /** Etiketter och raderna under fiskarna. */
  soft: hexColorSchema.default("#6B7176"),
  /** Linjeteckningens tusch (bara mode line). */
  lineColor: hexColorSchema.optional(),
  /** Strecket vid stjärtspetsen (Måttbandet). */
  accent: hexColorSchema.default("#B4532A"),
  /** Linjalens färg (Måttbandet). */
  rule: hexColorSchema.default("#E6D9B8"),
  valueFont: z.string().min(1).default("Cormorant Garamond"),
  valueWeight: z.number().int().min(100).max(900).default(500),
  valueItalic: z.boolean().default(false),
  labelFont: z.string().min(1).default("Montserrat"),
  labelWeight: z.number().int().min(100).max(900).default(500),
  /** Storlekar i pt på en A4-stor tavla (som textlagren). */
  valuePt: z.number().positive().max(120).default(29),
  labelPt: z.number().positive().max(60).default(8.6),
  customerChoices: z.boolean().default(true),
});
export type CatchDefaults = z.infer<typeof catchDefaultsSchema>;

/** Fågelplansch: en fågel. Namn och storlek används på grenen (Familjen på grenen). */
export const birdEntrySchema = z.object({
  /** Fågelns id i src/lib/nature/garden-birds.ts (talgoxe, blames …). */
  species: z.string().min(1).max(40).default("talgoxe"),
  /** Personens namn under fågeln på grenen. */
  name: z.string().max(40).optional(),
  /** Mindre fågel (ett barn) på grenen. */
  small: z.boolean().optional(),
});
export type BirdEntry = z.infer<typeof birdEntrySchema>;

/** Fågelplansch: kundens fåglar ritade i kod (akvarell och tusch). Kunden
 *  väljer fåglarna i panelen "Fåglar"; alla fågellager i stilen visar samma
 *  fåglar och textlager med birdsText fylls från dem. */
export const birdsDefaultsSchema = z.object({
  /** house: fåglarna på var sin kvist med nummer och en förklaring under.
   *  branch: fåglarna på samma gren med namn under varje. plate: skolplansch
   *  med nummer, namn och latin under varje fågel. */
  layout: z.enum(["house", "branch", "plate"]).default("house"),
  mode: z.enum(["color", "line", "vintage"]).default("color"),
  /** Mallens exempel (kunden ändrar i panelen). */
  birds: z.array(birdEntrySchema).min(1).max(8).default([{ species: "talgoxe" }, { species: "blames" }, { species: "domherre" }, { species: "rodhake" }]),
  /** Högst så många fåglar i stilen. */
  maxBirds: z.number().int().min(1).max(8).default(6),
  paper: hexColorSchema.default("#FBF8F2"),
  /** Namnen och siffrorna. */
  ink: hexColorSchema.default("#33302C"),
  /** Latin, fågelns namn på grenen och linjen över förklaringen. */
  soft: hexColorSchema.default("#77706A"),
  /** Linjeteckningens tusch (bara mode line). */
  lineColor: hexColorSchema.optional(),
  /** Kvistarnas färg. */
  twig: hexColorSchema.default("#6B5A4C"),
  nameFont: z.string().min(1).default("Cormorant Garamond"),
  nameWeight: z.number().int().min(100).max(900).default(500),
  nameItalic: z.boolean().default(true),
  labelFont: z.string().min(1).default("Montserrat"),
  labelWeight: z.number().int().min(100).max(900).default(500),
  labelItalic: z.boolean().default(false),
  /** Storlekar i pt på en A4-stor tavla (som textlagren). */
  namePt: z.number().positive().max(120).default(19.8),
  labelPt: z.number().positive().max(60).default(7.3),
  /** Nummer vid fåglarna (förklaringen och skolplanschen). */
  numbers: z.boolean().default(true),
  customerChoices: z.boolean().default(true),
});
export type BirdsDefaults = z.infer<typeof birdsDefaultsSchema>;

/** Anatomi: en person på röntgen- och iristavlan. */
export const anatomyPersonSchema = z.object({
  name: z.string().max(40).optional(),
  /** Ålder i år (decimaler för bebisar). Röntgen ritar handen med rätt benålder. */
  age: z.number().min(0).max(110).optional(),
  /** Enheten som kunden skrev åldern i; skrivs så på tavlan (annars väljs den efter åldern). */
  ageUnit: z.enum(["years", "months", "weeks"]).optional(),
  /** Flickor mognar tidigare och vuxna kvinnor har en mindre hand. */
  female: z.boolean().optional(),
  /** Ögonfärg på iristavlan. */
  eye: z.enum(["blue", "green", "brown", "hazel", "gray"]).optional(),
  /** Kundens egen ögonfärg (palett eller pipett); går före eye. */
  eyeHex: hexColorSchema.optional(),
  /** Vad den egna färgen heter på tavlan (annars den närmaste färgens namn). */
  eyeName: z.string().max(24).optional(),
});
export type AnatomyPerson = z.infer<typeof anatomyPersonSchema>;

const anatomyMotifEnum = z.enum(["hand", "heart", "lungs", "brain", "teeth", "iris"]);

/** Anatomi: motiv ritade i kod (src/lib/anatomy). Samma lagertyp ritar alla
 *  sex produkterna; kind bestämmer vad lagret visar och vad kunden väljer i
 *  panelen "Anatomi". */
export const anatomyDefaultsSchema = z.object({
  /** plate: ett motiv med etiketter (Anatomisk plansch, Egna ord) eller i en
   *  medaljong. collection: sex motiv i rutnät. xray: röntgade händer. iris:
   *  ögon. ecg: hjärtslag. wreath: lagerkrans kring ett motiv (Examen). hat:
   *  doktorshatt med krans. thesis: spikbladet med spiken (texterna ligger i
   *  egna textlager ovanpå). */
  kind: z.enum(["plate", "collection", "xray", "iris", "ecg", "wreath", "hat", "thesis"]).default("plate"),
  motif: anatomyMotifEnum.default("heart"),
  /** Motiven kunden får välja mellan (tom ⇒ bara stilens motiv). */
  motifs: z.array(anatomyMotifEnum).max(6).default([]),
  /** Tavlan utan motiv i kransen (Examen). */
  allowNoMotif: z.boolean().default(false),
  noMotif: z.boolean().default(false),
  look: z.enum(["color", "line", "vintage", "engraving", "blueprint"]).default("color"),
  /** Hjärnans lober i olika färger (Skolplansch). */
  lobes: z.boolean().default(false),
  /** latin, local (kundens språk), own (egna ord) eller none. */
  labels: z.enum(["latin", "local", "own", "none"]).default("latin"),
  /** Kunden väljer mellan latin, sitt språk och inga etiketter. */
  labelChoice: z.boolean().default(true),
  /** Egna etiketter i ankarnas ordning (Egna ord). */
  ownLabels: z.array(z.string().max(40)).max(10).default([]),
  /** Medaljong: motivet i en cirkel med text längs kanten. */
  medallion: z.boolean().default(false),
  ringTop: z.string().max(80).default(""),
  ringBottom: z.string().max(60).default(""),
  /** Röntgen och iris: personerna. */
  people: z.array(anatomyPersonSchema).min(1).max(6).default([{ name: "Elsa", age: 7, female: true, eye: "blue" }]),
  maxPeople: z.number().int().min(1).max(6).default(1),
  /** one: en hand eller ett öga. row: händerna i rad. reach: förälderns och
   *  barnets händer mot varandra. duo: två ögon som flyter ihop. grid: ögonen
   *  i rutnät med namn. */
  arrangement: z.enum(["one", "row", "reach", "duo", "grid"]).default("one"),
  /** Röntgen: hörntexterna (namn, ålder, sida) som på en röntgenbild. */
  xrayText: z.boolean().default(true),
  /** Röntgen: vänster hand (speglad) i stället för höger. */
  leftHand: z.boolean().default(false),
  /** Röntgen: lagret fyller sin ruta med film (annars syns mallens mörka bakgrund). */
  filmFill: z.boolean().default(false),
  /** EKG: puls, var hjärtat sitter (0–1) och om kurvan ligger på EKG-papper. */
  bpm: z.number().int().min(30).max(220).default(64),
  heartAt: z.number().min(0.15).max(0.9).default(0.66),
  ecg: z.enum(["line", "strip"]).default("line"),
  paper: hexColorSchema.default("#F5F0E6"),
  ink: hexColorSchema.default("#2E2620"),
  soft: hexColorSchema.default("#6A5A4A"),
  /** EKG-linjen, kransens guld. */
  accent: hexColorSchema.default("#B0302A"),
  labelFont: z.string().min(1).default("Cormorant Garamond"),
  labelWeight: z.number().int().min(100).max(900).default(500),
  labelItalic: z.boolean().default(true),
  nameFont: z.string().min(1).default("Cormorant Garamond"),
  nameWeight: z.number().int().min(100).max(900).default(500),
  nameItalic: z.boolean().default(true),
  monoFont: z.string().min(1).default("JetBrains Mono"),
  /** Storlekar i pt på en A4-stor tavla (som textlagren). */
  labelPt: z.number().positive().max(80).default(12.6),
  namePt: z.number().positive().max(120).default(22),
  monoPt: z.number().positive().max(40).default(9.2),
  customerChoices: z.boolean().default(true),
});
export type AnatomyDefaults = z.infer<typeof anatomyDefaultsSchema>;

/** Platser: ett landmärke ritat i kod från en uppmätt modell (src/lib/places).
 *  kind bestämmer upplägget och look utseendet; kunden väljer landmärke i
 *  panelen "Plats". */
export const placeDefaultsSchema = z.object({
  /** scene: landmärket i sin omgivning. cover: tidskriftsomslag med rubriker.
   *  plan: ritning med mått. facts: faktaplansch med noter, nyckeltal och
   *  tidslinje. card: vykort med hälsning, frimärke och stämpel. */
  kind: z.enum(["scene", "cover", "plan", "facts", "card"]).default("scene"),
  place: z.enum(PLACE_IDS).default("svampen"),
  /** Landmärkena kunden får välja mellan (tom ⇒ bara stilens eget). */
  places: z.array(z.enum(PLACE_IDS)).max(12).default([]),
  look: z.enum(["line", "wash", "night", "retro"]).default("line"),
  /** Ytan för motivet, som andelar av lagrets höjd. */
  top: z.number().min(0).max(1).default(0.05),
  bottom: z.number().min(0).max(1).default(0.78),
  sky: z.boolean().default(true),
  ground: z.boolean().default(true),
  /** Marken och vattnet tonar ut i papperet i stället för att fylla ner till kanten. */
  fade: z.boolean().default(false),
  /** Textfältet under scenen: börjar på den här andelen av höjden, i färgen ink. */
  band: z.number().min(0.3).max(1).optional(),
  /** Kundens egen händelse på tidslinjen. Utelämnad ⇒ exemplet på kundens språk. */
  ownYear: z.string().max(12).optional(),
  ownText: z.string().max(80).optional(),
  /** Datumet i vykortets stämpel. */
  date: z.string().max(12).optional(),
  paper: hexColorSchema.default("#F7F3EC"),
  ink: hexColorSchema.default("#2B2723"),
  soft: hexColorSchema.default("#6A5A4A"),
  accent: hexColorSchema.default("#C4553B"),
  headFont: z.string().min(1).default("Playfair Display"),
  headWeight: z.number().int().min(100).max(900).default(700),
  headItalic: z.boolean().default(false),
  bodyFont: z.string().min(1).default("Montserrat"),
  monoFont: z.string().min(1).default("JetBrains Mono"),
  scriptFont: z.string().min(1).default("Pacifico"),
  blockFont: z.string().min(1).default("Anton"),
  customerChoices: z.boolean().default(true),
});
export type PlaceDefaults = z.infer<typeof placeDefaultsSchema>;

// ---------- flödesgrupper (valfria fält utan hål) ----------
// En lodrät stapel av lager inom ett område. Dolda (eller borttagna) lager
// hoppas över och lagren under flyttar upp; `grow`-lager (t.ex. kartan) tar
// den lediga ytan. Räknas ut av src/lib/flow-layout.ts på ALLA renderställen.
export const flowGroupSchema = z.object({
  id: z.string().min(1),
  xPct: z.number().min(0).max(100),
  yPct: z.number().min(0).max(100),
  wPct: z.number().min(0).max(100),
  hPct: z.number().min(0).max(100),
  /** Lucka mellan synliga lager, % av framsidans höjd. */
  gapPct: z.number().min(0).max(20).default(0),
  /** Placering av överbliven yta när inget lager växer. */
  align: z.enum(["start", "center", "end"]).default("start"),
  items: z
    .array(
      z.object({
        layerId: z.string().min(1),
        grow: z.boolean().optional(),
      }),
    )
    .min(1),
});
export type FlowGroup = z.infer<typeof flowGroupSchema>;

// ---------- layer base + discriminated union ----------
const layerBase = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  xPct: z.number().min(0).max(100),
  yPct: z.number().min(0).max(100),
  wPct: z.number().min(0).max(100),
  hPct: z.number().min(0).max(100),
  rotation: z.number().min(-360).max(360).default(0),
  zIndex: z.number().int(),
  locks: layerLocksSchema,
  /** Lagret är dolt när kunden öppnar editorn (kan slås på, t.ex. foto på
   *  lopptavlan). Kräver locks.visibility=false för att kunden ska nå det. */
  hiddenByDefault: z.boolean().optional(),
});

export const mapLayerSchema = layerBase.extend({
  type: z.literal("map"),
  defaults: mapDefaultsSchema,
});
export const imageLayerSchema = layerBase.extend({
  type: z.literal("image"),
  defaults: imageDefaultsSchema,
});
export const textLayerSchema = layerBase.extend({
  type: z.literal("text"),
  defaults: textDefaultsSchema,
});
export const lineLayerSchema = layerBase.extend({
  type: z.literal("line"),
  defaults: lineDefaultsSchema,
});
export const marginLayerSchema = layerBase.extend({
  type: z.literal("margin"),
  defaults: marginDefaultsSchema,
});
export const photoLayerSchema = layerBase.extend({
  type: z.literal("photo"),
  defaults: photoDefaultsSchema,
});
export const aiPhotoLayerSchema = layerBase.extend({
  type: z.literal("aiPhoto"),
  defaults: aiPhotoDefaultsSchema,
});
export const shapeLayerSchema = layerBase.extend({
  type: z.literal("shape"),
  defaults: shapeDefaultsSchema,
});
export const starmapLayerSchema = layerBase.extend({
  type: z.literal("starmap"),
  defaults: starmapDefaultsSchema,
});
export const elevationLayerSchema = layerBase.extend({
  type: z.literal("elevation"),
  defaults: elevationDefaultsSchema,
});
export const raceStatsLayerSchema = layerBase.extend({
  type: z.literal("raceStats"),
  defaults: raceStatsDefaultsSchema,
});
export const splitsLayerSchema = layerBase.extend({
  type: z.literal("splits"),
  defaults: splitsDefaultsSchema,
});
export const waveformLayerSchema = layerBase.extend({
  type: z.literal("waveform"),
  defaults: waveformDefaultsSchema,
});
export const lyricsLayerSchema = layerBase.extend({
  type: z.literal("lyrics"),
  defaults: lyricsDefaultsSchema,
});
export const babyLayerSchema = layerBase.extend({
  type: z.literal("baby"),
  defaults: babyDefaultsSchema,
});
export const elementsLayerSchema = layerBase.extend({
  type: z.literal("elements"),
  defaults: elementsDefaultsSchema,
});
export const backdropLayerSchema = layerBase.extend({
  type: z.literal("backdrop"),
  defaults: backdropDefaultsSchema,
});
export const kidsLayerSchema = layerBase.extend({
  type: z.literal("kids"),
  defaults: kidsDefaultsSchema,
});
export const moleculeLayerSchema = layerBase.extend({
  type: z.literal("molecule"),
  defaults: moleculeDefaultsSchema,
});

export const speciesLayerSchema = layerBase.extend({
  type: z.literal("species"),
  defaults: speciesDefaultsSchema,
});

export const flowersLayerSchema = layerBase.extend({
  type: z.literal("flowers"),
  defaults: flowersDefaultsSchema,
});

export const catchLayerSchema = layerBase.extend({
  type: z.literal("catch"),
  defaults: catchDefaultsSchema,
});

export const birdsLayerSchema = layerBase.extend({
  type: z.literal("birds"),
  defaults: birdsDefaultsSchema,
});

export const anatomyLayerSchema = layerBase.extend({
  type: z.literal("anatomy"),
  defaults: anatomyDefaultsSchema,
});

export const placeLayerSchema = layerBase.extend({
  type: z.literal("place"),
  defaults: placeDefaultsSchema,
});

export const layerSchema = z.discriminatedUnion("type", [
  mapLayerSchema,
  imageLayerSchema,
  textLayerSchema,
  lineLayerSchema,
  marginLayerSchema,
  photoLayerSchema,
  aiPhotoLayerSchema,
  shapeLayerSchema,
  starmapLayerSchema,
  elevationLayerSchema,
  raceStatsLayerSchema,
  splitsLayerSchema,
  waveformLayerSchema,
  lyricsLayerSchema,
  babyLayerSchema,
  elementsLayerSchema,
  backdropLayerSchema,
  kidsLayerSchema,
  moleculeLayerSchema,
  speciesLayerSchema,
  flowersLayerSchema,
  catchLayerSchema,
  birdsLayerSchema,
  anatomyLayerSchema,
  placeLayerSchema,
]);
export type TemplateLayer = z.infer<typeof layerSchema>;
export type LayerType = TemplateLayer["type"];

// ---------- layout per orientation ----------
export const orientationLayoutSchema = z.object({
  aspect: aspectSchema,
  background: z.object({ color: hexColorSchema }),
  layers: z.array(layerSchema),
  /** Valfria flödesgrupper — se flowGroupSchema. Saknas ⇒ oförändrat beteende. */
  flow: z.array(flowGroupSchema).optional(),
});
export type OrientationLayout = z.infer<typeof orientationLayoutSchema>;

export const sizeOverrideSchema = z.object({
  portrait: orientationLayoutSchema.partial({ aspect: true, background: true }).optional(),
  landscape: orientationLayoutSchema.partial({ aspect: true, background: true }).optional(),
});
export type SizeOverride = z.infer<typeof sizeOverrideSchema>;

// ---------- product options (replaces old `supports` block) ----------
const posterOptionsSchema = z.object({
  enabled: z.boolean(),
  allowedSizes: z.array(z.string()),
  allowedFrames: z.array(z.string()),
});
const canvasOptionsSchema = z.object({
  enabled: z.boolean(),
  allowedSizes: z.array(z.string()),
  allowedDepths: z.array(z.string()),
  /** Canvas wrap depth (cm) the admin DESIGNS against. Layer % in
   *  `canvasLayout` are relative to the editor surface at this depth. When the
   *  customer picks a different depth, % auto-rescales — a layer that covers
   *  half the wrap band at 2 cm covers half the (wider) band at 4 cm. */
  canvasDesignDepthCm: z.number().min(0).max(10).optional(),
});
// Aluminium: bara material-namn ("Standard"/"Brushed" — vi använder bara
// "Standard" idag men håller arrayen öppen för framtiden).
const aluminumOptionsSchema = z.object({
  enabled: z.boolean(),
  allowedSizes: z.array(z.string()),
  allowedMaterials: z.array(z.string()),
});
// Akryl: bara storlekar (4 mm är enda tjockleken — vi använder
// "Standard"-finish internt för att hålla samma datamodell).
const acrylicOptionsSchema = z.object({
  enabled: z.boolean(),
  allowedSizes: z.array(z.string()),
  allowedFinishes: z.array(z.string()),
});

export const aiStylePresetSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  thumbnailUrl: z.string().url().optional(),
  prompt: z.string().min(1),
  /** Per-template visibility toggle. Defaults to true for backwards-compat. */
  enabled: z.boolean().optional().default(true),
  /** Short Kontext-Pro instruction (e.g. "make this in oil styling"). Used
   *  ONLY when the layer's defaults.simpleStyleMode === true. When the layer
   *  is in simple mode and this is empty, the edge function falls back to
   *  `prompt`; if that's also missing it falls back to the legacy Nano-Banana
   *  pipeline. Ignored when simpleStyleMode is off. */
  styleInstruction: z.string().optional(),
  /** Sätts bara i kundeditorn av localizeTemplate(): den svenska
   *  originaletiketten när `label` har översatts. Skickas till AI-funktionerna
   *  (som tolkar stilnamnet) och sparas aldrig i databasen. */
  sourceLabel: z.string().optional(),
});
export type AiStylePreset = z.infer<typeof aiStylePresetSchema>;

export const mapStylePresetSchema = z.object({
  id: z.string().min(1),
  /** Per-template visibility toggle. Defaults to true for backwards-compat. */
  enabled: z.boolean().optional().default(true),
});
export type MapStylePreset = z.infer<typeof mapStylePresetSchema>;

export const productOptionsSchema = z.object({
  poster: posterOptionsSchema.optional(),
  canvas: canvasOptionsSchema.optional(),
  aluminum: aluminumOptionsSchema.optional(),
  acrylic: acrylicOptionsSchema.optional(),
  /** Available AI style presets shown in the customer editor. Optional —
   *  when missing/empty the AI section is hidden. */
  aiStyles: z.array(aiStylePresetSchema).optional(),
  /** Per-template enabled map styles. When missing the editor falls back to
   *  the legacy `config.map_styles` column, then to the full catalog. */
  mapStyles: z.array(mapStylePresetSchema).optional(),
  /** Font families the customer is allowed to choose from in the editor.
   *  When missing/empty the customer sees the full FONT_CATALOG. */
  allowedFonts: z.array(z.string()).optional(),
  /** Lopptavla: när enabled visas loppanelen (loppväljare, GPX, fält). */
  raceOptions: z
    .object({
      enabled: z.boolean(),
      allowGpx: z.boolean().default(true),
      /** Ruttfärger kunden kan välja mellan. Första = standard. */
      routeColors: z.array(hexColorSchema).default(["#FC4C02"]),
    })
    .optional(),
  /** Låttavla: när enabled visas låtpanelen (sök, läge ljudvåg/låttext, text). */
  songOptions: z
    .object({
      enabled: z.boolean(),
      /** Färger kunden kan välja för vågen/texten. Första = standard. */
      colors: z.array(hexColorSchema).default([]),
    })
    .optional(),
  /** Födelsetavla: när enabled visas barnpanelerna (barnen, utseende,
   *  kläder, pose) och figurlagret ritar kundens barn i skala 1:1. */
  birthOptions: z
    .object({
      enabled: z.boolean(),
    })
    .optional(),
});
export type ProductOptions = z.infer<typeof productOptionsSchema>;

// ---------- content variants ("Drink"-väljare m.fl.) ----------
/** En innehållsvariant är ett paket av per-lager-overrides (bild, text,
 *  accentfärg) som kunden växlar mellan OBEROENDE av layout — t.ex. vilken
 *  drink en drinkposter visar. Layouterna delar lager-id:n så samma variant
 *  fungerar i alla layouter. Text-overriden appliceras som kund-override i
 *  storen vid byte (så den följer med över layoutbyten och förblir
 *  redigerbar); bild + färg löses vid rendering. */
export const contentVariantOverrideSchema = z.object({
  /** Ersätter `defaults.url` på ett image-lager. */
  imageUrl: z.string().url().optional(),
  /** Sätts som kundens text (overrideText) på ett text-lager vid variantbyte. */
  text: z.string().optional(),
  /** Ersätter `defaults.color` på ett text-lager vid rendering. */
  color: z.string().optional(),
  /** Ersätter `defaults.fontSizePt` på ett text-lager vid rendering — låter en
   *  variant autoanpassa t.ex. titelstorleken per drink (fullbreddstitel
   *  oavsett namnlängd). Kundens egna storleksändring vinner fortfarande. */
  fontSizePt: z.number().positive().max(400).optional(),
});
export const contentVariantSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  thumbnailUrl: z.string().url().optional(),
  overrides: z.record(z.string(), contentVariantOverrideSchema).default({}),
});
export type ContentVariant = z.infer<typeof contentVariantSchema>;

/** Applicera en variants render-overrides (bild-url + textfärg) på ett lager.
 *  Textinnehåll hanteras separat via storens layerValues. */
export function applyContentVariant<L extends { id: string; type: string; defaults?: unknown }>(
  layer: L,
  variant: ContentVariant | null | undefined,
): L {
  const ov = variant?.overrides?.[layer.id];
  if (!ov) return layer;
  if (layer.type === "image" && ov.imageUrl) {
    return { ...layer, defaults: { ...(layer.defaults as object), url: ov.imageUrl } };
  }
  if (layer.type === "text" && (ov.color || ov.fontSizePt !== undefined)) {
    const d = { ...(layer.defaults as Record<string, unknown>) };
    if (ov.color) d.color = ov.color;
    if (ov.fontSizePt !== undefined) d.fontSizePt = ov.fontSizePt;
    return { ...layer, defaults: d };
  }
  return layer;
}

// ---------- root template ----------
export const templateSchema = z
  .object({
    version: z.literal(1),
    publishedAt: z.string().datetime().nullable().optional(),
    productOptions: productOptionsSchema,
    orientations: z.array(orientationSchema).min(1),
    defaultLayout: z.object({
      portrait: orientationLayoutSchema,
      landscape: orientationLayoutSchema,
    }),
    /** Optional canvas-specific layout. When present and the active product
     *  type is "canvas", runtime + admin use this instead of `defaultLayout`.
     *
     *  `coordSpace`:
     *    - "front" (current): layer % are relative to the FRONT zone only.
     *      Wrap is added symmetrically by the renderer; full-bleed layers
     *      touching a front edge auto-extend into the wrap band so the
     *      canvas edges never look empty. This keeps a layer in the same
     *      visual position regardless of which size the customer picks.
     *    - "fullArea" (legacy): layer % are relative to FRONT + 2×wrap.
     *      Migrated to "front" automatically on read. */
    canvasLayout: z
      .object({
        portrait: orientationLayoutSchema,
        landscape: orientationLayoutSchema,
        coordSpace: z.enum(["front", "fullArea"]).optional(),
      })
      .optional(),
    /** Optional admin-overridden display name for the implicit Standard layout
     *  shown in the customer "Stil"-row. Defaults to "Standard" when omitted. */
    defaultLayoutName: z.string().min(1).optional(),
    /** Orientation the Standard layout looks best in. Applied when the editor
     *  first loads the template and when the customer switches back to
     *  Standard. Omitted ⇒ portrait on first load, no switch on stil-byte. */
    defaultOrientation: orientationSchema.optional(),
    /** Innehållsvarianter (t.ex. drinkar) som kunden växlar mellan oberoende
     *  av layout. Tom lista ⇒ ingen variantväljare visas. */
    contentVariants: z.array(contentVariantSchema).default([]),
    /** Rubrik för variantväljar-sektionen i kundpanelen (t.ex. "Drink"). */
    contentVariantLabel: z.string().optional(),
    /** Vald variant vid första laddning. Default: första i listan. */
    defaultContentVariantId: z.string().optional(),
    /** Optional thumbnail URL for the Standard layout shown in the "Stil"-row. */
    defaultLayoutThumbnailUrl: z.string().url().optional(),
    sizeOverrides: z.record(z.string(), sizeOverrideSchema).default({}),
    /** Mallens egna översättningar: språk → (svensk källtext → översättning).
     *  T.ex. { en: { "Rubrik": "Title" }, da: {…}, fi: {…} }. Kompletterar den
     *  gemensamma ordlistan i src/i18n/template-strings och vinner över den.
     *  Saknas en översättning visas svenskan. Se src/lib/template-i18n.ts. */
    i18n: z.record(z.string(), z.record(z.string(), z.string())).optional(),
    /** Extra named layouts ("Stilar") in addition to the implicit
     *  "Standard"-layout backed by `defaultLayout`/`canvasLayout`. When the
     *  customer switches stil, the renderer reads the matching block via
     *  `getAllLayouts(template)` + `getActiveLayoutBlock(...layoutId)`.
     *  Each entry holds a full layout block (portrait+landscape) for the
     *  standard product types and an optional canvas-specific block. */
    extraLayouts: z
      .array(
        z.object({
          id: z.string().min(1),
          name: z.string().min(1),
          thumbnailUrl: z.string().url().optional(),
          /** Orientation this layout looks best in (e.g. multi-map rows →
           *  landscape). Applied automatically when the customer switches to
           *  the layout; they can still toggle back manually afterwards. */
          preferredOrientation: orientationSchema.optional(),
          defaultLayout: z.object({
            portrait: orientationLayoutSchema,
            landscape: orientationLayoutSchema,
          }),
          canvasLayout: z
            .object({
              portrait: orientationLayoutSchema,
              landscape: orientationLayoutSchema,
              coordSpace: z.enum(["front", "fullArea"]).optional(),
            })
            .optional(),
        }),
      )
      .default([]),
  })
  .superRefine((tpl, ctx) => {
    const anyEnabled =
      (tpl.productOptions.poster?.enabled ?? false) ||
      (tpl.productOptions.canvas?.enabled ?? false) ||
      (tpl.productOptions.aluminum?.enabled ?? false) ||
      (tpl.productOptions.acrylic?.enabled ?? false);
    if (!anyEnabled) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least one product type must be enabled",
        path: ["productOptions"],
      });
    }
    for (const key of ["poster", "canvas", "aluminum", "acrylic"] as const) {
      const opt = tpl.productOptions[key];
      if (opt?.enabled && opt.allowedSizes.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${key} is enabled but has no allowedSizes`,
          path: ["productOptions", key, "allowedSizes"],
        });
      }
    }
  });

export type Template = z.infer<typeof templateSchema>;

export type ParseTemplateResult =
  | { ok: true; template: Template }
  | { ok: false; error: z.ZodError };

/**
 * `safeParse` + return either a typed template or a structured error report.
 * Use this at all read boundaries (loadConfig, edge function, snapshot).
 */
export function parseTemplate(value: unknown): ParseTemplateResult {
  const r = templateSchema.safeParse(value);
  return r.success ? { ok: true, template: r.data } : { ok: false, error: r.error };
}

export function isEmptyTemplate(value: unknown): boolean {
  if (!value || typeof value !== "object") return true;
  const v = value as Record<string, unknown>;
  return Object.keys(v).length === 0;
}

/** A named layout entry — Standard (the implicit default) or one of the
 *  admin-defined extra "stilar". */
export interface NamedLayout {
  id: string;
  name: string;
  thumbnailUrl?: string;
  /** Orientation this layout is designed for; editor auto-switches on stil-byte. */
  preferredOrientation?: "portrait" | "landscape";
  defaultLayout: { portrait: OrientationLayout; landscape: OrientationLayout };
  canvasLayout?: {
    portrait: OrientationLayout;
    landscape: OrientationLayout;
    coordSpace?: "front" | "fullArea";
  };
}

/** Stable id of the implicit "Standard"-layout backed by `defaultLayout`. */
export const DEFAULT_LAYOUT_ID = "default";

/** Enumerate every named layout: Standard first, then `extraLayouts` in order. */
export function getAllLayouts(template: Template): NamedLayout[] {
  const standard: NamedLayout = {
    id: DEFAULT_LAYOUT_ID,
    name: template.defaultLayoutName?.trim() || "Standard",
    thumbnailUrl: template.defaultLayoutThumbnailUrl,
    preferredOrientation: template.defaultOrientation,
    defaultLayout: template.defaultLayout,
    canvasLayout: template.canvasLayout,
  };
  return [standard, ...(template.extraLayouts ?? [])];
}

/** Resolve a layout id to its NamedLayout — falls back to Standard. */
export function getNamedLayout(template: Template, layoutId?: string | null): NamedLayout {
  const all = getAllLayouts(template);
  if (layoutId) {
    const hit = all.find((l) => l.id === layoutId);
    if (hit) return hit;
  }
  return all[0]!;
}

/**
 * Pick the layout block (portrait+landscape) the active product type should
 * render. Canvas products use `canvasLayout` when present so the wrap-zone
 * layout doesn't bleed onto poster siblings; everything else falls back to
 * `defaultLayout`. When a `layoutId` is supplied, the matching named layout
 * (Standard or one of `extraLayouts`) is used.
 */
export function getActiveLayoutBlock(
  template: Template,
  productType: string | null | undefined,
  layoutId?: string | null,
): { portrait: OrientationLayout; landscape: OrientationLayout } {
  const named = getNamedLayout(template, layoutId);
  const isCanvas = productType === "canvas";
  if (isCanvas && named.canvasLayout) return named.canvasLayout;
  return named.defaultLayout;
}

/** Resolve the depth (cm) the canvas template was DESIGNED against. */
export function getCanvasDesignDepthCm(template: Template): number {
  const explicit = template.productOptions.canvas?.canvasDesignDepthCm;
  if (typeof explicit === "number" && explicit > 0) return explicit;
  const allowed = template.productOptions.canvas?.allowedDepths ?? [];
  for (const v of allowed) {
    const m = v.match(/(\d+(?:[.,]\d+)?)/);
    if (m) {
      const n = parseFloat(m[1].replace(",", "."));
      if (n > 0) return n;
    }
  }
  return 2;
}
