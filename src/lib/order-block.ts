// Beställningsspärren förklarad: när kunden trycker på den gråa
// beställ-knappen visar editorn VAD som saknas (orsak + exakt vilka fält) och
// öppnar rätt panelflik med fälten markerade.

export type OrderBlockReason =
  | "generation"
  | "photo"
  | "photoMulti"
  | "customize"
  | "demo"
  | "race"
  | "raceExample"
  | "song"
  | "songLyrics"
  | "songTexts"
  | "songLyricsReview"
  | "exampleTexts"
  | "starDate"
  | "birth"
  | "birthFit";

/** Panelflikar som en spärr kan peka på (delmängd av ControlPanel.SectionId). */
export type OrderBlockSection =
  | "bild"
  | "forvandling"
  | "karta"
  | "stjarnhimmel"
  | "text"
  | "lopp"
  | "loppinfo"
  | "lat"
  | "lager"
  | "barn"
  | "blommor"
  | "fangst"
  | "faglar"
  | "anatomi"
  | "plats";

export interface OrderBlockTarget {
  /** Lagrets id. Fälten i panelen bär samma id i data-layer-id. */
  layerId: string;
  /** Lagrets namn som kunden ser det (översatt). */
  label: string;
  /** Översättningsnyckel när fältet inte är ett eget lager (går före label). */
  labelKey?: string;
  /** Panelfliken där fältet finns. */
  section: OrderBlockSection;
  /** Exempel: det som visas nu. Kunden kan bekräfta att det stämmer
   *  (editorStore.confirmExamples), och då spärrar fältet inte längre. */
  sig?: string;
}

/** Kan kunden svara "det stämmer" i stället för att ändra? Ett tomt fält som
 *  visar "Ditt namn" kan aldrig stämma och saknar därför sig. */
export function canConfirmOrderBlock(d: OrderBlockDetails): boolean {
  if (d.reason === "customize") return true;
  return (d.reason === "exampleTexts" || d.reason === "songTexts" || d.reason === "starDate") && d.targets.every((x) => x.sig !== undefined);
}

export interface OrderBlockDetails {
  reason: OrderBlockReason | "freeformEmpty";
  section: OrderBlockSection | null;
  targets: OrderBlockTarget[];
}

/** Översättningsnyckel för orsakens mening (samma som hinten under priset). */
export function orderBlockHintKey(reason: OrderBlockDetails["reason"]): string {
  switch (reason) {
    case "generation":
      return "cartAdd.blockedGeneration";
    case "demo":
      return "cartAdd.blockedDemo";
    case "photo":
      return "cartAdd.blockedPhoto";
    case "photoMulti":
      return "cartAdd.blockedPhotoMulti";
    case "race":
      return "cartAdd.blockedRace";
    case "raceExample":
      return "cartAdd.blockedRaceExample";
    case "song":
      return "cartAdd.blockedSong";
    case "songLyrics":
      return "cartAdd.blockedSongLyrics";
    case "songTexts":
      return "cartAdd.blockedSongTexts";
    case "exampleTexts":
      return "cartAdd.blockedExamples";
    case "starDate":
      return "cartAdd.blockedStarDate";
    case "songLyricsReview":
      return "cartAdd.blockedSongLyricsReview";
    case "birth":
      return "cartAdd.blockedBirth";
    case "birthFit":
      return "cartAdd.blockedBirthFit";
    case "freeformEmpty":
      return "cartAdd.freeformEmptyHint";
    default:
      return "cartAdd.blockedCustomize";
  }
}

/** Rubrik ovanför fältlistan, eller null när orsaken saknar fält. */
export function orderBlockListKey(reason: OrderBlockDetails["reason"]): string | null {
  switch (reason) {
    case "customize":
    case "starDate":
      return "cartAdd.listCustomize";
    case "songTexts":
      return "cartAdd.listSongTexts";
    case "exampleTexts":
      return "cartAdd.listExamples";
    case "photo":
    case "photoMulti":
    case "demo":
    case "generation":
      return "cartAdd.listPhoto";
    default:
      return null;
  }
}

/** Markera fälten i panelen och skrolla till det första. Körs efter att
 *  panelfliken hunnit öppnas (mobilens bottenlåda animeras in). */
export function highlightOrderBlockTargets(layerIds: string[], delayMs = 350): void {
  if (typeof document === "undefined" || layerIds.length === 0) return;
  window.setTimeout(() => {
    const els = layerIds.flatMap((id) =>
      Array.from(document.querySelectorAll<HTMLElement>(`[data-layer-id="${CSS.escape(id)}"]`)),
    );
    if (els.length === 0) return;
    els[0]!.scrollIntoView({ behavior: "smooth", block: "center" });
    for (const el of els) {
      el.classList.remove("order-block-highlight");
      // Starta om animationen även om fältet redan var markerat.
      void el.offsetWidth;
      el.classList.add("order-block-highlight");
      window.setTimeout(() => el.classList.remove("order-block-highlight"), 3200);
    }
  }, delayMs);
}
