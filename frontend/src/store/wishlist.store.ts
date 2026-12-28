import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface WishlistItem {
  productId: number;
  name: string;
  nameAr: string;
  slug: string;
  priceJod: number;
  image: string;
  brand: string;
}

interface WishlistState {
  items: WishlistItem[];
  addItem: (item: WishlistItem) => void;
  removeItem: (productId: number) => void;
  isInWishlist: (productId: number) => boolean;
  clearAll: () => void;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) =>
        set((state) => {
          if (state.items.some((i) => i.productId === item.productId)) return state;
          return { items: [...state.items, item] };
        }),
      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        })),
      isInWishlist: (productId) => get().items.some((i) => i.productId === productId),
      clearAll: () => set({ items: [] }),
    }),
    { name: "circuitbay-wishlist" },
  ),
);
