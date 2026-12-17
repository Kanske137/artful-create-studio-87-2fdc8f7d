// Kundpanelen för barntavlorna: välj djur, mönster och färg. Miniatyrerna
// ritas av samma kod som tavlan (src/lib/kids).
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editorStore";
import { useLayerCanvas } from "./layers/useLayerCanvas";
import { applyKidsChoices, ensureKidsFonts } from "@/lib/kids/render-kids";
import { DESIGN_CHOICES } from "@/lib/kids/designs";
import { drawAnimal } from "@/lib/kids/animals";
import { drawLetter } from "@/lib/kids/letters";
import { KIDS_PALETTES } from "@/lib/kids/colors";
import { KIDS_PALETTE_IDS, type KidsAnimal, type KidsPaletteId, type KidsPattern } from "@/lib/kids/ids";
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
          <div className="grid grid-cols-5 gap-2">
            {PATTERNS.map((pt) => (
              <Choice key={pt} active={d.pattern === pt} label={t(`kids.patterns.${pt}`)} onClick={() => setKidsChoice(base.id, { pattern: pt })}>
                <PatternThumb pattern={pt} palette={d.palette} letter={letter} />
              </Choice>
            ))}
          </div>
        </div>
      )}
      <div className="space-y-2">
        <h3 className="text-sm font-medium">{t("kids.color")}</h3>
        <div className="grid grid-cols-6 gap-2">
          {KIDS_PALETTE_IDS.map((id) => {
            const p = KIDS_PALETTES[id];
            const active = d.palette === id;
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
                  style={{ background: `conic-gradient(${p.main} 0 50%, ${p.accent} 50% 75%, ${p.second} 75% 100%)`, boxShadow: `0 0 0 3px ${p.bg} inset` }}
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
