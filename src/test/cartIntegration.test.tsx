import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { CartPage } from '@/pages/CartPage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { cartApi } from '@/features/cart/api/cartApi';
import { useAuth } from '@/hooks/useAuth';
import { useProduct, useProductBySku } from '@/features/catalog/hooks/useProduct';
import type { CartResponse } from '@/features/cart/types/cartTypes';
import type { ProductResponse } from '@/features/catalog/types/catalogTypes';

vi.mock('@/features/cart/api/cartApi');
vi.mock('@/hooks/useAuth');
vi.mock('@/features/catalog/hooks/useProduct');

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location-display">{location.pathname}{location.search}</div>;
}

const mockProductResponse: ProductResponse = {
  id: 1,
  name: 'Flagship Wireless Headphones',
  description: 'High-fidelity audio with spatial clarity and active noise cancellation.',
  sku: 'AUDIO-FLAG-01',
  price: 299.99,
  stockQuantity: 10,
  category: 'Audio',
  status: 'ACTIVE',
  createdAt: '2026-11-01T10:00:00Z',
  updatedAt: '2026-11-01T10:00:00Z',
};

const initialCartResponse: CartResponse = {
  id: 1001,
  userId: 42,
  status: 'ACTIVE',
  items: [
    {
      id: 501,
      productId: 1,
      productName: 'Flagship Wireless Headphones',
      sku: 'AUDIO-FLAG-01',
      quantity: 1,
      unitPrice: 299.99,
      lineTotal: 299.99,
      available: true,
      availableStock: 10,
      productStatus: 'ACTIVE',
      unavailableReason: null,
    },
    {
      id: 502,
      productId: 2,
      productName: 'Legacy Headphone Adapter',
      sku: 'ADP-LEG-02',
      quantity: 1,
      unitPrice: null,
      lineTotal: null,
      available: false,
      availableStock: 0,
      productStatus: 'INACTIVE',
      unavailableReason: 'Product discontinued by manufacturer',
    },
  ],
  subtotal: 299.99,
  totalItems: 1,
  createdAt: '2026-11-08T12:00:00Z',
  updatedAt: '2026-11-08T12:05:00Z',
};

