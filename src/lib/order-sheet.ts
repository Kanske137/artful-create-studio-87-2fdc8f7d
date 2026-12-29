// "Vad ska det stå på tavlan?": rutan som visas när kunden trycker på Beställ
// och bara mallens exempeltexter eller stjärnhimlens datum återstår. Kunden
// skriver sina egna rader (en tom rad trycks inte) och tavlan hamnar i
// varukorgen i samma steg.
//
// Bakgrund: från 24 dec 2026 var knappen grå tills exemplen var utbytta. På fem
// dagar tryckte ingen på den och ingen lade något i varukorgen. Knappen är
// därför aldrig grå längre, och exempeltexten kan ändå aldrig tryckas av misstag.

export interface OrderSheetText {
  layerId: string;
  /** Lagrets namn på kundens språk ("Titel"). */
  label: string;
  /** Exemplet som visas på tavlan nu. */
  example: string;
  /** Det kunden bekräftar om hon skriver samma sak som exemplet. */
  sig: string;
  multiline: boolean;
}

export interface OrderSheetDate {
  layerId: string;
  label: string;
  /** Platsen och klockslaget som himlen ritas för. */
  place: string;
  time: string;
}

export interface OrderSheet {
  texts: OrderSheetText[];
  dates: OrderSheetDate[];
}

/** Fler rader än så fyller kunden hellre i i panelen (matchtavlan har tio). */
export const MAX_SHEET_TEXTS = 5;

export interface OrderSheetAnswers {
  texts: Record<string, string>;
  dates: Record<string, string>;
}

/** Datumen som fortfarande saknas. Texterna får lämnas tomma. */
export function missingDates(sheet: OrderSheet, answers: OrderSheetAnswers): string[] {
  return sheet.dates.filter((d) => !/^\d{4}-\d{2}-\d{2}$/.test(answers.dates[d.layerId] ?? "")).map((d) => d.layerId);
}
