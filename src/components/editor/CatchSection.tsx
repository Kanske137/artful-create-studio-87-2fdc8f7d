// Kundpanelen för Fångsttavlan: välj fisk och fyll i vikt, längd, datum, plats
// och fiskarens namn. Panelen visar bara fälten som stilen använder (Måttbandet
// behöver till exempel inget namn), och tavlan ritas om direkt. Säsongens
// fångster tar flera fångster.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, X } from "lucide-react";
import { useEditorStore } from "@/stores/editorStore";
import type { CatchEntry } from "@/lib/template-schema";
import { catchFieldsUsed, catchState, type CatchLayer } from "@/lib/nature/apply";
import { CATCH_FISH } from "@/lib/nature/catch";
import { speciesLangFor } from "@/lib/nature/species";

const inputCls = "min-w-0 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm";

/** "11,4" och "11.4" → 11.4; tomt eller ogiltigt → undefined. */
function parseNumber(v: string): number | undefined {
  const n = Number(v.replace(",", ".").replace(/\s/g, ""));
  return v.trim() && Number.isFinite(n) && n > 0 ? Math.min(n, 500) : undefined;
}

function NumberField({ value, onChange, label, unit }: { value: number | undefined; onChange: (v: number | undefined) => void; label: string; unit: string }) {
  // Kunden skriver fritt (även "11,"); värdet sparas när det går att läsa.
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (value !== undefined ? String(value).replace(".", ",") : "");
  return (
    <label className="block text-xs text-muted-foreground">
      {label}
      <span className="mt-1 flex items-center gap-1.5">
        <input
          className={inputCls}
          inputMode="decimal"
          value={shown}
          onChange={(e) => {
            setDraft(e.target.value);
            onChange(parseNumber(e.target.value));
          }}
          onBlur={() => setDraft(null)}
        />
        <span className="text-sm text-foreground">{unit}</span>
      </span>
    </label>
  );
}

export function CatchSection() {
  const { t, i18n } = useTranslation();
  const templateLayers = useEditorStore((s) => s.templateLayers);
  const layerValues = useEditorStore((s) => s.layerValues);
  const setCatch = useEditorStore((s) => s.setCatch);
  // Prenumerera på stilbyte så att rätt lager och fält visas.
  useEditorStore((s) => s.layoutId);
  useEditorStore((s) => s.orientation);
  const lang = speciesLangFor(i18n.language);

  const layers = templateLayers();
  const catchLayers = layers.filter((l): l is CatchLayer => l.type === "catch" && l.defaults.customerChoices !== false);
  if (!catchLayers.length) return null;
  const state = catchState(layers, layerValues);
  if (!state) return null;
  const { catches, angler, max } = state;
  const fields = catchFieldsUsed(layers);
  const ids = catchLayers.map((l) => l.id);
  const save = (next: CatchEntry[], name = angler) => setCatch(ids, next.length ? next : [{ species: "gadda" }], name);
  const update = (i: number, patch: Partial<CatchEntry>) => save(catches.map((c, k) => (k === i ? { ...c, ...patch } : c)));
  const remove = (i: number) => save(catches.filter((_, k) => k !== i));
  const fishOptions = [...CATCH_FISH].sort((a, b) => a.names[lang].localeCompare(b.names[lang], i18n.language));

  return (
    <div className="space-y-3 rounded-xl" data-layer-id={ids[0]}>
      <div>
        <h3 className="text-sm font-medium">{t(max === 1 ? "catch.titleOne" : "catch.title")}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{t(max === 1 ? "catch.hintOne" : "catch.hint", { count: max })}</p>
      </div>
      {fields.has("angler") && (
        <label className="block text-xs text-muted-foreground">
          {t("catch.angler")}
          <input className={`${inputCls} mt-1`} value={angler} maxLength={40} placeholder={t("catch.anglerPlaceholder")} onChange={(e) => save(catches, e.target.value)} />
        </label>
      )}
      <ul className="space-y-3">
        {catches.map((c, i) => {
          const hidden = i >= max;
          return (
            <li key={i} className={`space-y-2 ${max > 1 ? "rounded-lg border border-border p-2.5" : ""} ${hidden ? "opacity-50" : ""}`}>
              <div className="flex items-center gap-2">
                <select
                  className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2 py-2 text-sm"
                  value={c.species}
                  aria-label={t("catch.fishLabel", { n: i + 1 })}
                  onChange={(e) => update(i, { species: e.target.value })}
                >
                  {fishOptions.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.names[lang]}
                    </option>
                  ))}
                </select>
                {catches.length > 1 && (
                  <button
                    type="button"
                    className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    aria-label={t("catch.remove", { n: i + 1 })}
                    onClick={() => remove(i)}
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              {(fields.has("weight") || fields.has("length")) && (
                <div className="grid grid-cols-2 gap-2">
                  {fields.has("weight") && <NumberField label={t("catch.weight")} unit="kg" value={c.weight} onChange={(v) => update(i, { weight: v })} />}
                  {fields.has("length") && <NumberField label={t("catch.length")} unit="cm" value={c.length} onChange={(v) => update(i, { length: v })} />}
                </div>
              )}
              {fields.has("date") && (
                <label className="block text-xs text-muted-foreground">
                  {t("catch.date")}
                  <input
                    type="date"
                    className={`${inputCls} mt-1`}
                    value={c.date ?? ""}
                    onChange={(e) => update(i, { date: /^\d{4}-\d{2}-\d{2}$/.test(e.target.value) ? e.target.value : undefined })}
                  />
                </label>
              )}
              {fields.has("place") && (
                <label className="block text-xs text-muted-foreground">
                  {t("catch.place")}
                  <input className={`${inputCls} mt-1`} value={c.place ?? ""} maxLength={60} placeholder={t("catch.placePlaceholder")} onChange={(e) => update(i, { place: e.target.value })} />
                </label>
              )}
            </li>
          );
        })}
      </ul>
      {catches.length > max && <p className="text-xs text-muted-foreground">{t("catch.tooMany", { count: max })}</p>}
      {max > 1 && catches.length < max && (
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-2 text-sm hover:bg-muted"
          onClick={() => save([...catches, { species: catches[catches.length - 1]?.species ?? "gadda" }])}
        >
          <Plus className="h-4 w-4" />
          {t("catch.add")}
        </button>
      )}
    </div>
  );
}
