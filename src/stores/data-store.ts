/* ==========================================================================
   Estado global em memória (Zustand + Immer).
   - Fonte única de dados para todas as páginas e dashboards.
   - NÃO persiste dados empresariais: ao recarregar, a semente é reposta.
   - Toda a escrita deve passar pela camada de serviços (src/services).
   ========================================================================== */
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { createSeed, type SeedData } from "@/mocks/seed";

export interface DataState extends SeedData {
  seededAt: string;
  version: number;
  reset: () => void;
}

const initial = () => {
  const seed = createSeed(new Date());
  return { ...seed, seededAt: new Date().toISOString(), version: 0 };
};

export const useData = create<DataState>()(
  immer((set) => ({
    ...initial(),
    reset: () => set(() => ({ ...initial() })),
  })),
);

/** Escrita transaccional (usada exclusivamente pelos serviços mock). */
export function mutate(fn: (draft: DataState) => void) {
  useData.setState((s) => {
    fn(s);
    s.version += 1;
  });
}

export const getData = () => useData.getState();