function renderCartApp(initialEntries = ['/cart'], customAuth?: any) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 0,
      },
    },
  });

  (useAuth as any).mockReturnValue(
    customAuth ?? {
      isAuthenticated: true,
      status: 'AUTHENTICATED',
      user: { id: 42, name: 'Alice Customer', email: 'alice@shopverse.io', role: 'ROLE_CUSTOMER' },
    }
  );

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <LocationDisplay />
        <CustomerLayout>
          <Routes>
            <Route path="/cart" element={<CartPage />} />
            <Route path="/products/:id" element={<ProductDetailPage />} />
            <Route path="/login" element={<div data-testid="login-page">Login Page</div>} />
            <Route path="/catalog" element={<div data-testid="catalog-page">Catalog Page</div>} />
            <Route path="/checkout" element={<div data-testid="checkout-page">Checkout Saga Page</div>} />
          </Routes>
        </CustomerLayout>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Package F4.6: Consolidated Cart Lifecycle & Resilience Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(cartApi.getCart).mockResolvedValue(initialCartResponse);
    vi.mocked(useProduct).mockReturnValue({
      data: mockProductResponse,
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
  });

  it('Journey 1: Authenticated customer navigates to /cart and verifies authoritative pricing & excluded unavailable item', async () => {
    renderCartApp(['/cart']);

    // Wait for cart data to resolve
    await waitFor(() => {
      expect(screen.getByText('Flagship Wireless Headphones')).toBeInTheDocument();
    });

    // Check navbar cart badge displays active purchasable items
    expect(screen.getByTestId('cart-badge-count')).toHaveTextContent('1');

    // Authoritative pricing displayed
    expect(screen.getByTestId('cart-page-subtotal')).toHaveTextContent('$299.99');
    expect(screen.getByTestId('page-line-total-1')).toHaveTextContent('$299.99');

    // Unavailable item is present with dedicated resilience banner
    expect(screen.getByTestId('cart-page-unavailable-banner')).toBeInTheDocument();
    expect(screen.getByText('Legacy Headphone Adapter')).toBeInTheDocument();
    expect(screen.getByText(/Product discontinued by manufacturer/i)).toBeInTheDocument();

    // Checkout must be blocked while unavailable item is in cart
    expect(screen.getByTestId('checkout-blocked-notice')).toBeInTheDocument();
    expect(screen.getByTestId('cart-page-checkout-btn')).toBeDisabled();
  });

  it('Journey 2: Customer removes unavailable item, unblocking Proceed to Checkout', async () => {
    const user = userEvent.setup();
    const cleanedCart: CartResponse = {
      ...initialCartResponse,
      items: [initialCartResponse.items[0]],
      subtotal: 299.99,
      totalItems: 1,
    };

    // When useRemoveCartItem invalidates queries, getCart refetches the updated cart
    vi.mocked(cartApi.removeItemFromCart).mockImplementation(async () => {
      vi.mocked(cartApi.getCart).mockResolvedValue(cleanedCart);
      return cleanedCart;
    });

    renderCartApp(['/cart']);

    await waitFor(() => {
      expect(screen.getByTestId('page-remove-unavailable-2')).toBeInTheDocument();
    });

    // Click remove on the unavailable item
    await user.click(screen.getByTestId('page-remove-unavailable-2'));

    expect(cartApi.removeItemFromCart).toHaveBeenCalledWith(2);

    // After removal, checkout button becomes enabled
    await waitFor(() => {
      expect(screen.queryByTestId('checkout-blocked-notice')).not.toBeInTheDocument();
      expect(screen.getByTestId('cart-page-checkout-btn')).not.toBeDisabled();
    });

    // Clicking checkout navigates to /checkout
    await user.click(screen.getByTestId('cart-page-checkout-btn'));
    expect(screen.getByTestId('location-display')).toHaveTextContent('/checkout');
    expect(screen.getByTestId('checkout-page')).toBeInTheDocument();
  });

  it('Journey 3: Customer updates quantity and verifies updated line total and subtotal', async () => {
    const user = userEvent.setup();
    const updatedCart: CartResponse = {
      ...initialCartResponse,
      items: [
        {
          ...initialCartResponse.items[0],
          quantity: 2,
          lineTotal: 599.98,
        },
        initialCartResponse.items[1],
      ],
      subtotal: 599.98,
      totalItems: 2,
    };

    // When useUpdateCartItem invalidates queries, getCart refetches the updated cart
    vi.mocked(cartApi.updateItemQuantity).mockImplementation(async () => {
      vi.mocked(cartApi.getCart).mockResolvedValue(updatedCart);
      return updatedCart;
    });

    renderCartApp(['/cart']);

    await waitFor(() => {
      expect(screen.getByTestId('page-qty-increase-1')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('page-qty-increase-1'));

    expect(cartApi.updateItemQuantity).toHaveBeenCalledWith(1, { quantity: 2 });

    await waitFor(() => {
      expect(screen.getByTestId('page-line-total-1')).toHaveTextContent('$599.98');
      expect(screen.getByTestId('cart-page-subtotal')).toHaveTextContent('$599.98');
    });
  });

  it('Journey 4: Customer clears cart completely, transitioning to empty cart state', async () => {
    const user = userEvent.setup();
    const emptyCart: CartResponse = {
      ...initialCartResponse,
      items: [],
      subtotal: 0,
      totalItems: 0,
    };

    // When useClearCart invalidates queries, getCart refetches the updated cart
    vi.mocked(cartApi.clearCart).mockImplementation(async () => {
      vi.mocked(cartApi.getCart).mockResolvedValue(emptyCart);
      return emptyCart;
    });

    renderCartApp(['/cart']);

    await waitFor(() => {
      expect(screen.getByTestId('page-clear-cart-trigger')).toBeInTheDocument();
    });

    // Step 1: Click Clear Shopping Cart
    await user.click(screen.getByTestId('page-clear-cart-trigger'));

    // Step 2: Confirm in safety barrier
    const confirmBtn = screen.getByTestId('page-confirm-clear-btn');
    expect(confirmBtn).toBeInTheDocument();
    await user.click(confirmBtn);

    expect(cartApi.clearCart).toHaveBeenCalled();

    await waitFor(() => {
      expect(screen.getByTestId('cart-page-empty')).toBeInTheDocument();
      expect(screen.getByText(/your shopping cart is empty/i)).toBeInTheDocument();
    });
  });

  it('Journey 5: Opening Cart Drawer from Navbar and viewing full cart page', async () => {
    const user = userEvent.setup();
    renderCartApp(['/catalog']);

    // Trigger cart drawer via navbar button
    const cartNavBtn = screen.getByTestId('cart-nav-trigger');
    await user.click(cartNavBtn);

    // Verify Drawer is visible
    expect(screen.getByTestId('cart-drawer')).toBeInTheDocument();
    expect(screen.getByTestId('cart-drawer-subtotal')).toHaveTextContent('$299.99');

    // Click "View Full Cart"
    const viewFullBtn = screen.getByTestId('cart-drawer-view-full-btn');
    await user.click(viewFullBtn);

    // Verifies navigation to /cart
    expect(screen.getByTestId('location-display')).toHaveTextContent('/cart');
  });

  it('Journey 6: Unauthenticated user clicking cart trigger sees sign-in prompt', async () => {
    const user = userEvent.setup();
    renderCartApp(['/catalog'], {
      isAuthenticated: false,
      status: 'UNAUTHENTICATED',
      user: null,
    });

    const cartNavBtn = screen.getByTestId('cart-nav-trigger');
    await user.click(cartNavBtn);

    expect(screen.getByTestId('cart-unauthenticated-state')).toBeInTheDocument();
    const signInBtn = screen.getByTestId('cart-drawer-signin-btn');
    await user.click(signInBtn);

    expect(screen.getByTestId('location-display')).toHaveTextContent('/login');
  });

  it('Journey 7: Adding item from ProductDetailPage triggers addItemToCart mutation', async () => {
    const user = userEvent.setup();
    const cartAfterAdd: CartResponse = {
      ...initialCartResponse,
      items: [
        {
          ...initialCartResponse.items[0],
          quantity: 2,
          lineTotal: 599.98,
        },
      ],
      subtotal: 599.98,
      totalItems: 2,
    };

    vi.mocked(cartApi.addItemToCart).mockResolvedValue(cartAfterAdd);

    renderCartApp(['/products/1']);

    await waitFor(() => {
      expect(screen.getByTestId('add-to-cart-button')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('add-to-cart-button'));

    expect(cartApi.addItemToCart).toHaveBeenCalledWith({ productId: 1, quantity: 1 });
    expect(screen.getByTestId('f4-cart-notice')).toBeInTheDocument();
  });
});
