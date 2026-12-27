// Textfärgerna som förhandsvisningen har valt för texter ovanpå foton (readable-ink.ts).
// Mockuper, kundvagnsbild och tryckfil läser samma val. `scope` säger vilken layout
// valet gäller, så att det aldrig följer med till en annan.
import { create } from "zustand";
import type { Inks } from "@/lib/readable-ink";

interface InkStore {
  scope: string;
  inks: Inks;
  setInks: (scope: string, inks: Inks) => void;
}

export const useInkStore = create<InkStore>((set, get) => ({
  scope: "",
  inks: {},
  setInks: (scope, inks) => {
    const now = get();
    if (now.scope === scope && JSON.stringify(now.inks) === JSON.stringify(inks)) return;
    set({ scope, inks });
  },
}));

const NONE: Inks = {};

export const inkScope = (handle: string | undefined, productType: string | null | undefined, layoutId: string | null | undefined, orientation: string) =>
  [handle ?? "", productType ?? "", layoutId ?? "", orientation].join("|");

export const inksIn = (s: Pick<InkStore, "scope" | "inks">, scope: string): Inks => (s.scope === scope ? s.inks : NONE);
