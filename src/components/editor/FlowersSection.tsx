// Kundpanelen för födelseblommor: skriv namnen och välj varje persons
// födelsemånad. Varje månad har sin blomma (src/lib/nature/birth-flowers.ts),
// och tavlan ritas om direkt. Tavla med landskapsblomma använder samma panel,
// men kunden väljer landskap (src/lib/nature/landskap.ts) i stället för månad.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, X } from "lucide-react";
import { useEditorStore } from "@/stores/editorStore";
import type { FlowerPerson } from "@/lib/template-schema";
import { flowersPeople, type FlowersLayer } from "@/lib/nature/apply";
import { BIRTH_FLOWERS } from "@/lib/nature/birth-flowers";
import { LANDSKAP } from "@/lib/nature/landskap";
import { capitalize, monthName } from "@/lib/nature/format";
import { speciesLangFor } from "@/lib/nature/species";

export function FlowersSection() {
  const { t, i18n } = useTranslation();
  const templateLayers = useEditorStore((s) => s.templateLayers);
  const layerValues = useEditorStore((s) => s.layerValues);
  const setFlowersPeople = useEditorStore((s) => s.setFlowersPeople);
  // Prenumerera på stilbyte så att rätt lager visas.
  useEditorStore((s) => s.layoutId);
  useEditorStore((s) => s.orientation);
  // Senast tillagda raden får fokus.
  const [focusIdx, setFocusIdx] = useState<number | null>(null);
  const lang = speciesLangFor(i18n.language);

  const layers = templateLayers();
  const flowerLayers = layers.filter((l): l is FlowersLayer => l.type === "flowers" && l.defaults.customerChoices !== false);
  const first = flowerLayers[0];
  if (!first) return null;
  const people = flowersPeople(layers, layerValues) ?? first.defaults.people;
  const max = first.defaults.maxPeople;
  const region = first.defaults.source === "region";
  const k = region ? "landskap" : "flowers";
  const ids = flowerLayers.map((l) => l.id);
  const save = (next: FlowerPerson[]) => setFlowersPeople(ids, next.length ? next : [{ name: "", month: 1 }]);
  const update = (i: number, patch: Partial<FlowerPerson>) => save(people.map((p, k) => (k === i ? { ...p, ...patch } : p)));
  const remove = (i: number) => save(people.filter((_, k) => k !== i));
  const addPerson = () => {
    setFocusIdx(people.length);
    save([...people, region ? { name: "", month: 1, region: "uppland" } : { name: "", month: 1 }]);
  };

  return (
    <div className="space-y-3 rounded-xl" data-layer-id={first.id}>
      <div>
        <h3 className="text-sm font-medium">{t(max === 1 ? `${k}.titleOne` : `${k}.title`)}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{t(max === 1 ? `${k}.hintOne` : `${k}.hint`)}</p>
      </div>
      <ul className="space-y-2">
        {people.map((p, i) => {
          const hidden = i >= max;
          return (
            <li key={i} className={hidden ? "opacity-50" : undefined}>
              <div className="flex items-center gap-2">
                {!(region && max === 1) && (
                <input
                  className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  value={p.name}
                  maxLength={40}
                  placeholder={t("flowers.namePlaceholder")}
                  aria-label={t("flowers.nameLabel", { n: i + 1 })}
                  autoFocus={focusIdx === i}
                  onChange={(e) => update(i, { name: e.target.value })}
                />
                )}
                {region ? (
                  <select
                    className={`${max === 1 ? "w-full" : "w-[52%]"} rounded-lg border border-border bg-background px-2 py-2 text-sm`}
                    value={p.region ?? "narke"}
                    aria-label={t("landskap.regionLabel", { n: i + 1 })}
                    onChange={(e) => update(i, { region: e.target.value })}
                  >
                    {LANDSKAP.map((l) => (
                      <option key={l.id} value={l.id}>
                        {`${l.name} – ${l.flowerNames[lang]}`}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    className="w-[46%] rounded-lg border border-border bg-background px-2 py-2 text-sm"
                    value={p.month}
                    aria-label={t("flowers.monthLabel", { n: i + 1 })}
                    onChange={(e) => update(i, { month: Number(e.target.value) })}
                  >
                    {BIRTH_FLOWERS.map((f) => (
                      <option key={f.month} value={f.month}>
                        {`${capitalize(monthName(f.month, lang), lang)} – ${f.names[lang]}`}
                      </option>
                    ))}
                  </select>
                )}
                {people.length > 1 && (
                  <button
                    type="button"
                    className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    aria-label={t("flowers.remove", { n: i + 1 })}
                    onClick={() => remove(i)}
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {people.length > max && <p className="text-xs text-muted-foreground">{t("flowers.tooMany", { count: max })}</p>}
      {max > 1 && people.length < max && (
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-2 text-sm hover:bg-muted"
          onClick={addPerson}
        >
          <Plus className="h-4 w-4" />
          {t("flowers.add")}
        </button>
      )}
      {max > 1 && people.length >= max && people.length <= max && (
        <p className="text-xs text-muted-foreground">{t("flowers.max", { count: max })}</p>
      )}
    </div>
  );
}
