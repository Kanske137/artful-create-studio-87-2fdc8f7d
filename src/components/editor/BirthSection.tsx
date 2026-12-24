// Födelsetavlans kundpaneler: Barn (antal, uppgifter, raden "Ritad i skala
// 1:1"), Utseende, Kläder (bara de tecknade barnen) och Pose (med Hand i hand
// för två barn). Barnen bor
// i birthStore; figurlagret ritar
// dem i 1:1 och namn/uppgifter-lagren hålls i synk av useBirthTextSync
// (lib/birth/editor-actions, körs från EditorPage).
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editorStore";
import { birthRenderInput, isBirthHandInHand, isValidBirthLength, useBirthStore } from "@/stores/birthStore";
import { CLOTH, HAIR, SKIN, figureDrawing, figureSvg, type ClothKey, type FigureStyle, type HairColorKey, type HairKind, type SkinKey } from "@/lib/birth/figure";
import { mix } from "@/lib/birth/geometry";
import { birthLayoutForLayers, isLying, lookToFigure } from "@/lib/birth/layout";
import { LINE_INK, WASH, WASH_CHOICES, isLineArt, lineInk, washFor, type LineInkKey, type WashKey } from "@/lib/birth/line-art";
import { birthLocale, formatLength, parseLengthInput, parseWeightInput } from "@/lib/birth/text";
import { scaleLineLayer, useBirthSizeFits } from "@/lib/birth/editor-actions";
import {
  BIRTH_LENGTH_RANGE,
  BIRTH_LYING_MAX_CHILDREN,
  BIRTH_MAX_CHILDREN,
  type BirthChild,
  type BirthDetail,
  type BirthGaze,
  type BirthOutfit,
  type BirthPattern,
  type BirthPlacement,
  type BirthPose,
} from "@/lib/birth/types";
import { orientationForChildCount } from "@/lib/birth/orientation";

const SKINS = Object.keys(SKIN) as SkinKey[];
const HAIR_KINDS: HairKind[] = ["ingen", "dun", "lock", "tofs", "kalufs", "lockigt"];
const HAIR_COLORS = Object.keys(HAIR) as HairColorKey[];
const CLOTHS = Object.keys(CLOTH) as ClothKey[];
const DETAILS: BirthDetail[] = ["ingen", "napp", "mossa", "bjornmossa", "rosett"];
const OUTFITS: BirthOutfit[] = ["body", "pyjamas", "bloja"];
const PATTERNS: BirthPattern[] = ["ingen", "rand", "prick", "stjarna", "sjukhus"];
const POSES: BirthPose[] = ["sover", "gosar", "inlindad", "stracker"];
const GAZES: BirthGaze[] = ["left", "center", "right"];
/** Linjestilarna ritar barnet från sidan. */
const SIDES: BirthGaze[] = ["left", "right"];
const INKS = Object.keys(LINE_INK) as LineInkKey[];
/** Tygfärgerna som finns som akvarellfärg (vit syns inte på papperet). */
const WASH_CLOTHS = CLOTHS.filter((k) => k in WASH);
/** Akvarellens färg som den ser ut i tunna lager på papperet. */
const washSwatch = (k: WashKey) => mix(WASH[k], "#FBF9F5", 0.4);

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">{children}</h3>;
}

function Swatch({ color, selected, label, onClick }: { color: string; selected: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={selected}
      className={cn(
        "h-8 w-8 rounded-full transition border",
        selected ? "ring-2 ring-primary ring-offset-2 ring-offset-card border-transparent" : "border-border",
      )}
      style={{ background: color }}
    />
  );
}

function Choices<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={o.value === value}
          className={cn(
            "h-9 px-3.5 rounded-full border text-[12px] transition",
            o.value === value
              ? "bg-primary text-primary-foreground border-transparent"
              : "border-border hover:border-foreground/30 bg-background",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="flex gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-[12px] leading-snug text-amber-950">
      <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
      <p>{children}</p>
    </div>
  );
}

