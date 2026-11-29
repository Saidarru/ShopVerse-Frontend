import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { toast } from 'sonner';
import { adminPaymentsApi } from '../api/adminPaymentsApi';
import { adminOrdersKeys } from './useAdminOrders';
import { adminOverviewKeys } from './useAdminOverview';
import type { AdminAuditLogQueryParams } from '../types/adminOperationsTypes';
import type { AdminPaymentsQueryParams, AdminRefundRequest } from '../types/adminPaymentTypes';

export const adminPaymentsKeys = {
  all: ['admin', 'payments'] as const,
  lists: () => [...adminPaymentsKeys.all, 'list'] as const,
  list: (params: AdminPaymentsQueryParams) => [...adminPaymentsKeys.lists(), params] as const,
  pendingRefunds: (page: number, size: number) =>
    [...adminPaymentsKeys.all, 'pendingRefunds', page, size] as const,
  metrics: () => [...adminPaymentsKeys.all, 'metrics'] as const,
  byOrder: (orderNumber: string) => [...adminPaymentsKeys.all, 'byOrder', orderNumber] as const,
  auditLogs: (params: AdminAuditLogQueryParams) =>
    [...adminPaymentsKeys.all, 'audit', params] as const,
};

export function useAdminPaymentsList(params: AdminPaymentsQueryParams) {
  return useQuery({
    queryKey: adminPaymentsKeys.list(params),
    queryFn: () => adminPaymentsApi.getPayments(params),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminPendingRefunds(page: number, size: number, enabled = true) {
  return useQuery({
    queryKey: adminPaymentsKeys.pendingRefunds(page, size),
    queryFn: () => adminPaymentsApi.getPendingRefunds(page, size),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminPaymentMetrics() {
  return useQuery({
    queryKey: adminPaymentsKeys.metrics(),
    queryFn: () => adminPaymentsApi.getMetrics(),
    staleTime: 30_000,
    retry: false,
  });
}

export function useAdminPaymentByOrder(orderNumber?: string) {
  return useQuery({
    queryKey: adminPaymentsKeys.byOrder(orderNumber ?? ''),
    queryFn: async () => {
      try {
        return await adminPaymentsApi.getPaymentByOrderNumber(orderNumber!);
      } catch (err) {
        if (isAxiosError(err) && err.response?.status === 404) {
          return null;
        }
        throw err;
      }
    },
    enabled: Boolean(orderNumber && orderNumber.trim().length > 0),
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminPaymentAuditLogs(params: AdminAuditLogQueryParams, enabled = true) {
  return useQuery({
    queryKey: adminPaymentsKeys.auditLogs(params),
    queryFn: () => adminPaymentsApi.getAuditLogs(params),
    enabled,
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminRefundPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      paymentId,
      idempotencyKey,
      payload,
    }: {
      paymentId: string;
      idempotencyKey: string;
      payload: AdminRefundRequest;
    }) => adminPaymentsApi.refundPayment(paymentId, idempotencyKey, payload),
    onSuccess: (updated) => {
      if (updated.status === 'REFUNDED') {
        toast.success(`Payment ${updated.paymentId} marked REFUNDED.`);
      } else if (updated.status === 'REFUND_PENDING') {
        toast.info(`Refund for ${updated.paymentId} is REFUND_PENDING reconciliation.`);
      } else if (updated.status === 'REFUND_FAILED') {
        toast.error(`Refund provider declined attempt for ${updated.paymentId}.`);
      }
      queryClient.invalidateQueries({ queryKey: adminPaymentsKeys.all });
      queryClient.invalidateQueries({ queryKey: adminOrdersKeys.detail(updated.orderNumber) });
      queryClient.invalidateQueries({ queryKey: adminOrdersKeys.all });
      queryClient.invalidateQueries({ queryKey: adminOverviewKeys.paymentMetrics });
    },
  });
}
