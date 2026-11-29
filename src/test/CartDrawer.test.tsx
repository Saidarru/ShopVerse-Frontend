import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CartDrawer } from '@/features/cart/components/CartDrawer';
import { useCart } from '@/features/cart/hooks/useCart';
import { useUpdateCartItem } from '@/features/cart/hooks/useUpdateCartItem';
import { useRemoveCartItem } from '@/features/cart/hooks/useRemoveCartItem';
import { useClearCart } from '@/features/cart/hooks/useClearCart';
import { useAuth } from '@/hooks/useAuth';
import type { CartResponse } from '@/features/cart/types/cartTypes';

vi.mock('@/hooks/useAuth');
vi.mock('@/features/cart/hooks/useCart');
vi.mock('@/features/cart/hooks/useUpdateCartItem');
vi.mock('@/features/cart/hooks/useRemoveCartItem');
vi.mock('@/features/cart/hooks/useClearCart');

const mockPopulatedCart: CartResponse = {
  id: 101,
  userId: 42,
  status: 'ACTIVE',
  items: [
    {
      id: 201,
      productId: 1,
      productName: 'Mechanical Gaming Keyboard',
      sku: 'KEY-001',
      quantity: 2,
      unitPrice: 99.99,
      lineTotal: 199.98,
      available: true,
      availableStock: 10,
      productStatus: 'ACTIVE',
      unavailableReason: null,
    },
    {
      id: 202,
      productId: 2,
      productName: 'Obsolete Cable',
      sku: 'CBL-999',
      quantity: 1,
      unitPrice: null,
      lineTotal: null,
      available: false,
      availableStock: 0,
      productStatus: 'INACTIVE',
      unavailableReason: 'Product discontinued in catalogue',
    },
  ],
  subtotal: 199.98,
  totalItems: 2,
  createdAt: '2026-11-08T10:00:00Z',
  updatedAt: '2026-11-08T10:00:00Z',
};

