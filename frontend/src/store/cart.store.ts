import { create } from "zustand";
import { persist } from "zustand/middleware";
import { cartApi } from "@/lib/api/services";

export interface CartItem {
  variantId: number;
  productId: number;
  name: string;
  sku: string;
  priceJod: number;
  imageUrl?: string;
  image?: string;
  quantity: number;
  selectedOptions?: { optionValueId: number; label: string; priceJod: number }[];
}

interface CartState {
  items: CartItem[];
  syncing: boolean;
  addItem: (item: CartItem) => void;
  removeItem: (variantId: number) => void;
  updateQuantity: (variantId: number, quantity: number) => void;
  clearCart: () => void;
  totalItems: () => number;
  subtotalJod: () => number;
  syncWithServer: () => Promise<void>;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      syncing: false,
      addItem: (item) =>
        set((state) => {
          const existing = state.items.find(
            (i) => i.variantId === item.variantId,
          );
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.variantId === item.variantId
                  ? { ...i, quantity: i.quantity + item.quantity }
                  : i,
              ),
            };
          }
          return { items: [...state.items, item] };
        }),
      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((i) => i.variantId !== variantId),
        })),
      updateQuantity: (variantId, quantity) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.variantId === variantId
              ? { ...i, quantity: Math.max(1, Math.min(50, Math.floor(quantity) || 1)) }
              : i,
          ),
        })),
      clearCart: () => set({ items: [] }),
      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
      subtotalJod: () =>
        get().items.reduce((sum, i) => {
          const optionsTotal =
            i.selectedOptions?.reduce((s, o) => s + o.priceJod, 0) ?? 0;
          return sum + (i.priceJod + optionsTotal) * i.quantity;
        }, 0),
      syncWithServer: async () => {
        const { items } = get();
        if (items.length === 0) return;
        set({ syncing: true });
        try {
          const serverCart = await cartApi.merge(
            items.map((i) => ({
              variantId: i.variantId,
              quantity: i.quantity,
              selectedOptions: i.selectedOptions?.map((o) => o.label).join(", "),
            })),
          );
          set((state) => {
            const updated = state.items
              .map((item) => {
                const serverItem = serverCart.lines?.find(
                  (s) => s.variantId === item.variantId,
                );
                if (!serverItem) return item;
                if (serverItem.quantity === 0) return null;
                return {
                  ...item,
                  quantity: Math.min(item.quantity, serverItem.quantity),
                  priceJod: serverItem.unitPriceJod ?? item.priceJod,
                };
              })
              .filter((item): item is CartItem => item !== null);
            return { items: updated, syncing: false };
          });
        } catch {
          set({ syncing: false });
        }
      },
    }),
    { name: "circuitbay-cart" },
  ),
);
