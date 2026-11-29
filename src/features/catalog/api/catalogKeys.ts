import type { CatalogFilterParams } from '../types/catalogTypes';

/**
 * Hierarchical Query Key Factory for Product Catalog Domain
 * Ensures granular cache isolation, invalidation, and deduplication.
 *
 * Invariant: Batch keys serialize the exact ordered array of IDs
 * to prevent mixing responses with different sequence permutations.
 */
export const catalogKeys = {
  all: ['catalog'] as const,
  lists: () => [...catalogKeys.all, 'list'] as const,
  list: (params?: CatalogFilterParams) => {
    // Exclude client-only search from server cache query key to keep server list cached
    const serverParams = {
      page: params?.page ?? 0,
      size: params?.size ?? 20,
      sort: params?.sort ?? 'id,desc',
      category: params?.category ?? '',
    };
    return [...catalogKeys.lists(), serverParams] as const;
  },
  details: () => [...catalogKeys.all, 'detail'] as const,
  detail: (id: number | string) => [...catalogKeys.details(), 'id', String(id)] as const,
  detailBySku: (sku: string) => [...catalogKeys.details(), 'sku', sku] as const,
  batches: () => [...catalogKeys.all, 'batch'] as const,
  batch: (productIds: number[]) => [...catalogKeys.batches(), productIds.join(',')] as const,
};
