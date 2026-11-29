import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MockPaymentSimulator } from '@/features/payment/components/MockPaymentSimulator';

describe('Package F6.3: Mock Payment Simulator Component', () => {
  it('renders simulator banner, test card visual, and outcome buttons', () => {
    render(
      <MockPaymentSimulator
        amount={1999.98}
        currency="USD"
        orderNumber="ORD-20261108-A1B2C3"
        isSubmitting={false}
        onPay={vi.fn()}
      />
    );

    expect(screen.getByTestId('mock-payment-simulator')).toBeInTheDocument();
    expect(screen.getByText(/Mock Payment Gateway Simulator/i)).toBeInTheDocument();
    expect(screen.getByText('•••• •••• •••• 4242')).toBeInTheDocument();
    expect(screen.getByText('ORD-20261108-A1B2C3')).toBeInTheDocument();
    expect(screen.getByTestId('mock-outcome-success')).toBeInTheDocument();
    expect(screen.getByTestId('mock-outcome-declined')).toBeInTheDocument();
    expect(screen.getByTestId('mock-outcome-timeout')).toBeInTheDocument();
  });

  it('selects DECLINED outcome and submits with chosen outcome', () => {
    const handlePay = vi.fn();
    render(
      <MockPaymentSimulator
        amount={1999.98}
        currency="USD"
        orderNumber="ORD-20261108-A1B2C3"
        isSubmitting={false}
        onPay={handlePay}
      />
    );

    const declinedButton = screen.getByTestId('mock-outcome-declined');
    fireEvent.click(declinedButton);

    const submitBtn = screen.getByTestId('simulate-payment-button');
    expect(submitBtn).toHaveTextContent(/Simulate Decline/i);
    fireEvent.click(submitBtn);

    expect(handlePay).toHaveBeenCalledTimes(1);
    expect(handlePay).toHaveBeenCalledWith('DECLINED');
  });

  it('disables interactions when isSubmitting is true', () => {
    const handlePay = vi.fn();
    render(
      <MockPaymentSimulator
        amount={1999.98}
        currency="USD"
        orderNumber="ORD-20261108-A1B2C3"
        isSubmitting={true}
        onPay={handlePay}
      />
    );

    const submitBtn = screen.getByTestId('simulate-payment-button');
    expect(submitBtn).toBeDisabled();
    expect(submitBtn).toHaveTextContent(/Processing Simulated Transaction/i);
  });

  it('disables interactions when disabled prop is true (e.g. order expired)', () => {
    const handlePay = vi.fn();
    render(
      <MockPaymentSimulator
        amount={1999.98}
        currency="USD"
        orderNumber="ORD-20261108-A1B2C3"
        isSubmitting={false}
        onPay={handlePay}
        disabled={true}
      />
    );

    const submitBtn = screen.getByTestId('simulate-payment-button');
    expect(submitBtn).toBeDisabled();
  });
});
