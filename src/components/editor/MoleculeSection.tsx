// Kundpanelen för molekyltavlan: välj molekyl (eller två) eller grundämne.
// Miniatyrerna ritas av samma kod som tavlan (src/lib/molecules).
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editorStore";
import { useLayerCanvas } from "./layers/useLayerCanvas";
import { MOLECULES } from "@/lib/molecules/data";
import { moleculeDefaultsWithChoice } from "@/lib/molecules/apply";
import { MOLECULE_LINES } from "@/lib/molecules/lines";
import { moleculeLangFor, moleculeName } from "@/lib/molecules/names";
import { drawMolecule, ensureMoleculeFonts, resolveMolecule } from "@/lib/molecules/render-molecule";
import { ELEMENTS } from "@/lib/elements/data";
import type { TemplateLayer } from "@/lib/template-schema";

type MoleculeLayer = Extract<TemplateLayer, { type: "molecule" }>;

function MoleculeThumb({ id }: { id: string }) {
  const ref = useLayerCanvas(
    (ctx, w, h) => {
      drawMolecule(ctx, resolveMolecule(id), { x: w * 0.04, y: h * 0.04, w: w * 0.92, h: h * 0.92 }, {
        mode: "skeletal",
        line: "#2B2A28",
        label: "#2B2A28",
        labelFont: "Montserrat",
        colors: { O: "#B4532A", N: "#2F5B8A" },
        lineW: 0.07,
      });
    },
    [id],
    () => ensureMoleculeFonts({ labelFont: "Montserrat", labelWeight: 500 } as MoleculeLayer["defaults"]),
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}

export function MoleculeSection() {
  const { t, i18n } = useTranslation();
  const templateLayers = useEditorStore((s) => s.templateLayers);
  const layerValues = useEditorStore((s) => s.layerValues);
  const setMoleculeChoice = useEditorStore((s) => s.setMoleculeChoice);
  // Prenumerera på stilbyte så att rätt lager visas.
  useEditorStore((s) => s.layoutId);
  useEditorStore((s) => s.orientation);
  const [slot, setSlot] = useState<1 | 2>(1);

  const layer = templateLayers().find((l): l is MoleculeLayer => l.type === "molecule");
  if (!layer) return null;
  const d = moleculeDefaultsWithChoice(layer, layerValues);
  const lang = moleculeLangFor(i18n.language);

  if (d.layout === "atom") {
    return (
      <div className="space-y-2">
        <h3 className="text-sm font-medium">{t("molecule.element")}</h3>
        <select
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          value={d.element}
          onChange={(e) => setMoleculeChoice(layer.id, { element: Number(e.target.value) })}
        >
          {ELEMENTS.map((el) => (
            <option key={el.z} value={el.z}>
              {`${el.z} · ${el.symbol} · ${el.names[lang] ?? el.names.sv}`}
            </option>
          ))}
        </select>
      </div>
    );
  }

  const current = d.layout === "pair" && slot === 2 ? d.molecule2 : d.molecule;
  const pick = (id: string) =>
    setMoleculeChoice(layer.id, d.layout === "pair" && slot === 2 ? { molecule2: id } : { molecule: id });
  const sorted = [...MOLECULES].sort((a, b) => moleculeName(a.id, lang).localeCompare(moleculeName(b.id, lang), lang));

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium">{t("molecule.choose")}</h3>
      {d.layout === "pair" && (
        <div className="grid grid-cols-2 gap-2">
          {([1, 2] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setSlot(n)}
              aria-pressed={slot === n}
              className={cn(
                "rounded-lg border px-3 py-2 text-sm transition text-left",
                slot === n ? "ring-2 ring-primary border-transparent" : "border-border hover:border-foreground/30",
              )}
            >
              <span className="block text-[11px] text-muted-foreground">{t(n === 1 ? "molecule.first" : "molecule.second")}</span>
              <span className="block font-medium truncate">{moleculeName(n === 1 ? d.molecule : d.molecule2, lang)}</span>
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        {sorted.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => pick(m.id)}
            aria-pressed={current === m.id}
            className={cn(
              "rounded-xl border bg-background overflow-hidden text-left transition",
              current === m.id ? "ring-2 ring-primary border-transparent" : "border-border hover:border-foreground/30",
            )}
          >
            <div className="aspect-square bg-muted/40 p-1">
              <MoleculeThumb id={m.id} />
            </div>
            <div className="px-1.5 pb-1.5 pt-1 text-center">
              <span className="block truncate text-[11px] font-medium">{moleculeName(m.id, lang)}</span>
              <span className="block text-[10px] leading-tight text-muted-foreground">{MOLECULE_LINES[m.id]?.[lang]}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
