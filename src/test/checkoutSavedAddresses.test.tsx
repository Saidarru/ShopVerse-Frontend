import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError, AxiosHeaders } from 'axios';
import { addressApi, type UserAddressResponse } from '@/features/addresses';
import { cartApi, type CartResponse } from '@/features/cart';
import { useCart } from '@/features/cart/hooks/useCart';
import { checkoutApi } from '@/features/checkout/api/checkoutApi';
import type { OrderResponse } from '@/features/checkout/types/checkoutTypes';
import { paymentApi } from '@/features/payment';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { CheckoutConfirmationPage } from '@/pages/CheckoutConfirmationPage';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}));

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

const makeAxiosError = (status: number, data: Record<string, unknown>) =>
  new AxiosError(
    `HTTP ${status}`,
    String(status),
    undefined,
    undefined,
    {
      status,
      statusText: 'Error',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data,
    }
  );

const homeDefaultShipping: UserAddressResponse = {
  id: 101,
  userId: 42,
  label: 'HOME',
  recipientName: 'Jane Doe',
  phone: '+1-555-010-2000',
  line1: '742 Evergreen Terrace',
  line2: 'Apt 4B',
  city: 'Springfield',
  state: 'OR',
  postalCode: '97477',
  countryCode: 'US',
  defaultShipping: true,
  defaultBilling: false,
  formattedAddress: 'Jane Doe, 742 Evergreen Terrace, Apt 4B, Springfield, OR 97477, US',
  createdAt: '2026-11-01T10:00:00Z',
  updatedAt: '2026-11-01T10:00:00Z',
};

const workDefaultBilling: UserAddressResponse = {
  id: 102,
  userId: 42,
  label: 'WORK',
  recipientName: 'Jane Doe (Work)',
  phone: '+1-555-010-9999',
  line1: '100 Market St',
  line2: 'Suite 900',
  city: 'San Francisco',
  state: 'CA',
  postalCode: '94105',
  countryCode: 'US',
  defaultShipping: false,
  defaultBilling: true,
  formattedAddress: 'Jane Doe (Work), 100 Market St, Suite 900, San Francisco, CA 94105, US',
  createdAt: '2026-11-02T10:00:00Z',
  updatedAt: '2026-11-02T10:00:00Z',
};

const sampleCart: CartResponse = {
  id: 1,
  userId: 42,
  status: 'ACTIVE',
  items: [
    {
      id: 10,
      productId: 1,
      productName: 'AetherSound Pro Spatial ANC Headphones',
      sku: 'TECH-WNC-001',
      unitPrice: 120.0,
      quantity: 2,
      lineTotal: 240.0,
      available: true,
      availableStock: 8,
      productStatus: 'ACTIVE',
      unavailableReason: null,
    },
  ],
  subtotal: 240.0,
  totalItems: 2,
  createdAt: '2026-11-10T08:00:00Z',
  updatedAt: '2026-11-10T08:00:00Z',
};

const sampleConfirmedOrder: OrderResponse = {
  id: 777,
  orderNumber: 'ORD-20261110-0777',
  userId: 42,
  customerEmail: 'jane@shopverse.com',
  status: 'PENDING_PAYMENT',
  totalAmount: 240.0,
  currency: 'USD',
  shippingAddress: homeDefaultShipping.formattedAddress,
  billingAddress: workDefaultBilling.formattedAddress,
  shippingAddressId: 101,
  billingAddressId: 102,
  shippingAddressSnapshot: {
    sourceAddressId: 101,
    label: 'HOME',
    recipientName: 'Jane Doe',
    phone: '+1-555-010-2000',
    line1: '742 Evergreen Terrace',
    line2: 'Apt 4B',
    city: 'Springfield',
    state: 'OR',
    postalCode: '97477',
    countryCode: 'US',
    formattedAddress: homeDefaultShipping.formattedAddress,
  },
  billingAddressSnapshot: {
    sourceAddressId: 102,
    label: 'WORK',
    recipientName: 'Jane Doe (Work)',
    phone: '+1-555-010-9999',
    line1: '100 Market St',
    line2: 'Suite 900',
    city: 'San Francisco',
    state: 'CA',
    postalCode: '94105',
    countryCode: 'US',
    formattedAddress: workDefaultBilling.formattedAddress,
  },
  createdAt: '2026-11-10T10:00:00Z',
  updatedAt: '2026-11-10T10:00:00Z',
  items: [
    {
      id: 1,
      productId: 1,
      productName: 'AetherSound Pro Spatial ANC Headphones',
      sku: 'TECH-WNC-001',
      unitPrice: 120.0,
      quantity: 2,
      lineTotal: 240.0,
    },
  ],
  paymentDeadline: new Date(Date.now() + 10 * 60_000).toISOString(),
  gatewayOrderId: 'gw_ord_777',
};

