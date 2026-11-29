import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { useCart } from '@/features/cart/hooks/useCart';
import type { CartResponse } from '@/features/cart/types/cartTypes';

vi.mock('@/features/cart/hooks/useCart');
vi.mock('@/features/checkout/api/checkoutApi', () => ({
  checkoutApi: {
    checkoutCart: vi.fn(),
  },
}));

describe('Package F5.4: CheckoutPage Workflow & Step Coordination', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
  });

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

  const renderCheckout = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/checkout']}>
          <Routes>
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route
              path="/checkout/confirmation"
              element={<div data-testid="mock-confirmation-page">Confirmation</div>}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
  };

  it('renders loading skeleton when cart is loading', () => {
    vi.mocked(useCart).mockReturnValue({
      cart: undefined,
      isLoading: true,
      isEmpty: false,
      totalItems: 0,
      subtotal: 0,
      hasUnavailableItems: false,
      unavailableItems: [],
    } as any);

    renderCheckout();
    expect(screen.getByTestId('checkout-loading-skeleton')).toBeInTheDocument();
  });

  it('renders empty cart notice when cart has 0 items', () => {
    vi.mocked(useCart).mockReturnValue({
      cart: { ...mockCart, items: [] },
      isLoading: false,
      isEmpty: true,
      totalItems: 0,
      subtotal: 0,
      hasUnavailableItems: false,
      unavailableItems: [],
    } as any);

    renderCheckout();
    expect(screen.getByTestId('checkout-empty-cart')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /your cart is empty/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /browse catalog/i })
    ).toHaveAttribute('href', '/catalog');
  });

  it('advances from Step 1 (Address) to Step 2 (Review) with formatted address', async () => {
    const user = userEvent.setup();
    vi.mocked(useCart).mockReturnValue({
      cart: mockCart,
      isLoading: false,
      isEmpty: false,
      totalItems: 2,
      subtotal: 199.98,
      hasUnavailableItems: false,
      unavailableItems: [],
    } as any);

    renderCheckout();

    // Verify on Step 1
    expect(screen.getByTestId('address-step-form')).toBeInTheDocument();
    expect(screen.queryByTestId('review-step')).not.toBeInTheDocument();

    // Fill form
    await user.type(screen.getByLabelText(/full name/i), 'Alex Morgan');
    await user.type(screen.getByLabelText(/phone number/i), '+1 555-019-2834');
    await user.type(screen.getByLabelText(/street address/i), '742 Evergreen Terrace');
    await user.type(screen.getByLabelText(/city/i), 'Springfield');
    await user.type(screen.getByLabelText(/state \/ province/i), 'OR');
    await user.type(screen.getByLabelText(/postal \/ zip code/i), '97477');

    await user.click(screen.getByRole('button', { name: /continue to review/i }));

    // Verify advanced to Step 2
    await waitFor(() => {
      expect(screen.getByTestId('review-step')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('address-step-form')).not.toBeInTheDocument();
    expect(screen.getByTestId('review-shipping-address')).toHaveTextContent(
      '742 Evergreen Terrace'
    );
  });

  it('allows returning from Step 2 to Step 1 to edit address without losing input', async () => {
    const user = userEvent.setup();
    vi.mocked(useCart).mockReturnValue({
      cart: mockCart,
      isLoading: false,
      isEmpty: false,
      totalItems: 2,
      subtotal: 199.98,
      hasUnavailableItems: false,
      unavailableItems: [],
    } as any);

    renderCheckout();

    // Fill and submit Step 1
    await user.type(screen.getByLabelText(/full name/i), 'Alex Morgan');
    await user.type(screen.getByLabelText(/phone number/i), '+1 555-019-2834');
    await user.type(screen.getByLabelText(/street address/i), '742 Evergreen Terrace');
    await user.type(screen.getByLabelText(/city/i), 'Springfield');
    await user.type(screen.getByLabelText(/state \/ province/i), 'OR');
    await user.type(screen.getByLabelText(/postal \/ zip code/i), '97477');

    await user.click(screen.getByRole('button', { name: /continue to review/i }));
    await waitFor(() => {
      expect(screen.getByTestId('review-step')).toBeInTheDocument();
    });

    // Click back to address
    await user.click(screen.getByRole('button', { name: /back to address/i }));

    // Verify back on Step 1 with preserved value
    await waitFor(() => {
      expect(screen.getByTestId('address-step-form')).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/full name/i)).toHaveValue('Alex Morgan');
    expect(screen.getByLabelText(/street address/i)).toHaveValue(
      '742 Evergreen Terrace'
    );
  });
});
