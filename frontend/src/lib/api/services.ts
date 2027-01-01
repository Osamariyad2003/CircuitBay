import { apiConfig } from "./config";

let _getToken: (() => Promise<string | null>) | null = null;

export function setClerkTokenGetter(getter: () => Promise<string | null>) {
  _getToken = getter;
}

export async function getClerkToken(): Promise<string | null> {
  if (!_getToken) return null;
  try {
    return await _getToken();
  } catch {
    return null;
  }
}

async function rawFetch(path: string, options?: RequestInit): Promise<Response> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string>),
  };

  const token = await getClerkToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  return fetch(`${apiConfig.baseUrl}${path}`, {
    ...options,
    headers,
    signal: options?.signal ?? AbortSignal.timeout(apiConfig.timeout),
  });
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await rawFetch(path, options);

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    let message = body.detail || body.title || res.statusText;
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

// Auth — Clerk handles login/register/logout; only profile endpoint remains
export const authApi = {
  me: () => request<{ userId: string; email: string; fullName: string; phone?: string; preferredLocale: string; role: string }>("/auth/profile"),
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
  minPrice: number;
  compareAtPrice: number | null;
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
    request<SearchSuggestResult>(`/search/suggest?q=${encodeURIComponent(query)}&max=${max}`),
};

// Cart
export interface CartMergeLineDto {
  variantId: number;
  sku: string;
  productName: string;
  variantLabel: string | null;
  imageUrl: string | null;
  unitPriceJod: number;
  quantity: number;
  lineTotalJod: number;
  availableQty: number;
  selectedOptions: string | null;
}

export interface CartMergeResponse {
  lines: CartMergeLineDto[];
  subtotalJod: number;
}

export const cartApi = {
  merge: (items: { variantId: number; quantity: number; selectedOptions?: string }[]) =>
    request<CartMergeResponse>("/cart/merge", { method: "POST", body: JSON.stringify({ items }) }),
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
  codFeeJod?: number;
  totalJod: number;
  paymentStatus: string;
  orderStatus: string;
  paymentRedirectUrl?: string;
}

export interface OrderDetailPayload {
  id: number;
  orderNumber: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string | null;
  notes: string | null;
  deliveryZone: string;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  subtotalJod: number;
  discountJod: number;
  shippingJod: number;
  codFeeJod: number;
  totalJod: number;
  couponCode: string | null;
  paymentReference: string | null;
  createdAt: string;
  items: {
    variantId: number;
    sku: string;
    productName: string;
    variantLabel: string | null;
    quantity: number;
    unitPriceJod: number;
    lineTotalJod: number;
    serialNumber: string | null;
  }[];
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
  get: (id: number) => request<OrderDetailPayload>(`/orders/${id}`),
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

export interface AdminDashboardResponse {
  period: string;
  revenueJod: number;
  orderCount: number;
  avgOrderValueJod: number;
  pendingRma: number;
  lowStockCount: number;
  activeProducts: number;
  recentOrders: {
    id: number;
    orderNumber: string;
    customer: string;
    totalJod: number;
    status: string;
    paymentStatus: string;
    itemCount: number;
    createdAt: string;
  }[];
  topProducts: {
    name: string;
    sold: number;
    revenueJod: number;
  }[];
}

export interface AdminOrderDto {
  id: number;
  orderNumber: string;
  customerName: string;
  email: string;
  phone: string;
  city: string | null;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotalJod: number;
  discountJod: number;
  shippingJod: number;
  codFeeJod: number;
  totalJod: number;
  itemCount: number;
  createdAt: string;
}

export interface AdminOrderListResponse {
  items: AdminOrderDto[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminInventoryItemDto {
  id: number;
  variantId: number;
  sku: string;
  productName: string;
  warehouseId: number;
  warehouseName: string;
  onHandQty: number;
  reservedQty: number;
  availableQty: number;
  reorderThreshold: number;
}

export interface AdminAnalyticsResponse {
  period: string;
  totalRevenueJod: number;
  totalOrders: number;
  avgOrderValueJod: number;
  returnRatePercent: number;
  revenueSeries: { label: string; revenueJod: number; orders: number }[];
  categoryBreakdown: { category: string; revenueJod: number; orders: number; percentage: number }[];
  topCustomers: { name: string; email: string; orders: number; spentJod: number }[];
}

export const adminApi = {
  dashboard: (period = "today") => request<AdminDashboardResponse>(`/admin/dashboard?period=${encodeURIComponent(period)}`),
  analytics: (period = "6m") => request<AdminAnalyticsResponse>(`/admin/analytics?period=${encodeURIComponent(period)}`),
  orders: (params?: { status?: string; search?: string; page?: number; pageSize?: number }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.search) qs.set("search", params.search);
    if (params?.page) qs.set("page", String(params.page));
    if (params?.pageSize) qs.set("pageSize", String(params.pageSize));
    return request<AdminOrderListResponse>(`/admin/orders?${qs}`);
  },
  updateOrderStatus: (id: number | string, status: string) =>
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
  inventory: () => request<AdminInventoryItemDto[]>("/admin/inventory"),
  transferStock: (data: { sku: string; fromWarehouse: string; toWarehouse: string; quantity: number }) =>
    request("/admin/inventory/transfer", { method: "POST", body: JSON.stringify(data) }),
  receiveStock: (data: { sku: string; warehouse: string; quantity: number }) =>
    request("/admin/inventory/receive", { method: "POST", body: JSON.stringify(data) }),
};
