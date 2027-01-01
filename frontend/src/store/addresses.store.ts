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
    (set) => ({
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
        const created = await addressApi.create({
          label: address.label,
          fullName: address.fullName,
          phone: address.phone,
          street: address.street,
          city: address.city,
          country: address.country,
          isDefault: address.isDefault,
        });
        const local = toLocal(created);
        set((state) => ({ addresses: [...state.addresses, local] }));
      },

      removeAddress: async (id) => {
        const numId = Number(id);
        if (Number.isNaN(numId)) return;
        await addressApi.remove(numId);
        set((state) => ({ addresses: state.addresses.filter((a) => a.id !== id) }));
      },

      setDefault: async (id) => {
        const numId = Number(id);
        if (Number.isNaN(numId)) return;
        await addressApi.setDefault(numId);
        set((state) => ({
          addresses: state.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
        }));
      },
    }),
    { name: "circuitbay-addresses" },
  ),
);
