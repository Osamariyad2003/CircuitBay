import { apiConfig } from "./config";

let refreshPromise: Promise<void> | null = null;

async function rawFetch(path: string, options?: RequestInit): Promise<Response> {
  return fetch(`${apiConfig.baseUrl}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    signal: options?.signal ?? AbortSignal.timeout(apiConfig.timeout),
  });
}

async function tryRefreshToken(): Promise<boolean> {
  try {
    const res = await rawFetch("/auth/refresh", { method: "POST" });
    return res.ok;
  } catch {
    return false;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let res = await rawFetch(path, options);

  if (res.status === 401 && !path.startsWith("/auth/")) {
    if (!refreshPromise) {
      refreshPromise = tryRefreshToken().then((ok) => {
        refreshPromise = null;
        if (!ok) throw new ApiError(401, "Session expired", {});
      });
    }
    try {
      await refreshPromise;
      res = await rawFetch(path, options);
    } catch {
      // refresh failed, fall through to error handling below
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    let message = body.title || res.statusText;
    if (body.errors && typeof body.errors === "object") {
      const msgs = Object.values(body.errors).flat() as string[];
      if (msgs.length) message = msgs.join(". ");
    }
    throw new ApiError(res.status, message, body);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Auth
export const authApi = {
  register: (data: { email: string; password: string; fullName: string; phone?: string }) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(data) }),
  logout: () => request("/auth/logout", { method: "POST" }),
  refresh: () => request("/auth/refresh", { method: "POST" }),
  me: () => request<{ userId: string; email: string; fullName: string; phone?: string; preferredLocale: string; role: string }>("/auth/profile"),
  forgotPassword: (email: string) =>
    request<{ message: string; token?: string }>("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) }),
  resetPassword: (data: { email: string; token: string; newPassword: string }) =>
    request<{ message: string }>("/auth/reset-password", { method: "POST", body: JSON.stringify(data) }),
  verifyEmail: (data: { userId: string; token: string }) =>
    request<{ message: string }>("/auth/verify-email", { method: "POST", body: JSON.stringify(data) }),
  resendVerification: () =>
    request<{ message: string; token?: string }>("/auth/resend-verification", { method: "POST" }),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    request("/auth/change-password", { method: "POST", body: JSON.stringify(data) }),
};

// Catalog — matches backend ProductsController, CategoriesController, SearchController
export interface ProductCardDto {
  id: number;
  name: string;
  nameAr: string;
  slug: string;
  mainImageUrl: string | null;
  brandName: string;
  brandSlug: string;
  categoryName: string;
  categorySlug: string;
  minPriceJod: number;
  compareAtPriceJod: number | null;
  inStock: boolean;
  isFeatured: boolean;
}

export interface ProductListResponse {
  items: ProductCardDto[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  facets: {
    brands: { key: string; label: string; count: number }[];
    categories: { key: string; label: string; count: number }[];
    conditions: { key: string; label: string; count: number }[];
    specs: Record<string, { key: string; label: string; count: number }[]>;
    priceMin: number;
    priceMax: number;
  };
}

export interface ProductDetailDto {
  id: number;
  name: string;
  nameAr: string;
  slug: string;
  description: string | null;
  descriptionAr: string | null;
  mainImageUrl: string | null;
  brand: { id: number; name: string; slug: string; logoUrl: string | null };
  category: { id: number; name: string; nameAr: string; slug: string; path: string };
  isFeatured: boolean;
  variants: {
    id: number; sku: string; variantLabel: string; condition: number;
    priceJod: number; compareAtPriceJod: number | null; weightGrams: number | null;
    imageUrl: string | null; specs: Record<string, unknown>; availableQty: number;
  }[];
  optionGroups: {
    id: number; name: string; nameAr: string; sortOrder: number;
    values: { id: number; label: string; labelAr: string; priceAdjustmentJod: number; sortOrder: number }[];
  }[];
  images: { id: number; url: string; altText: string | null; sortOrder: number }[];
}

export interface CategoryDto {
  id: number; name: string; nameAr: string; slug: string;
  description: string | null; descriptionAr: string | null;
  imageUrl: string | null; path: string; parentId: number | null;
  sortOrder: number; productCount: number; children: CategoryDto[];
}

export interface SearchSuggestResult {
  products: { id: number; name: string; nameAr: string; slug: string; mainImageUrl: string | null; priceJod: number }[];
  categories: { id: number; name: string; nameAr: string; slug: string }[];
}

export const catalogApi = {
  list: (params?: {
    category?: string; brand?: string; search?: string; minPrice?: number; maxPrice?: number;
    inStock?: boolean; condition?: number; sortBy?: string; page?: number; pageSize?: number; featured?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set("category", params.category);
    if (params?.brand) qs.set("brand", params.brand);
    if (params?.search) qs.set("search", params.search);
    if (params?.minPrice != null) qs.set("minPrice", String(params.minPrice));
    if (params?.maxPrice != null) qs.set("maxPrice", String(params.maxPrice));
    if (params?.inStock != null) qs.set("inStock", String(params.inStock));
    if (params?.condition != null) qs.set("condition", String(params.condition));
    if (params?.sortBy) qs.set("sortBy", params.sortBy);
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    if (params?.featured != null) qs.set("featured", String(params.featured));
    return request<ProductListResponse>(`/products?${qs}`);
  },
  get: (slug: string) => request<ProductDetailDto>(`/products/${slug}`),
  compare: (ids: number[]) => request(`/products/compare?ids=${ids.join(",")}`),
  availability: (productId: number) => request(`/products/${productId}/availability`),
  categories: () => request<CategoryDto[]>(`/categories`),
  suggest: (query: string, max = 8) =>
    request<SearchSuggestResult>(`/search/suggest?query=${encodeURIComponent(query)}&max=${max}`),
};

// Cart
export const cartApi = {
  get: () => request("/cart"),
  merge: (items: { variantId: number; quantity: number }[]) =>
    request("/cart/merge", { method: "POST", body: JSON.stringify({ items }) }),
  clear: () => request("/cart", { method: "DELETE" }),
};

// Orders
export interface CheckoutRequestPayload {
  items: { variantId: number; quantity: number; selectedOptions?: string }[];
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city?: string;
  notes?: string;
  deliveryZone: number;
  paymentMethod: number;
  couponCode?: string;
}

export interface CheckoutResponsePayload {
  orderId: number;
  orderNumber: string;
  subtotalJod: number;
  discountJod: number;
  shippingJod: number;
  totalJod: number;
  paymentStatus: string;
  orderStatus: string;
  paymentRedirectUrl?: string;
}

export interface ShippingRate {
  zone: number;
  zoneLabel: string;
  feeJod: number;
  estimatedDays: string;
}

export const ordersApi = {
  checkout: (data: CheckoutRequestPayload, idempotencyKey?: string) =>
    request<CheckoutResponsePayload>("/orders/checkout", {
      method: "POST",
      body: JSON.stringify(data),
      headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
    }),
  list: () => request<{ id: number; orderNumber: string; status: string; paymentStatus: string; totalJod: number; itemCount: number; createdAt: string }[]>("/orders"),
  get: (id: number) => request(`/orders/${id}`),
  shippingRates: (subtotalJod: number) =>
    request<ShippingRate[]>(`/orders/shipping-rates?subtotalJod=${subtotalJod}`),
};

// Inventory
export const inventoryApi = {
  check: (variantId: number) => request<{ available: number }>(`/inventory/${variantId}`),
};

// Addresses
export interface AddressDto {
  id: number;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  postalCode: string | null;
  country: string;
  isDefault: boolean;
}

export const addressApi = {
  list: () => request<AddressDto[]>("/account/addresses"),
  create: (data: Omit<AddressDto, "id">) =>
    request<AddressDto>("/account/addresses", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: Partial<AddressDto>) =>
    request<AddressDto>(`/account/addresses/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  remove: (id: number) => request(`/account/addresses/${id}`, { method: "DELETE" }),
  setDefault: (id: number) =>
    request(`/account/addresses/${id}/default`, { method: "PATCH" }),
};

// Admin
export interface AdminProductDto {
  id: number;
  name: string;
  nameAr: string;
  slug: string;
  mainImageUrl: string | null;
  brandName: string;
  categoryName: string;
  sku: string;
  priceJod: number;
  compareAtPriceJod: number | null;
  totalStock: number;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface CreateProductRequest {
  name: string;
  nameAr: string;
  slug: string;
  description?: string;
  descriptionAr?: string;
  categoryId: number;
  brandId: number;
  isFeatured: boolean;
  mainImageUrl?: string;
  sku: string;
  priceJod: number;
  compareAtPriceJod?: number;
  stockQuantity: number;
}

export interface UpdateProductRequest {
  name?: string;
  nameAr?: string;
  description?: string;
  descriptionAr?: string;
  categoryId?: number;
  brandId?: number;
  isFeatured?: boolean;
  isActive?: boolean;
  mainImageUrl?: string;
  priceJod?: number;
  compareAtPriceJod?: number;
}

export const adminApi = {
  dashboard: () => request("/admin/dashboard"),
  orders: (params?: { status?: string; page?: number }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.page) qs.set("page", String(params.page));
    return request(`/admin/orders?${qs}`);
  },
  updateOrderStatus: (id: string, status: string) =>
    request(`/admin/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
  products: (params?: { search?: string; category?: string; brand?: string; featured?: boolean; sortBy?: string; page?: number; pageSize?: number }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.category) qs.set("category", params.category);
    if (params?.brand) qs.set("brand", params.brand);
    if (params?.featured != null) qs.set("featured", String(params.featured));
    if (params?.sortBy) qs.set("sortBy", params.sortBy);
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    return request<ProductListResponse>(`/admin/products?${qs}`);
  },
  createProduct: (data: CreateProductRequest) =>
    request<AdminProductDto>("/admin/products", { method: "POST", body: JSON.stringify(data) }),
  updateProduct: (id: number, data: UpdateProductRequest) =>
    request<AdminProductDto>(`/admin/products/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteProduct: (id: number) =>
    request(`/admin/products/${id}`, { method: "DELETE" }),
  inventory: () => request("/admin/inventory"),
  transferStock: (data: { sku: string; fromWarehouse: string; toWarehouse: string; quantity: number }) =>
    request("/admin/inventory/transfer", { method: "POST", body: JSON.stringify(data) }),
};
