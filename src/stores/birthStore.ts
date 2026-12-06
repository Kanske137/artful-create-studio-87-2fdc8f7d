// Födelsetavlans kundtillstånd: ett till fyra barn med uppgifter (namn,
// datum, klockslag, vikt, längd) och utseende, plus födelseort. Hålls
// separat från editorStore: barnen är inte knutna till ett enskilt lager och
// ska överleva byte av stil och material.
import { create } from "zustand";
import {
  BIRTH_LENGTH_RANGE,
  BIRTH_MAX_CHILDREN,
  DEFAULT_LOOK,
  DEFAULT_PLACEMENT,
  PLACEHOLDER_LENGTH_CM,
  type BirthChild,
  type BirthGaze,
  type BirthLook,
  type BirthPlacement,
  type BirthRenderInput,
} from "@/lib/birth/types";
import type { ClothKey } from "@/lib/birth/figure";

interface BirthStoreState {
  children: BirthChild[];
  /** Barnet som panelen redigerar just nu. */
  active: number;
  /** Födelseort (valfri, en rad under uppgifterna). */
  place: string;
  /** Textens placering: under eller över barnen, och justering. */
  placement: BirthPlacement;
  /** Kundens egen rad (t.ex. "Välkommen till världen"). Tom ⇒ raden döljs. */
  customLine: string;
  /** Bytte editorn själv till liggande format när kunden valde tre barn? */
  autoLandscape: boolean;

  setCount: (n: number) => void;
  /** Två barn håller varandra i handen (båda får posen Hand i hand). */
  setHandInHand: (on: boolean) => void;
  setActive: (i: number) => void;
  updateChild: (i: number, patch: Partial<Omit<BirthChild, "id">>) => void;
  setPlace: (place: string) => void;
  setPlacement: (placement: BirthPlacement) => void;
  setCustomLine: (text: string) => void;
  setAutoLandscape: (v: boolean) => void;
  /** Återställ från en sparad design ("Redigera design"). */
  restore: (s: Partial<Pick<BirthStoreState, "children" | "place" | "placement" | "customLine">>) => void;
  reset: () => void;
}

let seq = 0;
const newId = () => `barn-${Date.now().toString(36)}-${(seq++).toString(36)}`;

export function newBirthChild(look: Partial<BirthLook> = {}): BirthChild {
  return {
    id: newId(),
    name: "",
    dateISO: "",
    time: "",
    weightG: null,
    lengthCm: null,
    ...DEFAULT_LOOK,
    ...look,
  };
}

/** Var barnen tittar när kunden väljer antal: mot varandra. Två barn mot
 *  varandra, tre med det mittersta rakt fram, fyra som två par. */
export function birthGazeFor(i: number, count: number): BirthGaze {
  if (count <= 1) return "center";
  if (count === 3) return (["right", "center", "left"] as const)[i] ?? "center";
  return i % 2 === 0 ? "right" : "left";
}

/** Plaggfärger för syskonen, i tur och ordning (första som inte redan används). */
const SIBLING_CLOTHS: ClothKey[] = ["dimbla", "rosa", "senap", "salvia", "lera"];

/** Stänger av Hand i hand: barnen får tillbaka posen de hade innan. */
function withoutHandInHand(children: BirthChild[]): BirthChild[] {
  return children.map((c) => {
    if (c.pose !== "handihand") return c;
    const { poseBefore, ...rest } = c;
    return { ...rest, pose: poseBefore && poseBefore !== "handihand" ? poseBefore : "gosar" };
  });
}

const initial = () => ({ children: [newBirthChild()], active: 0, place: "", placement: DEFAULT_PLACEMENT, customLine: "", autoLandscape: false });

