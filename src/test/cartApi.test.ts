import { describe, expect, it, vi, beforeEach } from 'vitest';
import { cartApi } from '@/features/cart/api/cartApi';
import { apiClient } from '@/api/client';
import type { CartResponse } from '@/features/cart/types/cartTypes';

vi.mock('@/api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('Package F4.1: Cart API Foundation & Data Contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockActiveCart: CartResponse = {
    id: 5,
    userId: 42,
    status: 'ACTIVE',
    items: [
      {
        id: 10,
        productId: 101,
        productName: 'Ultra Mechanical Keyboard',
        sku: 'KEY-ULTRA-101',
        unitPrice: 179.99,
        quantity: 2,
        lineTotal: 359.98,
        availableStock: 15,
        productStatus: 'ACTIVE',
        available: true,
        unavailableReason: null,
      },
      {
        id: 11,
        productId: 102,
        productName: 'Discontinued Vintage Lens',
        sku: 'LENS-VINT-102',
        unitPrice: null,
        quantity: 1,
        lineTotal: null,
        availableStock: 0,
        productStatus: 'INACTIVE',
        available: false,
        unavailableReason: 'Product is currently inactive and unavailable for purchase',
      },
    ],
    subtotal: 359.98,
    totalItems: 2,
    createdAt: '2026-11-08T10:00:00',
    updatedAt: '2026-11-08T10:30:00',
  };

  it('GET /api/v1/cart retrieves user active cart with live pricing and preserves null prices for unavailable items', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockActiveCart });

    const result = await cartApi.getCart();

    expect(apiClient.get).toHaveBeenCalledWith('/api/v1/cart');
    expect(result.id).toBe(5);
    expect(result.userId).toBe(42);
    expect(result.items).toHaveLength(2);
    expect(result.subtotal).toBe(359.98);
    // Unavailable item must preserve null unitPrice and lineTotal
    expect(result.items[1].unitPrice).toBeNull();
    expect(result.items[1].lineTotal).toBeNull();
    expect(result.items[1].available).toBe(false);
  });

  it('POST /api/v1/cart/items adds an item to the cart', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: mockActiveCart });

    const request = { productId: 101, quantity: 2 };
    const result = await cartApi.addItemToCart(request);

    // Retired: Unflagged call expectation
    // expect(apiClient.post).toHaveBeenCalledWith('/api/v1/cart/items', request);
    // Replacement below: Verify retrySafe: true is passed to support seamless silent token renewal on 401
    expect(apiClient.post).toHaveBeenCalledWith('/api/v1/cart/items', request, { retrySafe: true });
    expect(result.items).toHaveLength(2);
  });

  it('PUT /api/v1/cart/items/{productId} updates item quantity in active cart', async () => {
    const updatedCart: CartResponse = {
      ...mockActiveCart,
      items: [
        {
          ...mockActiveCart.items[0],
          quantity: 3,
          lineTotal: 539.97,
        },
        mockActiveCart.items[1],
      ],
      subtotal: 539.97,
      totalItems: 3,
    };
    vi.mocked(apiClient.put).mockResolvedValueOnce({ data: updatedCart });

    const result = await cartApi.updateItemQuantity(101, { quantity: 3 });

    expect(apiClient.put).toHaveBeenCalledWith('/api/v1/cart/items/101', { quantity: 3 });
    expect(result.items[0].quantity).toBe(3);
    expect(result.subtotal).toBe(539.97);
  });

  it('DELETE /api/v1/cart/items/{productId} removes a single product from cart', async () => {
    const cartAfterRemoval: CartResponse = {
      ...mockActiveCart,
      items: [mockActiveCart.items[0]],
      subtotal: 359.98,
      totalItems: 2,
    };
    vi.mocked(apiClient.delete).mockResolvedValueOnce({ data: cartAfterRemoval });

    const result = await cartApi.removeItemFromCart(102);

    expect(apiClient.delete).toHaveBeenCalledWith('/api/v1/cart/items/102');
    expect(result.items).toHaveLength(1);
    expect(result.items[0].productId).toBe(101);
  });

  it('DELETE /api/v1/cart clears all items from the active cart', async () => {
    const emptyCart: CartResponse = {
      id: 5,
      userId: 42,
      status: 'ACTIVE',
      items: [],
      subtotal: 0,
      totalItems: 0,
      createdAt: '2026-11-08T10:00:00',
      updatedAt: '2026-11-08T11:00:00',
    };
    vi.mocked(apiClient.delete).mockResolvedValueOnce({ data: emptyCart });

    const result = await cartApi.clearCart();

    expect(apiClient.delete).toHaveBeenCalledWith('/api/v1/cart');
    expect(result.items).toHaveLength(0);
    expect(result.subtotal).toBe(0);
    expect(result.totalItems).toBe(0);
  });

  it('handles 409 Conflict InsufficientStockException error propagation', async () => {
    const conflictError = {
      response: {
        status: 409,
        data: {
          type: 'https://api.shopverse.com/errors/insufficient-stock',
          title: 'Insufficient Stock',
          status: 409,
          detail: 'Insufficient stock for product 101: requested 20, available 15',
          productId: 101,
          requestedQuantity: 20,
          availableStock: 15,
        },
      },
    };
    vi.mocked(apiClient.post).mockRejectedValueOnce(conflictError);

    await expect(cartApi.addItemToCart({ productId: 101, quantity: 20 })).rejects.toEqual(
      conflictError
    );
  });
});
