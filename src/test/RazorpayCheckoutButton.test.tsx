import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { RazorpayCheckoutButton } from '@/features/payment/components/RazorpayCheckoutButton';
import * as razorpayLoader from '@/features/payment/utils/razorpayLoader';

describe('Package F6.4: Razorpay Test-Mode Integration Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Razorpay section and pay button', () => {
    render(
      <RazorpayCheckoutButton
        amount={1999.98}
        currency="USD"
        orderNumber="ORD-20261108-A1B2C3"
        isSubmitting={false}
        onInitiate={vi.fn()}
        onVerify={vi.fn()}
        onError={vi.fn()}
      />
    );

    expect(screen.getByTestId('razorpay-checkout-section')).toBeInTheDocument();
    expect(screen.getByText(/Razorpay Test Mode Integration/i)).toBeInTheDocument();
    expect(screen.getByTestId('razorpay-pay-button')).toHaveTextContent(/Pay with Razorpay/i);
  });

  it('initiates payment session and opens Razorpay modal when gatewayOrderId is returned', async () => {
    vi.spyOn(razorpayLoader, 'loadRazorpayCheckoutScript').mockResolvedValue(true);

    const mockOpen = vi.fn();
    const mockRazorpayConstructor = vi.fn().mockImplementation((options) => ({
      open: mockOpen,
      close: vi.fn(),
      on: vi.fn(),
      options,
    }));
    window.Razorpay = mockRazorpayConstructor as any;

    const handleInitiate = vi.fn().mockResolvedValue({
      gatewayOrderId: 'order_test_razorpay_12345',
      status: 'CREATED',
    });
    const handleVerify = vi.fn().mockResolvedValue(undefined);
    const handleError = vi.fn();

    render(
      <RazorpayCheckoutButton
        amount={1999.98}
        currency="USD"
        orderNumber="ORD-20261108-A1B2C3"
        user={{ id: 42, name: 'Sarah Jane', email: 'sarah@shopverse.com' }}
        isSubmitting={false}
        onInitiate={handleInitiate}
        onVerify={handleVerify}
        onError={handleError}
      />
    );

    const payButton = screen.getByTestId('razorpay-pay-button');
    fireEvent.click(payButton);

    await waitFor(() => {
      expect(handleInitiate).toHaveBeenCalledTimes(1);
      expect(mockRazorpayConstructor).toHaveBeenCalledTimes(1);
      expect(mockOpen).toHaveBeenCalledTimes(1);
    });

    const passedOptions = mockRazorpayConstructor.mock.calls[0][0];
    expect(passedOptions.order_id).toBe('order_test_razorpay_12345');
    expect(passedOptions.amount).toBe(199998); // 1999.98 * 100
    expect(passedOptions.currency).toBe('USD');

    // Simulate successful payment callback from modal
    await passedOptions.handler({
      razorpay_payment_id: 'pay_test_98765',
      razorpay_order_id: 'order_test_razorpay_12345',
      razorpay_signature: 'sig_mock_signature',
    });

    expect(handleVerify).toHaveBeenCalledWith({
      gatewayOrderId: 'order_test_razorpay_12345',
      gatewayPaymentId: 'pay_test_98765',
      gatewaySignature: 'sig_mock_signature',
    });

    delete (window as any).Razorpay;
  });

  it('handles modal dismissal callback gracefully without marking payment failed', async () => {
    vi.spyOn(razorpayLoader, 'loadRazorpayCheckoutScript').mockResolvedValue(true);

    const mockOpen = vi.fn();
    const mockRazorpayConstructor = vi.fn().mockImplementation((options) => ({
      open: mockOpen,
      close: vi.fn(),
      on: vi.fn(),
      options,
    }));
    window.Razorpay = mockRazorpayConstructor as any;

    const handleInitiate = vi.fn().mockResolvedValue({
      gatewayOrderId: 'order_test_razorpay_12345',
    });
    const handleDismissed = vi.fn();

    render(
      <RazorpayCheckoutButton
        amount={1999.98}
        orderNumber="ORD-20261108-A1B2C3"
        isSubmitting={false}
        onInitiate={handleInitiate}
        onVerify={vi.fn()}
        onError={vi.fn()}
        onDismissed={handleDismissed}
      />
    );

    fireEvent.click(screen.getByTestId('razorpay-pay-button'));

    await waitFor(() => {
      expect(mockOpen).toHaveBeenCalled();
    });

    const passedOptions = mockRazorpayConstructor.mock.calls[0][0];
    // Trigger ondismiss
    passedOptions.modal.ondismiss();

    expect(handleDismissed).toHaveBeenCalledTimes(1);

    delete (window as any).Razorpay;
  });

  it('surfaces error when initiation rejects', async () => {
    const handleInitiate = vi.fn().mockRejectedValue(new Error('Backend gateway declined session creation'));
    const handleError = vi.fn();

    render(
      <RazorpayCheckoutButton
        amount={1999.98}
        orderNumber="ORD-20261108-A1B2C3"
        isSubmitting={false}
        onInitiate={handleInitiate}
        onVerify={vi.fn()}
        onError={handleError}
      />
    );

    fireEvent.click(screen.getByTestId('razorpay-pay-button'));

    await waitFor(() => {
      expect(handleError).toHaveBeenCalledWith('Backend gateway declined session creation');
    });
  });
});
