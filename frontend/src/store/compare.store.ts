import { create } from "zustand";

interface CompareState {
  ids: number[];
  addId: (id: number) => void;
  removeId: (id: number) => void;
  clearAll: () => void;
}

export const useCompareStore = create<CompareState>()((set) => ({
  ids: [],
  addId: (id) =>
    set((state) => {
      if (state.ids.length >= 4 || state.ids.includes(id)) return state;
      return { ids: [...state.ids, id] };
    }),
  removeId: (id) =>
    set((state) => ({ ids: state.ids.filter((i) => i !== id) })),
  clearAll: () => set({ ids: [] }),
}));
