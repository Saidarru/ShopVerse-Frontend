import type { ProductResponse, ProductStatus } from '@/features/catalog/types/catalogTypes';
import type { AdminPagedResponse } from './adminOperationsTypes';

export type AdminStockStateFilter = 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export interface AdminProductsQueryParams {
  page?: number;
  size?: number;
  sort?: string;
  q?: string;
  category?: string;
  status?: ProductStatus | '';
  stockState?: AdminStockStateFilter;
  lowStockThreshold?: number;
}

export interface AdminCategorySummaryResponse {
  category: string;
  totalCount: number;
  activeCount: number;
  outOfStockCount: number;
}

export interface AdminProductCreateRequest {
  name: string;
  description?: string;
  sku: string;
  price: number;
  stockQuantity: number;
  category: string;
}

export interface AdminProductUpdateRequest {
  name: string;
  description?: string | null;
  price: number;
  stockQuantity?: number | null;
  category: string;
}

export interface AdminProductStatusRequest {
  status: ProductStatus;
}

export interface AdminStockAdjustmentRequest {
  delta: number;
  reason: string;
}

export type AdminProductsPageResponse = AdminPagedResponse<ProductResponse>;
