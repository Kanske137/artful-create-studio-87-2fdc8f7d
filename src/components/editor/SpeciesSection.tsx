// Kundpanelen för faktaplanschen: välj art (blomma, fågel, fisk …). Bilderna
// ritas av samma kod som tavlan (src/lib/nature).
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editorStore";
import { useLayerCanvas } from "./layers/useLayerCanvas";
import { SPECIES, SPECIES_GROUPS, speciesLangFor, type Species, type SpeciesGroup } from "@/lib/nature/species";
import { drawFigure, placeFigure } from "@/lib/nature/figure";
import { shownSpeciesId, speciesAllowed, type SpeciesLayer } from "@/lib/nature/apply";

function SpeciesThumb({ s }: { s: Species }) {
  const ref = useLayerCanvas(
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const box = { x: w * 0.08, y: h * 0.08, w: w * 0.84, h: h * 0.84 };
      drawFigure(ctx, s, placeFigure(s, box, "color", "main"), { mode: "color", paper: "#F5F1E8", scale: w / 300 }, "main");
    },
    [s.id],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}

export function SpeciesSection() {
  const { t, i18n } = useTranslation();
  const templateLayers = useEditorStore((s) => s.templateLayers);
  const layerValues = useEditorStore((s) => s.layerValues);
  const setSpeciesChoice = useEditorStore((s) => s.setSpeciesChoice);
  // Prenumerera på stilbyte så att rätt lager visas.
  useEditorStore((s) => s.layoutId);
  useEditorStore((s) => s.orientation);
  const [group, setGroup] = useState<SpeciesGroup | "all">("all");
  const [query, setQuery] = useState("");
  const lang = speciesLangFor(i18n.language);

  const layers = templateLayers();
  const speciesLayers = layers.filter((l): l is SpeciesLayer => l.type === "species" && l.defaults.customerChoices !== false);
  const first = speciesLayers[0];
  const current = shownSpeciesId(layers, layerValues);

  const allowed = useMemo(() => (first ? SPECIES.filter((s) => speciesAllowed(first, s.id)) : []), [first]);
  const groups = SPECIES_GROUPS.filter((g) => allowed.some((s) => s.group === g));
  const q = query.trim().toLocaleLowerCase(i18n.language);
  const list = allowed
    .filter((s) => group === "all" || s.group === group)
    .filter((s) => !q || s.names[lang].toLocaleLowerCase(i18n.language).includes(q) || s.latin.toLowerCase().includes(q))
    .sort((a, b) => a.names[lang].localeCompare(b.names[lang], lang));

  if (!first) return null;
  const pick = (id: string) => setSpeciesChoice(speciesLayers.map((l) => l.id), id);

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium">{t("species.choose")}</h3>
      {groups.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="tablist">
          {(["all", ...groups] as const).map((g) => (
            <button
              key={g}
              type="button"
              role="tab"
              aria-selected={group === g}
              onClick={() => setGroup(g)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs transition",
                group === g ? "bg-foreground text-background border-transparent" : "border-border hover:border-foreground/30",
              )}
            >
              {t(`species.group.${g}`)}
            </button>
          ))}
        </div>
      )}
      <label className="relative block">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("species.search")}
          aria-label={t("species.search")}
          className="w-full rounded-lg border border-border bg-background pl-8 pr-3 py-2 text-sm"
        />
      </label>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("species.none")}</p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {list.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => pick(s.id)}
              aria-pressed={current === s.id}
              className={cn(
                "rounded-xl border bg-background overflow-hidden text-left transition",
                current === s.id ? "ring-2 ring-primary border-transparent" : "border-border hover:border-foreground/30",
              )}
            >
              <div className="aspect-square bg-[#F5F1E8]">
                <SpeciesThumb s={s} />
              </div>
              <div className="px-1.5 py-1 text-[11px] font-medium truncate text-center">{s.names[lang]}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
