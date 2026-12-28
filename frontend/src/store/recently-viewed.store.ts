import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface RecentProduct {
  productId: number;
  name: string;
  nameAr: string;
  slug: string;
  priceJod: number;
  image: string;
  brand: string;
}

interface RecentlyViewedState {
  items: RecentProduct[];
  addItem: (item: RecentProduct) => void;
  clearAll: () => void;
}

export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (item) =>
        set((state) => {
          const filtered = state.items.filter((i) => i.productId !== item.productId);
          return { items: [item, ...filtered].slice(0, 12) };
        }),
      clearAll: () => set({ items: [] }),
    }),
    { name: "circuitbay-recently-viewed" },
  ),
);
