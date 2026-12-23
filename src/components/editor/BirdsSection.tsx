// Kundpanelen för Fågelplanschen: välj fåglarna (upp till stilens antal) och
// ordningen. På grenen (Familjen på grenen) skriver kunden också ett namn per
// fågel och kan göra barnens fåglar mindre. Tavlan ritas om direkt.
import { useTranslation } from "react-i18next";
import { ArrowUp, Plus, X } from "lucide-react";
import { useEditorStore } from "@/stores/editorStore";
import type { BirdEntry } from "@/lib/template-schema";
import { birdsState, type BirdsLayer } from "@/lib/nature/apply";
import { GARDEN_BIRDS } from "@/lib/nature/garden-birds";
import { speciesLangFor } from "@/lib/nature/species";

const inputCls = "min-w-0 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm";
const iconBtn = "shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground";

export function BirdsSection() {
  const { t, i18n } = useTranslation();
  const templateLayers = useEditorStore((s) => s.templateLayers);
  const layerValues = useEditorStore((s) => s.layerValues);
  const setBirds = useEditorStore((s) => s.setBirds);
  // Prenumerera på stilbyte så att rätt lager och fält visas.
  useEditorStore((s) => s.layoutId);
  useEditorStore((s) => s.orientation);
  const lang = speciesLangFor(i18n.language);

  const layers = templateLayers();
  const birdLayers = layers.filter((l): l is BirdsLayer => l.type === "birds" && l.defaults.customerChoices !== false);
  if (!birdLayers.length) return null;
  const state = birdsState(layers, layerValues);
  if (!state) return null;
  const { birds, max, named } = state;
  const ids = birdLayers.map((l) => l.id);
  const save = (next: BirdEntry[]) => setBirds(ids, next.length ? next : [{ species: "talgoxe" }]);
  const update = (i: number, patch: Partial<BirdEntry>) => save(birds.map((b, k) => (k === i ? { ...b, ...patch } : b)));
  const remove = (i: number) => save(birds.filter((_, k) => k !== i));
  const moveUp = (i: number) => save(birds.map((b, k) => (k === i - 1 ? birds[i]! : k === i ? birds[i - 1]! : b)));
  const options = [...GARDEN_BIRDS].sort((a, b) => a.names[lang].localeCompare(b.names[lang], i18n.language));
  // En ny fågel: den första i listan som inte redan finns på tavlan.
  const nextSpecies = () => options.find((o) => !birds.some((b) => b.species === o.id))?.id ?? options[0]!.id;

  return (
    <div className="space-y-3 rounded-xl" data-layer-id={ids[0]}>
      <div>
        <h3 className="text-sm font-medium">{t("birds.title")}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{t(named ? "birds.hintBranch" : "birds.hint", { count: max })}</p>
      </div>
      <ul className="space-y-2">
        {birds.map((b, i) => {
          const hidden = i >= max;
          return (
            <li key={i} className={`space-y-2 ${named ? "rounded-lg border border-border p-2.5" : ""} ${hidden ? "opacity-50" : ""}`}>
              <div className="flex items-center gap-1.5">
                <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{i + 1}.</span>
                <select
                  className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2 py-2 text-sm"
                  value={b.species}
                  aria-label={t("birds.birdLabel", { n: i + 1 })}
                  onChange={(e) => update(i, { species: e.target.value })}
                >
                  {options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.names[lang]}
                    </option>
                  ))}
                </select>
                {i > 0 && (
                  <button type="button" className={iconBtn} aria-label={t("birds.up", { n: i + 1 })} onClick={() => moveUp(i)}>
                    <ArrowUp className="h-4 w-4" />
                  </button>
                )}
                {birds.length > 1 && (
                  <button type="button" className={iconBtn} aria-label={t("birds.remove", { n: i + 1 })} onClick={() => remove(i)}>
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              {named && (
                <div className="space-y-2 pl-6">
                  <label className="block text-xs text-muted-foreground">
                    {t("birds.name")}
                    <input
                      className={`${inputCls} mt-1`}
                      value={b.name ?? ""}
                      maxLength={40}
                      placeholder={t("birds.namePlaceholder")}
                      onChange={(e) => update(i, { name: e.target.value })}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <input type="checkbox" className="h-4 w-4" checked={!!b.small} onChange={(e) => update(i, { small: e.target.checked || undefined })} />
                    {t("birds.small")}
                  </label>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {birds.length > max && <p className="text-xs text-muted-foreground">{t("birds.tooMany", { count: max })}</p>}
      {birds.length < max && (
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-2 text-sm hover:bg-muted"
          onClick={() => save([...birds, { species: nextSpecies() }])}
        >
          <Plus className="h-4 w-4" />
          {t("birds.add")}
        </button>
      )}
    </div>
  );
}
