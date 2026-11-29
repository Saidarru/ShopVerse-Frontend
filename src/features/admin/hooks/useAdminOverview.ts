import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminOverviewApi } from '../api/adminOverviewApi';
import { adminOrdersApi } from '../api/adminOrdersApi';
import { adminPaymentsApi } from '../api/adminPaymentsApi';
import type { AdminAggregatedAuditQueryParams } from '../types/adminTypes';

export const adminOverviewKeys = {
  all: ['admin', 'overview'] as const,
  userMetrics: ['admin', 'overview', 'users'] as const,
  productMetrics: ['admin', 'overview', 'products'] as const,
  orderMetrics: ['admin', 'overview', 'orders'] as const,
  shipmentMetrics: ['admin', 'overview', 'shipments'] as const,
  paymentMetrics: ['admin', 'overview', 'payments'] as const,
  health: ['admin', 'overview', 'health'] as const,
  stuckSagas: ['admin', 'overview', 'stuckSagas'] as const,
  failedRefunds: ['admin', 'overview', 'failedRefunds'] as const,
  pendingPaymentRefunds: ['admin', 'overview', 'pendingPaymentRefunds'] as const,
  auditLogs: (params?: AdminAggregatedAuditQueryParams) =>
    ['admin', 'overview', 'auditLogs', params ?? {}] as const,
};

/**
 * Queries real F8.2 admin metrics and platform health independently
 * so single-service interruptions remain isolated and visibly flagged.
 */
export function useAdminOverview() {
  const queryClient = useQueryClient();

  const userMetrics = useQuery({
    queryKey: adminOverviewKeys.userMetrics,
    queryFn: () => adminOverviewApi.getUserMetrics(),
    staleTime: 30_000,
    retry: false,
  });

  const productMetrics = useQuery({
    queryKey: adminOverviewKeys.productMetrics,
    queryFn: () => adminOverviewApi.getProductMetrics(),
    staleTime: 30_000,
    retry: false,
  });

  const orderMetrics = useQuery({
    queryKey: adminOverviewKeys.orderMetrics,
    queryFn: () => adminOverviewApi.getOrderMetrics(),
    staleTime: 30_000,
    retry: false,
  });

  const shipmentMetrics = useQuery({
    queryKey: adminOverviewKeys.shipmentMetrics,
    queryFn: () => adminOverviewApi.getShipmentMetrics(),
    staleTime: 30_000,
    retry: false,
  });

  const paymentMetrics = useQuery({
    queryKey: adminOverviewKeys.paymentMetrics,
    queryFn: () => adminOverviewApi.getPaymentMetrics(),
    staleTime: 30_000,
    retry: false,
  });

  const platformHealth = useQuery({
    queryKey: adminOverviewKeys.health,
    queryFn: () => adminOverviewApi.getPlatformHealth(),
    staleTime: 20_000,
    retry: false,
  });

  const isRefreshing =
    userMetrics.isFetching ||
    productMetrics.isFetching ||
    orderMetrics.isFetching ||
    shipmentMetrics.isFetching ||
    paymentMetrics.isFetching ||
    platformHealth.isFetching;

  const refreshAll = async () => {
    await queryClient.invalidateQueries({ queryKey: adminOverviewKeys.all });
  };

  return {
    userMetrics,
    productMetrics,
    orderMetrics,
    shipmentMetrics,
    paymentMetrics,
    platformHealth,
    isRefreshing,
    refreshAll,
  };
}

export function useAdminPlatformHealth() {
  return useQuery({
    queryKey: adminOverviewKeys.health,
    queryFn: () => adminOverviewApi.getPlatformHealth(),
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminAggregatedAuditLogs(params: AdminAggregatedAuditQueryParams = {}) {
  return useQuery({
    queryKey: adminOverviewKeys.auditLogs(params),
    queryFn: () => adminOverviewApi.getAggregatedAuditLogs(params),
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminOverviewDrilldowns() {
  const stuckSagas = useQuery({
    queryKey: adminOverviewKeys.stuckSagas,
    queryFn: () => adminOrdersApi.getStuckSagas(0, 5),
    staleTime: 15_000,
    retry: false,
  });

  const failedRefunds = useQuery({
    queryKey: adminOverviewKeys.failedRefunds,
    queryFn: () => adminOrdersApi.getFailedRefunds(0, 5),
    staleTime: 15_000,
    retry: false,
  });

  const pendingPaymentRefunds = useQuery({
    queryKey: adminOverviewKeys.pendingPaymentRefunds,
    queryFn: () => adminPaymentsApi.getPendingRefunds(0, 5),
    staleTime: 15_000,
    retry: false,
  });

  const recentAuditLogs = useAdminAggregatedAuditLogs({ page: 0, size: 6 });

  return {
    stuckSagas,
    failedRefunds,
    pendingPaymentRefunds,
    recentAuditLogs,
  };
}
