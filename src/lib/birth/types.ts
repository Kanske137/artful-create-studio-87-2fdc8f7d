// Födelsetavlan: kundens val per barn. Delas av birthStore, editorpanelen,
// förhandsvisningen och tryckfilen.
import type { ClothKey, HairColorKey, HairKind, PatternKey, SkinKey } from "./figure";
import type { LineInkKey, WashKey } from "./line-art";

/** "handihand" sätts bara av "Hand i hand" (två barn, se birthStore). */
export type BirthPose = "sover" | "gosar" | "inlindad" | "stracker" | "handihand";
export type BirthOutfit = "body" | "pyjamas" | "bloja";
export type BirthDetail = "ingen" | "napp" | "mossa" | "bjornmossa" | "rosett";
export type BirthGaze = "left" | "center" | "right";
export type BirthPattern = "ingen" | PatternKey;
export type BirthEyes = "closed" | "open";

/** Hur barnet ser ut på tavlan. */
export interface BirthLook {
  skin: SkinKey;
  hair: HairKind;
  hairColor: HairColorKey;
  eyes: BirthEyes;
  detail: BirthDetail;
  detailColor: ClothKey;
  /** Gäller Sover och Gosar; Inlindad är alltid en filt i vald färg. */
  outfit: BirthOutfit;
  cloth: ClothKey;
  pattern: BirthPattern;
  /** "auto" = en ljusare ton av plaggets färg. */
  patternColor: ClothKey | "auto";
  pose: BirthPose;
  gaze: BirthGaze;
  /** Linjestilarna: linjens och akvarellens färg. Utelämnad = stilens egen. */
  ink?: LineInkKey;
  wash?: WashKey;
}

export interface BirthChild extends BirthLook {
  id: string;
  /** Posen före "Hand i hand", så att den kommer tillbaka när kunden stänger av. */
  poseBefore?: BirthPose;
  name: string;
  /** ÅÅÅÅ-MM-DD, tomt = inte angivet. */
  dateISO: string;
  /** TT:MM, tomt = inte angivet. */
  time: string;
  weightG: number | null;
  lengthCm: number | null;
}

/** Textens placering på tavlan: under eller över barnen, och justering. */
export interface BirthPlacement {
  v: "under" | "over";
  h: "left" | "center" | "right";
}

export const DEFAULT_PLACEMENT: BirthPlacement = { v: "under", h: "left" };

/** Det förhandsvisningen och tryckfilen behöver för figurlagret. */
export interface BirthRenderInput {
  children: Array<{ look: BirthLook; lengthCm: number }>;
  /** Kundens textplacering. Utelämnad ⇒ stilens egen. */
  placement?: BirthPlacement;
}

/** Högst tre barn: fler än tre får i praktiken inte plats (Akram 7 dec 2026). */
export const BIRTH_MAX_CHILDREN = 3;

/** Från så här många barn är liggande format förval (tre barn står bredvid
 *  varandra och får bäst plats på bredden). */
export const BIRTH_LANDSCAPE_FROM_CHILDREN = 3;

/** Liggande format: så här många barn ritas liggande (ovanför varandra).
 *  Fler barn står bredvid varandra, som på stående tavlor. */
export const BIRTH_LYING_MAX_CHILDREN = 2;

/** Rimliga födelselängder. Utanför spannet spärras beställningen. */
export const BIRTH_LENGTH_RANGE = { min: 25, max: 65 } as const;
export const BIRTH_WEIGHT_RANGE = { min: 300, max: 7000 } as const;

/** Längden som visas tills kunden fyllt i barnets längd. */
export const PLACEHOLDER_LENGTH_CM = 50;

export const DEFAULT_LOOK: BirthLook = {
  skin: "s2",
  hair: "dun",
  hairColor: "brun",
  eyes: "closed",
  detail: "ingen",
  detailColor: "dimbla",
  outfit: "body",
  cloth: "salvia",
  pattern: "ingen",
  patternColor: "auto",
  pose: "sover",
  gaze: "center",
};
