import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CheckoutConfirmationPage } from '@/pages/CheckoutConfirmationPage';
import { checkoutApi } from '@/features/checkout/api/checkoutApi';
import type { OrderResponse } from '@/features/checkout/types/checkoutTypes';

vi.mock('@/features/checkout/api/checkoutApi', () => ({
  checkoutApi: {
    getOrderById: vi.fn(),
  },
}));

describe('Package F5.5: CheckoutConfirmationPage Component', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
  });

  const mockOrder: OrderResponse = {
    id: 105,
    orderNumber: 'ORD-20261109-0105',
    userId: 1,
    customerEmail: 'customer@shopverse.com',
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
        productId: 10,
        productName: 'AetherSound Pro Spatial ANC Headphones',
        sku: 'TECH-WNC-001',
        unitPrice: 99.99,
        quantity: 2,
        lineTotal: 199.98,
      },
    ],
    // Set deadline 5 minutes into the future
    paymentDeadline: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    gatewayOrderId: 'gw_ord_98765',
  };

  const renderWithRouter = (initialEntries: any[]) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route
              path="/checkout/confirmation"
              element={<CheckoutConfirmationPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
  };

  it('renders order confirmation details from router location state', () => {
    renderWithRouter([
      {
        pathname: '/checkout/confirmation',
        state: { order: mockOrder },
      },
    ]);

    expect(
      screen.getByRole('heading', { name: /order successfully placed!/i })
    ).toBeInTheDocument();
    expect(screen.getByTestId('confirmed-order-number')).toHaveTextContent(
      'ORD-20261109-0105'
    );
    expect(screen.getByTestId('order-number-display')).toHaveTextContent(
      'ORD-20261109-0105'
    );
    expect(screen.getByText(/order status: pending_payment/i)).toBeInTheDocument();
    expect(screen.getByTestId('confirmed-order-total')).toHaveTextContent(
      '$199.98'
    );
    expect(screen.getByTestId('confirmed-shipping-address')).toHaveTextContent(
      '742 Evergreen Terrace'
    );
    expect(
      screen.getByText('AetherSound Pro Spatial ANC Headphones')
    ).toBeInTheDocument();
  });

  it('displays the 5-minute payment deadline countdown timer', () => {
    renderWithRouter([
      {
        pathname: '/checkout/confirmation',
        state: { order: mockOrder },
      },
    ]);

    expect(screen.getByTestId('payment-deadline-banner')).toBeInTheDocument();
    const timer = screen.getByTestId('countdown-timer');
    expect(timer).toBeInTheDocument();
    // Should display approximately 04:59 or 05:00
    expect(timer.textContent).toMatch(/0[45]:\d\d/);
  });

  it('renders interactive payment section when order is pending payment', () => {
    renderWithRouter([
      {
        pathname: '/checkout/confirmation',
        state: { order: mockOrder },
      },
    ]);

    expect(screen.getByTestId('payment-section')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /^complete payment$/i })).toBeInTheDocument();
    expect(screen.getByTestId('tab-mock-payment')).toBeInTheDocument();
    expect(screen.getByTestId('tab-razorpay-payment')).toBeInTheDocument();
  });

  it('fetches order from backend by ID when refreshed (location state is absent)', async () => {
    vi.mocked(checkoutApi.getOrderById).mockResolvedValueOnce(mockOrder);

    renderWithRouter(['/checkout/confirmation?orderId=105']);

    expect(await screen.findByTestId('confirmed-order-number')).toHaveTextContent(
      'ORD-20261109-0105'
    );
    expect(checkoutApi.getOrderById).toHaveBeenCalledWith(105);
  });

  it('renders order not found state when order ID is missing or invalid', () => {
    renderWithRouter(['/checkout/confirmation']);

    expect(screen.getByTestId('confirmation-not-found')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /order not found/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /continue shopping/i })
    ).toHaveAttribute('href', '/catalog');
  });
});
