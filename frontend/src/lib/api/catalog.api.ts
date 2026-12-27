import { apiFetch } from "./client";

export interface CategoryDto {
  id: number;
  name: string;
  nameAr: string;
  slug: string;
  imageUrl?: string;
  path: string;
  parentId?: number;
  children?: CategoryDto[];
}

export interface BrandDto {
  id: number;
  name: string;
  slug: string;
  logoUrl?: string;
}

export interface ProductVariantDto {
  id: number;
  sku: string;
  variantLabel?: string;
  condition: string;
  priceJod: number;
  compareAtPriceJod?: number;
  imageUrl?: string;
  specs: Record<string, unknown>;
  availableQty: number;
}

export interface ProductDto {
  id: number;
  name: string;
  nameAr: string;
  slug: string;
  description?: string;
  descriptionAr?: string;
  mainImageUrl?: string;
  categoryId: number;
  brandId: number;
  brand: BrandDto;
  isFeatured: boolean;
  variants: ProductVariantDto[];
}

export interface ProductListResponse {
  items: ProductDto[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  minPrice: number;
  maxPrice: number;
  brandFacets: { brandId: number; brandName: string; count: number }[];
}

export interface SearchSuggestionDto {
  productId: number;
  name: string;
  slug: string;
  imageUrl?: string;
  priceJod: number;
}

export function getCategories() {
  return apiFetch<CategoryDto[]>("/categories");
}

export function getProducts(params: URLSearchParams) {
  return apiFetch<ProductListResponse>(`/products?${params.toString()}`);
}

export function getProductBySlug(slug: string) {
  return apiFetch<ProductDto>(`/products/${slug}`);
}

export function searchSuggest(q: string) {
  return apiFetch<SearchSuggestionDto[]>(
    `/search/suggest?q=${encodeURIComponent(q)}`,
  );
}

export function getCompareProducts(ids: number[]) {
  return apiFetch<ProductDto[]>(
    `/products/compare?ids=${ids.join(",")}`,
  );
}
