/** Landmärkena som finns ritade. Egen fil så att mallschemat kan läsa listan utan resten. */
export const PLACE_IDS = ["svampen", "slottet"] as const;
export type PlaceId = (typeof PLACE_IDS)[number];
