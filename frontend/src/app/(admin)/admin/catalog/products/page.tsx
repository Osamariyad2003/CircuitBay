"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api/client";
import {
  adminApi,
  catalogApi,
  type ProductCardDto,
  type ProductListResponse,
  type CategoryDto,
  type CreateProductRequest,
  type UpdateProductRequest,
} from "@/lib/api/services";

function getStatus(stock: number, isActive: boolean) {
  if (!isActive) return { label: "Inactive", color: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400" };
  if (stock === 0) return { label: "Out of Stock", color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" };
  if (stock < 5) return { label: "Low Stock", color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" };
  return { label: "Active", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" };
}

function flattenCategories(cats: CategoryDto[]): { id: number; name: string; slug: string }[] {
  const result: { id: number; name: string; slug: string }[] = [];
  function walk(list: CategoryDto[], depth: number) {
    for (const c of list) {
      result.push({ id: c.id, name: "  ".repeat(depth) + c.name, slug: c.slug });
      if (c.children?.length) walk(c.children, depth + 1);
    }
  }
  walk(cats, 0);
  return result;
}

interface ProductFormData {
  name: string;
  nameAr: string;
  slug: string;
  description: string;
  descriptionAr: string;
  categoryId: number;
  brandId: number;
  isFeatured: boolean;
  mainImageUrl: string;
  sku: string;
  priceJod: string;
  compareAtPriceJod: string;
  stockQuantity: string;
}

const emptyForm: ProductFormData = {
  name: "", nameAr: "", slug: "", description: "", descriptionAr: "",
  categoryId: 0, brandId: 0, isFeatured: false, mainImageUrl: "",
  sku: "", priceJod: "", compareAtPriceJod: "", stockQuantity: "0",
};

export default function CatalogProductsPage() {
  const [data, setData] = useState<ProductListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState<{ id: number; name: string; slug: string }[]>([]);
  const [brands, setBrands] = useState<{ id: number; name: string; slug: string }[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductFormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await adminApi.products({
        search: search || undefined,
        category: categoryFilter || undefined,
        page,
        pageSize: 20,
      });
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, page]);

  useEffect(() => {
    const id = setTimeout(() => {
      void fetchProducts();
    }, 0);
    return () => clearTimeout(id);
  }, [fetchProducts]);

  useEffect(() => {
    catalogApi.categories()
      .then((cats) => setCategories(flattenCategories(cats)))
      .catch(() => {});
    apiFetch("/brands")
      .then((res) => setBrands(res as { id: number; name: string; slug: string }[]))
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (p: ProductCardDto) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      nameAr: p.nameAr,
      slug: p.slug,
      description: "",
      descriptionAr: "",
      categoryId: 0,
      brandId: 0,
      isFeatured: p.isFeatured,
      mainImageUrl: p.mainImageUrl || "",
      sku: "",
      priceJod: String(p.minPrice),
      compareAtPriceJod: p.compareAtPrice ? String(p.compareAtPrice) : "",
      stockQuantity: "0",
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingId) {
        const req: UpdateProductRequest = {};
        if (form.name) req.name = form.name;
        if (form.nameAr) req.nameAr = form.nameAr;
        if (form.description) req.description = form.description;
        if (form.descriptionAr) req.descriptionAr = form.descriptionAr;
        if (form.categoryId) req.categoryId = form.categoryId;
        if (form.brandId) req.brandId = form.brandId;
        req.isFeatured = form.isFeatured;
        if (form.mainImageUrl) req.mainImageUrl = form.mainImageUrl;
        if (form.priceJod) req.priceJod = parseFloat(form.priceJod);
        if (form.compareAtPriceJod) req.compareAtPriceJod = parseFloat(form.compareAtPriceJod);
        await adminApi.updateProduct(editingId, req);
      } else {
        const parsedPrice = parseFloat(form.priceJod);
        const parsedStock = parseInt(form.stockQuantity, 10);
        if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
          setError("Price must be a valid non-negative number.");
          setSaving(false);
          return;
        }
        if (Number.isNaN(parsedStock) || parsedStock < 0) {
          setError("Stock quantity must be a valid non-negative integer.");
          setSaving(false);
          return;
        }
        const safeSlug = form.slug.trim() || form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || `product-${Date.now().toString(36)}`;
        const req: CreateProductRequest = {
          name: form.name,
          nameAr: form.nameAr,
          slug: safeSlug,
          description: form.description || undefined,
          descriptionAr: form.descriptionAr || undefined,
          categoryId: form.categoryId,
          brandId: form.brandId,
          isFeatured: form.isFeatured,
          mainImageUrl: form.mainImageUrl || undefined,
          sku: form.sku,
          priceJod: parsedPrice,
          compareAtPriceJod: form.compareAtPriceJod ? parseFloat(form.compareAtPriceJod) : undefined,
          stockQuantity: parsedStock,
        };
        await adminApi.createProduct(req);
      }
      setShowForm(false);
      fetchProducts();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Deactivate this product?")) return;
    setDeleting(id);
    try {
      await adminApi.deleteProduct(id);
      fetchProducts();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Products</h1>
          <p className="text-sm text-zinc-500">
            {data ? `${data.totalCount} products in catalog` : "Loading…"}
          </p>
        </div>
        <button
          onClick={openCreate}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          + Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          placeholder="Search products or SKU…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="h-9 w-72 rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
        />
        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
          {error}
          <button onClick={fetchProducts} className="ml-2 underline">Retry</button>
        </div>
      )}

      {/* Loading */}
      {loading && !data && (
        <div className="py-20 text-center text-zinc-500">Loading products…</div>
      )}

      {/* Table */}
      {data && (
        <>
          <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-100 dark:border-zinc-800">
                  <th className="px-5 py-3 text-start font-medium text-zinc-500">Product</th>
                  <th className="px-5 py-3 text-start font-medium text-zinc-500">Category</th>
                  <th className="px-5 py-3 text-start font-medium text-zinc-500">Brand</th>
                  <th className="px-5 py-3 text-end font-medium text-zinc-500">Price</th>
                  <th className="px-5 py-3 text-start font-medium text-zinc-500">Status</th>
                  <th className="px-5 py-3 text-end font-medium text-zinc-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {data.items.map((product) => {
                  const status = getStatus(product.inStock ? 1 : 0, true);
                  return (
                    <tr key={product.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          {product.mainImageUrl ? (
                            <img src={product.mainImageUrl} alt="" className="h-9 w-9 rounded-lg object-cover" />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800">
                              <svg className="h-4 w-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                            </div>
                          )}
                          <div>
                            <span className="font-medium text-zinc-900 dark:text-zinc-100">{product.name}</span>
                            {product.isFeatured && (
                              <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">Featured</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-zinc-600 dark:text-zinc-400">{product.categoryName}</td>
                      <td className="px-5 py-3 text-zinc-600 dark:text-zinc-400">{product.brandName}</td>
                      <td className="px-5 py-3 text-end">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {(product.minPrice ?? 0).toFixed(3)} JOD
                        </span>
                        {product.compareAtPrice && (
                          <span className="ml-1 text-xs text-zinc-400 line-through">
                            {product.compareAtPrice.toFixed(3)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${status.color}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-end space-x-2">
                        <button onClick={() => openEdit(product)} className="text-xs font-medium text-blue-600 hover:underline">
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          disabled={deleting === product.id}
                          className="text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                        >
                          {deleting === product.id ? "…" : "Delete"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {data.items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-zinc-500">
                      No products found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {data.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-zinc-500">
                Page {data.page} of {data.totalPages} ({data.totalCount} total)
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage(p => Math.min(data.totalPages, p + 1))}
                  disabled={page >= data.totalPages}
                  className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Create/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-zinc-900">
            <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-zinc-50">
              {editingId ? "Edit Product" : "Add Product"}
            </h2>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-500">Name (English)</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
                    className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-500">Name (Arabic)</label>
                  <input
                    dir="rtl"
                    value={form.nameAr}
                    onChange={(e) => setForm(f => ({ ...f, nameAr: e.target.value }))}
                    className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  />
                </div>
              </div>

              {!editingId && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-500">Slug</label>
                    <input
                      value={form.slug}
                      onChange={(e) => setForm(f => ({ ...f, slug: e.target.value }))}
                      placeholder="auto-generated if empty"
                      className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-500">SKU</label>
                    <input
                      value={form.sku}
                      onChange={(e) => setForm(f => ({ ...f, sku: e.target.value }))}
                      className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm font-mono dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-500">Category</label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => setForm(f => ({ ...f, categoryId: parseInt(e.target.value) }))}
                    className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  >
                    <option value={0}>Select…</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-500">Brand</label>
                  <select
                    value={form.brandId}
                    onChange={(e) => setForm(f => ({ ...f, brandId: parseInt(e.target.value) }))}
                    className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  >
                    <option value={0}>Select…</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-500">Price (JOD)</label>
                  <input
                    type="number"
                    step="0.001"
                    value={form.priceJod}
                    onChange={(e) => setForm(f => ({ ...f, priceJod: e.target.value }))}
                    className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-500">Compare Price</label>
                  <input
                    type="number"
                    step="0.001"
                    value={form.compareAtPriceJod}
                    onChange={(e) => setForm(f => ({ ...f, compareAtPriceJod: e.target.value }))}
                    className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  />
                </div>
                {!editingId && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-500">Stock Qty</label>
                    <input
                      type="number"
                      value={form.stockQuantity}
                      onChange={(e) => setForm(f => ({ ...f, stockQuantity: e.target.value }))}
                      className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-500">Image URL</label>
                <input
                  value={form.mainImageUrl}
                  onChange={(e) => setForm(f => ({ ...f, mainImageUrl: e.target.value }))}
                  placeholder="https://…"
                  className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm(f => ({ ...f, isFeatured: e.target.checked }))}
                  className="rounded"
                />
                Featured product
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Saving…" : editingId ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