function renderCartDrawer(props = { isOpen: true, onClose: vi.fn() }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <CartDrawer {...props} />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Package F4.3: Global Cart Drawer & Lifecycle Integration', () => {
  const mockUpdateMutate = vi.fn();
  const mockRemoveMutate = vi.fn();
  const mockClearMutate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    (useAuth as any).mockReturnValue({
      isAuthenticated: true,
      user: { id: 42, email: 'customer@shopverse.io', role: 'ROLE_CUSTOMER' },
    });
    (useUpdateCartItem as any).mockReturnValue({
      mutate: mockUpdateMutate,
      isPending: false,
    });
    (useRemoveCartItem as any).mockReturnValue({
      mutate: mockRemoveMutate,
      isPending: false,
    });
    (useClearCart as any).mockReturnValue({
      mutate: mockClearMutate,
      isPending: false,
    });
  });

  it('renders unauthenticated state prompting user to sign in', async () => {
    (useAuth as any).mockReturnValue({
      isAuthenticated: false,
      user: null,
    });
    (useCart as any).mockReturnValue({
      cart: undefined,
      isLoading: false,
      isEmpty: true,
      totalItems: 0,
      subtotal: 0,
      hasUnavailableItems: false,
      unavailableItems: [],
    });

    renderCartDrawer();

    expect(screen.getByTestId('cart-unauthenticated-state')).toBeInTheDocument();
    expect(screen.getByText(/sign in to view your cart/i)).toBeInTheDocument();
    expect(screen.getByTestId('cart-drawer-signin-btn')).toBeInTheDocument();
  });

  it('renders loading skeleton when cart is fetching', () => {
    (useCart as any).mockReturnValue({
      cart: undefined,
      isLoading: true,
      isEmpty: true,
      totalItems: 0,
      subtotal: 0,
      hasUnavailableItems: false,
      unavailableItems: [],
    });

    renderCartDrawer();

    expect(screen.getByTestId('cart-drawer-skeleton')).toBeInTheDocument();
  });

  it('renders empty cart state with CTA when cart has no items', () => {
    (useCart as any).mockReturnValue({
      cart: { ...mockPopulatedCart, items: [], totalItems: 0, subtotal: 0 },
      isLoading: false,
      isEmpty: true,
      totalItems: 0,
      subtotal: 0,
      hasUnavailableItems: false,
      unavailableItems: [],
    });

    renderCartDrawer();

    expect(screen.getByTestId('cart-empty-state')).toBeInTheDocument();
    expect(screen.getByText(/your cart is empty/i)).toBeInTheDocument();
    expect(screen.getByTestId('cart-empty-browse-btn')).toBeInTheDocument();
  });

  it('renders populated cart with authoritative items, prices, and controls', async () => {
    const user = userEvent.setup();
    (useCart as any).mockReturnValue({
      cart: mockPopulatedCart,
      isLoading: false,
      isEmpty: false,
      totalItems: 2,
      subtotal: 199.98,
      hasUnavailableItems: true,
      unavailableItems: [mockPopulatedCart.items[1]],
    });

    renderCartDrawer();

    // Check items rendered
    expect(screen.getByText('Mechanical Gaming Keyboard')).toBeInTheDocument();
    expect(screen.getByTestId('line-total-1')).toHaveTextContent('$199.98');
    expect(screen.getByTestId('qty-value-1')).toHaveTextContent('2');

    // Test quantity increment
    const plusBtn = screen.getByTestId('qty-increase-1');
    await user.click(plusBtn);
    expect(mockUpdateMutate).toHaveBeenCalledWith({ productId: 1, quantity: 3 });

    // Test quantity decrement
    const minusBtn = screen.getByTestId('qty-decrease-1');
    await user.click(minusBtn);
    expect(mockUpdateMutate).toHaveBeenCalledWith({ productId: 1, quantity: 1 });

    // Test remove item
    const removeBtn = screen.getByTestId('remove-item-1');
    await user.click(removeBtn);
    expect(mockRemoveMutate).toHaveBeenCalledWith(1);
  });

  it('displays unavailable item resilience banner and blocks checkout', async () => {
    const user = userEvent.setup();
    (useCart as any).mockReturnValue({
      cart: mockPopulatedCart,
      isLoading: false,
      isEmpty: false,
      totalItems: 2,
      subtotal: 199.98,
      hasUnavailableItems: true,
      unavailableItems: [mockPopulatedCart.items[1]],
    });

    renderCartDrawer();

    // Unavailable alert banner
    expect(screen.getByTestId('cart-drawer-unavailable-banner')).toBeInTheDocument();
    expect(screen.getByText(/Product discontinued in catalogue/i)).toBeInTheDocument();

    // Checkout button must be disabled when unavailable items exist
    const checkoutBtn = screen.getByTestId('cart-drawer-checkout-btn');
    expect(checkoutBtn).toBeDisabled();

    // Quick remove button for unavailable item
    const removeUnavailableBtn = screen.getByTestId('remove-unavailable-2');
    await user.click(removeUnavailableBtn);
    expect(mockRemoveMutate).toHaveBeenCalledWith(2);
  });

  it('enables checkout when cart has only available items', () => {
    const cartWithoutUnavailable: CartResponse = {
      ...mockPopulatedCart,
      items: [mockPopulatedCart.items[0]],
      subtotal: 199.98,
      totalItems: 2,
    };

    (useCart as any).mockReturnValue({
      cart: cartWithoutUnavailable,
      isLoading: false,
      isEmpty: false,
      totalItems: 2,
      subtotal: 199.98,
      hasUnavailableItems: false,
      unavailableItems: [],
    });

    renderCartDrawer();

    const checkoutBtn = screen.getByTestId('cart-drawer-checkout-btn');
    expect(checkoutBtn).not.toBeDisabled();
  });

  it('handles cart clear with confirmation step', async () => {
    const user = userEvent.setup();
    (useCart as any).mockReturnValue({
      cart: mockPopulatedCart,
      isLoading: false,
      isEmpty: false,
      totalItems: 2,
      subtotal: 199.98,
      hasUnavailableItems: true,
      unavailableItems: [mockPopulatedCart.items[1]],
    });

    renderCartDrawer();

    // Click initial "Clear Cart" trigger
    const clearTrigger = screen.getByTestId('clear-cart-trigger');
    await user.click(clearTrigger);

    // Confirmation UI should now be displayed
    const confirmBtn = screen.getByTestId('confirm-clear-cart-btn');
    expect(confirmBtn).toBeInTheDocument();

    await user.click(confirmBtn);
    expect(mockClearMutate).toHaveBeenCalled();
  });
});
