import { describe, expect, it, vi, beforeEach } from 'vitest';
import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { catalogApi } from '@/features/catalog/api/catalogApi';
import {
  categoryToSlug,
  formatProductPrice,
  getCategorySvgPlaceholder,
  getCategoryTheme,
  slugToCategory,
} from '@/features/catalog/utils/productImageResolver';
import type {
  BatchProductResponse,
  PagedResponse,
  ProductResponse,
} from '@/features/catalog/types/catalogTypes';

vi.mock('@/api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('Package F3.1: Catalog API Service & Utility Foundation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('catalogApi.getProducts', () => {
    it('fetches paginated products without params through Gateway /api/v1/products', async () => {
      const mockPagedResponse: PagedResponse<ProductResponse> = {
        content: [
          {
            id: 1,
            name: 'Sample Item',
            description: 'Item desc',
            sku: 'SKU-001',
            price: 99.99,
            stockQuantity: 10,
            category: 'Electronics',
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

      vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockPagedResponse });

      const result = await catalogApi.getProducts();

      expect(apiClient.get).toHaveBeenCalledTimes(1);
      expect(apiClient.get).toHaveBeenCalledWith(API_ENDPOINTS.PRODUCTS.LIST, { params: {} });
      expect(result).toEqual(mockPagedResponse);
    });

    it('forwards server-supported parameters (page, size, sort, category) and excludes client-only search', async () => {
      vi.mocked(apiClient.get).mockResolvedValueOnce({
        data: { content: [], page: 1, size: 12, totalElements: 0, totalPages: 0, first: false, last: true, empty: true },
      });

      await catalogApi.getProducts({
        page: 1,
        size: 12,
        sort: 'price,asc',
        category: 'Smartphones',
        search: 'pro max', // client-only; should NOT be passed in server params
      });

      expect(apiClient.get).toHaveBeenCalledWith(API_ENDPOINTS.PRODUCTS.LIST, {
        params: {
          page: 1,
          size: 12,
          sort: 'price,asc',
          category: 'Smartphones',
        },
      });
    });

    it('trims whitespace from category before making server request', async () => {
      vi.mocked(apiClient.get).mockResolvedValueOnce({ data: { content: [] } });

      await catalogApi.getProducts({ category: '   Wearables   ' });

      expect(apiClient.get).toHaveBeenCalledWith(API_ENDPOINTS.PRODUCTS.LIST, {
        params: { category: 'Wearables' },
      });
    });
  });

  describe('catalogApi.getProductById', () => {
    it('fetches single product by ID via /api/v1/products/{id}', async () => {
      const mockProduct: ProductResponse = {
        id: 42,
        name: 'Specific Product',
        description: 'Details',
        sku: 'SKU-42',
        price: '149.99',
        stockQuantity: 5,
        category: 'Accessories',
        status: 'ACTIVE',
        createdAt: '2026-10-20T10:00:00',
        updatedAt: '2026-10-20T10:00:00',
      };

      vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockProduct });

      const result = await catalogApi.getProductById(42);

      expect(apiClient.get).toHaveBeenCalledWith(API_ENDPOINTS.PRODUCTS.BY_ID(42));
      expect(result).toEqual(mockProduct);
    });
  });

  describe('catalogApi.getProductBySku', () => {
    it('fetches single product by SKU via /api/v1/products/sku/{sku}', async () => {
      const mockProduct: ProductResponse = {
        id: 7,
        name: 'SKU Product',
        description: null,
        sku: 'PHONE-15',
        price: 999.00,
        stockQuantity: 25,
        category: 'Smartphones',
        status: 'ACTIVE',
        createdAt: '2026-10-20T10:00:00',
        updatedAt: '2026-10-20T10:00:00',
      };

      vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockProduct });

      const result = await catalogApi.getProductBySku('PHONE-15');

      expect(apiClient.get).toHaveBeenCalledWith(API_ENDPOINTS.PRODUCTS.BY_SKU('PHONE-15'));
      expect(result).toEqual(mockProduct);
    });
  });

  describe('catalogApi.getProductsBatch', () => {
    it('sends BatchProductRequest payload to /api/v1/products/batch preserving order', async () => {
      const mockBatchResponse: BatchProductResponse = {
        products: [
          {
            id: 2,
            availabilityStatus: 'AVAILABLE',
            name: 'Item 2',
            sku: 'SKU-2',
            price: 50.00,
            stockQuantity: 10,
            category: 'Audio',
            status: 'ACTIVE',
            reason: null,
          },
          {
            id: 1,
            availabilityStatus: 'AVAILABLE',
            name: 'Item 1',
            sku: 'SKU-1',
            price: 25.00,
            stockQuantity: 5,
            category: 'Audio',
            status: 'ACTIVE',
            reason: null,
          },
        ],
      };

      vi.mocked(apiClient.post).mockResolvedValueOnce({ data: mockBatchResponse });

      const requestedIds = [2, 1];
      const result = await catalogApi.getProductsBatch(requestedIds);

      expect(apiClient.post).toHaveBeenCalledWith(API_ENDPOINTS.PRODUCTS.BATCH, {
        productIds: [2, 1],
      });
      expect(result.products[0].id).toBe(2);
      expect(result.products[1].id).toBe(1);
    });

    it('propagates 400 Bad Request error on invalid batch request', async () => {
      vi.mocked(apiClient.post).mockRejectedValueOnce({
        response: {
          status: 400,
          data: { title: 'Bad Request', detail: 'Product IDs list cannot be null or empty' },
        },
      });

      await expect(catalogApi.getProductsBatch([])).rejects.toMatchObject({
        response: { status: 400 },
      });
    });
  });

  describe('Category & Price Utilities', () => {
    it('converts category string to URL slug and back', () => {
      expect(categoryToSlug('Smartphones')).toBe('smartphones');
      expect(categoryToSlug('Consumer Electronics')).toBe('consumer-electronics');
      expect(categoryToSlug('  Wearables & Gear  ')).toBe('wearables--gear');

      expect(slugToCategory('smartphones')).toBe('smartphones');
      expect(slugToCategory('consumer-electronics')).toBe('consumer electronics');
    });

    it('formats BigDecimal prices into USD currency strings without precision loss', () => {
      expect(formatProductPrice(99.99)).toBe('$99.99');
      expect(formatProductPrice('1099.99')).toBe('$1,099.99');
      expect(formatProductPrice('0.00')).toBe('$0.00');
      expect(formatProductPrice(0)).toBe('$0.00');
      expect(formatProductPrice(null)).toBe('$0.00');
      expect(formatProductPrice(undefined)).toBe('$0.00');
      expect(formatProductPrice('invalid')).toBe('$0.00');
    });

    it('generates deterministic category SVG placeholders without external assets', () => {
      const placeholder = getCategorySvgPlaceholder('Smartphones', 'Apple iPhone');
      expect(placeholder).toContain('data:image/svg+xml');
      expect(placeholder).toContain('SMARTPHONES');
      expect(placeholder).toContain('Apple%20iPhone');

      const theme = getCategoryTheme('audio');
      expect(theme.label).toBe('Audio');
      expect(theme.iconType).toBe('audio');
    });
  });
});
