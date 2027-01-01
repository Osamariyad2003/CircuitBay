"use client";

import { useParams } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useAddressStore, type Address } from "@/store/addresses.store";
import { useToastStore } from "@/store/toast.store";
import { MapPicker, type MapLocation } from "@/components/ui/map-picker";

export default function AddressesPage() {
  const { locale } = useParams<{ locale: string }>();
  const isAr = locale === "ar";
  const addresses = useAddressStore((s) => s.addresses);
  const addAddress = useAddressStore((s) => s.addAddress);
  const removeAddress = useAddressStore((s) => s.removeAddress);
  const setDefault = useAddressStore((s) => s.setDefault);
  const addToast = useToastStore((s) => s.addToast);
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ label: "", fullName: "", phone: "", street: "", city: "", country: "Jordan", isDefault: false });
  const [mapLocation, setMapLocation] = useState<MapLocation | undefined>();

  const handleMapChange = (loc: MapLocation) => {
    setMapLocation(loc);
    setForm((f) => ({
      ...f,
      street: loc.street || loc.address || f.street,
      city: loc.city || f.city,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addAddress(form);
      addToast(isAr ? "تمت إضافة العنوان" : "Address added", "success");
      setForm({ label: "", fullName: "", phone: "", street: "", city: "", country: "Jordan", isDefault: false });
      setMapLocation(undefined);
      setShowForm(false);
    } catch (err) {
      addToast(err instanceof Error ? err.message : isAr ? "فشل حفظ العنوان" : "Failed to save address", "error");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await removeAddress(id);
      addToast(isAr ? "تم حذف العنوان" : "Address removed", "info");
    } catch (err) {
      addToast(err instanceof Error ? err.message : isAr ? "فشل حذف العنوان" : "Failed to remove address", "error");
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          {isAr ? "عناويني" : "My Addresses"}
        </h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          {showForm ? (isAr ? "إلغاء" : "Cancel") : (isAr ? "إضافة عنوان" : "Add Address")}
        </button>
      </div>

      {/* Add address form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">{isAr ? "تسمية" : "Label"}</label>
              <input
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                placeholder={isAr ? "مثال: المنزل" : "e.g. Home"}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">{isAr ? "الاسم الكامل" : "Full Name"}</label>
              <input
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">{isAr ? "الهاتف" : "Phone"}</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">{isAr ? "المدينة" : "City"}</label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">{isAr ? "العنوان" : "Street Address"}</label>
            <input
              value={form.street}
              onChange={(e) => setForm({ ...form, street: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              required
            />
          </div>

          {/* Map picker */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              {isAr ? "حدد موقعك على الخريطة" : "Pin your location on the map"}
            </label>
            <MapPicker
              value={mapLocation}
              onChange={handleMapChange}
              height="300px"
              isAr={isAr}
            />
          </div>

          <button type="submit" className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            {isAr ? "حفظ العنوان" : "Save Address"}
          </button>
        </form>
      )}

      {/* Address list */}
      <div className="mt-6 space-y-4">
        {mounted && addresses.length === 0 && !showForm && (
          <div className="rounded-xl border border-dashed border-zinc-300 p-12 text-center dark:border-zinc-700">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="mx-auto h-12 w-12 text-zinc-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
            </svg>
            <p className="mt-4 text-sm font-medium text-zinc-900 dark:text-zinc-100">{isAr ? "لا توجد عناوين محفوظة" : "No saved addresses"}</p>
            <p className="mt-1 text-sm text-zinc-500">{isAr ? "أضف عنوان شحن لتسريع عملية الشراء" : "Add a shipping address for faster checkout"}</p>
          </div>
        )}

        {mounted && addresses.map((addr: Address) => (
          <div key={addr.id} className="relative rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            {addr.isDefault && (
              <span className="absolute end-4 top-4 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/40 dark:text-green-400">
                {isAr ? "الافتراضي" : "Default"}
              </span>
            )}
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{addr.label}</h3>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{addr.fullName}</p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{addr.street}</p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{addr.city}, {addr.country}</p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{addr.phone}</p>
            <div className="mt-4 flex gap-3">
              {!addr.isDefault && (
                <button onClick={() => { setDefault(addr.id); addToast(isAr ? "تم تعيين العنوان الافتراضي" : "Default address set", "success"); }} className="text-sm text-blue-600 hover:underline">
                  {isAr ? "تعيين كافتراضي" : "Set as Default"}
                </button>
              )}
              <button onClick={() => handleDelete(addr.id)} className="text-sm text-red-600 hover:underline">
                {isAr ? "حذف" : "Delete"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
