import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { catalogKeys } from '@/features/catalog/api/catalogKeys';
import { adminProductsApi } from '../api/adminProductsApi';
import { adminOverviewKeys } from './useAdminOverview';
import type { AdminAuditLogQueryParams } from '../types/adminOperationsTypes';
import type {
  AdminProductCreateRequest,
  AdminProductStatusRequest,
  AdminProductUpdateRequest,
  AdminProductsQueryParams,
  AdminStockAdjustmentRequest,
} from '../types/adminProductTypes';

export const adminProductsKeys = {
  all: ['admin', 'products'] as const,
  lists: () => [...adminProductsKeys.all, 'list'] as const,
  list: (params: AdminProductsQueryParams) => [...adminProductsKeys.lists(), params] as const,
  metrics: (threshold = 10) => [...adminProductsKeys.all, 'metrics', threshold] as const,
  categories: () => [...adminProductsKeys.all, 'categories'] as const,
  details: () => [...adminProductsKeys.all, 'detail'] as const,
  detail: (id: string | number) => [...adminProductsKeys.details(), String(id)] as const,
  auditLogs: (params: AdminAuditLogQueryParams) =>
    [...adminProductsKeys.all, 'audit', params] as const,
};

export function useAdminProductsList(params: AdminProductsQueryParams) {
  return useQuery({
    queryKey: adminProductsKeys.list(params),
    queryFn: () => adminProductsApi.getProducts(params),
    placeholderData: keepPreviousData,
    staleTime: 20_000,
    retry: false,
  });
}

export function useAdminProductMetrics(lowStockThreshold = 10) {
  return useQuery({
    queryKey: adminProductsKeys.metrics(lowStockThreshold),
    queryFn: () => adminProductsApi.getMetrics(lowStockThreshold),
    staleTime: 30_000,
    retry: false,
  });
}

export function useAdminProductCategories() {
  return useQuery({
    queryKey: adminProductsKeys.categories(),
    queryFn: () => adminProductsApi.getCategories(),
    staleTime: 30_000,
    retry: false,
  });
}

export function useAdminProductDetail(id?: string | number) {
  return useQuery({
    queryKey: adminProductsKeys.detail(id ?? ''),
    queryFn: () => adminProductsApi.getProductById(id!),
    enabled: id !== undefined && String(id).trim().length > 0,
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminProductAuditLogs(params: AdminAuditLogQueryParams, enabled = true) {
  return useQuery({
    queryKey: adminProductsKeys.auditLogs(params),
    queryFn: () => adminProductsApi.getAuditLogs(params),
    enabled,
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdminProductCreateRequest) => adminProductsApi.createProduct(payload),
    onSuccess: (created) => {
      toast.success(`Created product ${created.name} (${created.sku}).`);
      queryClient.invalidateQueries({ queryKey: adminProductsKeys.all });
      queryClient.invalidateQueries({ queryKey: adminOverviewKeys.productMetrics });
      queryClient.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });
}

export function useAdminUpdateProduct(productId: string | number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdminProductUpdateRequest) =>
      adminProductsApi.updateProduct(productId, payload),
    onSuccess: (updated) => {
      toast.success(`Updated product ${updated.name}. Existing inventory preserved.`);
      queryClient.invalidateQueries({ queryKey: adminProductsKeys.all });
      queryClient.invalidateQueries({ queryKey: adminProductsKeys.detail(productId) });
      queryClient.invalidateQueries({ queryKey: adminOverviewKeys.productMetrics });
      queryClient.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });
}

export function useAdminUpdateProductStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      productId,
      payload,
    }: {
      productId: string | number;
      payload: AdminProductStatusRequest;
    }) => adminProductsApi.updateProductStatus(productId, payload),
    onSuccess: (updated) => {
      toast.success(`${updated.name} is now ${updated.status}.`);
      queryClient.invalidateQueries({ queryKey: adminProductsKeys.all });
      queryClient.invalidateQueries({ queryKey: adminProductsKeys.detail(updated.id) });
      queryClient.invalidateQueries({ queryKey: adminOverviewKeys.productMetrics });
      queryClient.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });
}

export function useAdminAdjustProductStock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      productId,
      payload,
    }: {
      productId: string | number;
      payload: AdminStockAdjustmentRequest;
    }) => adminProductsApi.adjustStock(productId, payload),
    onSuccess: (updated) => {
      toast.success(`Inventory updated for ${updated.sku}: ${updated.stockQuantity} in stock.`);
      queryClient.invalidateQueries({ queryKey: adminProductsKeys.all });
      queryClient.invalidateQueries({ queryKey: adminProductsKeys.detail(updated.id) });
      queryClient.invalidateQueries({ queryKey: adminOverviewKeys.productMetrics });
      queryClient.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });
}
