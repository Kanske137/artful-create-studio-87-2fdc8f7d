// Exemplen i mallarna: namn, datum, orter, tider och siffror som bara visar
// hur en färdig tavla ser ut. De får aldrig tryckas av misstag, så beställningen
// spärras tills kunden har skrivit eget, tagit bort raden eller bekräftat att
// uppgiften stämmer (knappen i OrderBlockNotice; en hund kan heta Bella).
//
// Vilka texter som är exempel avgörs på mallens svenska originaltext, innan den
// översätts (markExampleTexts körs i editorStore.setConfig):
//   1. defaults.exampleText i mallen (startmallarna för platser). En mall som
//      använder flaggan bestämmer själv, då gissas inget.
//   2. Annars mönster: datum, årtal, klockslag, mått och ålder, exempelnamnen,
//      exempelorterna och exempelklubbarna.
//   3. EXAMPLE_LINES och EXAMPLE_LAYERS för uppgifter som mönstren inte ser
//      ("Vår första bil", startnummer, resultat).
// Rubriker och etiketter ("Drömelvan", "Familjens händer") är inte exempel.
import type { OrderBlockTarget } from "@/lib/order-block";
import type { AnatomyPerson, FlowerPerson, OrientationLayout, Template, TemplateLayer } from "@/lib/template-schema";
import type { LayerValue } from "@/stores/editorStore";
import { LOCAL_EXAMPLES } from "@/lib/template-i18n";
import { anatomyFields, anatomyState } from "@/lib/anatomy/apply";
import { shownPeople } from "@/lib/anatomy/render-anatomy";
import { catchFieldsUsed, catchState, flowersPeople } from "@/lib/nature/apply";
import type { SpeciesLang } from "@/lib/nature/species";
import { placeFields, type PlaceChoice } from "@/lib/places/apply";
import { placeFieldId } from "@/lib/places/examples";
import { raceFieldText } from "@/lib/race/derive";
import type { RaceRenderInput } from "@/lib/race/types";

type Values = Record<string, LayerValue>;

// ---------------------------------------------------------------- mallens texter

const set = (s: string) => new Set(s.trim().split(/\s*\|\s*/));

/** Exempelnamnen i mallarna (människor, djur, bilen, motorcykeln och varumärket). */
const NAMES = set(`
  anna|erik|elsa|noah|alva|liam|saga|nils|otto|olle|nora|dante|maja|tyra|ella|kristina|sara|johan|lars|maria|emma|karin
  |alexander|victoria|sofia|alice|lorenzo|andrea|greta|viktor|astrid|max|linnea|wilma|ebba|hugo|oskar|vera|ali|moa
  |buddy|luna|bella|milo|findus|rosie|stormen|icon
  |lind|lindgren|lindqvist|andersson|berg|holm|ek|lindgården`);

/** Exempelorterna, exempelklubbarna och exempelarenorna. */
const PLACES = set(`
  stockholm|göteborg|visby|örebro|leksand|umeå|askersund|lund|uppsala|malmö|karlstad|sundsvall|luleå|linköping|ödeshög|gotland|kalmar|hjälmaren|närke|storgatan
  |björkvallen|björkvallens|ekhagen|ekhagens|sjövallen|furuvik|lindängen|strandvallen|hagaparkens|norrvallen|kvarnvallen|tallbacken|älvvallen|solvallens`);

/** Uppgifter om kunden som mönstren inte ser. Gemener, ett blanksteg mellan orden. */
const EXAMPLE_LINES = new Set([
  "mmxxiv",
  "vår första bil",
  "min första motorcykel",
  "klassikern",
  "en sommar i skärgården",
  "tjugofem år tillsammans",
  "mitt första långdistanstriathlon",
  "mitt tredje vasalopp",
  "anfallare",
  "världens bästa anfallare",
  "från farmor och farfar",
  "första matchen med pappa på läktaren",
  "sju år och tre månader",
  "fyra blickar, en familj",
  "tre generationer, tre landskap",
  "fångad med spinnfluga en blåsig morgon",
  "fågelbordet hos farmor",
  "läkarexamen",
  "specialist i lungmedicin",
  "som för avläggande av medicine doktorsexamen",
  "om hjärtats rytm",
  "och sömnens betydelse",
  "kliniska studier i en svensk kohort",
  "dr. med.",
  "58,41° n · 15,62° ö",
  "59.3293° n, 18.0686° e",
]);

/** Sifferfält vars text är för kort för att kännas igen ("9", "3–2", "Startled 5").
 *  years är jubileumsposterns 25 och number fotbollstavlans 10. */
