import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  AdminAggregatedAuditLogResponse,
  AdminAggregatedAuditQueryParams,
  AdminHealthSummaryResponse,
  AdminOrderMetricsResponse,
  AdminPaymentMetricsResponse,
  AdminProductMetricsResponse,
  AdminShipmentMetricsResponse,
  AdminUserMetricsResponse,
} from '../types/adminTypes';
import { normalizeQueryParam } from '../utils/adminFormatters';

function toStartOfDayIso(dateStr?: string): string | undefined {
  const trimmed = normalizeQueryParam(dateStr);
  return trimmed ? `${trimmed}T00:00:00` : undefined;
}

function toEndOfDayIso(dateStr?: string): string | undefined {
  const trimmed = normalizeQueryParam(dateStr);
  return trimmed ? `${trimmed}T23:59:59` : undefined;
}

export const adminOverviewApi = {
  async getUserMetrics(): Promise<AdminUserMetricsResponse> {
    const response = await apiClient.get<AdminUserMetricsResponse>(API_ENDPOINTS.ADMIN.USERS.METRICS);
    return response.data;
  },

  async getProductMetrics(lowStockThreshold = 10): Promise<AdminProductMetricsResponse> {
    const response = await apiClient.get<AdminProductMetricsResponse>(
      API_ENDPOINTS.ADMIN.PRODUCTS.METRICS,
      { params: { lowStockThreshold } }
    );
    return response.data;
  },

  async getOrderMetrics(): Promise<AdminOrderMetricsResponse> {
    const response = await apiClient.get<AdminOrderMetricsResponse>(API_ENDPOINTS.ADMIN.ORDERS.METRICS);
    return response.data;
  },

  async getShipmentMetrics(): Promise<AdminShipmentMetricsResponse> {
    const response = await apiClient.get<AdminShipmentMetricsResponse>(API_ENDPOINTS.ADMIN.SHIPMENTS.METRICS);
    return response.data;
  },

  async getPaymentMetrics(): Promise<AdminPaymentMetricsResponse> {
    const response = await apiClient.get<AdminPaymentMetricsResponse>(API_ENDPOINTS.ADMIN.PAYMENTS.METRICS);
    return response.data;
  },

  async getPlatformHealth(): Promise<AdminHealthSummaryResponse> {
    const response = await apiClient.get<AdminHealthSummaryResponse>(API_ENDPOINTS.ADMIN.PLATFORM.HEALTH);
    return response.data;
  },

  async getAggregatedAuditLogs(
    params: AdminAggregatedAuditQueryParams = {}
  ): Promise<AdminAggregatedAuditLogResponse> {
    const response = await apiClient.get<AdminAggregatedAuditLogResponse>(
      API_ENDPOINTS.ADMIN.PLATFORM.AUDIT_LOGS,
      {
        params: {
          page: params.page ?? 0,
          size: params.size ?? 20,
          domain: normalizeQueryParam(params.domain),
          actionType: normalizeQueryParam(params.actionType),
          actorEmail: normalizeQueryParam(params.actorEmail),
          q: normalizeQueryParam(params.q),
          from: toStartOfDayIso(params.from),
          to: toEndOfDayIso(params.to),
        },
      }
    );
    return response.data;
  },
};
