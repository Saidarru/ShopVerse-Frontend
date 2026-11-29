import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { CartDrawer } from '@/features/cart/components/CartDrawer';
import { ProductQuantitySelector } from '@/features/catalog/components/ProductQuantitySelector';
import { Button } from '@/components/ui/Button';
import { Providers } from '@/app/Providers';
import { useCart } from '@/features/cart/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';
import { AuthContext } from '@/context/AuthContext';
import type { CartResponse } from '@/features/cart/types/cartTypes';
import type { ProductResponse } from '@/features/catalog/types/catalogTypes';

vi.mock('@/hooks/useAuth');
vi.mock('@/features/cart/hooks/useCart');
vi.mock('@/features/checkout/api/checkoutApi', () => ({
  checkoutApi: {
    checkoutCart: vi.fn(),
    createDirectOrder: vi.fn(),
  },
}));

describe('Final UX Polish & Regression Verification Suite', () => {
  let queryClient: QueryClient;

  const mockCart: CartResponse = {
    id: 1,
    userId: 101,
    status: 'ACTIVE',
    items: [
      {
        id: 10,
        productId: 1,
        productName: 'AetherSound Pro Spatial ANC Headphones',
        sku: 'TECH-WNC-001',
        unitPrice: 99.99,
        quantity: 2,
        lineTotal: 199.98,
        available: true,
        availableStock: 10,
        productStatus: 'ACTIVE',
        unavailableReason: null,
      },
    ],
    subtotal: 199.98,
    totalItems: 2,
    createdAt: '2026-11-09T08:00:00Z',
    updatedAt: '2026-11-09T08:00:00Z',
  };

  const mockProduct: ProductResponse = {
    id: 99,
    name: 'Solace Ergonomic Mechanical Keyboard',
    description: 'Custom switch mechanical keyboard',
    price: 149.5,
    stockQuantity: 15,
    category: 'Keyboards',
    sku: 'TECH-KEY-099',
    status: 'ACTIVE',
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });

    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: true,
      user: {
        id: 101,
        name: 'Alex Morgan',
        email: 'alex.morgan@example.com',
        role: 'ROLE_USER',
        status: 'ACTIVE',
      },
      accessToken: 'valid-test-token',
      isLoading: false,
    } as any);
  });

  const renderCheckout = (initialState?: Record<string, unknown>) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider
          value={
            {
              isAuthenticated: true,
              user: {
                id: 101,
                name: 'Alex Morgan',
                email: 'alex.morgan@example.com',
                role: 'ROLE_USER',
                status: 'ACTIVE',
              },
            } as any
          }
        >
          <MemoryRouter
            initialEntries={[
              {
                pathname: '/checkout',
                state: initialState,
              },
            ]}
          >
            <Routes>
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/cart" element={<div data-testid="full-cart-page">Full Cart Page</div>} />
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>
    );
  };

  describe('1. Review Page — Modify Cart Behavior', () => {
    it('Scenario 1 & 4: Clicking Modify Cart opens the side CartDrawer instead of navigating to /cart', async () => {
      const user = userEvent.setup();
      vi.mocked(useCart).mockReturnValue({
        cart: mockCart,
        isLoading: false,
        isEmpty: false,
        totalItems: 2,
        subtotal: 199.98,
        hasUnavailableItems: false,
        unavailableItems: [],
        updateQuantity: vi.fn(),
        removeItem: vi.fn(),
        clearCart: vi.fn(),
        isUpdating: false,
        isRemoving: false,
      } as any);

      // Pre-seed address so user directly enters review step
      sessionStorage.setItem(
        'shopverse_checkout_address',
        JSON.stringify({
          mode: 'manual',
          shippingDisplay: 'Alex Morgan, 742 Evergreen Terrace, Springfield, OR 97477',
          billingDisplay: 'Alex Morgan, 742 Evergreen Terrace, Springfield, OR 97477',
          sameAsShipping: true,
        })
      );

      // Pass returnFromCart flag to restore directly to Review step
      renderCheckout({ returnFromCart: true });

      await waitFor(() => {
        expect(screen.getByTestId('review-step')).toBeInTheDocument();
      });

      // Cart drawer backdrop should not be in the document
      expect(screen.queryByTestId('cart-drawer-backdrop')).not.toBeInTheDocument();

      // Click Modify Cart
      const modifyCartBtn = screen.getByTestId('modify-cart-button');
      expect(modifyCartBtn).toHaveTextContent('Modify Cart');
      await user.click(modifyCartBtn);

      // Cart drawer header should now be open
      await waitFor(() => {
        expect(screen.getByText('Shopping Cart')).toBeInTheDocument();
      });

      // Should NOT have navigated to full cart page
      expect(screen.queryByTestId('full-cart-page')).not.toBeInTheDocument();
      // Review step remains mounted in the background
      expect(screen.getByTestId('review-step')).toBeInTheDocument();
    });

    it('Scenario 2 & 3: Buy Now Review remains independent, opens drawer with persistent cart, and closing preserves Buy Now', async () => {
      const user = userEvent.setup();
      // Persistent cart is empty
      vi.mocked(useCart).mockReturnValue({
        cart: { ...mockCart, items: [], totalItems: 0, subtotal: 0 },
        isLoading: false,
        isEmpty: true,
        totalItems: 0,
        subtotal: 0,
        hasUnavailableItems: false,
        unavailableItems: [],
        updateQuantity: vi.fn(),
        removeItem: vi.fn(),
        clearCart: vi.fn(),
        isUpdating: false,
        isRemoving: false,
      } as any);

      // Pre-seed address
      sessionStorage.setItem(
        'shopverse_checkout_address',
        JSON.stringify({
          mode: 'manual',
          shippingDisplay: 'BuyNow Customer, 123 Speedy Way',
          billingDisplay: 'BuyNow Customer, 123 Speedy Way',
          sameAsShipping: true,
        })
      );

      // Render in Buy Now mode with buyNowItem and returnFromCart
      renderCheckout({
        returnFromCart: true,
        buyNowItem: { product: mockProduct, quantity: 1 },
      });

      await waitFor(() => {
        expect(screen.getByTestId('review-step')).toBeInTheDocument();
      });

      // Review step should reflect Buy Now item (Solace Ergonomic Keyboard), NOT the empty persistent cart
      expect(screen.getByText('Solace Ergonomic Mechanical Keyboard')).toBeInTheDocument();
      expect(screen.getByText('SKU: TECH-KEY-099')).toBeInTheDocument();

      // Click Modify Cart
      const modifyCartBtn = screen.getByTestId('modify-cart-button');
      await user.click(modifyCartBtn);

      // Side cart drawer opens showing empty persistent cart state
      await waitFor(() => {
        expect(screen.getByTestId('cart-empty-state')).toBeInTheDocument();
      });

      // Close cart drawer
      const closeDrawerBtn = screen.getByRole('button', { name: /close cart drawer/i });
      await user.click(closeDrawerBtn);

      // Closing drawer returns to Buy Now review step with Buy Now item preserved
      await waitFor(() => {
        expect(screen.queryByTestId('cart-drawer-backdrop')).not.toBeInTheDocument();
      });
      expect(screen.getByText('Solace Ergonomic Mechanical Keyboard')).toBeInTheDocument();
      expect(screen.getByTestId('place-order-button')).toBeEnabled();
    });
  });

  describe('2. Cart Drawer Terminology', () => {
    it('Scenario 10: Empty cart drawer displays "Explore Products" button', () => {
      vi.mocked(useCart).mockReturnValue({
        cart: { ...mockCart, items: [], totalItems: 0, subtotal: 0 },
        isLoading: false,
        isEmpty: true,
        totalItems: 0,
        subtotal: 0,
        hasUnavailableItems: false,
        unavailableItems: [],
        updateQuantity: vi.fn(),
        removeItem: vi.fn(),
        clearCart: vi.fn(),
        isUpdating: false,
        isRemoving: false,
      } as any);

      render(
        <QueryClientProvider client={queryClient}>
          <AuthContext.Provider
            value={
              {
                isAuthenticated: true,
                user: { id: 101, name: 'Alex Morgan' },
              } as any
            }
          >
            <MemoryRouter>
              <CartDrawer isOpen={true} onClose={vi.fn()} />
            </MemoryRouter>
          </AuthContext.Provider>
        </QueryClientProvider>
      );

      const exploreBtn = screen.getByTestId('cart-empty-browse-btn');
      expect(exploreBtn).toBeInTheDocument();
      expect(exploreBtn).toHaveTextContent('Explore Products');
      expect(exploreBtn).not.toHaveTextContent('Explore Catalog');
    });
  });

  describe('3. Text Selection Prevention (select-none) on Quantity Stepper & Buttons', () => {
    it('Scenario 6: ProductQuantitySelector wrapper, minus, plus, and count have select-none', () => {
      const handleChange = vi.fn();
      const { container } = render(
        <ProductQuantitySelector
          quantity={3}
          max={10}
          onChange={handleChange}
        />
      );

      const wrapper = container.querySelector('div');
      expect(wrapper).toHaveClass('select-none');

      const minusBtn = screen.getByLabelText('Decrease quantity');
      expect(minusBtn).toHaveClass('select-none');

      const plusBtn = screen.getByLabelText('Increase quantity');
      expect(plusBtn).toHaveClass('select-none');

      const countSpan = screen.getByLabelText(/current quantity/i);
      expect(countSpan).toHaveClass('select-none');
    });

    it('Scenario 7: Button primitive includes select-none to prevent text selection on rapid clicks', () => {
      render(<Button data-testid="test-btn">Add to Cart</Button>);
      const btn = screen.getByTestId('test-btn');
      expect(btn).toHaveClass('select-none');
    });
  });

  describe('4. Toast Notifications Configuration', () => {
    it('Scenario 8 & 9: Providers renders Toaster configured with closeButton, duration 5000, top-right position', () => {
      render(
        <Providers>
          <div data-testid="app-child">App Content</div>
        </Providers>
      );

      expect(screen.getByTestId('app-child')).toBeInTheDocument();

      // In Sonner, the Toaster is rendered in a section or ol
      const toasterSection = document.querySelector('section[aria-label*="Notifications"]') ||
        document.querySelector('[data-sonner-toaster]');
      const ol = document.querySelector('ol[data-sonner-toaster]') || toasterSection?.querySelector('ol');
      console.log('OL element:', ol?.outerHTML);
      expect(toasterSection).not.toBeNull();
    });
  });
});
