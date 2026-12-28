import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addressApi, type AddressDto } from "@/lib/api/services";

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  country: string;
  isDefault: boolean;
}

function toLocal(dto: AddressDto): Address {
  return {
    id: String(dto.id),
    label: dto.label,
    fullName: dto.fullName,
    phone: dto.phone,
    street: dto.street,
    city: dto.city,
    country: dto.country,
    isDefault: dto.isDefault,
  };
}

interface AddressState {
  addresses: Address[];
  synced: boolean;
  fetchAddresses: () => Promise<void>;
  addAddress: (address: Omit<Address, "id">) => Promise<void>;
  removeAddress: (id: string) => Promise<void>;
  setDefault: (id: string) => Promise<void>;
}

export const useAddressStore = create<AddressState>()(
  persist(
    (set, get) => ({
      addresses: [],
      synced: false,

      fetchAddresses: async () => {
        try {
          const list = await addressApi.list();
          set({ addresses: list.map(toLocal), synced: true });
        } catch {
          set({ synced: false });
        }
      },

      addAddress: async (address) => {
        try {
          const created = await addressApi.create({
            label: address.label,
            fullName: address.fullName,
            phone: address.phone,
            street: address.street,
            city: address.city,
            country: address.country,
            isDefault: address.isDefault,
            postalCode: null,
          } as Omit<AddressDto, "id">);
          const local = toLocal(created);
          set((state) => ({ addresses: [...state.addresses, local] }));
        } catch {
          const id = Date.now().toString(36);
          const isFirst = get().addresses.length === 0;
          set((state) => ({
            addresses: [...state.addresses, { ...address, id, isDefault: isFirst || address.isDefault }],
          }));
        }
      },

      removeAddress: async (id) => {
        const numId = Number(id);
        set((state) => ({ addresses: state.addresses.filter((a) => a.id !== id) }));
        if (!isNaN(numId)) {
          try { await addressApi.remove(numId); } catch { /* already removed locally */ }
        }
      },

      setDefault: async (id) => {
        set((state) => ({
          addresses: state.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
        }));
        const numId = Number(id);
        if (!isNaN(numId)) {
          try { await addressApi.setDefault(numId); } catch { /* already set locally */ }
        }
      },
    }),
    { name: "circuitbay-addresses" },
  ),
);
