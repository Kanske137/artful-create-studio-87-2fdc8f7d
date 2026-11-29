// Visas när kunden tryckt på den gråa beställ-knappen: rutan "Innan du kan
// beställa" överst i panelen läser härifrån. nonce ändras vid varje tryck så
// att markeringen av fälten körs igen även om spärren är densamma.
import { create } from "zustand";
import type { OrderBlockDetails } from "@/lib/order-block";

interface OrderBlockStore {
  notice: OrderBlockDetails | null;
  nonce: number;
  show: (details: OrderBlockDetails) => void;
  clear: () => void;
}

export const useOrderBlockStore = create<OrderBlockStore>((set) => ({
  notice: null,
  nonce: 0,
  show: (details) => set((s) => ({ notice: details, nonce: s.nonce + 1 })),
  clear: () => set({ notice: null }),
}));