export const useBirthStore = create<BirthStoreState>((set, get) => ({
  ...initial(),

  setCount: (n) => {
    const count = Math.max(1, Math.min(BIRTH_MAX_CHILDREN, Math.round(n)));
    const cur = withoutHandInHand(get().children);
    if (count === cur.length) {
      if (cur !== get().children) set({ children: cur });
      return;
    }
    if (count < cur.length) {
      const kept = cur.slice(0, count).map((c, i) => ({ ...c, gaze: birthGazeFor(i, count) }));
      set({ children: kept, active: Math.min(get().active, count - 1) });
      return;
    }
    // Fler barn: samma utseende och pose som det första barnet, i en annan
    // färg. Barn som redan finns behåller posen kunden valt. Ryms barnen inte
    // bredvid varandra i 1:1 föreslår panelen ett större format eller en
    // smalare pose (Gosar, Inlindad) i stället för att byta pose åt kunden.
    // Tvillingar och trillingar föds oftast samma dag: datumet följer med.
    const first = cur[0]!;
    const { id: _id, name: _n, dateISO: _d, time: _t, weightG: _w, lengthCm: _l, poseBefore: _p, ...look } = first;
    const next = [...cur];
    while (next.length < count) {
      const used = new Set(next.map((c) => c.cloth));
      const cloth = SIBLING_CLOTHS.find((k) => !used.has(k)) ?? look.cloth;
      const child = newBirthChild({ ...look, cloth });
      child.dateISO = first.dateISO;
      next.push(child);
    }
    const children = next.map((c, i) => ({ ...c, gaze: birthGazeFor(i, count) }));
    set({ children, active: cur.length });
  },
  setHandInHand: (on) => {
    const cur = get().children;
    if (!on) {
      set({ children: withoutHandInHand(cur) });
      return;
    }
    if (cur.length !== 2) return;
    set({
      children: cur.map((c, i) =>
        c.pose === "handihand"
          ? { ...c, gaze: birthGazeFor(i, 2) }
          : { ...c, poseBefore: c.pose, pose: "handihand" as const, gaze: birthGazeFor(i, 2) },
      ),
    });
  },
  setActive: (i) => set({ active: Math.max(0, Math.min(get().children.length - 1, i)) }),
  updateChild: (i, patch) =>
    set((s) => ({ children: s.children.map((c, j) => (j === i ? { ...c, ...patch } : c)) })),
  setPlace: (place) => set({ place }),
  setPlacement: (placement) => set({ placement }),
  setCustomLine: (customLine) => set({ customLine }),
  setAutoLandscape: (autoLandscape) => set({ autoLandscape }),
  restore: (s) => {
    const children = (s.children ?? []).slice(0, BIRTH_MAX_CHILDREN).map((c) => ({ ...newBirthChild(), ...c }));
    set({
      children: children.length > 0 ? children : [newBirthChild()],
      active: 0,
      place: s.place ?? "",
      placement: s.placement ?? DEFAULT_PLACEMENT,
      customLine: s.customLine ?? "",
    });
  },
  reset: () => set(initial()),
}));

export const isValidBirthLength = (cm: number | null): cm is number =>
  cm !== null && cm >= BIRTH_LENGTH_RANGE.min && cm <= BIRTH_LENGTH_RANGE.max;

/** Barnen håller varandra i handen (två barn, båda i posen Hand i hand). */
export const isBirthHandInHand = (children: BirthChild[]): boolean =>
  children.length === 2 && children.every((c) => c.pose === "handihand");

/** Det förhandsvisningen och tryckfilen behöver för figurlagret. Utan
 *  angiven längd visas exempellängden (beställning spärras tills den finns). */
export function birthRenderInput(
  s: Pick<BirthStoreState, "children"> & Partial<Pick<BirthStoreState, "placement">> = useBirthStore.getState(),
): BirthRenderInput {
  return {
    ...(s.placement ? { placement: s.placement } : {}),
    children: s.children.map((c) => {
      const { id: _id, name: _n, dateISO: _d, time: _t, weightG: _w, lengthCm, poseBefore: _p, ...look } = c;
      return { look, lengthCm: isValidBirthLength(lengthCm) ? lengthCm : PLACEHOLDER_LENGTH_CM };
    }),
  };
}
