import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddressStep } from '@/features/checkout/components/AddressStep';

describe('Package F5.2: AddressStep Component', () => {
  const defaultProps = {
    onSubmit: vi.fn(),
    onBackToCart: vi.fn(),
  };

  it('renders all shipping address form fields, labels, and disclosure notice', () => {
    render(<AddressStep {...defaultProps} />);

    expect(screen.getByRole('form', { name: /shipping and billing address form/i })).toBeInTheDocument();
    expect(screen.getByText(/order fulfillment address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/phone number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/street address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/city/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/state \/ province/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/postal \/ zip code/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/country/i)).toBeInTheDocument();

    expect(
      screen.getByLabelText(/billing address is the same as shipping address/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /continue to review/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /return to cart/i })
    ).toBeInTheDocument();
  });

  it('displays field validation errors when submitting an empty form', async () => {
    const user = userEvent.setup();
    render(<AddressStep {...defaultProps} />);

    const submitBtn = screen.getByRole('button', { name: /continue to review/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/full name must be at least 2 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/phone number must be at least 7 digits/i)).toBeInTheDocument();
      expect(screen.getByText(/street address must be at least 5 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/city must be at least 2 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/state \/ province is required/i)).toBeInTheDocument();
      expect(screen.getByText(/postal code must be at least 3 characters/i)).toBeInTheDocument();
    });

    expect(defaultProps.onSubmit).not.toHaveBeenCalled();
  });

  it('reveals dedicated billing address fields when unchecking sameAsShipping toggle', async () => {
    const user = userEvent.setup();
    render(<AddressStep {...defaultProps} />);

    const checkbox = screen.getByLabelText(
      /billing address is the same as shipping address/i
    );
    expect(checkbox).toBeChecked();
    expect(screen.queryByTestId('billing-address-fields')).not.toBeInTheDocument();

    await user.click(checkbox);
    expect(checkbox).not.toBeChecked();

    expect(screen.getByTestId('billing-address-fields')).toBeInTheDocument();
    expect(screen.getByLabelText(/billing full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/billing street address/i)).toBeInTheDocument();
  });

  it('submits valid address data and calls onSubmit callback', async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();
    render(<AddressStep {...defaultProps} onSubmit={handleSubmit} />);

    await user.type(screen.getByLabelText(/full name/i), 'Alex Morgan');
    await user.type(screen.getByLabelText(/phone number/i), '+1 555-019-2834');
    await user.type(screen.getByLabelText(/street address/i), '742 Evergreen Terrace');
    await user.type(screen.getByLabelText(/city/i), 'Springfield');
    await user.type(screen.getByLabelText(/state \/ province/i), 'OR');
    await user.type(screen.getByLabelText(/postal \/ zip code/i), '97477');

    const submitBtn = screen.getByRole('button', { name: /continue to review/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(1);
      const data = handleSubmit.mock.calls[0][0];
      expect(data.fullName).toBe('Alex Morgan');
      expect(data.phone).toBe('+1 555-019-2834');
      expect(data.streetAddress).toBe('742 Evergreen Terrace');
      expect(data.city).toBe('Springfield');
      expect(data.stateProvince).toBe('OR');
      expect(data.postalCode).toBe('97477');
      expect(data.sameAsShipping).toBe(true);
    });
  });

  it('calls onBackToCart when Return to Cart button is clicked', async () => {
    const user = userEvent.setup();
    const handleBack = vi.fn();
    render(<AddressStep {...defaultProps} onBackToCart={handleBack} />);

    await user.click(screen.getByRole('button', { name: /return to cart/i }));
    expect(handleBack).toHaveBeenCalledTimes(1);
  });
});
