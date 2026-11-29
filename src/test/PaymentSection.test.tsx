import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PaymentSection } from '@/features/payment/components/PaymentSection';
import { paymentApi } from '@/features/payment/api/paymentApi';
import type { OrderResponse } from '@/features/checkout/types/checkoutTypes';
import type { PaymentResponse } from '@/features/payment/types/paymentTypes';

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

describe('Package F6.5: PaymentSection Component & UX State Management', () => {
  const mockOrder: OrderResponse = {
    id: 101,
    orderNumber: 'ORD-20261108-A1B2C3',
    userId: 42,
    customerEmail: 'customer@shopverse.com',
    status: 'PENDING_PAYMENT',
    totalAmount: 1999.98,
    currency: 'USD',
    shippingAddress: '123 Main St, New York, NY 10001, US',
    billingAddress: '123 Main St, New York, NY 10001, US',
    gatewayOrderId: null,
    paymentDeadline: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    items: [
      {
        id: 1,
        productId: 7,
        productName: 'Premium Phone',
        sku: 'SKU-PHONE',
        quantity: 1,
        unitPrice: 1999.98,
        lineTotal: 1999.98,
      },
    ],
  };

  const mockSuccessPayment: PaymentResponse = {
    paymentId: 'PAY-12345',
    orderNumber: 'ORD-20261108-A1B2C3',
    userId: 42,
    amount: 1999.98,
    currency: 'USD',
    status: 'SUCCESS',
    paymentMethod: 'MOCK_CARD',
    providerTransactionId: 'TXN-APPROVED-999',
    failureReason: null,
    createdAt: new Date().toISOString(),
    gatewayOrderId: null,
    gatewayPaymentId: null,
    paymentDeadline: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders tab switcher and defaults to Mock Payment Simulator', () => {
    const queryClient = createTestQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <PaymentSection order={mockOrder} />
      </QueryClientProvider>
    );

    expect(screen.getByTestId('payment-section')).toBeInTheDocument();
    expect(screen.getByTestId('tab-mock-payment')).toBeInTheDocument();
    expect(screen.getByTestId('tab-razorpay-payment')).toBeInTheDocument();
    expect(screen.getByTestId('mock-payment-simulator')).toBeInTheDocument();
  });

  it('switches between Mock Simulator and Razorpay Test tabs', () => {
    const queryClient = createTestQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <PaymentSection order={mockOrder} />
      </QueryClientProvider>
    );

    const razorpayTab = screen.getByTestId('tab-razorpay-payment');
    fireEvent.click(razorpayTab);

    expect(screen.getByTestId('razorpay-checkout-section')).toBeInTheDocument();
    expect(screen.queryByTestId('mock-payment-simulator')).not.toBeInTheDocument();

    const mockTab = screen.getByTestId('tab-mock-payment');
    fireEvent.click(mockTab);

    expect(screen.getByTestId('mock-payment-simulator')).toBeInTheDocument();
  });

  it('executes successful mock payment and triggers onPaymentSuccess callback', async () => {
    vi.spyOn(paymentApi, 'processPayment').mockResolvedValueOnce(mockSuccessPayment);
    const handleSuccess = vi.fn();
    const queryClient = createTestQueryClient();

    render(
      <QueryClientProvider client={queryClient}>
        <PaymentSection order={mockOrder} onPaymentSuccess={handleSuccess} />
      </QueryClientProvider>
    );

    const payButton = screen.getByTestId('simulate-payment-button');
    fireEvent.click(payButton);

    await waitFor(() => {
      expect(paymentApi.processPayment).toHaveBeenCalledTimes(1);
      expect(handleSuccess).toHaveBeenCalledWith(mockSuccessPayment);
    });
  });

  it('displays error alert when mock payment is declined', async () => {
    vi.spyOn(paymentApi, 'processPayment').mockResolvedValueOnce({
      ...mockSuccessPayment,
      status: 'DECLINED',
      failureReason: 'Card was declined: Insufficient funds or invalid card status',
    });
    const handleDeclined = vi.fn();
    const queryClient = createTestQueryClient();

    render(
      <QueryClientProvider client={queryClient}>
        <PaymentSection order={mockOrder} onPaymentDeclined={handleDeclined} />
      </QueryClientProvider>
    );

    fireEvent.click(screen.getByTestId('simulate-payment-button'));

    await waitFor(() => {
      const errorBanner = screen.getByTestId('payment-error-banner');
      expect(errorBanner).toBeInTheDocument();
      expect(errorBanner).toHaveTextContent(/Insufficient funds or invalid card status/i);
      expect(handleDeclined).toHaveBeenCalledTimes(1);
    });
  });

  it('disables payment interactions when isExpired is true', () => {
    const queryClient = createTestQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <PaymentSection order={mockOrder} isExpired={true} />
      </QueryClientProvider>
    );

    expect(screen.getByTestId('simulate-payment-button')).toBeDisabled();
  });
});
