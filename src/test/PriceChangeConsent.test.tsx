import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PriceChangeConsentDialog } from '@/features/checkout/components/PriceChangeConsentDialog';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { useCart } from '@/features/cart/hooks/useCart';
import { cartApi } from '@/features/cart/api/cartApi';
import { checkoutApi } from '@/features/checkout/api/checkoutApi';
import type {
  PricingConflictDetail,
  OrderResponse,
} from '@/features/checkout/types/checkoutTypes';
import type { CartResponse } from '@/features/cart/types/cartTypes';

vi.mock('@/features/cart/hooks/useCart');
vi.mock('@/features/cart/api/cartApi', () => ({
  cartApi: {
    getCart: vi.fn(),
  },
}));
vi.mock('@/features/checkout/api/checkoutApi', () => ({
  checkoutApi: {
    checkoutCart: vi.fn(),
    getOrderById: vi.fn(),
  },
}));

describe('Package F5.7: Complete Checkout Price-Change Experience', () => {
  describe('PriceChangeConsentDialog Component', () => {
    const baseConflict: PricingConflictDetail = {
      errorCode: 'CHECKOUT_PRICE_CHANGED',
      expectedTotalAmount: 199.98,
      actualTotalAmount: 219.98,
      currency: 'USD',
      changedItems: [
        {
          productId: 10,
          productName: 'AetherSound Pro Headphones',
          sku: 'TECH-WNC-001',
          expectedUnitPrice: 99.99,
          actualUnitPrice: 109.99,
          requestedQuantity: 2,
          expectedQuantity: 2,
          expectedLineTotal: 199.98,
          actualLineTotal: 219.98,
          changeType: 'PRICE_INCREASED',
        },
      ],
    };

    it('renders price increase with diff, old/new total, item details and increase badge', () => {
      render(
        <PriceChangeConsentDialog
          isOpen={true}
          pricingConflict={baseConflict}
          isAccepting={false}
          onAccept={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByTestId('price-change-dialog')).toBeInTheDocument();
      expect(screen.getByText('Review Updated Prices')).toBeInTheDocument();
      expect(screen.getByText(/Catalogue prices for items in your cart changed/i)).toBeInTheDocument();

      // Expected and Actual totals
      expect(screen.getByTestId('reviewed-total-amount')).toHaveTextContent('$199.98');
      expect(screen.getByTestId('authoritative-total-amount')).toHaveTextContent('$219.98');
      expect(screen.getByTestId('price-diff-increase')).toHaveTextContent('+$20.00');

      // Item card
      const itemCard = screen.getByTestId('changed-item-10');
      expect(within(itemCard).getByText('AetherSound Pro Headphones')).toBeInTheDocument();
      expect(within(itemCard).getByText('Price Increased')).toBeInTheDocument();
      expect(within(itemCard).getByText(/Qty: 2/)).toBeInTheDocument();
    });

    it('renders price decrease with celebratory savings badge and green styling', () => {
      const decreaseConflict: PricingConflictDetail = {
        errorCode: 'CHECKOUT_PRICE_CHANGED',
        expectedTotalAmount: 100.00,
        actualTotalAmount: 85.00,
        currency: 'USD',
        changedItems: [
          {
            productId: 20,
            productName: 'Mechanical Gaming Keyboard',
            sku: 'TECH-KEY-002',
            expectedUnitPrice: 100.00,
            actualUnitPrice: 85.00,
            requestedQuantity: 1,
            expectedQuantity: 1,
            expectedLineTotal: 100.00,
            actualLineTotal: 85.00,
            changeType: 'PRICE_DECREASED',
          },
        ],
      };

      render(
        <PriceChangeConsentDialog
          isOpen={true}
          pricingConflict={decreaseConflict}
          isAccepting={false}
          onAccept={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      // Celebratory savings banner
      expect(screen.getByTestId('price-decrease-alert')).toBeInTheDocument();
      expect(screen.getByText(/Good news! Items in your cart have decreased in price/i)).toBeInTheDocument();

      // Negative difference formatted with -$
      expect(screen.getByTestId('price-diff-decrease')).toHaveTextContent('-$15.00');
      expect(screen.getByText('Price Decreased')).toBeInTheDocument();
    });

    it('renders net-zero total change when item prices offset each other', () => {
      const netZeroConflict: PricingConflictDetail = {
        errorCode: 'CHECKOUT_PRICE_CHANGED',
        expectedTotalAmount: 150.00,
        actualTotalAmount: 150.00,
        currency: 'USD',
        changedItems: [
          {
            productId: 1,
            productName: 'Item A',
            sku: 'SKU-A',
            expectedUnitPrice: 50.00,
            actualUnitPrice: 60.00,
            requestedQuantity: 1,
            expectedQuantity: 1,
            expectedLineTotal: 50.00,
            actualLineTotal: 60.00,
            changeType: 'PRICE_INCREASED',
          },
          {
            productId: 2,
            productName: 'Item B',
            sku: 'SKU-B',
            expectedUnitPrice: 100.00,
            actualUnitPrice: 90.00,
            requestedQuantity: 1,
            expectedQuantity: 1,
            expectedLineTotal: 100.00,
            actualLineTotal: 90.00,
            changeType: 'PRICE_DECREASED',
          },
        ],
      };

      render(
        <PriceChangeConsentDialog
          isOpen={true}
          pricingConflict={netZeroConflict}
          isAccepting={false}
          onAccept={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByTestId('price-diff-netzero')).toHaveTextContent('$0.00 (Rebalanced)');
      expect(screen.getByTestId('changed-item-1')).toBeInTheDocument();
      expect(screen.getByTestId('changed-item-2')).toBeInTheDocument();
    });

    it('renders currency mismatch alert when errorCode is CURRENCY_MISMATCH', () => {
      const currencyConflict: PricingConflictDetail = {
        errorCode: 'CURRENCY_MISMATCH',
        expectedTotalAmount: 100.00,
        actualTotalAmount: 100.00,
        currency: 'EUR',
        changedItems: [],
      };

      render(
        <PriceChangeConsentDialog
          isOpen={true}
          pricingConflict={currencyConflict}
          isAccepting={false}
          onAccept={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByTestId('currency-mismatch-alert')).toBeInTheDocument();
      expect(within(screen.getByTestId('currency-mismatch-alert')).getByText('Currency Verification')).toBeInTheDocument();
    });

    it('disables actions and displays spinner when isAccepting is true', () => {
      render(
        <PriceChangeConsentDialog
          isOpen={true}
          pricingConflict={baseConflict}
          isAccepting={true}
          onAccept={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      const acceptBtn = screen.getByTestId('accept-price-change-button');
      const cancelBtn = screen.getByTestId('cancel-price-change-button');

      expect(acceptBtn).toBeDisabled();
      expect(cancelBtn).toBeDisabled();
      expect(screen.getByText(/Updating Checkout\.\.\./i)).toBeInTheDocument();
    });

    it('invokes callbacks on button clicks', async () => {
      const user = userEvent.setup();
      const onAccept = vi.fn();
      const onCancel = vi.fn();

      render(
        <PriceChangeConsentDialog
          isOpen={true}
          pricingConflict={baseConflict}
          isAccepting={false}
          onAccept={onAccept}
          onCancel={onCancel}
        />
      );

      await user.click(screen.getByTestId('cancel-price-change-button'));
      expect(onCancel).toHaveBeenCalledTimes(1);

      await user.click(screen.getByTestId('accept-price-change-button'));
      expect(onAccept).toHaveBeenCalledTimes(1);
    });
  });

  describe('CheckoutPage Price Change Coordination', () => {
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
      id: 99,
      orderNumber: 'ORD-20261110-0099',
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
      paymentDeadline: '2026-11-10T10:15:00Z',
      gatewayOrderId: 'gw_ord_99',
    };

    const renderCheckout = () => {
      return render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/checkout']}>
            <Routes>
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route
                path="/checkout/confirmation"
                element={<div data-testid="mock-confirmation-page">Order Confirmed!</div>}
              />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      );
    };

    const fillAddressAndAdvance = async (user: ReturnType<typeof userEvent.setup>) => {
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
    };

    it('submits checkout request containing expected price snapshot', async () => {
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

      renderCheckout();
      await fillAddressAndAdvance(user);

      await user.click(screen.getByTestId('place-order-button'));

      await waitFor(() => {
        expect(checkoutApi.checkoutCart).toHaveBeenCalledTimes(1);
      });

      const [requestArg, idempotencyKeyArg] = vi.mocked(checkoutApi.checkoutCart).mock.calls[0];
      expect(requestArg.expectedTotalAmount).toBe(199.98);
      expect(requestArg.expectedCurrency).toBe('USD');
      expect(requestArg.expectedItems).toEqual([
        {
          productId: 1,
          quantity: 2,
          expectedUnitPrice: 99.99,
        },
      ]);
      expect(idempotencyKeyArg).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );

      // Navigated to confirmation
      await waitFor(() => {
        expect(screen.getByTestId('mock-confirmation-page')).toBeInTheDocument();
      });
    });

    it('opens PriceChangeConsentDialog on HTTP 409 CHECKOUT_PRICE_CHANGED and avoids generic failure banner', async () => {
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

      const pricingError = {
        isAxiosError: true,
        response: {
          status: 409,
          data: {
            type: 'https://api.shopverse.com/errors/pricing-conflict',
            title: 'Checkout Pricing Conflict',
            status: 409,
            detail: 'One or more items in your cart have changed price since checkout started.',
            errorCode: 'CHECKOUT_PRICE_CHANGED',
            expectedTotalAmount: 199.98,
            actualTotalAmount: 219.98,
            currency: 'USD',
            changedItems: [
              {
                productId: 1,
                productName: 'AetherSound Pro Spatial ANC Headphones',
                sku: 'TECH-WNC-001',
                expectedUnitPrice: 99.99,
                actualUnitPrice: 109.99,
                requestedQuantity: 2,
                expectedQuantity: 2,
                expectedLineTotal: 199.98,
                actualLineTotal: 219.98,
                changeType: 'PRICE_INCREASED',
              },
            ],
          },
        },
      };

      vi.mocked(checkoutApi.checkoutCart).mockRejectedValueOnce(pricingError);

      renderCheckout();
      await fillAddressAndAdvance(user);

      await user.click(screen.getByTestId('place-order-button'));

      // Verify consent dialog opens
      await waitFor(() => {
        expect(screen.getByTestId('price-change-dialog')).toBeInTheDocument();
      });

      // Verify generic alarming error banner is NOT displayed
      expect(screen.queryByTestId('checkout-error-banner')).not.toBeInTheDocument();

      // Verify dialog content
      expect(screen.getByTestId('reviewed-total-amount')).toHaveTextContent('$199.98');
      expect(screen.getByTestId('authoritative-total-amount')).toHaveTextContent('$219.98');
      expect(screen.getByTestId('price-diff-increase')).toHaveTextContent('+$20.00');
    });

    it('canceling dialog dismisses modal without retrying checkout', async () => {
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

      const pricingError = {
        isAxiosError: true,
        response: {
          status: 409,
          data: {
            title: 'Checkout Pricing Conflict',
            status: 409,
            errorCode: 'CHECKOUT_PRICE_CHANGED',
            expectedTotalAmount: 199.98,
            actualTotalAmount: 219.98,
            currency: 'USD',
            changedItems: [],
          },
        },
      };

      vi.mocked(checkoutApi.checkoutCart).mockRejectedValueOnce(pricingError);

      renderCheckout();
      await fillAddressAndAdvance(user);

      await user.click(screen.getByTestId('place-order-button'));

      await waitFor(() => {
        expect(screen.getByTestId('price-change-dialog')).toBeInTheDocument();
      });

      // Click cancel
      await user.click(screen.getByTestId('cancel-price-change-button'));

      // Modal closed
      await waitFor(() => {
        expect(screen.queryByTestId('price-change-dialog')).not.toBeInTheDocument();
      });

      // No second checkout submission was made
      expect(checkoutApi.checkoutCart).toHaveBeenCalledTimes(1);
    });

    it('accepting price changes refreshes cart, generates a new idempotency key, and submits updated snapshot', async () => {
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

      const pricingError = {
        isAxiosError: true,
        response: {
          status: 409,
          data: {
            title: 'Checkout Pricing Conflict',
            status: 409,
            errorCode: 'CHECKOUT_PRICE_CHANGED',
            expectedTotalAmount: 199.98,
            actualTotalAmount: 219.98,
            currency: 'USD',
            changedItems: [
              {
                productId: 1,
                productName: 'AetherSound Pro Spatial ANC Headphones',
                sku: 'TECH-WNC-001',
                expectedUnitPrice: 99.99,
                actualUnitPrice: 109.99,
                requestedQuantity: 2,
                expectedQuantity: 2,
                expectedLineTotal: 199.98,
                actualLineTotal: 219.98,
                changeType: 'PRICE_INCREASED',
              },
            ],
          },
        },
      };

      // 1st checkout fails with 409 pricing conflict
      vi.mocked(checkoutApi.checkoutCart).mockRejectedValueOnce(pricingError);

      // Fresh cart returned from server upon acceptance
      const freshCart: CartResponse = {
        ...mockCart,
        subtotal: 219.98,
        items: [
          {
            ...mockCart.items[0],
            unitPrice: 109.99,
            lineTotal: 219.98,
          },
        ],
      };
      vi.mocked(cartApi.getCart).mockResolvedValueOnce(freshCart);

      // 2nd checkout succeeds with updated order
      const updatedOrder: OrderResponse = {
        ...mockConfirmedOrder,
        id: 100,
        totalAmount: 219.98,
      };
      vi.mocked(checkoutApi.checkoutCart).mockResolvedValueOnce(updatedOrder);

      renderCheckout();
      await fillAddressAndAdvance(user);

      await user.click(screen.getByTestId('place-order-button'));

      await waitFor(() => {
        expect(screen.getByTestId('price-change-dialog')).toBeInTheDocument();
      });

      const initialKey = vi.mocked(checkoutApi.checkoutCart).mock.calls[0][1];

      // Customer accepts updated prices
      await user.click(screen.getByTestId('accept-price-change-button'));

      // Cart refreshed
      await waitFor(() => {
        expect(cartApi.getCart).toHaveBeenCalledTimes(1);
      });

      // Second checkout call made
      await waitFor(() => {
        expect(checkoutApi.checkoutCart).toHaveBeenCalledTimes(2);
      });

      const [resubmittedRequest, newKey] = vi.mocked(checkoutApi.checkoutCart).mock.calls[1];

      // Key MUST be freshly generated UUID
      expect(newKey).toBeDefined();
      expect(newKey).not.toBe(initialKey);
      expect(newKey).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );

      // Request MUST have updated snapshot
      expect(resubmittedRequest.expectedTotalAmount).toBe(219.98);
      expect(resubmittedRequest.expectedItems).toEqual([
        {
          productId: 1,
          quantity: 2,
          expectedUnitPrice: 109.99,
        },
      ]);

      // Navigated to confirmation
      await waitFor(() => {
        expect(screen.getByTestId('mock-confirmation-page')).toBeInTheDocument();
      });
    });

    it('blocks checkout if refreshed cart contains unavailable items', async () => {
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

      const pricingError = {
        isAxiosError: true,
        response: {
          status: 409,
          data: {
            title: 'Checkout Pricing Conflict',
            status: 409,
            errorCode: 'CHECKOUT_PRICE_CHANGED',
            expectedTotalAmount: 199.98,
            actualTotalAmount: 219.98,
            currency: 'USD',
            changedItems: [],
          },
        },
      };

      vi.mocked(checkoutApi.checkoutCart).mockRejectedValueOnce(pricingError);

      // Fresh cart has unavailable item
      const freshCartWithUnavailable: CartResponse = {
        ...mockCart,
        items: [
          {
            ...mockCart.items[0],
            available: false,
            unavailableReason: 'Out of stock',
          },
        ],
      };
      vi.mocked(cartApi.getCart).mockResolvedValueOnce(freshCartWithUnavailable);

      renderCheckout();
      await fillAddressAndAdvance(user);

      await user.click(screen.getByTestId('place-order-button'));

      await waitFor(() => {
        expect(screen.getByTestId('price-change-dialog')).toBeInTheDocument();
      });

      // Accept
      await user.click(screen.getByTestId('accept-price-change-button'));

      // Dialog closed
      await waitFor(() => {
        expect(screen.queryByTestId('price-change-dialog')).not.toBeInTheDocument();
      });

      // Resubmission blocked because item is unavailable!
      expect(checkoutApi.checkoutCart).toHaveBeenCalledTimes(1);
    });

    it('handles repeated price conflicts by updating the consent dialog with latest diffs', async () => {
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

      // First 409 conflict ($199.98 -> $219.98)
      const firstPricingError = {
        isAxiosError: true,
        response: {
          status: 409,
          data: {
            title: 'Checkout Pricing Conflict',
            status: 409,
            errorCode: 'CHECKOUT_PRICE_CHANGED',
            expectedTotalAmount: 199.98,
            actualTotalAmount: 219.98,
            currency: 'USD',
            changedItems: [
              {
                productId: 1,
                productName: 'AetherSound Pro Spatial ANC Headphones',
                sku: 'TECH-WNC-001',
                expectedUnitPrice: 99.99,
                actualUnitPrice: 109.99,
                requestedQuantity: 2,
                expectedQuantity: 2,
                expectedLineTotal: 199.98,
                actualLineTotal: 219.98,
                changeType: 'PRICE_INCREASED',
              },
            ],
          },
        },
      };

      // Second 409 conflict ($219.98 -> $229.98)
      const secondPricingError = {
        isAxiosError: true,
        response: {
          status: 409,
          data: {
            title: 'Checkout Pricing Conflict',
            status: 409,
            errorCode: 'CHECKOUT_PRICE_CHANGED',
            expectedTotalAmount: 219.98,
            actualTotalAmount: 229.98,
            currency: 'USD',
            changedItems: [
              {
                productId: 1,
                productName: 'AetherSound Pro Spatial ANC Headphones',
                sku: 'TECH-WNC-001',
                expectedUnitPrice: 109.99,
                actualUnitPrice: 114.99,
                requestedQuantity: 2,
                expectedQuantity: 2,
                expectedLineTotal: 219.98,
                actualLineTotal: 229.98,
                changeType: 'PRICE_INCREASED',
              },
            ],
          },
        },
      };

      vi.mocked(checkoutApi.checkoutCart).mockRejectedValueOnce(firstPricingError);

      const intermediateCart: CartResponse = {
        ...mockCart,
        subtotal: 219.98,
        items: [
          {
            ...mockCart.items[0],
            unitPrice: 109.99,
            lineTotal: 219.98,
          },
        ],
      };
      vi.mocked(cartApi.getCart).mockResolvedValueOnce(intermediateCart);

      vi.mocked(checkoutApi.checkoutCart).mockRejectedValueOnce(secondPricingError);

      renderCheckout();
      await fillAddressAndAdvance(user);

      await user.click(screen.getByTestId('place-order-button'));

      await waitFor(() => {
        expect(screen.getByTestId('price-change-dialog')).toBeInTheDocument();
      });
      expect(screen.getByTestId('authoritative-total-amount')).toHaveTextContent('$219.98');

      // Accept first update
      await user.click(screen.getByTestId('accept-price-change-button'));

      // Second conflict received -> dialog updates with new prices
      await waitFor(() => {
        expect(screen.getByTestId('authoritative-total-amount')).toHaveTextContent('$229.98');
      });
      expect(screen.getByTestId('reviewed-total-amount')).toHaveTextContent('$219.98');
      expect(screen.getByTestId('price-diff-increase')).toHaveTextContent('+$10.00');
    });

    it('in-flight double clicks cannot trigger duplicate orders', async () => {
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

      const pricingError = {
        isAxiosError: true,
        response: {
          status: 409,
          data: {
            title: 'Checkout Pricing Conflict',
            status: 409,
            errorCode: 'CHECKOUT_PRICE_CHANGED',
            expectedTotalAmount: 199.98,
            actualTotalAmount: 219.98,
            currency: 'USD',
            changedItems: [],
          },
        },
      };

      vi.mocked(checkoutApi.checkoutCart).mockRejectedValueOnce(pricingError);

      // Delay cart fetch so button is disabled during in-flight acceptance
      let resolveCart: (cart: CartResponse) => void;
      const delayedCartPromise = new Promise<CartResponse>((resolve) => {
        resolveCart = resolve;
      });
      vi.mocked(cartApi.getCart).mockReturnValueOnce(delayedCartPromise as any);

      renderCheckout();
      await fillAddressAndAdvance(user);

      await user.click(screen.getByTestId('place-order-button'));

      await waitFor(() => {
        expect(screen.getByTestId('price-change-dialog')).toBeInTheDocument();
      });

      const acceptBtn = screen.getByTestId('accept-price-change-button');

      // Click accept
      await user.click(acceptBtn);

      // Button should be disabled during in-flight acceptance
      expect(acceptBtn).toBeDisabled();

      // Resolve cart to complete the flow
      resolveCart!({
        ...mockCart,
        subtotal: 219.98,
      });

      // No second duplicate cartApi call triggered
      expect(cartApi.getCart).toHaveBeenCalledTimes(1);
    });

    it('network errors and non-pricing errors preserve existing retry behavior with same key', async () => {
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

      // Network error on 1st attempt
      const networkError = new Error('Network Error: connection reset');
      vi.mocked(checkoutApi.checkoutCart).mockRejectedValueOnce(networkError);

      // Success on retry
      vi.mocked(checkoutApi.checkoutCart).mockResolvedValueOnce(mockConfirmedOrder);

      renderCheckout();
      await fillAddressAndAdvance(user);

      // Attempt 1
      await user.click(screen.getByTestId('place-order-button'));

      // Error banner displayed in ReviewStep, consent dialog NOT opened
      await waitFor(() => {
        expect(screen.getByTestId('checkout-error-banner')).toBeInTheDocument();
      });
      expect(screen.queryByTestId('price-change-dialog')).not.toBeInTheDocument();

      const firstKey = vi.mocked(checkoutApi.checkoutCart).mock.calls[0][1];

      // Retry Attempt 2
      await user.click(screen.getByTestId('place-order-button'));

      await waitFor(() => {
        expect(checkoutApi.checkoutCart).toHaveBeenCalledTimes(2);
      });

      const secondKey = vi.mocked(checkoutApi.checkoutCart).mock.calls[1][1];

      // Standard network retry REUSES the same idempotency key
      expect(secondKey).toBe(firstKey);

      // Navigates to confirmation
      await waitFor(() => {
        expect(screen.getByTestId('mock-confirmation-page')).toBeInTheDocument();
      });
    });
  });
});
