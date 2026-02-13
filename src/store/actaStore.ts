
import { create } from 'zustand'

interface ActaState {
  step: number;
  setStep: (p: number) => void;
  resetStep: () => void;
}

export const useActa = create<ActaState>((set) => ({
  step: 0,
  setStep: (p) => set({ step: p }),
  resetStep: () => set({ step: 0 }),
}));