function useActiveChild() {
  const children = useBirthStore((s) => s.children);
  const active = useBirthStore((s) => s.active);
  const updateChild = useBirthStore((s) => s.updateChild);
  const index = Math.min(active, children.length - 1);
  const child = children[index]!;
  return { child, index, update: (patch: Partial<Omit<BirthChild, "id">>) => updateChild(index, patch) };
}

/** Flikar per barn när det finns fler än ett. */
function ChildTabs() {
  const { t } = useTranslation();
  const children = useBirthStore((s) => s.children);
  const active = useBirthStore((s) => s.active);
  const setActive = useBirthStore((s) => s.setActive);
  if (children.length < 2) return null;
  return (
    <div
      role="tablist"
      aria-label={t("birth.childTabs")}
      className={cn("grid gap-1 rounded-xl bg-muted p-1", children.length === 2 ? "grid-cols-2" : children.length === 3 ? "grid-cols-3" : "grid-cols-4")}
    >
      {children.map((c, i) => (
        <button
          key={c.id}
          type="button"
          role="tab"
          aria-selected={i === active}
          onClick={() => setActive(i)}
          className={cn(
            "h-9 rounded-lg text-[12px] font-medium transition truncate px-2",
            i === active ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {c.name.trim() || t("birth.childN", { n: i + 1 })}
        </button>
      ))}
    </div>
  );
}

/** Figurlagrets stil och barnens placering i aktiv stil och format. */
function useBirthLayout() {
  const children = useBirthStore((s) => s.children);
  const placement = useBirthStore((s) => s.placement);
  const hiddenLayerIds = useEditorStore((s) => s.hiddenLayerIds);
  const template = useEditorStore((s) => s.template);
  const layoutId = useEditorStore((s) => s.layoutId);
  const orientation = useEditorStore((s) => s.orientation);
  const size = useEditorStore((s) => s.size);
  const bg = useEditorStore((s) => s.posterBgColor);
  const birthFitLayers = useEditorStore((s) => s.birthFitLayers);
  return useMemo(() => {
    // Passformen räknas på mallens ocentrerade rutor.
    const layers = birthFitLayers().filter((l) => !hiddenLayerIds[l.id]);
    const baby = layers.find((l) => l.type === "baby");
    const style: FigureStyle = baby && baby.type === "baby" ? baby.defaults.style : "mjuk";
    const lyingLayer = !!(baby && baby.type === "baby" && baby.defaults.lying);
    const solid = baby && baby.type === "baby" ? baby.defaults.solidColor : undefined;
    const ownWash = baby && baby.type === "baby" ? baby.defaults.wash : undefined;
    const input = birthRenderInput({ children, placement });
    return {
      layers,
      style,
      bg,
      solid,
      ownWash,
      lyingLayer,
      lying: isLying(input, lyingLayer),
      layout: birthLayoutForLayers(layers, input, size, orientation, bg),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [children, placement, hiddenLayerIds, template, layoutId, orientation, size, bg, birthFitLayers]);
}

function FitNotices() {
  const { t, i18n } = useTranslation();
  const children = useBirthStore((s) => s.children);
  const { layout } = useBirthLayout();
  const fits = useBirthSizeFits();
  const size = useEditorStore((s) => s.size);
  const setSize = useEditorStore((s) => s.setSize);
  if (!layout) return null;
  const blocked = layout.tooLong.length > 0 || layout.tooWide;
  // Minsta format där alla barn ryms (listan är sorterad från minst).
  const better = blocked ? fits?.find((f) => f.fits && f.size !== size) : undefined;
  return (
    <>
      {better && (
        <button
          type="button"
          onClick={() => setSize(better.size)}
          className="w-full h-10 rounded-full bg-primary text-primary-foreground text-[13px] font-medium"
        >
          {t("birth.switchSize", { size: better.size.replace("x", "×") })}
        </button>
      )}
      {layout.tooLong.map((i) => (
        <Notice key={`long-${i}`}>
          {t("birth.tooLong", {
            name: children[i]?.name.trim() || t("birth.childN", { n: i + 1 }),
            max: new Intl.NumberFormat(i18n.language).format(layout.maxLengthCm),
          })}
        </Notice>
      ))}
      {layout.tooWide && <Notice>{t(layout.lying ? "birth.tooWideLying" : "birth.tooWide")}</Notice>}
    </>
  );
}

/** Talfält som får skrivas fritt ("50,5") men lagrar det tolkade värdet. */
function NumberField({
  id,
  label,
  unit,
  value,
  parse,
  onChange,
  inputMode,
}: {
  id: string;
  label: string;
  unit: string;
  value: number | null;
  parse: (raw: string) => number | null;
  onChange: (v: number | null) => void;
  inputMode: "decimal" | "numeric";
}) {
  const { i18n } = useTranslation();
  const show = (v: number | null) => (v === null ? "" : i18n.language.startsWith("en") ? String(v) : String(v).replace(".", ","));
  const [text, setText] = useState(() => show(value));
  useEffect(() => {
    if (parse(text) !== value) setText(show(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-[12px]">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          value={text}
          inputMode={inputMode}
          autoComplete="off"
          className="pr-10"
          onChange={(e) => {
            setText(e.target.value);
            onChange(parse(e.target.value));
          }}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-muted-foreground">{unit}</span>
      </div>
    </div>
  );
}

const PLACEMENTS: BirthPlacement[] = [
  { v: "under", h: "left" },
  { v: "under", h: "center" },
  { v: "under", h: "right" },
  { v: "over", h: "left" },
  { v: "over", h: "center" },
  { v: "over", h: "right" },
];

/** Liten skiss av tavlan: barnet i mitten och textraderna där de hamnar.
 *  Liggande format: barnet ligger med huvudet åt vänster. */
function PlacementSketch({ p, lying }: { p: BirthPlacement; lying: boolean }) {
  const top = p.v === "over";
  if (lying) {
    const lineX = (w: number) => (p.h === "left" ? 5 : p.h === "center" ? 21 - w / 2 : 37 - w);
    const nameY = top ? 3.5 : 20.5;
    const babyY = top ? 15 : 9;
    return (
      <svg viewBox="0 0 42 30" className="h-12 w-auto" aria-hidden="true">
        <rect x="0.5" y="0.5" width="41" height="29" rx="1.5" className="fill-background stroke-border" />
        <g className="fill-muted-foreground/45">
          <circle cx="12" cy={babyY} r="3.4" />
          <ellipse cx="21" cy={babyY} rx="6" ry="4.2" />
          <ellipse cx="28.5" cy={babyY - 3.4} rx="3" ry="1.8" />
          <ellipse cx="28.5" cy={babyY + 3.4} rx="3" ry="1.8" />
        </g>
        <g className="fill-foreground/70">
          <rect x={lineX(11)} y={nameY} width="11" height="2.6" rx="0.6" />
          <rect x={lineX(16)} y={nameY + 4} width="16" height="1.1" rx="0.5" />
          <rect x={lineX(13)} y={nameY + 6.2} width="13" height="1.1" rx="0.5" />
        </g>
      </svg>
    );
  }
  const lineX = (w: number) => (p.h === "left" ? 5 : p.h === "center" ? 15 - w / 2 : 25 - w);
  const nameY = top ? 4 : 33;
  const babyY = top ? 14 : 4;
  return (
    <svg viewBox="0 0 30 42" className="h-12 w-auto" aria-hidden="true">
      <rect x="0.5" y="0.5" width="29" height="41" rx="1.5" className="fill-background stroke-border" />
      <g className="fill-muted-foreground/45">
        <circle cx="15" cy={babyY + 4} r="3.4" />
        <ellipse cx="15" cy={babyY + 13} rx="4.2" ry="6" />
        <ellipse cx="11.6" cy={babyY + 20.5} rx="1.8" ry="3" />
        <ellipse cx="18.4" cy={babyY + 20.5} rx="1.8" ry="3" />
      </g>
      <g className="fill-foreground/70">
        <rect x={lineX(11)} y={nameY} width="11" height="2.6" rx="0.6" />
        <rect x={lineX(16)} y={nameY + 4} width="16" height="1.1" rx="0.5" />
        <rect x={lineX(13)} y={nameY + 6.2} width="13" height="1.1" rx="0.5" />
      </g>
    </svg>
  );
}

/** Fasta textplaceringar: under eller över barnen, vänster, mitten eller höger. */
function PlacementPicker() {
  const { t } = useTranslation();
  const placement = useBirthStore((s) => s.placement);
  const setPlacement = useBirthStore((s) => s.setPlacement);
  const { lying } = useBirthLayout();
  return (
    <div className="space-y-2">
      <SectionHeading>{t("birth.placementHeading")}</SectionHeading>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label={t("birth.placementHeading")}>
        {PLACEMENTS.map((p) => {
          const active = placement.v === p.v && placement.h === p.h;
          const label = t(`birth.placement.${p.v}${p.h[0]!.toUpperCase()}${p.h.slice(1)}`);
          return (
            <button
              key={`${p.v}-${p.h}`}
              type="button"
              onClick={() => setPlacement(p)}
              aria-pressed={active}
              aria-label={label}
              title={label}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border py-2 transition",
                active ? "ring-2 ring-primary border-transparent" : "border-border hover:border-foreground/30",
              )}
            >
              <PlacementSketch p={p} lying={lying} />
              <span className="text-[10px] text-muted-foreground leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Vilka format barnen ryms på i 1:1 (bara när mallen har flera format). */
function SizeFitLine() {
  const { t } = useTranslation();
  const fits = useBirthSizeFits();
  if (!fits || fits.length < 2) return null;
  const ok = fits.filter((f) => f.fits).map((f) => f.size.replace("x", "×"));
  if (ok.length === 0) return null;
  return <p className="text-[11px] text-muted-foreground leading-snug">{t("birth.fitsOn", { sizes: ok.join(" · ") })}</p>;
}

/** Raden "Ritad i skala 1:1" på tavlan: avstängd som standard. */
function ScaleLineToggle() {
  const { t } = useTranslation();
  const templateLayers = useEditorStore((s) => s.templateLayers);
  useEditorStore((s) => s.layoutId);
  const hiddenLayerIds = useEditorStore((s) => s.hiddenLayerIds);
  const layerValues = useEditorStore((s) => s.layerValues);
  const setLayerVisible = useEditorStore((s) => s.setLayerVisible);
  const setLayerTextVisible = useEditorStore((s) => s.setLayerTextVisible);
  const layer = scaleLineLayer(templateLayers());
  if (!layer) return null;
  const v = layerValues[layer.id];
  const visible = !hiddenLayerIds[layer.id] && (v?.kind !== "text" || v.visible);
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
      <div className="space-y-0.5">
        <Label htmlFor="birth-scale-line" className="text-[12px]">
          {t("birth.scaleToggle")}
        </Label>
        <p className="text-[11px] text-muted-foreground leading-snug">{t("birth.scaleHint")}</p>
      </div>
      <Switch
        id="birth-scale-line"
        checked={visible}
        onCheckedChange={(on) => (on ? setLayerTextVisible(layer.id, true) : setLayerVisible(layer.id, false))}
      />
    </div>
  );
}

/** Liggande format: berättar hur barnen ritas (liggande eller stående). */
function OrientationNote() {
  const { t } = useTranslation();
  const children = useBirthStore((s) => s.children);
  const { lyingLayer } = useBirthLayout();
  if (!lyingLayer) return null;
  return (
    <p className="text-[11px] text-muted-foreground leading-snug">
      {t(children.length > BIRTH_LYING_MAX_CHILDREN ? "birth.standingNote" : children.length === 1 ? "birth.lyingNote1" : "birth.lyingNote2")}
    </p>
  );
}

/** Två barn: håller de varandra i handen? (Båda får posen Hand i hand.) */
function HandInHandToggle() {
  const { t } = useTranslation();
  const children = useBirthStore((s) => s.children);
  const setHandInHand = useBirthStore((s) => s.setHandInHand);
  if (children.length !== 2) return null;
  const on = isBirthHandInHand(children);
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
      <div className="space-y-0.5">
        <Label htmlFor="birth-hand-in-hand" className="text-[12px]">
          {t("birth.handInHand")}
        </Label>
        <p className="text-[11px] text-muted-foreground leading-snug">{t(on ? "birth.handInHandOn" : "birth.handInHandHint")}</p>
      </div>
      <Switch id="birth-hand-in-hand" checked={on} onCheckedChange={setHandInHand} />
    </div>
  );
}

export function BirthDetailsSection() {
  const { t, i18n } = useTranslation();
  const children = useBirthStore((s) => s.children);
  const setCount = useBirthStore((s) => s.setCount);
  const setOrientation = useEditorStore((s) => s.setOrientation);
  // Tre barn: liggande format blir förval (se lib/birth/orientation.ts).
  const onCountChange = (n: number) => {
    const prevCount = useBirthStore.getState().children.length;
    setCount(n);
    const nextCount = useBirthStore.getState().children.length;
    const { orientation, template } = useEditorStore.getState();
    const { autoLandscape, setAutoLandscape } = useBirthStore.getState();
    const next = orientationForChildCount({
      prevCount,
      nextCount,
      orientation,
      allowed: template?.orientations ?? ["portrait", "landscape"],
      autoLandscape,
    });
    if (next.orientation !== orientation) setOrientation(next.orientation);
    if (next.autoLandscape !== autoLandscape) setAutoLandscape(next.autoLandscape);
  };
  const place = useBirthStore((s) => s.place);
  const setPlace = useBirthStore((s) => s.setPlace);
  const customLine = useBirthStore((s) => s.customLine);
  const setCustomLine = useBirthStore((s) => s.setCustomLine);
  const { child, update } = useActiveChild();
  const lengthOutOfRange = child.lengthCm !== null && !isValidBirthLength(child.lengthCm);

  return (
    <div className="space-y-5">
      {BIRTH_MAX_CHILDREN > 1 && (
        <div className="space-y-2">
          <SectionHeading>{t("birth.countHeading")}</SectionHeading>
          <Choices
            label={t("birth.countHeading")}
            value={children.length}
            onChange={onCountChange}
            options={Array.from({ length: BIRTH_MAX_CHILDREN }, (_, i) => ({ value: i + 1, label: t(`birth.count${i + 1}`) }))}
          />
          <p className="text-[11px] text-muted-foreground leading-snug">{t("birth.countHint")}</p>
          <OrientationNote />
        </div>
      )}

      <div className="space-y-3">
        <SectionHeading>{t("birth.detailsHeading")}</SectionHeading>
        <ChildTabs />
        <div className="space-y-1.5" key={`name-${child.id}`}>
          <Label htmlFor="birth-name" className="text-[12px]">
            {t("birth.name")}
          </Label>
          <Input
            id="birth-name"
            value={child.name}
            maxLength={40}
            autoComplete="off"
            placeholder={t("birth.namePlaceholder")}
            onChange={(e) => update({ name: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3" key={`nums-${child.id}`}>
          <NumberField
            id="birth-length"
            label={t("birth.length")}
            unit="cm"
            value={child.lengthCm}
            parse={parseLengthInput}
            onChange={(lengthCm) => update({ lengthCm })}
            inputMode="decimal"
          />
          <NumberField
            id="birth-weight"
            label={t("birth.weight")}
            unit="g"
            value={child.weightG}
            parse={parseWeightInput}
            onChange={(weightG) => update({ weightG })}
            inputMode="numeric"
          />
        </div>
        {lengthOutOfRange ? (
          <Notice>{t("birth.lengthRange", { min: BIRTH_LENGTH_RANGE.min, max: BIRTH_LENGTH_RANGE.max })}</Notice>
        ) : (
          <div className="space-y-1">
            <p className="text-[11px] text-muted-foreground leading-snug">
              {isValidBirthLength(child.lengthCm)
                ? t("birth.lengthHintValue", { length: formatLength(child.lengthCm, birthLocale(i18n.language)) })
                : t("birth.lengthHint")}
            </p>
            <SizeFitLine />
          </div>
        )}
        <div className="grid grid-cols-2 gap-3" key={`when-${child.id}`}>
          <div className="space-y-1.5">
            <Label htmlFor="birth-date" className="text-[12px]">
              {t("birth.date")}
            </Label>
            <Input id="birth-date" type="date" value={child.dateISO} onChange={(e) => update({ dateISO: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="birth-time" className="text-[12px]">
              {t("birth.time")}
            </Label>
            <Input id="birth-time" type="time" value={child.time} onChange={(e) => update({ time: e.target.value })} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="birth-place" className="text-[12px]">
            {t("birth.place")}
          </Label>
          <Input
            id="birth-place"
            value={place}
            maxLength={40}
            autoComplete="off"
            placeholder={t("birth.placePlaceholder")}
            onChange={(e) => setPlace(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="birth-custom" className="text-[12px]">
            {t("birth.customLine")}
          </Label>
          <Input
            id="birth-custom"
            value={customLine}
            maxLength={60}
            autoComplete="off"
            placeholder={t("birth.customLinePlaceholder")}
            onChange={(e) => setCustomLine(e.target.value)}
          />
        </div>
      </div>

      <FitNotices />
      <PlacementPicker />
      <ScaleLineToggle />
    </div>
  );
}

/** Linjestilarnas färger: akvarellen eller siluetten, linjen och filten. */
function LineArtColors() {
  const { t } = useTranslation();
  const { child, update } = useActiveChild();
  const { style, bg, solid, ownWash } = useBirthLayout();
  if (!isLineArt(style)) return null;
  const washes = WASH_CHOICES[style];
  const ownColor = child.wash && washes?.includes(child.wash);
  // Siluetten har stilens egen färg tills kunden väljer en annan.
  const wash = style === "form" && !ownColor ? null : washFor(style, child.wash, ownWash);
  // Den valda linjefärgen, eller den som stilen ger på den här bakgrunden.
  const ink = child.ink ?? INKS.find((k) => LINE_INK[k] === lineInk(solid ?? LINE_INK.svart, bg)) ?? (solid ? "vit" : "svart");
  const label = (k: WashKey) => (k in SKIN ? t(`birth.skin.${k}`) : t(`birth.color.${k}`));
  return (
    <>
      {washes && (
        <div className="space-y-2">
          <SectionHeading>
            {t(style === "akvarell" ? "birth.skinHeading" : style === "form" ? "birth.silhouetteHeading" : "birth.washHeading")}
          </SectionHeading>
          <div className="flex flex-wrap gap-2">
            {washes.map((k) => (
              <Swatch key={k} color={style === "form" ? WASH[k] : washSwatch(k)} label={label(k)} selected={wash === k} onClick={() => update({ wash: k })} />
            ))}
          </div>
        </div>
      )}
      {style === "akvarell" && child.pose === "inlindad" && (
        <div className="space-y-2">
          <SectionHeading>{t("birth.blanketHeading")}</SectionHeading>
          <div className="flex flex-wrap gap-2">
            {WASH_CLOTHS.map((k) => (
              <Swatch key={k} color={washSwatch(k as WashKey)} label={t(`birth.color.${k}`)} selected={child.cloth === k} onClick={() => update({ cloth: k })} />
            ))}
          </div>
        </div>
      )}
      {style !== "form" && (
        <div className="space-y-2">
          <SectionHeading>{t("birth.inkHeading")}</SectionHeading>
          <div className="flex flex-wrap gap-2">
            {INKS.map((k) => (
              <Swatch
                key={k}
                color={LINE_INK[k]}
                label={k === "svart" || k === "brun" ? t(`birth.hairColor.${k}`) : t(`birth.color.${k}`)}
                selected={ink === k}
                onClick={() => update({ ink: k })}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export function BirthLookSection() {
  const { t } = useTranslation();
  const { child, update } = useActiveChild();
  const { style } = useBirthLayout();
  // I linjestilarna är håret och detaljerna linjer: färgerna hör till de
  // tecknade barnen och akvarellen.
  const line = isLineArt(style);
  const detailColors = line ? (style === "akvarell" ? WASH_CLOTHS : []) : CLOTHS;
  return (
    <div className="space-y-5">
      <ChildTabs />
      <LineArtColors />
      {!line && (
        <div className="space-y-2">
          <SectionHeading>{t("birth.skinHeading")}</SectionHeading>
          <div className="flex flex-wrap gap-2">
            {SKINS.map((k) => (
              <Swatch key={k} color={SKIN[k][0]} label={t(`birth.skin.${k}`)} selected={child.skin === k} onClick={() => update({ skin: k })} />
            ))}
          </div>
        </div>
      )}
      <div className="space-y-2">
        <SectionHeading>{t("birth.hairHeading")}</SectionHeading>
        <Choices
          label={t("birth.hairHeading")}
          value={child.hair}
          onChange={(hair) => update({ hair })}
          options={HAIR_KINDS.map((k) => ({ value: k, label: t(`birth.hair.${k}`) }))}
        />
      </div>
      {!line && child.hair !== "ingen" && (
        <div className="space-y-2">
          <SectionHeading>{t("birth.hairColorHeading")}</SectionHeading>
          <div className="flex flex-wrap gap-2">
            {HAIR_COLORS.map((k) => (
              <Swatch key={k} color={HAIR[k]} label={t(`birth.hairColor.${k}`)} selected={child.hairColor === k} onClick={() => update({ hairColor: k })} />
            ))}
          </div>
        </div>
      )}
      <div className="space-y-2">
        <SectionHeading>{t("birth.eyesHeading")}</SectionHeading>
        <Choices
          label={t("birth.eyesHeading")}
          value={child.eyes}
          onChange={(eyes) => update({ eyes })}
          options={[
            { value: "closed", label: t("birth.eyes.closed") },
            { value: "open", label: t("birth.eyes.open") },
          ]}
        />
      </div>
      <div className="space-y-2">
        <SectionHeading>{t("birth.detailHeading")}</SectionHeading>
        <Choices
          label={t("birth.detailHeading")}
          value={child.detail}
          onChange={(detail) => update({ detail })}
          options={DETAILS.map((k) => ({ value: k, label: t(`birth.detail.${k}`) }))}
        />
      </div>
      {child.detail !== "ingen" && detailColors.length > 0 && (
        <div className="space-y-2">
          <SectionHeading>{t("birth.detailColorHeading")}</SectionHeading>
          <div className="flex flex-wrap gap-2">
            {detailColors.map((k) => (
              <Swatch
                key={k}
                color={line ? washSwatch(k as WashKey) : CLOTH[k]}
                label={t(`birth.color.${k}`)}
                selected={child.detailColor === k}
                onClick={() => update({ detailColor: k })}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function BirthOutfitSection() {
  const { t } = useTranslation();
  const { child, update } = useActiveChild();
  const swaddled = child.pose === "inlindad";
  const diaper = !swaddled && child.outfit === "bloja";
  const motif = child.pattern === "rand" || child.pattern === "prick" || child.pattern === "stjarna";
  return (
    <div className="space-y-5">
      <ChildTabs />
      {swaddled ? (
        <p className="text-[12px] text-muted-foreground leading-snug">{t("birth.swaddleNote")}</p>
      ) : (
        <div className="space-y-2">
          <SectionHeading>{t("birth.outfitHeading")}</SectionHeading>
          <Choices
            label={t("birth.outfitHeading")}
            value={child.outfit}
            onChange={(outfit) => update({ outfit })}
            options={OUTFITS.map((k) => ({ value: k, label: t(`birth.outfit.${k}`) }))}
          />
        </div>
      )}
      {diaper ? (
        <p className="text-[12px] text-muted-foreground leading-snug">{t("birth.diaperNote")}</p>
      ) : (
        <>
          <div className="space-y-2">
            <SectionHeading>{t("birth.colorHeading")}</SectionHeading>
            <div className="flex flex-wrap gap-2">
              {CLOTHS.map((k) => (
                <Swatch key={k} color={CLOTH[k]} label={t(`birth.color.${k}`)} selected={child.cloth === k} onClick={() => update({ cloth: k })} />
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <SectionHeading>{t("birth.patternHeading")}</SectionHeading>
            <Choices
              label={t("birth.patternHeading")}
              value={child.pattern}
              onChange={(pattern) => update({ pattern })}
              options={PATTERNS.map((k) => ({ value: k, label: t(`birth.pattern.${k}`) }))}
            />
          </div>
          {motif && (
            <div className="space-y-2">
              <SectionHeading>{t("birth.patternColorHeading")}</SectionHeading>
              <div className="flex flex-wrap gap-2 items-center">
                <button
                  type="button"
                  onClick={() => update({ patternColor: "auto" })}
                  aria-pressed={child.patternColor === "auto"}
                  className={cn(
                    "h-8 px-3 rounded-full border text-[11px] transition",
                    child.patternColor === "auto" ? "ring-2 ring-primary ring-offset-2 ring-offset-card border-transparent" : "border-border",
                  )}
                >
                  {t("birth.patternColorAuto")}
                </button>
                {CLOTHS.filter((k) => k !== child.cloth).map((k) => (
                  <Swatch
                    key={k}
                    color={CLOTH[k]}
                    label={t(`birth.color.${k}`)}
                    selected={child.patternColor === k}
                    onClick={() => update({ patternColor: k })}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Liten bild av barnet i en pose, ritad av samma verktyg som tavlan. */
function PoseThumb({
  child,
  pose,
  style,
  bg,
  solid,
  ownWash,
  uid,
}: {
  child: BirthChild;
  pose: BirthPose;
  style: FigureStyle;
  bg: string;
  solid?: string;
  ownWash?: WashKey;
  uid: string;
}) {
  const svg = useMemo(() => {
    const fig = figureDrawing({ ...lookToFigure({ ...child, pose }), ...(solid ? { solid } : {}), ...(ownWash ? { ownWash } : {}) }, style, bg, true);
    const { defs, group } = figureSvg(fig, uid);
    const pad = 40;
    const top = -fig.headroom - pad;
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${fig.minx - pad} ${top} ${fig.maxx - fig.minx + 2 * pad} ${1000 - top + pad}" ` +
      `width="100%" height="100%">${defs ? `<defs>${defs}</defs>` : ""}${group}</svg>`
    );
  }, [child, pose, style, bg, solid, ownWash, uid]);
  return <div className="h-full w-full" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function BirthPoseSection() {
  const { t } = useTranslation();
  const { child, index, update } = useActiveChild();
  const children = useBirthStore((s) => s.children);
  const { style, bg, solid, ownWash } = useBirthLayout();
  // Från sidan finns bara vänster och höger; rakt fram blir åt vänster.
  const line = isLineArt(style);
  const handInHand = isBirthHandInHand(children);
  return (
    <div className="space-y-5">
      <HandInHandToggle />
      {!handInHand && (
        <>
          <ChildTabs />
          <div className="space-y-2">
            <SectionHeading>{t("birth.poseHeading")}</SectionHeading>
            <div className="grid grid-cols-4 gap-2" role="group" aria-label={t("birth.poseHeading")}>
              {POSES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => update({ pose: p })}
                  aria-pressed={child.pose === p}
                  className={cn(
                    "rounded-xl border overflow-hidden text-center transition",
                    child.pose === p ? "ring-2 ring-primary border-transparent" : "border-border hover:border-foreground/30",
                  )}
                >
                  <div className="aspect-[3/4] p-1.5" style={{ background: bg }}>
                    <PoseThumb child={child} pose={p} style={style} bg={bg} solid={solid} ownWash={ownWash} uid={`pose${index}${p}`} />
                  </div>
                  <div className="py-1.5 text-[11px] leading-tight">{t(`birth.pose.${p}`)}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <SectionHeading>{t("birth.gazeHeading")}</SectionHeading>
            <Choices
              label={t("birth.gazeHeading")}
              value={line && child.gaze === "center" ? "left" : child.gaze}
              onChange={(gaze) => update({ gaze })}
              options={(line ? SIDES : GAZES).map((k) => ({ value: k, label: t(`birth.gaze.${k}`) }))}
            />
          </div>
        </>
      )}
      <FitNotices />
    </div>
  );
}
