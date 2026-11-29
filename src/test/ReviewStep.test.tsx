import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ReviewStep } from '@/features/checkout/components/ReviewStep';
import type { CartResponse, CartItemResponse } from '@/features/cart/types/cartTypes';

describe('Package F5.3: ReviewStep Component', () => {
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

  const defaultProps = {
    cart: mockCart,
    shippingAddress: 'Alex Morgan, +1 555-019-2834, 742 Evergreen Terrace, Springfield, OR 97477, United States',
    billingAddress: 'Alex Morgan, +1 555-019-2834, 742 Evergreen Terrace, Springfield, OR 97477, United States',
    hasUnavailableItems: false,
    unavailableItems: [] as CartItemResponse[],
    onEditAddress: vi.fn(),
    onPlaceOrder: vi.fn(),
    isSubmitting: false,
    error: null,
  };

  const renderComponent = (props = {}) =>
    render(
      <MemoryRouter>
        <ReviewStep {...defaultProps} {...props} />
      </MemoryRouter>
    );

  it('renders cart line items, formatted addresses, and place order action', () => {
    renderComponent();

    expect(screen.getByTestId('review-step')).toBeInTheDocument();
    expect(
      screen.getByText('AetherSound Pro Spatial ANC Headphones')
    ).toBeInTheDocument();
    expect(screen.getByText('SKU: TECH-WNC-001')).toBeInTheDocument();
    expect(screen.getByText('Qty: 2')).toBeInTheDocument();
    expect(screen.getByTestId('review-shipping-address')).toHaveTextContent(
      '742 Evergreen Terrace'
    );
    expect(screen.getByTestId('review-billing-address')).toHaveTextContent(
      '742 Evergreen Terrace'
    );
    expect(screen.getByTestId('place-order-button')).toBeEnabled();
  });

  it('displays unavailable items blocker banner and disables Place Order button when cart has unavailable items', () => {
    const unavailableItem: CartItemResponse = {
      id: 11,
      productId: 2,
      productName: 'ChronoPulse Ultra Watch',
      sku: 'TECH-WCH-002',
      unitPrice: 149.99,
      quantity: 1,
      lineTotal: 149.99,
      available: false,
      availableStock: 0,
      productStatus: 'INACTIVE',
      unavailableReason: 'Product discontinued',
    };

    renderComponent({
      hasUnavailableItems: true,
      unavailableItems: [unavailableItem],
    });

    expect(screen.getByTestId('unavailable-items-banner')).toBeInTheDocument();
    expect(
      screen.getByText(/checkout blocked: unavailable items detected/i)
    ).toBeInTheDocument();
    expect(screen.getByTestId('place-order-button')).toBeDisabled();
    expect(
      screen.getByRole('link', {
        name: /return to cart to remove unavailable items/i,
      })
    ).toHaveAttribute('href', '/cart');
  });

  it('displays parsed error alert when order placement fails', () => {
    const mockError = {
      isAxiosError: true,
      response: {
        status: 409,
        data: {
          title: 'Insufficient Stock',
          detail: 'Only 1 unit remains in stock for AetherSound Pro Headphones.',
          availableStock: 1,
          requestedQuantity: 2,
        },
      },
    };

    renderComponent({ error: mockError });

    expect(screen.getByTestId('checkout-error-banner')).toBeInTheDocument();
    expect(screen.getByText(/order placement failed/i)).toBeInTheDocument();
    expect(
      screen.getByText(/only 1 unit remains in stock/i)
    ).toBeInTheDocument();
  });

  it('calls onPlaceOrder when Place Order button is clicked', async () => {
    const user = userEvent.setup();
    const handlePlaceOrder = vi.fn();
    renderComponent({ onPlaceOrder: handlePlaceOrder });

    const placeOrderBtn = screen.getByTestId('place-order-button');
    await user.click(placeOrderBtn);

    expect(handlePlaceOrder).toHaveBeenCalledTimes(1);
  });

  it('calls onEditAddress when Back to Address or Edit link is clicked', async () => {
    const user = userEvent.setup();
    const handleEditAddress = vi.fn();
    renderComponent({ onEditAddress: handleEditAddress });

    const backBtn = screen.getByRole('button', { name: /back to address/i });
    await user.click(backBtn);
    expect(handleEditAddress).toHaveBeenCalledTimes(1);

    const editShippingBtn = screen.getByRole('button', {
      name: /edit shipping address/i,
    });
    await user.click(editShippingBtn);
    expect(handleEditAddress).toHaveBeenCalledTimes(2);
  });

  it('calls onModifyCart when Modify Cart button is clicked', async () => {
    const user = userEvent.setup();
    const handleModifyCart = vi.fn();
    renderComponent({ onModifyCart: handleModifyCart });

    const modifyCartBtn = screen.getByTestId('modify-cart-button');
    expect(modifyCartBtn).toHaveTextContent('Modify Cart');
    await user.click(modifyCartBtn);
    expect(handleModifyCart).toHaveBeenCalledTimes(1);
  });

  it('renders fallback Link to /cart when onModifyCart is not provided', () => {
    renderComponent({ onModifyCart: undefined });

    const modifyCartLink = screen.getByTestId('modify-cart-button');
    expect(modifyCartLink.tagName.toLowerCase()).toBe('a');
    expect(modifyCartLink).toHaveAttribute('href', '/cart');
  });

  it('renders empty cart message when cart has no items', () => {
    const emptyCart: CartResponse = {
      ...mockCart,
      items: [],
      totalItems: 0,
      subtotal: 0,
    };
    renderComponent({ cart: emptyCart, onModifyCart: vi.fn() });

    expect(screen.getByTestId('review-empty-cart-message')).toBeInTheDocument();
    expect(screen.getByText(/your cart is currently empty/i)).toBeInTheDocument();
    expect(screen.getByTestId('place-order-button')).toBeDisabled();
  });
});
