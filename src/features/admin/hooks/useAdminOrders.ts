import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { catalogKeys } from '@/features/catalog/api/catalogKeys';
import { adminOrdersApi } from '../api/adminOrdersApi';
import { adminOverviewKeys } from './useAdminOverview';
import type { AdminAuditLogQueryParams } from '../types/adminOperationsTypes';
import type { AdminOrdersQueryParams, AdminReasonRequest } from '../types/adminOrderTypes';

export const adminOrdersKeys = {
  all: ['admin', 'orders'] as const,
  lists: () => [...adminOrdersKeys.all, 'list'] as const,
  list: (params: AdminOrdersQueryParams) => [...adminOrdersKeys.lists(), params] as const,
  metrics: () => [...adminOrdersKeys.all, 'metrics'] as const,
  stuckSagas: (page: number, size: number) =>
    [...adminOrdersKeys.all, 'stuckSagas', page, size] as const,
  failedRefunds: (page: number, size: number) =>
    [...adminOrdersKeys.all, 'failedRefunds', page, size] as const,
  details: () => [...adminOrdersKeys.all, 'detail'] as const,
  detail: (orderNumber: string) => [...adminOrdersKeys.details(), orderNumber] as const,
  auditLogs: (params: AdminAuditLogQueryParams & { domain?: string }) =>
    [...adminOrdersKeys.all, 'audit', params] as const,
};

export function useAdminOrdersList(params: AdminOrdersQueryParams) {
  return useQuery({
    queryKey: adminOrdersKeys.list(params),
    queryFn: () => adminOrdersApi.getOrders(params),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminOrderMetrics() {
  return useQuery({
    queryKey: adminOrdersKeys.metrics(),
    queryFn: () => adminOrdersApi.getMetrics(),
    staleTime: 30_000,
    retry: false,
  });
}

export function useAdminStuckSagas(page: number, size: number, enabled = true) {
  return useQuery({
    queryKey: adminOrdersKeys.stuckSagas(page, size),
    queryFn: () => adminOrdersApi.getStuckSagas(page, size),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminFailedRefunds(page: number, size: number, enabled = true) {
  return useQuery({
    queryKey: adminOrdersKeys.failedRefunds(page, size),
    queryFn: () => adminOrdersApi.getFailedRefunds(page, size),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminOrderDetail(orderNumber?: string) {
  return useQuery({
    queryKey: adminOrdersKeys.detail(orderNumber ?? ''),
    queryFn: () => adminOrdersApi.getOrderDetail(orderNumber!),
    enabled: Boolean(orderNumber && orderNumber.trim().length > 0),
    staleTime: 10_000,
    retry: false,
  });
}

export function useAdminOrderAuditLogs(
  params: AdminAuditLogQueryParams & { domain?: string },
  enabled = true
) {
  return useQuery({
    queryKey: adminOrdersKeys.auditLogs(params),
    queryFn: () => adminOrdersApi.getAuditLogs(params),
    enabled,
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminCancelOrder(orderNumber?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, reason }: { orderId: number; reason?: string }) =>
      adminOrdersApi.cancelOrder(orderId, reason),
    onSuccess: (updated) => {
      toast.success(`Order ${updated.orderNumber} cancelled.`);
      queryClient.invalidateQueries({ queryKey: adminOrdersKeys.all });
      if (orderNumber) {
        queryClient.invalidateQueries({ queryKey: adminOrdersKeys.detail(orderNumber) });
      }
      queryClient.invalidateQueries({ queryKey: adminOverviewKeys.orderMetrics });
      queryClient.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });
}

export function useAdminRetryFailedRefundOutbox(orderNumber?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      outboxId,
      request,
    }: {
      outboxId: string | number;
      request: AdminReasonRequest;
    }) => adminOrdersApi.retryFailedRefund(outboxId, request),
    onSuccess: (updated) => {
      toast.success(`Outbox #${updated.id} retry finished with status ${updated.status}.`);
      queryClient.invalidateQueries({ queryKey: adminOrdersKeys.all });
      if (orderNumber) {
        queryClient.invalidateQueries({ queryKey: adminOrdersKeys.detail(orderNumber) });
      }
      queryClient.invalidateQueries({ queryKey: adminOverviewKeys.orderMetrics });
      queryClient.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });
}