const EXAMPLE_LAYERS = set(`
  years|number|tri-bib|vas-bib|vas-group|fk-number|fk-big|mt-score|mt-crowd|mt-sec|mt-row|mt-seat|mt-gate|at-v1|at-v2
  |lt-v1|lt-v2|lt-w|lt-dr|lt-lo|lt-gf|ft-v1|ft-v2|ft-v3`);

const TOKEN_RE = /\[\[[a-z]+\]\]/g;
/** Årtal 1800–2099 som står för sig själva ("2024", "Est. 2018", "1999 — 2024"). */
const YEAR_RE = /(?:^|\D)(?:18|19|20)\d{2}(?!\d)/;
/** Enbart en tid ("1:12:45", "0:52", "15.00") eller ett klockslag i texten ("kl. 14:32"). */
const TIME_RE = /^\d{1,2}[:.]\d{2}(?::\d{2})?$|\bkl\.?\s*\d{1,2}[:.]\d{2}/i;
/** Vikt och längd ("3 450 g", "51 cm") och ålder ("7 år"). */
const MEASURE_RE = /\d\s?(?:g|cm)(?![a-zåäö])|^\d{1,2}\s*år$/i;

const normalize = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

/** Orden i texten, utan genitiv-s ("Elsas" → "elsas" och "elsa"). */
function wordsOf(t: string): string[] {
  const words = t.split(/[^\p{L}]+/u).filter(Boolean);
  return words.flatMap((w) => (w.length > 2 && w.endsWith("s") ? [w, w.slice(0, -1)] : [w]));
}

/** Är den svenska malltexten ett exempel som kunden ska byta ut? */
export function isExampleText(text: string | null | undefined, layerId?: string): boolean {
  const t = normalize((text ?? "").replace(TOKEN_RE, " "));
  if (!t) return false;
  if (layerId && EXAMPLE_LAYERS.has(layerId)) return true;
  if (EXAMPLE_LINES.has(t)) return true;
  if (YEAR_RE.test(t) || TIME_RE.test(t) || MEASURE_RE.test(t)) return true;
  return wordsOf(t).some((w) => NAMES.has(w) || PLACES.has(w));
}

/** Fälten som fylls på annat sätt än genom att kunden skriver i textpanelen. */
function isPlainText(l: TemplateLayer): l is Extract<TemplateLayer, { type: "text" }> {
  if (l.type !== "text" || l.locks.content) return false;
  const d = l.defaults;
  // Summan räknas ut från deltiderna, som är exempel var för sig.
  return !d.mirrorTextLayerId && !d.raceField && !d.birthField && !d.songField && !d.sumTimesOf?.length;
}

function eachBlock(t: Template, fn: (l: OrientationLayout) => OrientationLayout): Template {
  const fix = <B extends { portrait: OrientationLayout; landscape: OrientationLayout }>(b: B): B => ({
    ...b,
    portrait: fn(b.portrait),
    landscape: fn(b.landscape),
  });
  return {
    ...t,
    defaultLayout: fix(t.defaultLayout),
    ...(t.canvasLayout ? { canvasLayout: fix(t.canvasLayout) } : {}),
    extraLayouts: (t.extraLayouts ?? []).map((x) => ({
      ...x,
      defaultLayout: fix(x.defaultLayout),
      ...(x.canvasLayout ? { canvasLayout: fix(x.canvasLayout) } : {}),
    })),
  };
}

function usesFlag(t: Template): boolean {
  let found = false;
  eachBlock(t, (o) => {
    if (o?.layers.some((l) => l.type === "text" && l.defaults.exampleText !== undefined)) found = true;
    return o;
  });
  return found;
}

/** Sätter exampleText på mallens exempelrader. Körs på den svenska mallen. */
export function markExampleTexts(t: Template): Template {
  if (usesFlag(t)) return t;
  let changed = false;
  const out = eachBlock(t, (o) => {
    if (!o?.layers.some((l) => isPlainText(l) && isExampleText(l.defaults.text, l.id))) return o;
    changed = true;
    return {
      ...o,
      layers: o.layers.map((l) =>
        isPlainText(l) && isExampleText(l.defaults.text, l.id)
          ? ({ ...l, defaults: { ...l.defaults, exampleText: true } } as TemplateLayer)
          : l,
      ),
    };
  });
  return changed ? out : t;
}

// ---------------------------------------------------------------- det som står kvar

export interface ExampleContext {
  /** Lagren i aktiv stil och orientering, utan dolda lager. */
  layers: TemplateLayer[];
  values: Values;
  portrait: boolean;
  lang: SpeciesLang;
  /** Löpartavlornas uppgifter (loppanelen). */
  race: RaceRenderInput;
  /** Kundens bekräftelser: fältets id → det som bekräftades (sig). */
  confirmed: Record<string, string>;
}

