// Kundpanelen för anatomitavlorna. Visar bara det stilen låter kunden välja:
// motivet, namnen på delarna (latin, kundens språk eller inga), egna
// etiketter, texten runt medaljongen, personerna (namn, ålder och ögonfärg)
// eller pulsen. Tavlan ritas om direkt.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, X } from "lucide-react";
import { useEditorStore } from "@/stores/editorStore";
import type { AnatomyPerson } from "@/lib/template-schema";
import { anatomyFields, anatomyState, type AnatomyLayer } from "@/lib/anatomy/apply";
import { ageFrom, ageIn, ageUnitFor, BPM_UNIT, EYE_COLORS, MOTIF_TEXT, OWN_DEFAULTS, ownLabelsFor, type AgeUnit } from "@/lib/anatomy/labels";
import { shownMotif, shownPeople } from "@/lib/anatomy/render-anatomy";
import { speciesLangFor } from "@/lib/nature/species";
import { EyeColorPicker } from "./EyeColorPicker";

const inputCls = "min-w-0 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm";
const iconBtn = "shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground";
const chip = (on: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted"}`;

const AGE_MAX: Record<AgeUnit, number> = { years: 110, months: 24, weeks: 104 };

/** Byter motivets latinska namn (som eget ord) mot [[latin]], så att texten följer med vid motivbyte. */
function withLatinToken(text: string, latin: string): string {
  const esc = latin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(new RegExp(`(^|[^\\p{L}])${esc}(?![\\p{L}])`, "u"), (_, pre: string) => `${pre}[[latin]]`);
}

/** Ett heltal som kunden skriver fritt; sparas när det går att läsa. */
function IntField({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      className={inputCls}
      inputMode="numeric"
      aria-label={label}
      value={draft ?? String(value)}
      onChange={(e) => {
        setDraft(e.target.value);
        const n = parseInt(e.target.value.replace(/\s/g, ""), 10);
        if (Number.isFinite(n) && n >= min && n <= max) onChange(n);
      }}
      onBlur={() => setDraft(null)}
    />
  );
}

function AgeField({ person, onChange }: { person: AnatomyPerson; onChange: (patch: Partial<AnatomyPerson>) => void }) {
  const { t } = useTranslation();
  const age = person.age ?? 34;
  const unit = person.ageUnit ?? ageUnitFor(age);
  return (
    <div className="block text-xs text-muted-foreground">
      {t("anatomy.age")}
      <span className="mt-1 flex items-center gap-1.5">
        <IntField
          value={ageIn(age, unit)}
          min={unit === "years" ? 0 : 1}
          max={AGE_MAX[unit]}
          label={t("anatomy.age")}
          onChange={(v) => onChange({ age: ageFrom(v, unit), ageUnit: unit })}
        />
        <select
          className="shrink-0 rounded-lg border border-border bg-background px-2 py-2 text-sm text-foreground"
          value={unit}
          aria-label={t("anatomy.ageUnit")}
          onChange={(e) => {
            const u = e.target.value as AgeUnit;
            // Samma tal i den nya enheten (2 år → 2 månader), inom gränserna.
            const v = Math.max(u === "years" ? 0 : 1, Math.min(AGE_MAX[u], ageIn(age, unit)));
            onChange({ age: ageFrom(v, u), ageUnit: u });
          }}
        >
          {(["years", "months", "weeks"] as AgeUnit[]).map((u) => (
            <option key={u} value={u}>
              {t(`anatomy.units.${u}`)}
            </option>
          ))}
        </select>
      </span>
    </div>
  );
}

/** Handens kön: båda valen syns alltid, och det förvalda är markerat. Barn och
 *  ungdomar heter pojke och flicka, vuxna man och kvinna. */
function SexField({ person, onChange }: { person: AnatomyPerson; onChange: (patch: Partial<AnatomyPerson>) => void }) {
  const { t } = useTranslation();
  const child = (person.age ?? 34) < 18;
  return (
    <div className="block text-xs text-muted-foreground">
      {t("anatomy.sexTitle")}
      <div className="mt-1 flex flex-wrap gap-1.5" role="radiogroup" aria-label={t("anatomy.sexTitle")}>
        {([false, true] as const).map((female) => (
          <button key={String(female)} type="button" role="radio" aria-checked={!!person.female === female} className={chip(!!person.female === female)} onClick={() => onChange({ female })}>
            {t(`anatomy.sex.${child ? (female ? "girl" : "boy") : female ? "woman" : "man"}`)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AnatomySection() {
  const { t, i18n } = useTranslation();
  const templateLayers = useEditorStore((s) => s.templateLayers);
  const layerValues = useEditorStore((s) => s.layerValues);
  const setAnatomy = useEditorStore((s) => s.setAnatomy);
  // Prenumerera på stilbyte så att rätt lager och fält visas.
  useEditorStore((s) => s.layoutId);
  useEditorStore((s) => s.orientation);
  const lang = speciesLangFor(i18n.language);

  const layers = templateLayers();
  const anatomyLayers = layers.filter((l): l is AnatomyLayer => l.type === "anatomy" && l.defaults.customerChoices !== false);
  if (!anatomyLayers.length) return null;
  const state = anatomyState(layers, layerValues, lang);
  if (!state) return null;
  const d = state.merged;
  const f = anatomyFields(d);
  const ids = anatomyLayers.map((l) => l.id);
  const motif = shownMotif(d);
  const latin = MOTIF_TEXT[motif].latin;
  const noMotif = d.noMotif && d.allowNoMotif;

  // Personerna: alla som stilen visar (minst så många som stilen kräver).
  const pf = f.people;
  const people: AnatomyPerson[] = pf ? (d.kind === "wreath" ? [d.people[0] ?? { eye: "blue" }] : pf.fixed ? shownPeople(d) : d.people.slice(0, 6)) : [];
  const savePeople = (next: AnatomyPerson[]) => {
    // Stilar med ett givet antal (en hand, två ögon, kransen) behåller resten av
    // listan, så att familjen finns kvar om kunden byter tillbaka stil.
    const full = pf?.fixed ? [...next, ...d.people.slice(next.length)] : next;
    setAnatomy(ids, { people: full.length ? full : [{}] });
  };
  const updatePerson = (i: number, patch: Partial<AnatomyPerson>) => savePeople(people.map((p, k) => (k === i ? { ...p, ...patch } : p)));
  const removePerson = (i: number) => savePeople(people.filter((_, k) => k !== i));
  const addPerson = () => savePeople([...people, pf?.eye ? { name: "", eye: EYE_COLORS[people.length % EYE_COLORS.length] } : { name: "", age: 10 }]);

  const own = f.own > 0 ? ownLabelsFor(motif, d.ownLabels, lang) : [];
  const ownExamples = OWN_DEFAULTS[motif]?.[lang] ?? [];
  const personTitle = (i: number) => {
    if (d.kind === "xray" && d.arrangement === "reach") return t(i === 0 ? "anatomy.reachAdult" : "anatomy.reachBaby");
    if (d.kind === "iris" && d.arrangement === "duo") return t("anatomy.eyeN", { n: i + 1 });
    return t("anatomy.person", { n: i + 1 });
  };

  return (
    <div className="space-y-5">
      {f.motifs.length > 1 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">{t("anatomy.motifTitle")}</h3>
          <div className="flex flex-wrap gap-2">
            {f.motifs.map((m) => (
              <button key={m} type="button" className={chip(!noMotif && motif === m)} onClick={() => setAnatomy(ids, { motif: m, noMotif: false })}>
                {t(`anatomy.motifs.${m}`)}
              </button>
            ))}
            {f.noMotif && (
              <button type="button" className={chip(noMotif)} onClick={() => setAnatomy(ids, { noMotif: true })}>
                {t("anatomy.noMotif")}
              </button>
            )}
          </div>
        </div>
      )}

      {f.labels && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">{t("anatomy.labelsTitle")}</h3>
          <div className="flex flex-wrap gap-2">
            {(["latin", "local", "none"] as const).map((m) => (
              <button key={m} type="button" className={chip(d.labels === m)} onClick={() => setAnatomy(ids, { labels: m })}>
                {t(`anatomy.labels.${m}`)}
              </button>
            ))}
          </div>
        </div>
      )}

      {f.own > 0 && (
        <div className="space-y-2">
          <div>
            <h3 className="text-sm font-medium">{t("anatomy.ownTitle")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{t("anatomy.ownHint")}</p>
          </div>
          <ol className="space-y-1.5">
            {own.map((v, i) => (
              <li key={i} className="flex items-center gap-1.5">
                <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{i + 1}.</span>
                <input
                  className={inputCls}
                  value={v}
                  maxLength={32}
                  placeholder={ownExamples[i] ?? ""}
                  aria-label={t("anatomy.ownLabel", { n: i + 1 })}
                  onChange={(e) => setAnatomy(ids, { ownLabels: own.map((s, k) => (k === i ? e.target.value : s)) })}
                />
              </li>
            ))}
          </ol>
          <button type="button" className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground" onClick={() => setAnatomy(ids, { ownLabels: own.map(() => "") })}>
            {t("anatomy.ownClear")}
          </button>
        </div>
      )}

      {f.ring && (
        <div className="space-y-2 rounded-xl" data-layer-id={`${ids[0]}:ring`}>
          <h3 className="text-sm font-medium">{t("anatomy.ringTitle")}</h3>
          {(["ringTop", "ringBottom"] as const).map((k) => (
            <label key={k} className="block text-xs text-muted-foreground">
              {t(`anatomy.${k}`)}
              <input
                className={`${inputCls} mt-1`}
                maxLength={60}
                // Motivets latinska namn visas som text; byter kunden motiv följer namnet med.
                value={d[k].replace(/\[\[latin\]\]/g, latin)}
                onChange={(e) => setAnatomy(ids, { [k]: withLatinToken(e.target.value, latin) })}
              />
            </label>
          ))}
        </div>
      )}

      {pf && (
        <div className="space-y-2 rounded-xl" data-layer-id={`${ids[0]}:people`}>
          <div>
            <h3 className="text-sm font-medium">{t(d.kind === "xray" ? (pf.max > 1 ? "anatomy.handsTitle" : "anatomy.handTitle") : pf.max > 1 ? "anatomy.eyesTitle" : "anatomy.eyeTitle")}</h3>
            {pf.age && <p className="mt-1 text-xs text-muted-foreground">{t("anatomy.handsHint")}</p>}
            {!pf.fixed && <p className="mt-1 text-xs text-muted-foreground">{t("anatomy.peopleHint", { count: pf.max })}</p>}
          </div>
          <ul className="space-y-2">
            {people.map((p, i) => (
              <li key={i} className={`space-y-2 ${people.length > 1 ? "rounded-lg border border-border p-2.5" : ""}`}>
                {people.length > 1 && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium">{personTitle(i)}</span>
                    {!pf.fixed && people.length > 1 && (
                      <button type="button" className={iconBtn} aria-label={t("anatomy.remove", { n: i + 1 })} onClick={() => removePerson(i)}>
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}
                {pf.name && (
                  <label className="block text-xs text-muted-foreground">
                    {t("anatomy.name")}
                    <input className={`${inputCls} mt-1`} value={p.name ?? ""} maxLength={24} placeholder={t("anatomy.namePlaceholder")} onChange={(e) => updatePerson(i, { name: e.target.value })} />
                  </label>
                )}
                {pf.age && (
                  <>
                    <AgeField person={p} onChange={(patch) => updatePerson(i, patch)} />
                    <SexField person={p} onChange={(patch) => updatePerson(i, patch)} />
                  </>
                )}
                {pf.eye && <EyeColorPicker person={p} lang={lang} named={d.kind === "iris" && d.arrangement === "grid"} onChange={(patch) => updatePerson(i, patch)} />}
              </li>
            ))}
          </ul>
          {!pf.fixed && people.length < pf.max && (
            <button type="button" className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-2 text-sm hover:bg-muted" onClick={addPerson}>
              <Plus className="h-4 w-4" />
              {t("anatomy.add")}
            </button>
          )}
        </div>
      )}

      {f.bpm && (
        <div className="space-y-2 rounded-xl" data-layer-id={`${ids[0]}:bpm`}>
          <div>
            <h3 className="text-sm font-medium">{t("anatomy.bpmTitle")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{t("anatomy.bpmHint")}</p>
          </div>
          <span className="flex items-center gap-1.5">
            <IntField value={d.bpm} min={30} max={220} label={t("anatomy.bpmTitle")} onChange={(v) => setAnatomy(ids, { bpm: v })} />
            <span className="shrink-0 text-sm">{BPM_UNIT[lang]}</span>
          </span>
        </div>
      )}
    </div>
  );
}
