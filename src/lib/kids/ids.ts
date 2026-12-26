// Id:n för barnlagrets val (utan beroenden, så att mallschemat kan använda dem).

export const KIDS_DESIGN_IDS = [
  "meadow",
  "sunrise",
  "rainbow",
  "siblings",
  "balloons",
  "nameAnimals",
  "traits",
  "dino",
  "abcSea",
  "abcFriends",
] as const;
export type KidsDesign = (typeof KIDS_DESIGN_IDS)[number];

export const KIDS_PALETTE_IDS = ["salvia", "sand", "dimbla", "rosa", "ockra", "neutral"] as const;
export type KidsPaletteId = (typeof KIDS_PALETTE_IDS)[number];

export const KIDS_PATTERN_IDS = ["solid", "stripes", "dots", "flowers", "watercolor", "balloon"] as const;
export type KidsPattern = (typeof KIDS_PATTERN_IDS)[number];

/** Kundens val "blandat": motiv med flera bokstäver växlar mönster (eller
 *  färg) mellan bokstäverna. Ett eget mönster eller en egen färg gäller i
 *  stället alla bokstäver. */
export const KIDS_MIXED = "mixed";
export type KidsPatternChoice = KidsPattern | typeof KIDS_MIXED;
export type KidsPaletteChoice = KidsPaletteId | typeof KIDS_MIXED;

export const KIDS_ANIMAL_IDS = [
  "nalle",
  "kanin",
  "rav",
  "uggla",
  "igelkott",
  "elefant",
  "lejon",
  "giraff",
  "val",
  "dinosaurie",
] as const;
export type KidsAnimal = (typeof KIDS_ANIMAL_IDS)[number];
