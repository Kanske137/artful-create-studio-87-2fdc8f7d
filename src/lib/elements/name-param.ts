/** Namnfältets lager-id, samma i alla stilar av periodiska systemet. */
export const CHEM_NAME_LAYER_ID = "chem-name";

/** Längsta namnet en länk får skriva på tavlan. */
const MAX_NAME = 30;

/**
 * Namnet i djuplänken ?namn= (från sidan "Skriv ditt namn med grundämnen").
 * Bara bokstäver, mellanslag, bindestreck och apostrof släpps igenom, så att en
 * länk aldrig kan sätta annat än ett namn på tavlan.
 */
export function nameFromParam(raw: string): string {
  return Array.from(
    raw
      .normalize("NFC")
      .replace(/[^\p{L}\p{M}\s'’-]/gu, "")
      .replace(/\s+/g, " ")
      .replace(/^[\s'’-]+|[\s'’-]+$/g, ""),
  )
    .slice(0, MAX_NAME)
    .join("")
    .trim();
}