const nameOf = (l: TemplateLayer) => (l.name ?? "").trim() || l.id;
const same = (a: string | undefined, b: string | undefined) => !!a?.trim() && normalize(a) === normalize(b ?? "");

/** Exempelnamnet på kundens marknad (Elsa → Emma på danska). */
function localName(name: string | undefined, lang: SpeciesLang): string | undefined {
  const dict = LOCAL_EXAMPLES[lang as keyof typeof LOCAL_EXAMPLES];
  if (!name || !dict) return name;
  if (dict[name]) return dict[name];
  const [first, ...rest] = name.split(" ");
  return first && dict[first] ? [dict[first], ...rest].join(" ") : name;
}

function textTargets({ layers, values }: ExampleContext): OrderBlockTarget[] {
  const out: OrderBlockTarget[] = [];
  for (const l of layers) {
    if (l.type !== "text" || !l.defaults.exampleText) continue;
    const v = values[l.id];
    if (v?.kind !== "text" || !v.visible || v.overrideText !== null) continue;
    const shown = v.text || l.defaults.text;
    if (!shown.trim()) continue;
    out.push({ layerId: l.id, label: nameOf(l), section: "text", sig: normalize(shown) });
  }
  return out;
}

function placeTargets({ layers, values, portrait }: ExampleContext): OrderBlockTarget[] {
  const out: OrderBlockTarget[] = [];
  for (const l of layers) {
    if (l.type !== "place") continue;
    const v = values[l.id] as { kind: string; choice?: PlaceChoice } | undefined;
    const choice = v?.kind === "place" ? (v.choice ?? {}) : {};
    const f = placeFields(l.defaults, portrait);
    if (f.own && choice.ownYear === undefined && choice.ownText === undefined) {
      out.push({ layerId: placeFieldId(l.id, "own"), label: l.name, labelKey: "place.ownTitle", section: "plats", sig: "own" });
    }
    if (f.date && choice.date === undefined) {
      out.push({ layerId: placeFieldId(l.id, "date"), label: l.name, labelKey: "place.dateTitle", section: "plats", sig: "date" });
    }
  }
  return out;
}

/** Löpartavlor: ett tomt fält visar mallens "Ditt namn", och det får aldrig
 *  tryckas. Kunden fyller i fältet eller stänger av raden. */
function raceTargets({ layers, race }: ExampleContext): OrderBlockTarget[] {
  return layers.flatMap((l) =>
    l.type === "text" && l.defaults.raceField && l.defaults.text.trim() && !raceFieldText(l.defaults.raceField, race)
      ? [{ layerId: l.id, label: nameOf(l), section: "loppinfo" as const }]
      : [],
  );
}

/** Kartor i stilar med flera kartor: varje karta ska visa kundens plats. */
function mapTargets({ layers, values }: ExampleContext): OrderBlockTarget[] {
  const maps = layers.filter((l): l is Extract<TemplateLayer, { type: "map" }> => l.type === "map" && !l.defaults.routeStyle);
  if (maps.length < 2) return [];
  return maps.flatMap((l) => {
    const v = values[l.id];
    if (v?.kind !== "map" || l.locks.position) return [];
    const d = l.defaults;
    const moved = Math.abs(d.center[0]! - v.center[0]) > 1e-6 || Math.abs(d.center[1]! - v.center[1]) > 1e-6;
    return moved ? [] : [{ layerId: l.id, label: nameOf(l), section: "karta" as const, sig: v.center.join() }];
  });
}

/** Födelseblommor och landskapsblommor: exempelpersonerna i kundens lista. */
function flowerTargets({ layers, values }: ExampleContext): OrderBlockTarget[] {
  const first = layers.find((l): l is Extract<TemplateLayer, { type: "flowers" }> => l.type === "flowers" && l.defaults.customerChoices !== false);
  if (!first) return [];
  const tpl = first.defaults.people;
  const shown = (flowersPeople(layers, values) ?? tpl).slice(0, Math.max(1, first.defaults.maxPeople));
  const isExample = (p: FlowerPerson) => tpl.some((q) => same(p.name, q.name) && p.month === q.month && (p.region ?? "") === (q.region ?? ""));
  if (!shown.some(isExample)) return [];
  const labelKey = first.defaults.source === "region" ? "examples.regions" : "examples.flowers";
  return [{ layerId: first.id, label: nameOf(first), labelKey, section: "blommor", sig: normalize(shown.map((p) => `${p.name} ${p.region ?? p.month}`).join(",")) }];
}

