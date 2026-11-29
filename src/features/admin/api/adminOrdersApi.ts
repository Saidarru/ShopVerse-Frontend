import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { OrderResponse } from '@/features/orders/types/orderTypes';
import type { AdminOrderMetricsResponse } from '../types/adminTypes';
import type {
  AdminAuditLogQueryParams,
  AdminAuditLogResponse,
  AdminPagedResponse,
} from '../types/adminOperationsTypes';
import type {
  AdminOrderDetailResponse,
  AdminOrdersPageResponse,
  AdminOrdersQueryParams,
  AdminReasonRequest,
  AdminRefundOutboxDto,
  AdminSagaSummaryDto,
} from '../types/adminOrderTypes';
import { normalizeQueryParam } from '../utils/adminFormatters';

function toStartOfDayIso(dateStr?: string): string | undefined {
  const trimmed = normalizeQueryParam(dateStr);
  return trimmed ? `${trimmed}T00:00:00` : undefined;
}

function toEndOfDayIso(dateStr?: string): string | undefined {
  const trimmed = normalizeQueryParam(dateStr);
  return trimmed ? `${trimmed}T23:59:59` : undefined;
}

export const adminOrdersApi = {
  async getOrders(params: AdminOrdersQueryParams = {}): Promise<AdminOrdersPageResponse> {
    const parsedUserId =
      params.userId && /^\d+$/.test(params.userId.trim()) ? Number(params.userId.trim()) : undefined;

    const response = await apiClient.get<AdminOrdersPageResponse>(API_ENDPOINTS.ADMIN.ORDERS.LIST, {
      params: {
        page: params.page ?? 0,
        size: params.size ?? 20,
        sort: params.sort ?? 'createdAt,desc',
        q: normalizeQueryParam(params.q),
        status: normalizeQueryParam(params.status),
        userId: parsedUserId,
        from: toStartOfDayIso(params.from),
        to: toEndOfDayIso(params.to),
      },
    });
    return response.data;
  },

  async getOrderDetail(orderNumber: string): Promise<AdminOrderDetailResponse> {
    const response = await apiClient.get<AdminOrderDetailResponse>(
      API_ENDPOINTS.ADMIN.ORDERS.BY_NUMBER(orderNumber)
    );
    return response.data;
  },

  async getMetrics(): Promise<AdminOrderMetricsResponse> {
    const response = await apiClient.get<AdminOrderMetricsResponse>(
      API_ENDPOINTS.ADMIN.ORDERS.METRICS
    );
    return response.data;
  },

  async getStuckSagas(page = 0, size = 20): Promise<AdminPagedResponse<AdminSagaSummaryDto>> {
    const response = await apiClient.get<AdminPagedResponse<AdminSagaSummaryDto>>(
      API_ENDPOINTS.ADMIN.ORDERS.STUCK_SAGAS,
      { params: { page, size } }
    );
    return response.data;
  },

  async getFailedRefunds(page = 0, size = 20): Promise<AdminPagedResponse<AdminRefundOutboxDto>> {
    const response = await apiClient.get<AdminPagedResponse<AdminRefundOutboxDto>>(
      API_ENDPOINTS.ADMIN.ORDERS.FAILED_REFUNDS,
      { params: { page, size } }
    );
    return response.data;
  },

  async retryFailedRefund(
    outboxId: string | number,
    payload: AdminReasonRequest
  ): Promise<AdminRefundOutboxDto> {
    const response = await apiClient.post<AdminRefundOutboxDto>(
      API_ENDPOINTS.ADMIN.ORDERS.RETRY_REFUND(outboxId),
      payload
    );
    return response.data;
  },

  async cancelOrder(orderId: number, reason?: string): Promise<OrderResponse> {
    const response = await apiClient.post<OrderResponse>(
      API_ENDPOINTS.ORDERS.CANCEL(orderId),
      reason ? { reason } : {}
    );
    return response.data;
  },

  async getAuditLogs(
    params: AdminAuditLogQueryParams & { domain?: string } = {}
  ): Promise<AdminPagedResponse<AdminAuditLogResponse>> {
    const response = await apiClient.get<AdminPagedResponse<AdminAuditLogResponse>>(
      API_ENDPOINTS.ADMIN.ORDERS.AUDIT_LOGS,
      {
        params: {
          page: params.page ?? 0,
          size: params.size ?? 10,
          domain: normalizeQueryParam(params.domain),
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
