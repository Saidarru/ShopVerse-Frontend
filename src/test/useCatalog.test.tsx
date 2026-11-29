import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { catalogApi } from '@/features/catalog/api/catalogApi';
import { catalogKeys } from '@/features/catalog/api/catalogKeys';
import { useProducts } from '@/features/catalog/hooks/useProducts';
import { useProduct, useProductBySku } from '@/features/catalog/hooks/useProduct';
import { useBatchProducts } from '@/features/catalog/hooks/useBatchProducts';
import type {
  BatchProductResponse,
  PagedResponse,
  ProductResponse,
} from '@/features/catalog/types/catalogTypes';

vi.mock('@/features/catalog/api/catalogApi');

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe('Package F3.1: Catalog TanStack Query Hooks & Key Factory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('catalogKeys factory', () => {
    it('generates consistent hierarchical query keys for list and details', () => {
      expect(catalogKeys.all).toEqual(['catalog']);
      expect(catalogKeys.lists()).toEqual(['catalog', 'list']);
      expect(catalogKeys.detail(42)).toEqual(['catalog', 'detail', 'id', '42']);
      expect(catalogKeys.detailBySku('SKU-10')).toEqual(['catalog', 'detail', 'sku', 'SKU-10']);
    });

    it('preserves exact requested ID order in batch query keys to prevent sequence mixing', () => {
      const keyOrder1 = catalogKeys.batch([1, 2, 3]);
      const keyOrder2 = catalogKeys.batch([3, 2, 1]);

      expect(keyOrder1).toEqual(['catalog', 'batch', '1,2,3']);
      expect(keyOrder2).toEqual(['catalog', 'batch', '3,2,1']);
      expect(keyOrder1).not.toEqual(keyOrder2);
    });

    it('isolates list cache key from client-only search parameter', () => {
      const keyWithoutSearch = catalogKeys.list({ page: 0, size: 20 });
      const keyWithSearch = catalogKeys.list({ page: 0, size: 20, search: 'laptop' });

      expect(keyWithoutSearch).toEqual(keyWithSearch);
    });
  });

  describe('useProducts hook', () => {
    it('returns paginated products on successful query resolution', async () => {
      const mockData: PagedResponse<ProductResponse> = {
        content: [
          {
            id: 1,
            name: 'Mechanical Keyboard',
            description: null,
            sku: 'KEY-01',
            price: 89.99,
            stockQuantity: 15,
            category: 'Accessories',
            status: 'ACTIVE',
            createdAt: '2026-10-20T10:00:00',
            updatedAt: '2026-10-20T10:00:00',
          },
        ],
        page: 0,
        size: 20,
        totalElements: 1,
        totalPages: 1,
        first: true,
        last: true,
        empty: false,
      };

      vi.mocked(catalogApi.getProducts).mockResolvedValueOnce(mockData);

      const { result } = renderHook(() => useProducts({ page: 0, size: 20 }), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.data).toEqual(mockData);
      expect(catalogApi.getProducts).toHaveBeenCalledWith({ page: 0, size: 20 });
    });
  });

  describe('useProduct and useProductBySku hooks', () => {
    it('returns single product details by ID', async () => {
      const mockProduct: ProductResponse = {
        id: 99,
        name: 'Gaming Mouse',
        description: 'RGB wireless',
        sku: 'MOUSE-99',
        price: 59.99,
        stockQuantity: 20,
        category: 'Accessories',
        status: 'ACTIVE',
        createdAt: '2026-10-20T10:00:00',
        updatedAt: '2026-10-20T10:00:00',
      };

      vi.mocked(catalogApi.getProductById).mockResolvedValueOnce(mockProduct);

      const { result } = renderHook(() => useProduct(99), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.data).toEqual(mockProduct);
      expect(catalogApi.getProductById).toHaveBeenCalledWith(99);
    });

    it('respects enabled=false option and does not trigger query when id is undefined', () => {
      const { result } = renderHook(() => useProduct(undefined), {
        wrapper: createWrapper(),
      });

      expect(result.current.fetchStatus).toBe('idle');
      expect(catalogApi.getProductById).not.toHaveBeenCalled();
    });

    it('returns single product details by SKU', async () => {
      const mockProduct: ProductResponse = {
        id: 10,
        name: 'Headphones',
        description: null,
        sku: 'AUDIO-10',
        price: 199.99,
        stockQuantity: 7,
        category: 'Audio',
        status: 'ACTIVE',
        createdAt: '2026-10-20T10:00:00',
        updatedAt: '2026-10-20T10:00:00',
      };

      vi.mocked(catalogApi.getProductBySku).mockResolvedValueOnce(mockProduct);

      const { result } = renderHook(() => useProductBySku('AUDIO-10'), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.data).toEqual(mockProduct);
      expect(catalogApi.getProductBySku).toHaveBeenCalledWith('AUDIO-10');
    });
  });

  describe('useBatchProducts hook', () => {
    it('returns batch items and does not fetch if productIds array is empty', async () => {
      const mockBatchResponse: BatchProductResponse = {
        products: [
          {
            id: 1,
            availabilityStatus: 'AVAILABLE',
            name: 'P1',
            sku: 'S1',
            price: 10,
            stockQuantity: 5,
            category: 'Tech',
            status: 'ACTIVE',
            reason: null,
          },
        ],
      };

      vi.mocked(catalogApi.getProductsBatch).mockResolvedValueOnce(mockBatchResponse);

      const { result } = renderHook(() => useBatchProducts([1]), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.data).toEqual(mockBatchResponse);

      // Verify empty array is idle
      const { result: emptyResult } = renderHook(() => useBatchProducts([]), {
        wrapper: createWrapper(),
      });
      expect(emptyResult.current.fetchStatus).toBe('idle');
    });
  });
});
