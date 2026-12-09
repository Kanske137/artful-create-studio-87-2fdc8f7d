// Födelsetavlan: texterna på tavlan (namn och uppgiftsrader) på kundens språk.
// Textlagren med defaults.birthField fylls med dessa via useBirthTextSync.
import type { BirthChild } from "./types";

export type BirthLocale = "sv" | "da" | "fi" | "en" | "de" | "fr";

const INTL: Record<BirthLocale, string> = { sv: "sv-SE", da: "da-DK", fi: "fi-FI", en: "en-GB", de: "de-DE", fr: "fr-FR" };

export function birthLocale(lang: string | undefined): BirthLocale {
  const l = (lang ?? "sv").slice(0, 2).toLowerCase();
  return l === "da" || l === "fi" || l === "en" || l === "de" || l === "fr" ? l : "sv";
}

/** "3 480 g" (sv, fi, fr), "3.480 g" (da, de), "3,480 g" (en). */
export function formatWeight(g: number, loc: BirthLocale): string {
  return `${new Intl.NumberFormat(INTL[loc], { maximumFractionDigits: 0 }).format(Math.round(g))} g`;
}

/** "51 cm", "50,5 cm". */
export function formatLength(cm: number, loc: BirthLocale): string {
  return `${new Intl.NumberFormat(INTL[loc], { maximumFractionDigits: 1 }).format(Math.round(cm * 10) / 10)} cm`;
}

/** "12 mars 2026" på kundens språk. Tomt eller ogiltigt datum ⇒ "". */
export function formatBirthDate(iso: string, loc: BirthLocale): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return "";
  const [y, mo, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(y, mo - 1, day);
  // new Date rullar över (månad 13 ⇒ januari året efter): kräv samma datum tillbaka.
  if (d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== day) return "";
  return new Intl.DateTimeFormat(INTL[loc], { day: "numeric", month: "long", year: "numeric" }).format(d);
}

/** "kl. 04.12" (sv, da), "klo 4.12" (fi), "04:12" (en), "04:12 Uhr" (de), "04h12" (fr). */
export function formatBirthTime(hhmm: string, loc: BirthLocale): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return "";
  const h = Number(m[1]);
  const min = m[2]!;
  if (h > 23 || Number(min) > 59) return "";
  const hh = String(h).padStart(2, "0");
  switch (loc) {
    case "sv":
    case "da":
      return `kl. ${hh}.${min}`;
    case "fi":
      return `klo ${h}.${min}`;
    case "de":
      return `${hh}:${min} Uhr`;
    case "fr":
      return `${hh}h${min}`;
    default:
      return `${hh}:${min}`;
  }
}

const SEP = " · ";
const join = (parts: Array<string | null | undefined>) => parts.filter((p): p is string => !!p && !!p.trim()).join(SEP);

/** Namnraden: "Alva", "Alva & Elis" eller "Alva, Elis & Maja". */
export function birthNamesText(children: Pick<BirthChild, "name">[]): string {
  const names = children.map((c) => c.name.trim()).filter(Boolean);
  if (names.length <= 2) return names.join(" & ");
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

/** Uppgiftsraderna under namnet. Ett barn: datum och klockslag, vikt och
 *  längd, plats. Flera barn med samma datum (tvillingar, trillingar):
 *  gemensamt datum (och plats), sedan en rad per barn med namn, klockslag,
 *  vikt och längd. Syskon med olika datum får datumet på sin egen rad. */
export function birthDetailsText(
  children: Pick<BirthChild, "name" | "dateISO" | "time" | "weightG" | "lengthCm">[],
  place: string,
  loc: BirthLocale,
): string {
  const w = (c: (typeof children)[number]) => (c.weightG ? formatWeight(c.weightG, loc) : null);
  const l = (c: (typeof children)[number]) => (c.lengthCm ? formatLength(c.lengthCm, loc) : null);
  if (children.length <= 1) {
    const c = children[0];
    if (!c) return place.trim();
    return [join([formatBirthDate(c.dateISO, loc), formatBirthTime(c.time, loc)]), join([w(c), l(c)]), place.trim()]
      .filter(Boolean)
      .join("\n");
  }
  const dates = children.map((c) => formatBirthDate(c.dateISO, loc));
  const distinct = [...new Set(dates.filter(Boolean))];
  const shared = distinct.length <= 1;
  const lines = [shared ? join([distinct[0], place]) : place.trim()];
  for (const [i, c] of children.entries()) {
    lines.push(join([c.name.trim(), shared ? null : dates[i], formatBirthTime(c.time, loc), w(c), l(c)]));
  }
  return lines.filter(Boolean).join("\n");
}

/** Siffror ur kundens vikt: "3480", "3 480", "3,48 kg" ⇒ gram. */
export function parseWeightInput(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/\s+/g, "");
  if (!s) return null;
  const kg = /kg$/.test(s);
  const num = Number(s.replace(/kg$|g$/, "").replace(",", "."));
  if (!Number.isFinite(num) || num <= 0) return null;
  const grams = kg || num < 20 ? num * 1000 : num;
  return Math.round(grams);
}

/** Kundens längd: "51", "50,5", "50.5 cm" ⇒ cm med en decimal. */
export function parseLengthInput(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/\s+/g, "").replace(/cm$/, "").replace(",", ".");
  if (!s) return null;
  const num = Number(s);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 10) / 10;
}
