// Stil som kunden valt INNAN uppladdning i fotomallar med AI-stilar
// (Husdjursporträtt, Personlig fototavla m.fl.). AiStyleSection skapar stilen
// automatiskt när fotot är uppladdat och nollställer sedan valet.
import { create } from "zustand";

type PendingAiStyleState = {
  byLayer: Record<string, string | null>;
  setPending: (layerId: string, presetId: string | null) => void;
};

export const usePendingAiStyleStore = create<PendingAiStyleState>((set) => ({
  byLayer: {},
  setPending: (layerId, presetId) =>
    set((s) => ({ byLayer: { ...s.byLayer, [layerId]: presetId } })),
}));
