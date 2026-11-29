import { useQuery } from '@tanstack/react-query';
import { catalogApi } from '../api/catalogApi';
import { catalogKeys } from '../api/catalogKeys';
import type { CatalogFilterParams, PagedResponse, ProductResponse } from '../types/catalogTypes';

/**
 * Hook to retrieve a paginated product listing.
 * Leverages TanStack Query for caching, deduplication, and background invalidation.
 *
 * Invariant: Public endpoint requires no credentials.
 * Server query filters strictly forward supported backend parameters (page, size, sort, category).
 */
export function useProducts(params?: CatalogFilterParams) {
  return useQuery<PagedResponse<ProductResponse>, Error>({
    queryKey: catalogKeys.list(params),
    queryFn: () => catalogApi.getProducts(params),
    staleTime: 60_000,
  });
}
