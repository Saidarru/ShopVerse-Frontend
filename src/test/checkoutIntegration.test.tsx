import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { CheckoutConfirmationPage } from '@/pages/CheckoutConfirmationPage';
import { useCart } from '@/features/cart/hooks/useCart';
import { checkoutApi } from '@/features/checkout/api/checkoutApi';
import type { CartResponse } from '@/features/cart/types/cartTypes';
import type { OrderResponse } from '@/features/checkout/types/checkoutTypes';

vi.mock('@/features/cart/hooks/useCart');
vi.mock('@/features/checkout/api/checkoutApi', () => ({
  checkoutApi: {
    checkoutCart: vi.fn(),
    getOrderById: vi.fn(),
  },
}));

describe('Package F5.6: Consolidated Checkout Lifecycle & Saga Integration', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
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

  const mockConfirmedOrder: OrderResponse = {
    id: 88,
    orderNumber: 'ORD-20261109-0088',
    userId: 101,
    customerEmail: 'alex.morgan@example.com',
    status: 'PENDING_PAYMENT',
    totalAmount: 199.98,
    currency: 'USD',
    shippingAddress: 'Alex Morgan, +1 555-019-2834, 742 Evergreen Terrace, Springfield, OR 97477, United States',
    billingAddress: 'Alex Morgan, +1 555-019-2834, 742 Evergreen Terrace, Springfield, OR 97477, United States',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    items: [
      {
        id: 1,
        productId: 1,
        productName: 'AetherSound Pro Spatial ANC Headphones',
        sku: 'TECH-WNC-001',
        unitPrice: 99.99,
        quantity: 2,
        lineTotal: 199.98,
      },
    ],
    paymentDeadline: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    gatewayOrderId: 'gw_ord_88888',
  };

  const renderWorkflow = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/checkout']}>
          <Routes>
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route
              path="/checkout/confirmation"
              element={<CheckoutConfirmationPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
  };

  it('Journey 1: Customer enters address, reviews authoritative totals, submits order with Idempotency-Key, and views confirmation', async () => {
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

    vi.mocked(checkoutApi.checkoutCart).mockResolvedValueOnce(mockConfirmedOrder);

    renderWorkflow();

    // 1. Fill Step 1 Address Form
    await user.type(screen.getByLabelText(/full name/i), 'Alex Morgan');
    await user.type(screen.getByLabelText(/phone number/i), '+1 555-019-2834');
    await user.type(screen.getByLabelText(/street address/i), '742 Evergreen Terrace');
    await user.type(screen.getByLabelText(/city/i), 'Springfield');
    await user.type(screen.getByLabelText(/state \/ province/i), 'OR');
    await user.type(screen.getByLabelText(/postal \/ zip code/i), '97477');

    await user.click(screen.getByRole('button', { name: /continue to review/i }));

    // 2. Review Step
    await waitFor(() => {
      expect(screen.getByTestId('review-step')).toBeInTheDocument();
    });
    expect(screen.getByTestId('review-shipping-address')).toHaveTextContent(
      '742 Evergreen Terrace'
    );
    expect(screen.getByTestId('checkout-grand-total')).toHaveTextContent('$199.98');

    // 3. Place Order
    const placeOrderBtn = screen.getByTestId('place-order-button');
    await user.click(placeOrderBtn);

    // 4. Verify checkoutCart invocation with Idempotency-Key
    await waitFor(() => {
      expect(checkoutApi.checkoutCart).toHaveBeenCalledTimes(1);
    });

    const [requestArg, idempotencyKeyArg] = vi.mocked(checkoutApi.checkoutCart).mock.calls[0];
    expect(requestArg.shippingAddress).toContain('742 Evergreen Terrace');
    expect(requestArg.billingAddress).toContain('742 Evergreen Terrace');
    expect(idempotencyKeyArg).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );

    // 5. Lands on Confirmation Page
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /order successfully placed!/i })
      ).toBeInTheDocument();
    });
    expect(screen.getByTestId('confirmed-order-number')).toHaveTextContent(
      'ORD-20261109-0088'
    );
    expect(screen.getByTestId('countdown-timer')).toBeInTheDocument();
  });

  it('Journey 2: Idempotency Key is reused on retry if initial submission fails', async () => {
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

    // First attempt fails with network error
    vi.mocked(checkoutApi.checkoutCart).mockRejectedValueOnce(
      new Error('Temporary network glitch')
    );
    // Second attempt succeeds
    vi.mocked(checkoutApi.checkoutCart).mockResolvedValueOnce(mockConfirmedOrder);

    renderWorkflow();

    // Step 1
    await user.type(screen.getByLabelText(/full name/i), 'Alex Morgan');
    await user.type(screen.getByLabelText(/phone number/i), '+1 555-019-2834');
    await user.type(screen.getByLabelText(/street address/i), '742 Evergreen Terrace');
    await user.type(screen.getByLabelText(/city/i), 'Springfield');
    await user.type(screen.getByLabelText(/state \/ province/i), 'OR');
    await user.type(screen.getByLabelText(/postal \/ zip code/i), '97477');
    await user.click(screen.getByRole('button', { name: /continue to review/i }));

    // Step 2 - Click Place Order (attempt 1)
    await waitFor(() => {
      expect(screen.getByTestId('review-step')).toBeInTheDocument();
    });
    await user.click(screen.getByTestId('place-order-button'));

    // Verify error is shown
    await waitFor(() => {
      expect(screen.getByTestId('checkout-error-banner')).toBeInTheDocument();
      expect(screen.getByText('Temporary network glitch')).toBeInTheDocument();
    });

    const firstKey = vi.mocked(checkoutApi.checkoutCart).mock.calls[0][1];

    // Click Place Order again (attempt 2 retry)
    await user.click(screen.getByTestId('place-order-button'));

    await waitFor(() => {
      expect(checkoutApi.checkoutCart).toHaveBeenCalledTimes(2);
    });

    const secondKey = vi.mocked(checkoutApi.checkoutCart).mock.calls[1][1];

    // Both calls must use the EXACT same Idempotency-Key
    expect(firstKey).toBe(secondKey);

    // Navigates to confirmation
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /order successfully placed!/i })
      ).toBeInTheDocument();
    });
  });

  it('Journey 3: Cart containing unavailable items strictly blocks order placement', async () => {
    vi.mocked(useCart).mockReturnValue({
      cart: mockCart,
      isLoading: false,
      isEmpty: false,
      totalItems: 2,
      subtotal: 199.98,
      hasUnavailableItems: true,
      unavailableItems: [
        {
          id: 11,
          productId: 99,
          productName: 'Discontinued Item',
          sku: 'DISC-001',
          unitPrice: 10,
          quantity: 1,
          lineTotal: 10,
          available: false,
          availableStock: 0,
          productStatus: 'INACTIVE',
          unavailableReason: 'Item discontinued',
        },
      ],
    } as any);

    renderWorkflow();

    const user = userEvent.setup();
    // Step 1
    await user.type(screen.getByLabelText(/full name/i), 'Alex Morgan');
    await user.type(screen.getByLabelText(/phone number/i), '+1 555-019-2834');
    await user.type(screen.getByLabelText(/street address/i), '742 Evergreen Terrace');
    await user.type(screen.getByLabelText(/city/i), 'Springfield');
    await user.type(screen.getByLabelText(/state \/ province/i), 'OR');
    await user.type(screen.getByLabelText(/postal \/ zip code/i), '97477');
    await user.click(screen.getByRole('button', { name: /continue to review/i }));

    // Step 2
    await waitFor(() => {
      expect(screen.getByTestId('review-step')).toBeInTheDocument();
    });

    // Verification of strict block
    expect(screen.getByTestId('unavailable-items-banner')).toBeInTheDocument();
    expect(screen.getByTestId('place-order-button')).toBeDisabled();
    expect(checkoutApi.checkoutCart).not.toHaveBeenCalled();
  });
});