describe('Package F7: Checkout Saved Address Integration', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.mocked(cartApi.getCart).mockReset();
    vi.mocked(checkoutApi.checkoutCart).mockReset();
    vi.mocked(checkoutApi.getOrderById).mockReset();
    vi.spyOn(paymentApi, 'getPaymentByOrderNumber').mockRejectedValue(
      makeAxiosError(404, { detail: 'No payment initiated yet' })
    );
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    vi.mocked(useCart).mockReturnValue({
      cart: sampleCart,
      isLoading: false,
      isEmpty: false,
      totalItems: 2,
      subtotal: 240.0,
      hasUnavailableItems: false,
      unavailableItems: [],
    } as unknown as ReturnType<typeof useCart>);
  });

  const renderCheckoutFlow = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/checkout']}>
          <Routes>
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route
              path="/checkout/confirmation"
              element={<CheckoutConfirmationPage />}
            />
            <Route
              path="/orders/:orderId"
              element={<div data-testid="order-details-route">Order Details Route</div>}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

  it('preselects distinct shipping and billing defaults, submits address IDs, and renders immutable order snapshots on confirmation', async () => {
    const user = userEvent.setup();
    vi.spyOn(addressApi, 'listAddresses').mockResolvedValue([
      homeDefaultShipping,
      workDefaultBilling,
    ]);
    vi.mocked(checkoutApi.checkoutCart).mockResolvedValue(sampleConfirmedOrder);

    renderCheckoutFlow();

    await waitFor(() => {
      expect(screen.getByTestId('saved-address-selector')).toBeInTheDocument();
    });

    const sameCheckbox = document.getElementById(
      'saved-sameAsShipping'
    ) as HTMLInputElement;
    expect(sameCheckbox.checked).toBe(false);
    expect(screen.getByTestId('saved-billing-address-selector')).toBeInTheDocument();

    const shippingRadio = within(
      screen.getByTestId('checkout-shipping-address-101')
    ).getByRole('radio') as HTMLInputElement;
    const billingRadio = within(
      screen.getByTestId('checkout-billing-address-102')
    ).getByRole('radio') as HTMLInputElement;
    expect(shippingRadio.checked).toBe(true);
    expect(billingRadio.checked).toBe(true);

    await user.click(screen.getByTestId('continue-to-review-saved'));

    await waitFor(() => {
      expect(screen.getByTestId('review-shipping-address')).toHaveTextContent(
        homeDefaultShipping.formattedAddress
      );
      expect(screen.getByTestId('review-billing-address')).toHaveTextContent(
        workDefaultBilling.formattedAddress
      );
    });

    await user.click(screen.getByTestId('place-order-button'));

    await waitFor(() => {
      expect(checkoutApi.checkoutCart).toHaveBeenCalledTimes(1);
    });

    const [submittedRequest] = vi.mocked(checkoutApi.checkoutCart).mock.calls[0];
    expect(submittedRequest.shippingAddressId).toBe(101);
    expect(submittedRequest.billingAddressId).toBe(102);
    expect(submittedRequest.shippingAddress).toBeUndefined();

    // Lands on confirmation with snapshot details & link to /orders/:orderId
    await waitFor(() => {
      expect(screen.getByTestId('confirmed-shipping-address')).toHaveTextContent(
        '742 Evergreen Terrace'
      );
    });
    expect(screen.getByTestId('confirmed-shipping-address')).toHaveTextContent(
      'Springfield, OR 97477'
    );
    expect(screen.getByTestId('confirmed-billing-address')).toHaveTextContent(
      '100 Market St'
    );
    expect(screen.getByTestId('confirmed-billing-address')).toHaveTextContent(
      'San Francisco, CA 94105'
    );
    expect(
      screen.getByTestId('view-order-details-link').closest('a')
    ).toHaveAttribute('href', '/orders/777');
  });

  it('does not guess when saved addresses have no defaults and requires explicit user selection', async () => {
    const user = userEvent.setup();
    vi.spyOn(addressApi, 'listAddresses').mockResolvedValue([
      { ...homeDefaultShipping, defaultShipping: false, defaultBilling: false },
      { ...workDefaultBilling, defaultShipping: false, defaultBilling: false },
    ]);

    renderCheckoutFlow();

    await waitFor(() => {
      expect(screen.getByTestId('saved-address-selector')).toBeInTheDocument();
    });

    const shippingRadio101 = within(
      screen.getByTestId('checkout-shipping-address-101')
    ).getByRole('radio') as HTMLInputElement;
    expect(shippingRadio101.checked).toBe(false);

    await user.click(screen.getByTestId('continue-to-review-saved'));
    expect(screen.getByTestId('saved-address-selection-error')).toHaveTextContent(
      'Please select a saved shipping address to continue.'
    );
    expect(screen.queryByTestId('place-order-button')).not.toBeInTheDocument();

    // User picks address 102 and proceeds
    await user.click(screen.getByTestId('checkout-shipping-address-102'));
    await user.click(screen.getByTestId('continue-to-review-saved'));

    await waitFor(() => {
      expect(screen.getByTestId('place-order-button')).toBeInTheDocument();
    });
  });

  it('allows creating a new saved address inline during checkout and switching to manual entry', async () => {
    const user = userEvent.setup();
    let serverList: UserAddressResponse[] = [homeDefaultShipping];
    vi.spyOn(addressApi, 'listAddresses').mockImplementation(async () => [...serverList]);
    vi.spyOn(addressApi, 'createAddress').mockImplementation(async (req) => {
      const created: UserAddressResponse = {
        id: 205,
        userId: 42,
        label: req.label ?? 'OTHER',
        recipientName: req.recipientName,
        phone: req.phone,
        line1: req.line1,
        line2: req.line2 ?? null,
        city: req.city,
        state: req.state,
        postalCode: req.postalCode,
        countryCode: req.countryCode,
        defaultShipping: Boolean(req.defaultShipping),
        defaultBilling: Boolean(req.defaultBilling),
        formattedAddress: `${req.recipientName}, ${req.line1}, ${req.city}, ${req.state} ${req.postalCode}, ${req.countryCode}`,
        createdAt: '2026-11-10T10:00:00Z',
        updatedAt: '2026-11-10T10:00:00Z',
      };
      serverList = [...serverList, created];
      return created;
    });
    vi.mocked(checkoutApi.checkoutCart).mockResolvedValue({
      ...sampleConfirmedOrder,
      shippingAddressId: 205,
      billingAddressId: 205,
    });

    renderCheckoutFlow();

    await waitFor(() => {
      expect(screen.getByTestId('saved-address-selector')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('checkout-add-address-button'));

    const form = screen.getByTestId('saved-address-form');
    await user.click(within(form).getByTestId('address-label-WORK'));
    await user.type(within(form).getByLabelText(/recipient name/i), 'Sam Rivera');
    await user.type(within(form).getByLabelText(/phone number/i), '+1-555-333-4444');
    await user.type(within(form).getByLabelText(/address line 1/i), '200 Congress Ave');
    await user.type(within(form).getByLabelText(/city/i), 'Austin');
    await user.type(within(form).getByLabelText(/state \/ province/i), 'TX');
    await user.type(within(form).getByLabelText(/postal \/ zip code/i), '78701');
    await user.click(within(form).getByTestId('save-address-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('checkout-shipping-address-205')).toBeInTheDocument();
    });

    // Newly created address 205 is selected for shipping & billing (sameAsShipping=true when billing default absent)
    await user.click(screen.getByTestId('continue-to-review-saved'));
    await waitFor(() => {
      expect(screen.getByTestId('place-order-button')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('place-order-button'));
    await waitFor(() => {
      expect(checkoutApi.checkoutCart).toHaveBeenCalledTimes(1);
    });
    expect(vi.mocked(checkoutApi.checkoutCart).mock.calls[0][0].shippingAddressId).toBe(
      205
    );
  });

  it('supports switching from saved addresses to one-time manual address entry', async () => {
    const user = userEvent.setup();
    vi.spyOn(addressApi, 'listAddresses').mockResolvedValue([homeDefaultShipping]);
    vi.mocked(checkoutApi.checkoutCart).mockResolvedValue(sampleConfirmedOrder);

    renderCheckoutFlow();

    await waitFor(() => {
      expect(screen.getByTestId('saved-address-selector')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('use-manual-address-button'));

    await waitFor(() => {
      expect(screen.getByTestId('address-step-form')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/full name/i), 'Alex Morgan');
    await user.type(screen.getByLabelText(/phone number/i), '+1 555-019-2834');
    await user.type(screen.getByLabelText(/street address/i), '900 Pine St');
    await user.type(screen.getByLabelText(/city/i), 'Seattle');
    await user.type(screen.getByLabelText(/state \/ province/i), 'WA');
    await user.type(screen.getByLabelText(/postal \/ zip code/i), '98101');
    await user.type(screen.getByLabelText(/country/i), 'United States');
    await user.click(screen.getByRole('button', { name: /continue to review/i }));

    await waitFor(() => {
      expect(screen.getByTestId('place-order-button')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('place-order-button'));
    await waitFor(() => {
      expect(checkoutApi.checkoutCart).toHaveBeenCalledTimes(1);
    });

    const [req] = vi.mocked(checkoutApi.checkoutCart).mock.calls[0];
    expect(req.shippingAddressId).toBeUndefined();
    expect(req.shippingAddress).toContain('900 Pine St');
  });

  it('recovers gracefully from User Service 503 when listing addresses and 404 Address Not Found during checkout', async () => {
    const user = userEvent.setup();
    const listSpy = vi
      .spyOn(addressApi, 'listAddresses')
      .mockRejectedValueOnce(makeAxiosError(503, { detail: 'User Service down' }))
      .mockResolvedValue([homeDefaultShipping]);

    vi.mocked(checkoutApi.checkoutCart).mockRejectedValueOnce(
      makeAxiosError(404, {
        type: 'https://shopverse.com/errors/address-not-found',
        title: 'Saved Address Not Found',
        status: 404,
        detail: 'Saved address 101 no longer exists',
        addressId: 101,
      })
    );

    renderCheckoutFlow();

    // First call failed -> shows manual fallback with non-blocking 503 warning banner
    await waitFor(() => {
      expect(screen.getByTestId('saved-addresses-unavailable-banner')).toBeInTheDocument();
    });
    expect(screen.getByTestId('address-step-form')).toBeInTheDocument();

    // Retry loads saved address 101
    await user.click(screen.getByTestId('retry-checkout-addresses'));
    await waitFor(() => {
      expect(screen.getByTestId('saved-address-selector')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('continue-to-review-saved'));
    await waitFor(() => {
      expect(screen.getByTestId('place-order-button')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('place-order-button'));

    // 404 Address Not Found surfaces Choose Another Address button and invalidates addresses cache
    await waitFor(() => {
      expect(screen.getByTestId('checkout-error-banner')).toBeInTheDocument();
      expect(listSpy.mock.calls.length).toBeGreaterThanOrEqual(3);
    });
    expect(screen.getByTestId('address-recovery-button')).toHaveTextContent(
      'Choose Another Address'
    );

    await user.click(screen.getByTestId('address-recovery-button'));
    await waitFor(() => {
      expect(screen.getByTestId('saved-address-selector')).toBeInTheDocument();
    });
  });

  it('preserves shippingAddressId and billingAddressId with fresh Idempotency-Key after accepting B7.1 price change', async () => {
    const user = userEvent.setup();
    vi.spyOn(addressApi, 'listAddresses').mockResolvedValue([
      homeDefaultShipping,
      workDefaultBilling,
    ]);

    const updatedCart: CartResponse = {
      ...sampleCart,
      subtotal: 260.0,
      items: [
        {
          ...sampleCart.items[0],
          unitPrice: 130.0,
          lineTotal: 260.0,
        },
      ],
    };

    vi.mocked(cartApi.getCart).mockResolvedValue(updatedCart);
    vi.mocked(checkoutApi.checkoutCart)
      .mockRejectedValueOnce(
        makeAxiosError(409, {
          type: 'https://shopverse.com/errors/checkout-price-changed',
          title: 'Cart Prices Updated',
          status: 409,
          errorCode: 'CHECKOUT_PRICE_CHANGED',
          expectedTotalAmount: 240.0,
          actualTotalAmount: 260.0,
          currency: 'USD',
          changedItems: [
            {
              productId: 1,
              productName: 'AetherSound Pro Spatial ANC Headphones',
              sku: 'TECH-WNC-001',
              expectedUnitPrice: 120.0,
              actualUnitPrice: 130.0,
              requestedQuantity: 2,
              expectedQuantity: 2,
              expectedLineTotal: 240.0,
              actualLineTotal: 260.0,
              changeType: 'PRICE_INCREASED',
            },
          ],
        })
      )
      .mockResolvedValueOnce({
        ...sampleConfirmedOrder,
        totalAmount: 260.0,
      });

    renderCheckoutFlow();

    await waitFor(() => {
      expect(screen.getByTestId('saved-address-selector')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('continue-to-review-saved'));
    await waitFor(() => {
      expect(screen.getByTestId('place-order-button')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('place-order-button'));

    await waitFor(() => {
      expect(screen.getByTestId('accept-price-change-button')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('accept-price-change-button'));

    await waitFor(() => {
      expect(checkoutApi.checkoutCart).toHaveBeenCalledTimes(2);
    });

    const [firstReq, firstKey] = vi.mocked(checkoutApi.checkoutCart).mock.calls[0];
    const [secondReq, secondKey] = vi.mocked(checkoutApi.checkoutCart).mock.calls[1];

    expect(firstReq.shippingAddressId).toBe(101);
    expect(firstReq.billingAddressId).toBe(102);
    expect(secondReq.shippingAddressId).toBe(101);
    expect(secondReq.billingAddressId).toBe(102);
    expect(secondReq.expectedTotalAmount).toBe(260.0);
    expect(secondKey).toBeTruthy();
    expect(secondKey).not.toBe(firstKey);
  });
});
