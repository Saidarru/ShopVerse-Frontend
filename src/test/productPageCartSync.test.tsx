import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { useProduct, useProductBySku } from '@/features/catalog/hooks/useProduct';
import { useAddToCart } from '@/features/cart/hooks/useAddToCart';
import { useCart } from '@/features/cart/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';
import type { ProductResponse } from '@/features/catalog/types/catalogTypes';
import type { CartResponse } from '@/features/cart/types/cartTypes';

vi.mock('@/features/catalog/hooks/useProduct');
vi.mock('@/features/catalog/hooks/useProductBySku');
vi.mock('@/features/cart/hooks/useAddToCart');
vi.mock('@/features/cart/hooks/useCart');
vi.mock('@/hooks/useAuth');

const mockProduct: ProductResponse = {
  id: 101,
  name: 'Ultra Precision Mechanical Keyboard',
  description: 'Custom tactile switches with sound dampening foam and RGB backlighting.',
  sku: 'KEY-ULTRA-101',
  price: 179.99,
  stockQuantity: 15,
  category: 'Keyboards',
  status: 'ACTIVE',
  createdAt: '2026-10-20T10:00:00',
  updatedAt: '2026-10-22T14:30:00',
};

function renderPDP(route = '/products/101') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/cart" element={<div data-testid="cart-page-mock">Cart Page</div>} />
        <Route path="/checkout" element={<div data-testid="checkout-page-mock">Checkout Page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Product Page — Cart Selection Indicator Real-Time Synchronization', () => {
  let activeCart: CartResponse;

  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: true,
      user: { id: 42, email: 'shopper@shopverse.io', name: 'Verified Customer', role: 'CUSTOMER' },
      status: 'AUTHENTICATED',
    } as any);

    vi.mocked(useProduct).mockReturnValue({
      data: mockProduct,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    vi.mocked(useProductBySku).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    activeCart = {
      id: 500,
      userId: 42,
      status: 'ACTIVE',
      items: [],
      subtotal: 0,
      totalItems: 0,
      createdAt: '2026-11-14T10:00:00Z',
      updatedAt: '2026-11-14T10:00:00Z',
    };

    vi.mocked(useCart).mockImplementation(() => ({
      cart: activeCart,
      isLoading: false,
      isError: false,
      error: null,
      isEmpty: activeCart.items.length === 0,
      totalItems: activeCart.totalItems,
      subtotal: activeCart.subtotal,
      hasUnavailableItems: false,
      unavailableItems: [],
      refetch: vi.fn(),
    } as any));

    vi.mocked(useAddToCart).mockReturnValue({
      mutate: vi.fn((_vars, options) => {
        options?.onSuccess?.();
      }),
      isPending: false,
    } as any);
  });

  it('1. Indicator is not displayed initially when product is not in the cart', () => {
    renderPDP('/products/101');

    expect(screen.queryByTestId('f4-cart-notice')).not.toBeInTheDocument();
  });

  it('2. Indicator is displayed with authoritative count when product is in the active cart', () => {
    activeCart = {
      ...activeCart,
      items: [
        {
          id: 1,
          productId: 101,
          productName: mockProduct.name,
          sku: mockProduct.sku,
          quantity: 2,
          unitPrice: 179.99,
          lineTotal: 359.98,
          available: true,
          availableStock: 15,
          productStatus: 'ACTIVE',
          unavailableReason: null,
        },
      ],
      totalItems: 2,
      subtotal: 359.98,
    };

    renderPDP('/products/101');

    const notice = screen.getByTestId('f4-cart-notice');
    expect(notice).toBeInTheDocument();
    expect(notice).toHaveTextContent(/Item Selected \(2 units\)/i);
    expect(notice).toHaveTextContent(/Added to your active shopping cart/i);
    expect(screen.getByRole('link', { name: /view cart/i })).toHaveAttribute('href', '/cart');
  });

  it('3. Indicator dynamically updates when cart quantity changes in query cache', () => {
    // Initial render with 1 unit
    activeCart = {
      ...activeCart,
      items: [
        {
          id: 1,
          productId: 101,
          productName: mockProduct.name,
          sku: mockProduct.sku,
          quantity: 1,
          unitPrice: 179.99,
          lineTotal: 179.99,
          available: true,
          availableStock: 15,
          productStatus: 'ACTIVE',
          unavailableReason: null,
        },
      ],
      totalItems: 1,
      subtotal: 179.99,
    };

    const { rerender } = renderPDP('/products/101');
    expect(screen.getByTestId('f4-cart-notice')).toHaveTextContent(/Item Selected \(1 unit\)/i);

    // Update cart cache with quantity = 4 (e.g. modified in CartDrawer or another tab)
    activeCart = {
      ...activeCart,
      items: [
        {
          ...activeCart.items[0],
          quantity: 4,
          lineTotal: 719.96,
        },
      ],
      totalItems: 4,
      subtotal: 719.96,
    };

    rerender(
      <MemoryRouter initialEntries={['/products/101']}>
        <Routes>
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/cart" element={<div data-testid="cart-page-mock">Cart Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId('f4-cart-notice')).toHaveTextContent(/Item Selected \(4 units\)/i);
  });

  it('4. Indicator immediately disappears when product is removed from cart without navigating away', () => {
    // Start with product in cart
    activeCart = {
      ...activeCart,
      items: [
        {
          id: 1,
          productId: 101,
          productName: mockProduct.name,
          sku: mockProduct.sku,
          quantity: 3,
          unitPrice: 179.99,
          lineTotal: 539.97,
          available: true,
          availableStock: 15,
          productStatus: 'ACTIVE',
          unavailableReason: null,
        },
      ],
      totalItems: 3,
      subtotal: 539.97,
    };

    const { rerender } = renderPDP('/products/101');
    expect(screen.getByTestId('f4-cart-notice')).toBeInTheDocument();

    // Simulate removing the item from cart (cart query updates with item removed)
    activeCart = {
      ...activeCart,
      items: [],
      totalItems: 0,
      subtotal: 0,
    };

    rerender(
      <MemoryRouter initialEntries={['/products/101']}>
        <Routes>
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/cart" element={<div data-testid="cart-page-mock">Cart Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    // The indicator must be gone immediately!
    expect(screen.queryByTestId('f4-cart-notice')).not.toBeInTheDocument();
  });

  it('5. Buy Now flow operates independently and does not corrupt cart query state', async () => {
    activeCart = {
      ...activeCart,
      items: [],
      totalItems: 0,
      subtotal: 0,
    };

    const user = userEvent.setup();
    renderPDP('/products/101');

    const buyNowBtn = screen.getByRole('button', { name: /buy .* now/i });
    await user.click(buyNowBtn);

    // Navigates directly to /checkout
    expect(screen.getByTestId('checkout-page-mock')).toBeInTheDocument();
    // Cart remains untouched
    expect(activeCart.items).toHaveLength(0);
  });
});
