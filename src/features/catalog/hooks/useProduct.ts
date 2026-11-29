import { useQuery } from '@tanstack/react-query';
import { catalogApi } from '../api/catalogApi';
import { catalogKeys } from '../api/catalogKeys';
import type { ProductResponse } from '../types/catalogTypes';

/**
 * Hook to retrieve a single product by primary key ID.
 */
export function useProduct(id: number | string | undefined, options?: { enabled?: boolean }) {
  const isEnabled = options?.enabled !== undefined ? options.enabled : Boolean(id);

  return useQuery<ProductResponse, Error>({
    queryKey: catalogKeys.detail(id ?? ''),
    queryFn: () => {
      if (!id) throw new Error('Product ID is required');
      return catalogApi.getProductById(id);
    },
    enabled: isEnabled,
    staleTime: 60_000,
  });
}

/**
 * Hook to retrieve a single product by unique SKU.
 */
export function useProductBySku(sku: string | undefined, options?: { enabled?: boolean }) {
  const isEnabled = options?.enabled !== undefined ? options.enabled : Boolean(sku && sku.trim() !== '');

  return useQuery<ProductResponse, Error>({
    queryKey: catalogKeys.detailBySku(sku ?? ''),
    queryFn: () => {
      if (!sku) throw new Error('SKU is required');
      return catalogApi.getProductBySku(sku.trim());
    },
    enabled: isEnabled,
    staleTime: 60_000,
  });
}