/** Fångsttavla: exempelfångsten (datum, vikt och längd) och fiskarens namn. */
function catchTargets({ layers, values }: ExampleContext): OrderBlockTarget[] {
  const first = layers.find((l): l is Extract<TemplateLayer, { type: "catch" }> => l.type === "catch" && l.defaults.customerChoices !== false);
  const s = catchState(layers, values);
  if (!first || !s) return [];
  const used = catchFieldsUsed(layers);
  const tpl = first.defaults.catches;
  const isExample = s.catches.slice(0, s.max).some((c, i) => {
    const q = tpl[i];
    if (!q) return false;
    return (used.has("date") && !!c.date && c.date === q.date) || (used.has("weight") && !!c.weight && c.weight === q.weight && c.length === q.length);
  });
  if (!isExample && !(used.has("angler") && same(s.angler, first.defaults.angler))) return [];
  const sig = normalize(JSON.stringify([s.catches.slice(0, s.max), s.angler]));
  return [{ layerId: first.id, label: nameOf(first), labelKey: "examples.catch", section: "fangst", sig }];
}

/** Fågelplansch: namnen på grenen. */
function birdTargets({ layers, values }: ExampleContext): OrderBlockTarget[] {
  return layers.flatMap((l) => {
    if (l.type !== "birds" || l.defaults.customerChoices === false || l.defaults.layout !== "branch") return [];
    const v = values[l.id];
    const birds = v?.kind === "birds" && v.birds?.length ? v.birds : l.defaults.birds;
    if (!birds.some((b) => l.defaults.birds.some((q) => same(b.name, q.name)))) return [];
    return [{ layerId: l.id, label: nameOf(l), labelKey: "examples.birds", section: "faglar" as const, sig: normalize(birds.map((b) => b.name ?? "").join(",")) }];
  });
}

/** Anatomi: personernas namn och ålder, texten i medaljongen och pulsen. */
function anatomyTargets({ layers, values, lang }: ExampleContext): OrderBlockTarget[] {
  const s = anatomyState(layers, values, lang);
  if (!s || s.layer.defaults.customerChoices === false) return [];
  const d0 = s.layer.defaults;
  const d = s.merged;
  const f = anatomyFields(d);
  const out: OrderBlockTarget[] = [];
  const add = (field: string, labelKey: string, sig: string) => out.push({ layerId: `${s.layer.id}:${field}`, label: nameOf(s.layer), labelKey, section: "anatomi", sig: normalize(sig) });
  const pf = f.people;
  if (pf && (pf.name || pf.age)) {
    const tpl = d0.people;
    const isExample = (p: AnatomyPerson, i: number) => {
      const q = tpl[i];
      if (!q) return false;
      if (pf.name && !same(p.name, localName(q.name, lang)) && !same(p.name, q.name)) return false;
      return !pf.age || (p.age === q.age && (p.ageUnit ?? "") === (q.ageUnit ?? ""));
    };
    const shown = shownPeople(d);
    if (shown.some(isExample)) add("people", "examples.people", shown.map((p) => `${pf.name ? (p.name ?? "") : ""} ${p.age ?? ""}`).join(","));
  }
  if (f.ring && ((d.ringTop === d0.ringTop && isExampleText(d0.ringTop)) || (d.ringBottom === d0.ringBottom && isExampleText(d0.ringBottom)))) {
    add("ring", "examples.ring", `${d.ringTop}|${d.ringBottom}`);
  }
  const showsBpm = layers.some((l) => l.type === "text" && l.defaults.anatomyText && l.defaults.text.includes("[[bpm]]"));
  if (f.bpm && showsBpm && s.choice?.bpm === undefined) add("bpm", "examples.bpm", String(d.bpm));
  return out;
}

/** Allt som fortfarande visar mallens exempel och inte är bekräftat. */
export function untouchedExamples(ctx: ExampleContext): OrderBlockTarget[] {
  return [
    ...raceTargets(ctx),
    ...mapTargets(ctx),
    ...flowerTargets(ctx),
    ...catchTargets(ctx),
    ...birdTargets(ctx),
    ...anatomyTargets(ctx),
    ...placeTargets(ctx),
    ...textTargets(ctx),
  ].filter((t) => t.sig === undefined || ctx.confirmed[t.layerId] !== t.sig);
}

/** Stjärnhimlar där kunden inte har valt datum (mallens är 1 januari 2000). */
export function untouchedStarDates({ layers, values, confirmed }: ExampleContext): OrderBlockTarget[] {
  return layers.flatMap((l) => {
    if (l.type !== "starmap") return [];
    const v = values[l.id];
    if (v?.kind !== "starmap" || v.dateISO !== l.defaults.dateISO || confirmed[l.id] === v.dateISO) return [];
    return [{ layerId: l.id, label: nameOf(l), section: "stjarnhimmel" as const, sig: v.dateISO }];
  });
}
