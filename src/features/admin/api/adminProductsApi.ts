import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { ProductResponse } from '@/features/catalog/types/catalogTypes';
import type { AdminProductMetricsResponse } from '../types/adminTypes';
import type {
  AdminAuditLogQueryParams,
  AdminAuditLogResponse,
  AdminPagedResponse,
} from '../types/adminOperationsTypes';
import type {
  AdminCategorySummaryResponse,
  AdminProductCreateRequest,
  AdminProductStatusRequest,
  AdminProductUpdateRequest,
  AdminProductsPageResponse,
  AdminProductsQueryParams,
  AdminStockAdjustmentRequest,
} from '../types/adminProductTypes';
import { normalizeQueryParam } from '../utils/adminFormatters';

export const adminProductsApi = {
  async getProducts(params: AdminProductsQueryParams = {}): Promise<AdminProductsPageResponse> {
    const response = await apiClient.get<AdminProductsPageResponse>(
      API_ENDPOINTS.ADMIN.PRODUCTS.LIST,
      {
        params: {
          page: params.page ?? 0,
          size: params.size ?? 20,
          sort: params.sort ?? 'id,desc',
          q: normalizeQueryParam(params.q),
          category: normalizeQueryParam(params.category),
          status: normalizeQueryParam(params.status),
          stockState: params.stockState ?? 'ALL',
          lowStockThreshold: params.lowStockThreshold ?? 10,
        },
      }
    );
    return response.data;
  },

  async getProductById(id: string | number): Promise<ProductResponse> {
    const response = await apiClient.get<ProductResponse>(API_ENDPOINTS.PRODUCTS.BY_ID(id));
    return response.data;
  },

  async getMetrics(lowStockThreshold = 10): Promise<AdminProductMetricsResponse> {
    const response = await apiClient.get<AdminProductMetricsResponse>(
      API_ENDPOINTS.ADMIN.PRODUCTS.METRICS,
      { params: { lowStockThreshold } }
    );
    return response.data;
  },

  async getCategories(): Promise<AdminCategorySummaryResponse[]> {
    const response = await apiClient.get<AdminCategorySummaryResponse[]>(
      API_ENDPOINTS.ADMIN.PRODUCTS.CATEGORIES
    );
    return response.data;
  },

  async createProduct(payload: AdminProductCreateRequest): Promise<ProductResponse> {
    const response = await apiClient.post<ProductResponse>(API_ENDPOINTS.PRODUCTS.LIST, payload);
    return response.data;
  },

  async updateProduct(
    id: string | number,
    payload: AdminProductUpdateRequest
  ): Promise<ProductResponse> {
    const response = await apiClient.put<ProductResponse>(API_ENDPOINTS.PRODUCTS.BY_ID(id), {
      ...payload,
      stockQuantity: payload.stockQuantity ?? null,
    });
    return response.data;
  },

  async updateProductStatus(
    id: string | number,
    payload: AdminProductStatusRequest
  ): Promise<ProductResponse> {
    const response = await apiClient.patch<ProductResponse>(
      API_ENDPOINTS.PRODUCTS.STATUS(id),
      payload
    );
    return response.data;
  },

  async adjustStock(
    id: string | number,
    payload: AdminStockAdjustmentRequest
  ): Promise<ProductResponse> {
    const response = await apiClient.patch<ProductResponse>(
      API_ENDPOINTS.ADMIN.PRODUCTS.ADJUST_STOCK(id),
      payload
    );
    return response.data;
  },

  async getAuditLogs(
    params: AdminAuditLogQueryParams = {}
  ): Promise<AdminPagedResponse<AdminAuditLogResponse>> {
    const response = await apiClient.get<AdminPagedResponse<AdminAuditLogResponse>>(
      API_ENDPOINTS.ADMIN.PRODUCTS.AUDIT_LOGS,
      {
        params: {
          page: params.page ?? 0,
          size: params.size ?? 10,
          actionType: normalizeQueryParam(params.actionType),
          actorEmail: normalizeQueryParam(params.actorEmail),
          q: normalizeQueryParam(params.q),
          from: normalizeQueryParam(params.from),
          to: normalizeQueryParam(params.to),
        },
      }
    );
    return response.data;
  },
};
