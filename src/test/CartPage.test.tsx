import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CartPage } from '@/pages/CartPage';
import { useCart } from '@/features/cart/hooks/useCart';
import { useUpdateCartItem } from '@/features/cart/hooks/useUpdateCartItem';
import { useRemoveCartItem } from '@/features/cart/hooks/useRemoveCartItem';
import { useClearCart } from '@/features/cart/hooks/useClearCart';
import type { CartResponse } from '@/features/cart/types/cartTypes';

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
      availableStock: 8,
      productStatus: 'ACTIVE',
      unavailableReason: null,
    },
    {
      id: 202,
      productId: 2,
      productName: 'Legacy Adapter',
      sku: 'ADP-002',
      quantity: 1,
      unitPrice: null,
      lineTotal: null,
      available: false,
      availableStock: 0,
      productStatus: 'INACTIVE',
      unavailableReason: 'Product removed by catalog administrator',
    },
  ],
  subtotal: 199.98,
  totalItems: 2,
  createdAt: '2026-11-08T10:00:00Z',
  updatedAt: '2026-11-08T10:00:00Z',
};

function renderCartPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <CartPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Package F4.4 & F4.5: Cart Page & Unavailable Item Resilience', () => {
  const mockUpdateMutate = vi.fn();
  const mockRemoveMutate = vi.fn();
  const mockClearMutate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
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

    renderCartPage();

    expect(screen.getByTestId('cart-page-skeleton')).toBeInTheDocument();
  });

  it('renders empty cart state with CTA to catalog when empty', () => {
    (useCart as any).mockReturnValue({
      cart: { ...mockPopulatedCart, items: [], totalItems: 0, subtotal: 0 },
      isLoading: false,
      isEmpty: true,
      totalItems: 0,
      subtotal: 0,
      hasUnavailableItems: false,
      unavailableItems: [],
    });

    renderCartPage();

    expect(screen.getByTestId('cart-page-empty')).toBeInTheDocument();
    expect(screen.getByText(/your shopping cart is empty/i)).toBeInTheDocument();
    expect(screen.getByTestId('empty-cart-explore-btn')).toBeInTheDocument();
  });

  it('renders populated cart with authoritative items, prices, and totals', async () => {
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

    renderCartPage();

    // Verify items and authoritative pricing
    expect(screen.getByText('Mechanical Gaming Keyboard')).toBeInTheDocument();
    expect(screen.getByTestId('page-line-total-1')).toHaveTextContent('$199.98');
    expect(screen.getByTestId('page-qty-value-1')).toHaveTextContent('2');
    expect(screen.getByTestId('cart-page-subtotal')).toHaveTextContent('$199.98');

    // Quantity controls
    const increaseBtn = screen.getByTestId('page-qty-increase-1');
    await user.click(increaseBtn);
    expect(mockUpdateMutate).toHaveBeenCalledWith({ productId: 1, quantity: 3 });

    const decreaseBtn = screen.getByTestId('page-qty-decrease-1');
    await user.click(decreaseBtn);
    expect(mockUpdateMutate).toHaveBeenCalledWith({ productId: 1, quantity: 1 });

    // Item remove
    const removeBtn = screen.getByTestId('page-remove-item-1');
    await user.click(removeBtn);
    expect(mockRemoveMutate).toHaveBeenCalledWith(1);
  });

  it('handles unavailable items with prominent warning, quick removal, and blocked checkout', async () => {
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

    renderCartPage();

    // Global warning banner
    expect(screen.getByTestId('cart-page-unavailable-banner')).toBeInTheDocument();
    expect(screen.getByText(/Product removed by catalog administrator/i)).toBeInTheDocument();

    // Checkout blocked notice and button disabled
    expect(screen.getByTestId('checkout-blocked-notice')).toBeInTheDocument();
    expect(screen.getByTestId('cart-page-checkout-btn')).toBeDisabled();

    // Remove unavailable item
    const removeUnavailableBtn = screen.getByTestId('page-remove-unavailable-2');
    await user.click(removeUnavailableBtn);
    expect(mockRemoveMutate).toHaveBeenCalledWith(2);
  });

  it('enables checkout when cart has no unavailable items', () => {
    const availableOnlyCart: CartResponse = {
      ...mockPopulatedCart,
      items: [mockPopulatedCart.items[0]],
      subtotal: 199.98,
      totalItems: 2,
    };

    (useCart as any).mockReturnValue({
      cart: availableOnlyCart,
      isLoading: false,
      isEmpty: false,
      totalItems: 2,
      subtotal: 199.98,
      hasUnavailableItems: false,
      unavailableItems: [],
    });

    renderCartPage();

    expect(screen.queryByTestId('checkout-blocked-notice')).not.toBeInTheDocument();
    expect(screen.getByTestId('cart-page-checkout-btn')).not.toBeDisabled();
  });

  it('handles clear cart flow with confirmation barrier', async () => {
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

    renderCartPage();

    const clearTrigger = screen.getByTestId('page-clear-cart-trigger');
    await user.click(clearTrigger);

    const confirmBtn = screen.getByTestId('page-confirm-clear-btn');
    expect(confirmBtn).toBeInTheDocument();

    await user.click(confirmBtn);
    expect(mockClearMutate).toHaveBeenCalled();
  });
});
