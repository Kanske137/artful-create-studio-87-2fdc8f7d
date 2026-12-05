// Födelsetavlans kundtillstånd: ett eller två barn med uppgifter (namn,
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

  setCount: (n: number) => void;
  setActive: (i: number) => void;
  updateChild: (i: number, patch: Partial<Omit<BirthChild, "id">>) => void;
  setPlace: (place: string) => void;
  setPlacement: (placement: BirthPlacement) => void;
  setCustomLine: (text: string) => void;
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

/** Tvilling två: samma utseende med annan färg, och båda inlindade och
 *  vända mot varandra (två bebisar med armarna uppåt ryms inte bredvid
 *  varandra i 1:1 på en 50 cm bred tavla). */
function twinLooks(first: BirthChild): [Partial<BirthLook>, Partial<BirthLook>] {
  const cloth: ClothKey = first.cloth === "dimbla" ? "rosa" : "dimbla";
  const swaddle = first.pose === "sover";
  return [
    { gaze: "right", ...(swaddle ? { pose: "inlindad" } : {}) },
    { cloth, gaze: "left", ...(swaddle ? { pose: "inlindad" } : {}) },
  ];
}

const initial = () => ({ children: [newBirthChild()], active: 0, place: "", placement: DEFAULT_PLACEMENT, customLine: "" });

export const useBirthStore = create<BirthStoreState>((set, get) => ({
  ...initial(),

  setCount: (n) => {
    const count = Math.max(1, Math.min(BIRTH_MAX_CHILDREN, Math.round(n)));
    const cur = get().children;
    if (count === cur.length) return;
    if (count < cur.length) {
      const first = { ...cur[0]!, gaze: "center" as const };
      set({ children: [first], active: 0 });
      return;
    }
    const [a, b] = twinLooks(cur[0]!);
    const { id: _id, name: _n, dateISO: _d, time: _t, weightG: _w, lengthCm: _l, ...look } = cur[0]!;
    const second = newBirthChild({ ...look, ...b });
    // Tvillingar föds oftast samma dag: datumet följer med.
    second.dateISO = cur[0]!.dateISO;
    set({ children: [{ ...cur[0]!, ...a }, second], active: 1 });
  },
  setActive: (i) => set({ active: Math.max(0, Math.min(get().children.length - 1, i)) }),
  updateChild: (i, patch) =>
    set((s) => ({ children: s.children.map((c, j) => (j === i ? { ...c, ...patch } : c)) })),
  setPlace: (place) => set({ place }),
  setPlacement: (placement) => set({ placement }),
  setCustomLine: (customLine) => set({ customLine }),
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

/** Det förhandsvisningen och tryckfilen behöver för figurlagret. Utan
 *  angiven längd visas exempellängden (beställning spärras tills den finns). */
export function birthRenderInput(
  s: Pick<BirthStoreState, "children"> & Partial<Pick<BirthStoreState, "placement">> = useBirthStore.getState(),
): BirthRenderInput {
  return {
    ...(s.placement ? { placement: s.placement } : {}),
    children: s.children.map((c) => {
      const { id: _id, name: _n, dateISO: _d, time: _t, weightG: _w, lengthCm, ...look } = c;
      return { look, lengthCm: isValidBirthLength(lengthCm) ? lengthCm : PLACEHOLDER_LENGTH_CM };
    }),
  };
}
