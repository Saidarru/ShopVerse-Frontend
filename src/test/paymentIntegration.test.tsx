import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CheckoutConfirmationPage } from '@/pages/CheckoutConfirmationPage';
import { paymentApi } from '@/features/payment/api/paymentApi';
import { checkoutApi } from '@/features/checkout/api/checkoutApi';
import * as razorpayLoader from '@/features/payment/utils/razorpayLoader';
import type { OrderResponse } from '@/features/checkout/types/checkoutTypes';
import type { PaymentResponse } from '@/features/payment/types/paymentTypes';

vi.mock('@/features/checkout/api/checkoutApi', () => ({
  checkoutApi: {
    getOrderById: vi.fn(),
  },
}));

describe('Package F6.6: Consolidated Payment Integration & Failure Recovery', () => {
  let queryClient: QueryClient;

  const pendingOrder: OrderResponse = {
    id: 201,
    orderNumber: 'ORD-20261109-F601',
    userId: 42,
    customerEmail: 'alex.rivera@shopverse.com',
    status: 'PENDING_PAYMENT',
    totalAmount: 2999.98,
    currency: 'USD',
    shippingAddress: 'Alex Rivera, 123 Tech Boulevard, San Francisco, CA 94105, United States',
    billingAddress: 'Alex Rivera, 123 Tech Boulevard, San Francisco, CA 94105, United States',
    gatewayOrderId: null,
    paymentDeadline: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    items: [
      {
        id: 1,
        productId: 5,
        productName: 'AeroBook Pro 16 Max',
        sku: 'TECH-LAP-001',
        quantity: 1,
        unitPrice: 2999.98,
        lineTotal: 2999.98,
      },
    ],
  };

  const confirmedOrder: OrderResponse = {
    ...pendingOrder,
    status: 'CONFIRMED',
  };

  const mockApprovedPayment: PaymentResponse = {
    paymentId: 'PAY-F6-APPROVED-100',
    orderNumber: 'ORD-20261109-F601',
    userId: 42,
    amount: 2999.98,
    currency: 'USD',
    status: 'SUCCESS',
    paymentMethod: 'MOCK_CARD',
    providerTransactionId: 'TXN-APPROVED-F6',
    failureReason: null,
    createdAt: new Date().toISOString(),
    gatewayOrderId: null,
    gatewayPaymentId: null,
    paymentDeadline: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  const renderConfirmation = (initialState: any = { order: pendingOrder }, initialPath = '/checkout/confirmation') => {
    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[{ pathname: initialPath, state: initialState }]}>
          <Routes>
            <Route path="/checkout/confirmation" element={<CheckoutConfirmationPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
  };

  it('Journey 1: Customer completes payment via Mock Simulator (SUCCESS) and order transitions to CONFIRMED', async () => {
    vi.spyOn(paymentApi, 'processPayment').mockResolvedValueOnce(mockApprovedPayment);
    vi.spyOn(paymentApi, 'getPaymentByOrderNumber').mockResolvedValue(mockApprovedPayment);
    vi.mocked(checkoutApi.getOrderById).mockResolvedValue(confirmedOrder);

    renderConfirmation({ order: pendingOrder });

    // Verify initial pending payment state
    expect(screen.getByTestId('order-status-badge')).toHaveTextContent(/Order Status: PENDING_PAYMENT/i);
    expect(screen.getByTestId('payment-deadline-banner')).toBeInTheDocument();
    expect(screen.getByTestId('payment-section')).toBeInTheDocument();

    // Click Simulate Payment button
    const payBtn = screen.getByTestId('simulate-payment-button');
    fireEvent.click(payBtn);

    await waitFor(() => {
      expect(paymentApi.processPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          orderNumber: 'ORD-20261109-F601',
          amount: 2999.98,
          paymentMethod: 'MOCK_CARD',
        }),
        expect.any(String),
        'SUCCESS'
      );
    });

    // Check transition to confirmed state
    await waitFor(() => {
      expect(screen.getByTestId('payment-success-banner')).toBeInTheDocument();
      expect(screen.getByTestId('payment-transaction-id')).toHaveTextContent('TXN-APPROVED-F6');
      expect(screen.getByRole('heading', { name: /payment confirmed & order placed!/i })).toBeInTheDocument();
    });

    // Payment section should now be hidden
    expect(screen.queryByTestId('payment-section')).not.toBeInTheDocument();
  });

  it('Journey 2: Customer simulates card decline (DECLINED), sees failure alert, and can retry', async () => {
    const declinedPayment: PaymentResponse = {
      ...mockApprovedPayment,
      status: 'DECLINED',
      providerTransactionId: null,
      failureReason: 'Card was declined: Insufficient funds or invalid card status',
    };

    vi.spyOn(paymentApi, 'processPayment').mockResolvedValueOnce(declinedPayment);
    vi.spyOn(paymentApi, 'getPaymentByOrderNumber').mockResolvedValue(declinedPayment);
    vi.mocked(checkoutApi.getOrderById).mockResolvedValue(pendingOrder);

    renderConfirmation({ order: pendingOrder });

    // Select declined outcome
    fireEvent.click(screen.getByTestId('mock-outcome-declined'));

    // Submit payment
    fireEvent.click(screen.getByTestId('simulate-payment-button'));

    await waitFor(() => {
      expect(paymentApi.processPayment).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        'DECLINED'
      );
    });

    // Failure banner is rendered
    await waitFor(() => {
      const errorBanner = screen.getByTestId('payment-error-banner');
      expect(errorBanner).toBeInTheDocument();
      expect(errorBanner).toHaveTextContent(/Insufficient funds or invalid card status/i);
    });

    // Payment controls remain available for retry
    expect(screen.getByTestId('simulate-payment-button')).toBeInTheDocument();
  });

  it('Journey 3: Customer pays via Razorpay Test Checkout, modal completes, and signature is verified', async () => {
    vi.spyOn(razorpayLoader, 'loadRazorpayCheckoutScript').mockResolvedValue(true);

    const razorpaySessionPayment: PaymentResponse = {
      ...mockApprovedPayment,
      status: 'CREATED',
      gatewayOrderId: 'order_rzp_mock_session_123',
    };

    const razorpayVerifiedPayment: PaymentResponse = {
      ...mockApprovedPayment,
      status: 'SUCCESS',
      gatewayOrderId: 'order_rzp_mock_session_123',
      gatewayPaymentId: 'pay_rzp_mock_trans_456',
    };

    vi.spyOn(paymentApi, 'processPayment').mockResolvedValueOnce(razorpaySessionPayment);
    vi.spyOn(paymentApi, 'verifyPayment').mockResolvedValueOnce(razorpayVerifiedPayment);
    vi.spyOn(paymentApi, 'getPaymentByOrderNumber').mockResolvedValue(razorpayVerifiedPayment);
    vi.mocked(checkoutApi.getOrderById).mockResolvedValue(confirmedOrder);

    const mockOpen = vi.fn();
    const mockRazorpay = vi.fn().mockImplementation((options) => ({
      open: mockOpen,
      close: vi.fn(),
      on: vi.fn(),
      options,
    }));
    window.Razorpay = mockRazorpay as any;

    renderConfirmation({ order: pendingOrder });

    // Switch to Razorpay tab
    fireEvent.click(screen.getByTestId('tab-razorpay-payment'));

    // Click Pay with Razorpay
    fireEvent.click(screen.getByTestId('razorpay-pay-button'));

    await waitFor(() => {
      expect(paymentApi.processPayment).toHaveBeenCalled();
      expect(mockOpen).toHaveBeenCalled();
    });

    // Simulate Razorpay modal success handler callback
    const modalOptions = mockRazorpay.mock.calls[0][0];
    await modalOptions.handler({
      razorpay_order_id: 'order_rzp_mock_session_123',
      razorpay_payment_id: 'pay_rzp_mock_trans_456',
      razorpay_signature: 'hmac_sha256_mock_sig',
    });

    await waitFor(() => {
      expect(paymentApi.verifyPayment).toHaveBeenCalledWith({
        orderNumber: 'ORD-20261109-F601',
        gatewayOrderId: 'order_rzp_mock_session_123',
        gatewayPaymentId: 'pay_rzp_mock_trans_456',
        gatewaySignature: 'hmac_sha256_mock_sig',
      });
    });

    // Check transition to confirmed state
    await waitFor(() => {
      expect(screen.getByTestId('payment-success-banner')).toBeInTheDocument();
      expect(screen.getByTestId('payment-transaction-id')).toHaveTextContent('pay_rzp_mock_trans_456');
    });

    delete (window as any).Razorpay;
  });

  it('Journey 4: Expired order countdown disables payment triggers and alerts customer', () => {
    const expiredOrder: OrderResponse = {
      ...pendingOrder,
      paymentDeadline: new Date(Date.now() - 60 * 1000).toISOString(), // 1 minute in the past
    };

    renderConfirmation({ order: expiredOrder });

    // Expect expired banner
    expect(screen.getByText(/Payment Reservation Expired/i)).toBeInTheDocument();
    expect(screen.getByText('00:00')).toBeInTheDocument();

    // Payment button is disabled
    expect(screen.getByTestId('simulate-payment-button')).toBeDisabled();
  });

  it('Journey 5: Already-confirmed order displays transaction reference and hides payment section', async () => {
    vi.spyOn(paymentApi, 'getPaymentByOrderNumber').mockResolvedValueOnce(mockApprovedPayment);

    renderConfirmation({ order: confirmedOrder });

    expect(screen.getByTestId('order-status-badge')).toHaveTextContent(/Order Status: CONFIRMED/i);
    expect(screen.getByTestId('payment-success-banner')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('payment-transaction-id')).toHaveTextContent('TXN-APPROVED-F6');
    });
    expect(screen.queryByTestId('payment-section')).not.toBeInTheDocument();
  });
});
