import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CheckoutSummaryCard } from '@/features/checkout/components/CheckoutSummaryCard';
import { PaymentSection } from '@/features/payment/components/PaymentSection';
import { CheckoutConfirmationPage } from '@/pages/CheckoutConfirmationPage';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { useProcessPayment } from '@/features/payment/hooks/useProcessPayment';
import { useVerifyPayment } from '@/features/payment/hooks/useVerifyPayment';
import { usePayment } from '@/features/payment/hooks/usePayment';
import { useOrder } from '@/features/checkout/hooks/useOrder';
import { useCart } from '@/features/cart/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';
import type { OrderResponse } from '@/features/checkout/types/checkoutTypes';

vi.mock('@/features/payment/hooks/useProcessPayment');
vi.mock('@/features/payment/hooks/useVerifyPayment');
vi.mock('@/features/payment/hooks/usePayment');
vi.mock('@/features/checkout/hooks/useOrder');
vi.mock('@/features/cart/hooks/useCart');
vi.mock('@/hooks/useAuth');

const baseOrder: OrderResponse = {
  id: 500,
  orderNumber: 'ORD-F71-500',
  userId: 88,
  customerEmail: 'real@shopverse.com',
  status: 'PENDING_PAYMENT',
  totalAmount: 199.5,
  currency: 'USD',
  items: [
    {
      id: 1,
      productId: 10,
      productName: 'Studio DAC',
      sku: 'DAC-010',
      quantity: 1,
      unitPrice: 199.5,
      lineTotal: 199.5,
    },
  ],
  shippingAddress: '100 Market St, Austin, TX 78701, USA',
  billingAddress: '100 Market St, Austin, TX 78701, USA',
  paymentDeadline: null,
  gatewayOrderId: null,
  createdAt: '2026-01-01T10:00:00Z',
  updatedAt: '2026-01-01T10:00:00Z',
};

describe('Milestone F7.1: Dynamic Data & Hardcoded Value Elimination', () => {
  const mutateAsyncMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(useProcessPayment).mockReturnValue({
      mutateAsync: mutateAsyncMock,
      isPending: false,
    } as any);

    vi.mocked(useVerifyPayment).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as any);

    vi.mocked(useCart).mockReturnValue({
      totalItems: 4,
      cart: undefined,
      items: [],
      subtotal: 0,
      hasUnavailableItems: false,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: true,
      isAdmin: false,
      status: 'AUTHENTICATED',
      user: { id: 88, name: 'Real Shopper', email: 'real@shopverse.com', role: 'CUSTOMER' },
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshProfile: vi.fn(),
    } as any);
  });

  it('CheckoutSummaryCard does not invent zero-dollar shipping/tax lines or Package F6 copy', () => {
    render(<CheckoutSummaryCard totalItems={2} subtotal={199.5} />);

    expect(screen.getByTestId('checkout-grand-total')).toHaveTextContent('$199.50');
    expect(screen.queryByText(/Standard Delivery/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Estimated Sales Tax/i)).not.toBeInTheDocument();
    expect(screen.queryByText('$0.00')).not.toBeInTheDocument();
    expect(screen.queryByText(/Package F6/i)).not.toBeInTheDocument();
  });

  it('PaymentSection refuses magic fallback userId 42 when neither user.id nor order.userId is present', async () => {
    const user = userEvent.setup();
    const orderWithoutUser = { ...baseOrder, userId: undefined as unknown as number };

    render(<PaymentSection order={orderWithoutUser} user={undefined} />);

    await user.click(screen.getByTestId('mock-outcome-success'));
    await user.click(screen.getByTestId('simulate-payment-button'));

    expect(mutateAsyncMock).not.toHaveBeenCalled();
    expect(screen.getByTestId('payment-error-banner')).toHaveTextContent(
      /Unable to verify customer account/i
    );
  });

  it('PaymentSection uses authenticated user.id without hardcoded fallbacks', async () => {
    const user = userEvent.setup();
    mutateAsyncMock.mockResolvedValueOnce({
      paymentId: 'PAY-88',
      status: 'SUCCESS',
      paymentMethod: 'MOCK_CARD',
    });

    render(
      <PaymentSection
        order={baseOrder}
        user={{ id: 88, name: 'Real Shopper', email: 'real@shopverse.com' }}
      />
    );

    await user.click(screen.getByTestId('mock-outcome-success'));
    await user.click(screen.getByTestId('simulate-payment-button'));

    expect(mutateAsyncMock).toHaveBeenCalledWith(
      expect.objectContaining({
        request: expect.objectContaining({
          userId: 88,
          orderNumber: 'ORD-F71-500',
        }),
      })
    );
  });

  it('CheckoutConfirmationPage renders <img> thumbnails and no fake 05:00 timer when paymentDeadline is absent', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    vi.mocked(useOrder).mockReturnValue({
      data: { ...baseOrder, paymentDeadline: null },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    vi.mocked(usePayment).mockReturnValue({
      data: undefined,
      isLoading: false,
      refetch: vi.fn(),
    } as any);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/checkout/confirmation?orderNumber=ORD-F71-500']}>
          <Routes>
            <Route path="/checkout/confirmation" element={<CheckoutConfirmationPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    // Real <img> rendered for item thumbnail, never raw data:image/svg+xml text node
    const itemImg = screen.getByRole('img', { name: 'Studio DAC' });
    expect(itemImg).toHaveAttribute('src', expect.stringContaining('data:image/svg+xml'));
    expect(screen.queryByText(/data:image\/svg\+xml/i)).not.toBeInTheDocument();

    // No fake countdown when paymentDeadline missing
    expect(screen.getByTestId('countdown-timer')).toHaveTextContent('Pending');
  });

  it('CheckoutConfirmationPage renders factual payment status without TXN-CONFIRMED placeholder when transaction ID is absent', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    vi.mocked(useOrder).mockReturnValue({
      data: { ...baseOrder, status: 'CONFIRMED', paymentDeadline: null },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as any);

    vi.mocked(usePayment).mockReturnValue({
      data: { status: 'SUCCESS', paymentMethod: 'MOCK_CARD' },
      isLoading: false,
      refetch: vi.fn(),
    } as any);

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/checkout/confirmation?orderNumber=ORD-F71-500']}>
          <Routes>
            <Route path="/checkout/confirmation" element={<CheckoutConfirmationPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getByTestId('payment-transaction-id')).toHaveTextContent('Payment recorded');
    expect(screen.queryByText(/TXN-CONFIRMED/i)).not.toBeInTheDocument();
  });

  it('CustomerLayout uses live useCart().totalItems and exposes zero fake wishlist or Phase F1 controls', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <CustomerLayout>
            <div>Storefront Body</div>
          </CustomerLayout>
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getByTestId('cart-badge-count')).toHaveTextContent('4');
    expect(screen.queryByRole('button', { name: /Wishlist/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Phase F1/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Canonical Roadmap/i)).not.toBeInTheDocument();
  });
});
