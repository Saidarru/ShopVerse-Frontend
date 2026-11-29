import type { ReactNode } from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cartApi } from '@/features/cart/api/cartApi';
import { cartKeys } from '@/features/cart/api/cartKeys';
import { useCart, EMPTY_CART } from '@/features/cart/hooks/useCart';
import { useAddToCart } from '@/features/cart/hooks/useAddToCart';
import { useUpdateCartItem } from '@/features/cart/hooks/useUpdateCartItem';
import { useRemoveCartItem } from '@/features/cart/hooks/useRemoveCartItem';
import { useClearCart } from '@/features/cart/hooks/useClearCart';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import type { CartResponse } from '@/features/cart/types/cartTypes';

vi.mock('@/features/cart/api/cartApi');
vi.mock('@/hooks/useAuth');
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

const mockActiveCart: CartResponse = {
  id: 101,
  userId: 42,
  status: 'ACTIVE',
  items: [
    {
      id: 201,
      productId: 1,
      productName: 'Mechanical Keyboard',
      sku: 'KEY-01',
      quantity: 2,
      unitPrice: 89.99,
      lineTotal: 179.98,
      available: true,
      availableStock: 15,
      productStatus: 'ACTIVE',
      unavailableReason: null,
    },
    {
      id: 202,
      productId: 2,
      productName: 'Discontinued Cable',
      sku: 'CBL-99',
      quantity: 1,
      unitPrice: null,
      lineTotal: null,
      available: false,
      availableStock: 0,
      productStatus: 'INACTIVE',
      unavailableReason: 'Product is no longer active in catalogue',
    },
  ],
  subtotal: 179.98,
  totalItems: 2,
  createdAt: '2026-11-08T10:00:00Z',
  updatedAt: '2026-11-08T10:05:00Z',
};

