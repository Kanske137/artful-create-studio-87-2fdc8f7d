// Kundpanelen för barntavlorna: välj djur, mönster och färg. Miniatyrerna
// ritas av samma kod som tavlan (src/lib/kids).
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editorStore";
import { useLayerCanvas } from "./layers/useLayerCanvas";
import { applyKidsChoices, ensureKidsFonts } from "@/lib/kids/render-kids";
import { DESIGN_CHOICES, SIBLING_PALETTES } from "@/lib/kids/designs";
import { drawAnimal } from "@/lib/kids/animals";
import { drawLetter } from "@/lib/kids/letters";
import { KIDS_PALETTES } from "@/lib/kids/colors";
import { KIDS_MIXED, KIDS_PALETTE_IDS, type KidsAnimal, type KidsPaletteChoice, type KidsPaletteId, type KidsPattern, type KidsPatternChoice } from "@/lib/kids/ids";
import type { TemplateLayer } from "@/lib/template-schema";

type KidsLayer = Extract<TemplateLayer, { type: "kids" }>;

const PATTERNS: KidsPattern[] = ["flowers", "stripes", "dots", "watercolor", "solid"];

function AnimalThumb({ animal, palette }: { animal: KidsAnimal; palette: KidsPaletteId }) {
  const ref = useLayerCanvas(
    (ctx, w, h) => {
      const p = KIDS_PALETTES[palette];
      ctx.clearRect(0, 0, w, h);
      drawAnimal(ctx, animal, w / 2, h * 0.94, h * (animal === "val" ? 0.7 : 0.86), p, { pxPerMm: 2, shadow: false });
    },
    [animal, palette],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}

function PatternThumb({ pattern, palette, letter }: { pattern: KidsPattern; palette: KidsPaletteId; letter: string }) {
  const ref = useLayerCanvas(
    async (ctx, w, h) => {
      await ensureKidsFonts();
      ctx.clearRect(0, 0, w, h);
      drawLetter(ctx, letter, { x: w * 0.1, y: h * 0.08, w: w * 0.8, h: h * 0.84 }, {
        fill: pattern,
        palette: KIDS_PALETTES[palette],
        seed: 3,
        pxPerMm: 2,
      });
    },
    [pattern, palette, letter],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}

/** "Blandat": fyra små bokstäver med var sitt mönster. */
function MixedThumb({ palette, letter }: { palette: KidsPaletteId; letter: string }) {
  const ref = useLayerCanvas(
    async (ctx, w, h) => {
      await ensureKidsFonts();
      ctx.clearRect(0, 0, w, h);
      const p = KIDS_PALETTES[palette];
      PATTERNS.slice(0, 4).forEach((fill, i) => {
        const x = w * (i % 2 ? 0.52 : 0.08);
        const y = h * (i < 2 ? 0.07 : 0.53);
        drawLetter(ctx, letter, { x, y, w: w * 0.4, h: h * 0.4 }, {
          fill,
          palette: i % 2 ? { ...p, main: p.accent } : p,
          seed: 3 + i,
          pxPerMm: 2,
        });
      });
    },
    [palette, letter],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}

function Choice({ active, label, onClick, children }: { active: boolean; label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-xl border bg-background overflow-hidden text-left transition",
        active ? "ring-2 ring-primary border-transparent" : "border-border hover:border-foreground/30",
      )}
    >
      <div className="aspect-square bg-muted/40 p-1">{children}</div>
      <div className="px-1.5 py-1 text-[11px] font-medium truncate text-center">{label}</div>
    </button>
  );
}

export function KidsSection() {
  const { t } = useTranslation();
  const templateLayers = useEditorStore((s) => s.templateLayers);
  const layerValues = useEditorStore((s) => s.layerValues);
  const setKidsChoice = useEditorStore((s) => s.setKidsChoice);
  // Prenumerera på stilbyte så att rätt lager visas.
  useEditorStore((s) => s.layoutId);
  useEditorStore((s) => s.orientation);

  const base = templateLayers().find((l): l is KidsLayer => l.type === "kids");
  if (!base) return null;
  // Lagret med kundens val (samma som tavlan ritar).
  const layer = (applyKidsChoices([base], layerValues)[0] ?? base) as KidsLayer;
  const d = layer.defaults;
  const choices = DESIGN_CHOICES[d.design];
  const nameLayerId = d.sourceTextLayerId;
  const nameValue = nameLayerId ? layerValues[nameLayerId] : undefined;
  const nameText = nameValue && nameValue.kind === "text" ? nameValue.text : "";
  const letter = (nameText.trim().match(/\p{L}/u)?.[0] ?? "A").toLocaleUpperCase();
  // Motiv med flera bokstäver: "Blandat" (mallens utseende) eller ett mönster
  // som alla bokstäver får. Samma sak med syskonens färger.
  const patterns: KidsPatternChoice[] = choices.mixedPattern ? [KIDS_MIXED, ...PATTERNS] : PATTERNS;
  const activePattern: KidsPatternChoice = d.onePattern ? d.pattern : choices.mixedPattern ? KIDS_MIXED : choices.defaultPattern ?? d.pattern;
  const palettes: KidsPaletteChoice[] = choices.mixedPalette ? [KIDS_MIXED, ...KIDS_PALETTE_IDS] : [...KIDS_PALETTE_IDS];
  const activePalette: KidsPaletteChoice = choices.mixedPalette && !d.onePalette ? KIDS_MIXED : d.palette;

  return (
    <div className="space-y-5">
      {choices.animals.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">{t("kids.animal")}</h3>
          <div className="grid grid-cols-4 gap-2">
            {choices.animals.map((a) => (
              <Choice key={a} active={d.animal === a} label={t(`kids.animals.${a}`)} onClick={() => setKidsChoice(base.id, { animal: a })}>
                <AnimalThumb animal={a} palette={d.palette} />
              </Choice>
            ))}
          </div>
        </div>
      )}
      {choices.pattern && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">{t("kids.pattern")}</h3>
          <div className={cn("grid gap-2", patterns.length > 5 ? "grid-cols-3" : "grid-cols-5")}>
            {patterns.map((pt) => (
              <Choice key={pt} active={activePattern === pt} label={t(`kids.patterns.${pt}`)} onClick={() => setKidsChoice(base.id, { pattern: pt })}>
                {pt === KIDS_MIXED ? <MixedThumb palette={d.palette} letter={letter} /> : <PatternThumb pattern={pt} palette={d.palette} letter={letter} />}
              </Choice>
            ))}
          </div>
        </div>
      )}
      <div className="space-y-2">
        <h3 className="text-sm font-medium">{t("kids.color")}</h3>
        <div className={cn("grid gap-2", palettes.length > 6 ? "grid-cols-4" : "grid-cols-6")}>
          {palettes.map((id) => {
            const active = activePalette === id;
            const swatch =
              id === KIDS_MIXED
                ? `conic-gradient(${SIBLING_PALETTES.map((k, i) => `${k.main} ${i * 25}% ${(i + 1) * 25}%`).join(", ")})`
                : `conic-gradient(${KIDS_PALETTES[id].main} 0 50%, ${KIDS_PALETTES[id].accent} 50% 75%, ${KIDS_PALETTES[id].second} 75% 100%)`;
            const ring = KIDS_PALETTES[id === KIDS_MIXED ? d.palette : id].bg;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setKidsChoice(base.id, { palette: id })}
                aria-pressed={active}
                aria-label={t(`kids.palettes.${id}`)}
                title={t(`kids.palettes.${id}`)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl border p-1.5 transition",
                  active ? "ring-2 ring-primary border-transparent" : "border-border hover:border-foreground/30",
                )}
              >
                <span
                  className="block w-9 h-9 rounded-full border border-black/10"
                  style={{ background: swatch, boxShadow: `0 0 0 3px ${ring} inset` }}
                />
                <span className="text-[10px] leading-tight text-center">{t(`kids.palettes.${id}`)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
