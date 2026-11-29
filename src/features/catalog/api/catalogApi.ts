import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  BatchProductRequest,
  BatchProductResponse,
  CatalogFilterParams,
  PagedResponse,
  ProductResponse,
} from '../types/catalogTypes';

/**
 * ShopVerse Product Catalog API Service
 * Centralizes all public product catalog queries and batch availability lookups.
 * All requests route through Spring Cloud Gateway at http://localhost:8080.
 *
 * ARCHITECTURAL INVARIANTS:
 * - Public endpoints require no authentication.
 * - Sorting properties are strictly validated against backend ALLOWED_SORT_PROPERTIES.
 * - Server query parameters only forward supported backend parameters (page, size, sort, category).
 * - Keyword search is strictly client-side over currently loaded results.
 */
export const catalogApi = {
  /**
   * Fetch paginated product listing with optional category and sorting.
   */
  async getProducts(params?: CatalogFilterParams): Promise<PagedResponse<ProductResponse>> {
    const queryParams: Record<string, string | number> = {};

    if (params?.page !== undefined) queryParams.page = params.page;
    if (params?.size !== undefined) queryParams.size = params.size;
    if (params?.sort) queryParams.sort = params.sort;
    if (params?.category && params.category.trim() !== '') {
      queryParams.category = params.category.trim();
    }

    const response = await apiClient.get<PagedResponse<ProductResponse>>(
      API_ENDPOINTS.PRODUCTS.LIST,
      { params: queryParams }
    );
    return response.data;
  },

  /**
   * Fetch single product details by ID.
   */
  async getProductById(id: number | string): Promise<ProductResponse> {
    const response = await apiClient.get<ProductResponse>(
      API_ENDPOINTS.PRODUCTS.BY_ID(id)
    );
    return response.data;
  },

  /**
   * Fetch single product details by unique SKU.
   */
  async getProductBySku(sku: string): Promise<ProductResponse> {
    const response = await apiClient.get<ProductResponse>(
      API_ENDPOINTS.PRODUCTS.BY_SKU(sku)
    );
    return response.data;
  },

  /**
   * Batch resolve product availability and current prices/stocks.
   * Public endpoint whitelisted at Gateway edge filter.
   * Preserves exact requested ID order.
   */
  async getProductsBatch(productIds: number[]): Promise<BatchProductResponse> {
    const payload: BatchProductRequest = { productIds };
    const response = await apiClient.post<BatchProductResponse>(
      API_ENDPOINTS.PRODUCTS.BATCH,
      payload
    );
    return response.data;
  },
};
