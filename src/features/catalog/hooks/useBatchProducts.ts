import { useQuery } from '@tanstack/react-query';
import { catalogApi } from '../api/catalogApi';
import { catalogKeys } from '../api/catalogKeys';
import type { BatchProductResponse } from '../types/catalogTypes';

/**
 * Hook to batch resolve product availability and live details for multiple product IDs.
 *
 * Invariant: Preserves the requested ID sequence in both the query key and the returned array.
 */
export function useBatchProducts(productIds: number[], options?: { enabled?: boolean }) {
  const isEnabled = options?.enabled !== undefined
    ? options.enabled
    : Boolean(productIds && productIds.length > 0);

  return useQuery<BatchProductResponse, Error>({
    queryKey: catalogKeys.batch(productIds),
    queryFn: () => catalogApi.getProductsBatch(productIds),
    enabled: isEnabled,
    staleTime: 30_000,
  });
}
