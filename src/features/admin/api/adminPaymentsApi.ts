import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { PaymentResponse } from '@/features/payment/types/paymentTypes';
import type { AdminPaymentMetricsResponse } from '../types/adminTypes';
import type {
  AdminAuditLogQueryParams,
  AdminAuditLogResponse,
  AdminPagedResponse,
} from '../types/adminOperationsTypes';
import type {
  AdminPaymentsPageResponse,
  AdminPaymentsQueryParams,
  AdminRefundRequest,
} from '../types/adminPaymentTypes';
import { normalizeQueryParam } from '../utils/adminFormatters';

function toStartOfDayIso(dateStr?: string): string | undefined {
  const trimmed = normalizeQueryParam(dateStr);
  return trimmed ? `${trimmed}T00:00:00` : undefined;
}

function toEndOfDayIso(dateStr?: string): string | undefined {
  const trimmed = normalizeQueryParam(dateStr);
  return trimmed ? `${trimmed}T23:59:59` : undefined;
}

export const adminPaymentsApi = {
  async getPayments(params: AdminPaymentsQueryParams = {}): Promise<AdminPaymentsPageResponse> {
    const response = await apiClient.get<AdminPaymentsPageResponse>(
      API_ENDPOINTS.ADMIN.PAYMENTS.LIST,
      {
        params: {
          page: params.page ?? 0,
          size: params.size ?? 20,
          sort: params.sort ?? 'createdAt,desc',
          q: normalizeQueryParam(params.q),
          status: normalizeQueryParam(params.status),
          paymentMethod: normalizeQueryParam(params.paymentMethod),
          from: toStartOfDayIso(params.from),
          to: toEndOfDayIso(params.to),
        },
      }
    );
    return response.data;
  },

  async getPendingRefunds(page = 0, size = 20): Promise<AdminPaymentsPageResponse> {
    const response = await apiClient.get<AdminPaymentsPageResponse>(
      API_ENDPOINTS.ADMIN.PAYMENTS.PENDING_REFUNDS,
      { params: { page, size } }
    );
    return response.data;
  },

  async getMetrics(): Promise<AdminPaymentMetricsResponse> {
    const response = await apiClient.get<AdminPaymentMetricsResponse>(
      API_ENDPOINTS.ADMIN.PAYMENTS.METRICS
    );
    return response.data;
  },

  async getPaymentByOrderNumber(orderNumber: string): Promise<PaymentResponse> {
    const response = await apiClient.get<PaymentResponse>(
      API_ENDPOINTS.PAYMENTS.BY_ORDER(orderNumber)
    );
    return response.data;
  },

  async refundPayment(
    paymentId: string,
    idempotencyKey: string,
    payload: AdminRefundRequest
  ): Promise<PaymentResponse> {
    const response = await apiClient.post<PaymentResponse>(
      API_ENDPOINTS.ADMIN.PAYMENTS.REFUND(paymentId),
      payload,
      {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      }
    );
    return response.data;
  },

  async getAuditLogs(
    params: AdminAuditLogQueryParams = {}
  ): Promise<AdminPagedResponse<AdminAuditLogResponse>> {
    const response = await apiClient.get<AdminPagedResponse<AdminAuditLogResponse>>(
      API_ENDPOINTS.ADMIN.PAYMENTS.AUDIT_LOGS,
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