function createWrapper(customClient?: QueryClient) {
  const queryClient =
    customClient ??
    new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe('Package F4.2: Cart Lifecycle Hooks & Cache Management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useAuth as any).mockReturnValue({
      isAuthenticated: true,
      status: 'AUTHENTICATED',
      user: { id: 42, email: 'customer@shopverse.io', role: 'ROLE_CUSTOMER' },
    });
  });

  describe('useCart hook', () => {
    it('returns empty cart and avoids invoking API when unauthenticated', async () => {
      (useAuth as any).mockReturnValue({
        isAuthenticated: false,
        status: 'UNAUTHENTICATED',
        user: null,
      });

      const { result } = renderHook(() => useCart(), {
        wrapper: createWrapper(),
      });

      expect(result.current.cart).toEqual(EMPTY_CART);
      expect(result.current.isEmpty).toBe(true);
      expect(result.current.totalItems).toBe(0);
      expect(result.current.subtotal).toBe(0);
      expect(cartApi.getCart).not.toHaveBeenCalled();
    });

    it('fetches and returns active cart data when authenticated', async () => {
      vi.mocked(cartApi.getCart).mockResolvedValue(mockActiveCart);

      const { result } = renderHook(() => useCart(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(cartApi.getCart).toHaveBeenCalledTimes(1);
      expect(result.current.cart).toEqual(mockActiveCart);
      expect(result.current.isEmpty).toBe(false);
      expect(result.current.totalItems).toBe(2);
      expect(result.current.subtotal).toBe(179.98);
      expect(result.current.hasUnavailableItems).toBe(true);
      expect(result.current.unavailableItems).toHaveLength(1);
      expect(result.current.unavailableItems[0].productId).toBe(2);
    });
  });

  describe('useAddToCart hook', () => {
    it('adds item to cart and updates query cache directly with authoritative backend response', async () => {
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });
      vi.mocked(cartApi.addItemToCart).mockResolvedValue(mockActiveCart);

      const { result } = renderHook(() => useAddToCart(), {
        wrapper: createWrapper(queryClient),
      });

      await act(async () => {
        await result.current.mutateAsync({ productId: 1, quantity: 2 });
      });

      expect(cartApi.addItemToCart).toHaveBeenCalledWith({ productId: 1, quantity: 2 });
      const cachedData = queryClient.getQueryData(cartKeys.detail());
      expect(cachedData).toEqual(mockActiveCart);
      expect(toast.success).toHaveBeenCalledWith('Added to Cart', expect.any(Object));
    });

    it('handles HTTP 409 insufficient stock error and surfaces actionable toast notification', async () => {
      const error409 = {
        isAxiosError: true,
        response: {
          status: 409,
          data: {
            type: 'https://shopverse.com/errors/insufficient-stock',
            title: 'Insufficient Stock',
            status: 409,
            detail: 'Requested 10 items but only 3 available in inventory',
            requestedQuantity: 10,
            availableStock: 3,
            productId: 1,
          },
        },
      };

      vi.mocked(cartApi.addItemToCart).mockRejectedValue(error409);

      const { result } = renderHook(() => useAddToCart(), {
        wrapper: createWrapper(),
      });

      await act(async () => {
        try {
          await result.current.mutateAsync({ productId: 1, quantity: 10 });
        } catch {
          // Expected rejection
        }
      });

      expect(toast.error).toHaveBeenCalledWith(
        'Insufficient Stock',
        expect.objectContaining({
          description: expect.stringContaining('only 3 available'),
        })
      );
    });
  });

  describe('useUpdateCartItem hook', () => {
    it('updates quantity and syncs cart cache', async () => {
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });
      const updatedCart: CartResponse = {
        ...mockActiveCart,
        items: [
          {
            ...mockActiveCart.items[0],
            quantity: 5,
            lineTotal: 449.95,
          },
          mockActiveCart.items[1],
        ],
        subtotal: 449.95,
        totalItems: 5,
      };

      vi.mocked(cartApi.updateItemQuantity).mockResolvedValue(updatedCart);

      const { result } = renderHook(() => useUpdateCartItem({ showToast: true }), {
        wrapper: createWrapper(queryClient),
      });

      await act(async () => {
        await result.current.mutateAsync({ productId: 1, quantity: 5 });
      });

      expect(cartApi.updateItemQuantity).toHaveBeenCalledWith(1, { quantity: 5 });
      expect(queryClient.getQueryData(cartKeys.detail())).toEqual(updatedCart);
      expect(toast.success).toHaveBeenCalledWith('Cart Updated', expect.any(Object));
    });
  });

  describe('useRemoveCartItem hook', () => {
    it('removes item from active cart and updates cache', async () => {
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });
      const remainingCart: CartResponse = {
        ...mockActiveCart,
        items: [mockActiveCart.items[1]],
        subtotal: 0,
        totalItems: 0,
      };

      vi.mocked(cartApi.removeItemFromCart).mockResolvedValue(remainingCart);

      const { result } = renderHook(() => useRemoveCartItem(), {
        wrapper: createWrapper(queryClient),
      });

      await act(async () => {
        await result.current.mutateAsync(1);
      });

      expect(cartApi.removeItemFromCart).toHaveBeenCalledWith(1);
      expect(queryClient.getQueryData(cartKeys.detail())).toEqual(remainingCart);
      expect(toast.info).toHaveBeenCalledWith('Item Removed', expect.any(Object));
    });
  });

  describe('useClearCart hook', () => {
    it('clears all items from cart and updates cache to empty', async () => {
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });
      const emptyCartResponse: CartResponse = {
        ...mockActiveCart,
        items: [],
        subtotal: 0,
        totalItems: 0,
      };

      vi.mocked(cartApi.clearCart).mockResolvedValue(emptyCartResponse);

      const { result } = renderHook(() => useClearCart(), {
        wrapper: createWrapper(queryClient),
      });

      await act(async () => {
        await result.current.mutateAsync();
      });

      expect(cartApi.clearCart).toHaveBeenCalledTimes(1);
      expect(queryClient.getQueryData(cartKeys.detail())).toEqual(emptyCartResponse);
      expect(toast.info).toHaveBeenCalledWith('Cart Cleared', expect.any(Object));
    });
  });
});
