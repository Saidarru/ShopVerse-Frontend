import { describe, it, expect, vi, beforeEach } from 'vitest';
import { checkoutApi } from '@/features/checkout/api/checkoutApi';
import { createIdempotencyKey } from '@/features/checkout/utils/idempotency';
import { parseCheckoutError } from '@/features/checkout/utils/checkoutErrors';
import { buildCheckoutPriceSnapshot } from '@/features/checkout/utils/checkoutSnapshot';
import { apiClient } from '@/api/client';
import type { CartResponse } from '@/features/cart/types/cartTypes';
import type { AxiosError } from 'axios';

vi.mock('@/api/client', () => ({
  apiClient: {
    post: vi.fn(),
    get: vi.fn(),
    defaults: { baseURL: 'http://localhost:8080' },
  },
}));

describe('Package F5.1: Checkout API Foundation & Error Handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockOrderResponse = {
    id: 42,
    orderNumber: 'ORD-20261109-0042',
    userId: 101,
    customerEmail: 'customer@shopverse.com',
    status: 'PENDING_PAYMENT' as const,
    totalAmount: 199.98,
    currency: 'USD',
    shippingAddress: '742 Evergreen Terrace, Springfield, OR 97477, United States',
    billingAddress: '742 Evergreen Terrace, Springfield, OR 97477, United States',
    createdAt: '2026-11-09T10:00:00Z',
    updatedAt: '2026-11-09T10:00:00Z',
    items: [
      {
        id: 1,
        productId: 10,
        productName: 'AetherSound Pro Spatial ANC Headphones',
        sku: 'TECH-WNC-001',
        unitPrice: 99.99,
        quantity: 2,
        lineTotal: 199.98,
      },
    ],
    paymentDeadline: '2026-11-09T10:05:00Z',
    gatewayOrderId: 'gw_ord_12345',
  };

  it('checkoutCart dispatches POST /api/v1/cart/checkout with Idempotency-Key header', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: mockOrderResponse });

    const idempotencyKey = 'c9b4e720-3165-4f40-96f3-e5d833a6b527';
    const request = {
      shippingAddress: '742 Evergreen Terrace, Springfield, OR 97477, United States',
      billingAddress: '742 Evergreen Terrace, Springfield, OR 97477, United States',
    };

    const result = await checkoutApi.checkoutCart(request, idempotencyKey);

    expect(apiClient.post).toHaveBeenCalledWith(
      '/api/v1/cart/checkout',
      request,
      {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      }
    );
    expect(result).toEqual(mockOrderResponse);
  });

  it('createDirectOrder dispatches POST /api/v1/orders with Idempotency-Key header', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: mockOrderResponse });

    const idempotencyKey = 'd8a3f619-2054-4e39-85e2-d4c722a5a416';
    const request = {
      items: [{ productId: 10, quantity: 2 }],
      shippingAddress: '742 Evergreen Terrace, Springfield, OR 97477, United States',
    };

    const result = await checkoutApi.createDirectOrder(request, idempotencyKey);

    expect(apiClient.post).toHaveBeenCalledWith(
      '/api/v1/orders',
      request,
      {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      }
    );
    expect(result).toEqual(mockOrderResponse);
  });

  it('getOrderById dispatches GET /api/v1/orders/{id}', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockOrderResponse });

    const result = await checkoutApi.getOrderById(42);

    expect(apiClient.get).toHaveBeenCalledWith('/api/v1/orders/42');
    expect(result).toEqual(mockOrderResponse);
  });

  it('createIdempotencyKey generates a non-empty RFC 4122 v4 UUID format', () => {
    const key1 = createIdempotencyKey();
    const key2 = createIdempotencyKey();

    expect(key1).toBeDefined();
    expect(key2).toBeDefined();
    expect(key1).not.toBe(key2);
    // UUID v4 regex: 8-4-4-4-12 hex chars
    expect(key1).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
  });

  describe('parseCheckoutError', () => {
    it('parses HTTP 409 Insufficient Stock RFC 7807 error', () => {
      const mockAxiosError = {
        isAxiosError: true,
        response: {
          status: 409,
          data: {
            title: 'Insufficient Stock',
            detail: 'Requested 5 units of product 10, but only 2 remain in stock.',
            productId: 10,
            availableStock: 2,
            requestedQuantity: 5,
          },
        },
      } as unknown as AxiosError;

      const parsed = parseCheckoutError(mockAxiosError);
      expect(parsed.isInsufficientStock).toBe(true);
      expect(parsed.availableStock).toBe(2);
      expect(parsed.requestedQuantity).toBe(5);
      expect(parsed.productId).toBe(10);
      expect(parsed.message).toContain('Requested 5 units');
    });

    it('parses HTTP 409 Cart Unavailable Items RFC 7807 error', () => {
      const mockAxiosError = {
        isAxiosError: true,
        response: {
          status: 409,
          data: {
            title: 'Cart Contains Unavailable Items',
            detail: 'Your cart contains inactive or deleted items that cannot be ordered.',
            unavailableProductIds: [12, 15],
          },
        },
      } as unknown as AxiosError;

      const parsed = parseCheckoutError(mockAxiosError);
      expect(parsed.isUnavailableItems).toBe(true);
      expect(parsed.unavailableProductIds).toEqual([12, 15]);
      expect(parsed.message).toContain('Your cart contains inactive or deleted items');
    });

    it('parses HTTP 400 Empty Cart error', () => {
      const mockAxiosError = {
        isAxiosError: true,
        response: {
          status: 400,
          data: {
            title: 'Empty Cart',
            detail: 'Cannot checkout an empty shopping cart.',
          },
        },
      } as unknown as AxiosError;

      const parsed = parseCheckoutError(mockAxiosError);
      expect(parsed.isEmptyCart).toBe(true);
      expect(parsed.message).toBe('Cannot checkout an empty shopping cart.');
    });

    it('parses generic HTTP 400 validation error', () => {
      const mockAxiosError = {
        isAxiosError: true,
        response: {
          status: 400,
          data: {
            title: 'Bad Request',
            detail: 'Shipping address cannot exceed 500 characters',
            errors: {
              shippingAddress: 'Shipping address cannot exceed 500 characters',
            },
          },
        },
      } as unknown as AxiosError;

      const parsed = parseCheckoutError(mockAxiosError);
      expect(parsed.fieldErrors?.shippingAddress).toBe(
        'Shipping address cannot exceed 500 characters'
      );
      expect(parsed.message).toBe('Shipping address cannot exceed 500 characters');
    });

    it('handles non-Axios error with graceful message', () => {
      const genericError = new Error('Network failure or connection refused');
      const parsed = parseCheckoutError(genericError);
      expect(parsed.isInsufficientStock).toBe(false);
      expect(parsed.message).toBe('Network failure or connection refused');
    });

    it('parses HTTP 409 Pricing Conflict RFC 7807 error (CHECKOUT_PRICE_CHANGED)', () => {
      const mockAxiosError = {
        isAxiosError: true,
        response: {
          status: 409,
          data: {
            type: 'https://api.shopverse.com/errors/pricing-conflict',
            title: 'Checkout Pricing Conflict',
            status: 409,
            detail: 'One or more items in your cart have changed price since checkout started.',
            errorCode: 'CHECKOUT_PRICE_CHANGED',
            expectedTotalAmount: 199.98,
            actualTotalAmount: 219.98,
            currency: 'USD',
            changedItems: [
              {
                productId: 10,
                productName: 'AetherSound Pro Spatial ANC Headphones',
                sku: 'TECH-WNC-001',
                expectedUnitPrice: 99.99,
                actualUnitPrice: 109.99,
                quantity: 2,
                expectedLineTotal: 199.98,
                actualLineTotal: 219.98,
                changeType: 'PRICE_INCREASED',
              },
            ],
          },
        },
      } as unknown as AxiosError;

      const parsed = parseCheckoutError(mockAxiosError);
      expect(parsed.isPricingConflict).toBe(true);
      expect(parsed.pricingConflict).toBeDefined();
      expect(parsed.pricingConflict?.errorCode).toBe('CHECKOUT_PRICE_CHANGED');
      expect(parsed.pricingConflict?.expectedTotalAmount).toBe(199.98);
      expect(parsed.pricingConflict?.actualTotalAmount).toBe(219.98);
      expect(parsed.pricingConflict?.currency).toBe('USD');
      expect(parsed.pricingConflict?.changedItems).toHaveLength(1);
      expect(parsed.pricingConflict?.changedItems[0].changeType).toBe('PRICE_INCREASED');
      expect(parsed.message).toContain('One or more items in your cart have changed price');
    });

    it('parses HTTP 409 Pricing Conflict RFC 7807 error (CURRENCY_MISMATCH)', () => {
      const mockAxiosError = {
        isAxiosError: true,
        response: {
          status: 409,
          data: {
            title: 'Currency Mismatch',
            detail: 'Cart currency USD does not match store currency EUR.',
            errorCode: 'CURRENCY_MISMATCH',
            expectedTotalAmount: 100,
            actualTotalAmount: 100,
            currency: 'EUR',
            changedItems: [],
          },
        },
      } as unknown as AxiosError;

      const parsed = parseCheckoutError(mockAxiosError);
      expect(parsed.isPricingConflict).toBe(true);
      expect(parsed.pricingConflict?.errorCode).toBe('CURRENCY_MISMATCH');
      expect(parsed.pricingConflict?.title).toBe('Currency Mismatch');
      expect(parsed.message).toContain('Cart currency USD does not match');
    });
  });

  describe('buildCheckoutPriceSnapshot', () => {
    it('creates accurate snapshot from cart with scale precision and available items', () => {
      const mockCart: CartResponse = {
        id: 1,
        userId: 101,
        status: 'ACTIVE',
        subtotal: 149.98,
        totalItems: 3,
        createdAt: '2026-11-09T08:00:00Z',
        updatedAt: '2026-11-09T08:00:00Z',
        items: [
          {
            id: 1,
            productId: 10,
            productName: 'Item 1',
            sku: 'SKU-1',
            unitPrice: 49.99,
            quantity: 2,
            lineTotal: 99.98,
            availableStock: 10,
            productStatus: 'ACTIVE',
            available: true,
            unavailableReason: null,
          },
          {
            id: 2,
            productId: 20,
            productName: 'Item 2',
            sku: 'SKU-2',
            unitPrice: 50.00,
            quantity: 1,
            lineTotal: 50.00,
            availableStock: 5,
            productStatus: 'ACTIVE',
            available: true,
            unavailableReason: null,
          },
          {
            id: 3,
            productId: 30,
            productName: 'Unavailable Item',
            sku: 'SKU-3',
            unitPrice: 25.00,
            quantity: 1,
            lineTotal: 25.00,
            availableStock: 0,
            productStatus: 'INACTIVE',
            available: false,
            unavailableReason: 'Out of stock',
          },
        ],
      };

      const snapshot = buildCheckoutPriceSnapshot(mockCart);
      expect(snapshot.expectedCurrency).toBe('USD');
      expect(snapshot.expectedTotalAmount).toBe(149.98);
      // Only available items included in expectedItems
      expect(snapshot.expectedItems).toHaveLength(2);
      expect(snapshot.expectedItems[0]).toEqual({
        productId: 10,
        quantity: 2,
        expectedUnitPrice: 49.99,
      });
      expect(snapshot.expectedItems[1]).toEqual({
        productId: 20,
        quantity: 1,
        expectedUnitPrice: 50.00,
      });
    });
  });
});
