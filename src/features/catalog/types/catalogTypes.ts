/**
 * ShopVerse Product Catalog Domain Types
 * Maps strictly to Product Service DTOs exposed via Spring Cloud Gateway (:8080).
 *
 * Backend Canonical Sources:
 *   - com.shopverse.productservice.dto.ProductResponse
 *   - com.shopverse.productservice.dto.PagedResponse
 *   - com.shopverse.productservice.dto.BatchProductRequest
 *   - com.shopverse.productservice.dto.BatchProductResponse
 *   - com.shopverse.productservice.dto.BatchProductItemResponse
 *   - com.shopverse.productservice.dto.ProductAvailabilityStatus
 */

export type ProductStatus = 'ACTIVE' | 'INACTIVE';

export type ProductAvailabilityStatus = 'AVAILABLE' | 'INACTIVE' | 'NOT_FOUND';

export interface ProductResponse {
  id: number;
  name: string;
  description: string | null;
  sku: string;
  price: number | string; // BigDecimal serialized from backend
  stockQuantity: number;
  category: string;
  status: ProductStatus;
  modifiedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface BatchProductRequest {
  productIds: number[];
}

export interface BatchProductItemResponse {
  id: number;
  availabilityStatus: ProductAvailabilityStatus;
  name: string | null;
  sku: string | null;
  price: number | string | null;
  stockQuantity: number | null;
  category: string | null;
  status: ProductStatus | null;
  reason: string | null;
}

export interface BatchProductResponse {
  products: BatchProductItemResponse[];
}

/**
 * Backend ALLOWED_SORT_PROPERTIES whitelist:
 * ['id', 'name', 'price', 'stockQuantity', 'category', 'createdAt', 'updatedAt']
 */
export type ProductSortProperty =
  | 'id'
  | 'name'
  | 'price'
  | 'stockQuantity'
  | 'category'
  | 'createdAt'
  | 'updatedAt';

export type SortDirection = 'asc' | 'desc';

export type ProductSortOption = `${ProductSortProperty},${SortDirection}`;

export interface CatalogFilterParams {
  page?: number;
  size?: number;
  sort?: string;
  category?: string;
  search?: string;
}
