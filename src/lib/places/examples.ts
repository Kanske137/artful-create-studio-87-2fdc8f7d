// Platsernas egna fält (händelsen på tidslinjen och datumet i poststämpeln)
// ligger i ett och samma lager, så varje fält får ett eget id. Spärren för
// orörda exempel (src/lib/example-texts.ts) pekar ut fälten med det.

/** Id på fältens rutor i panelen Plats (data-layer-id). */
export const placeFieldId = (layerId: string, field: "own" | "date") => `${layerId}:${field}`;
