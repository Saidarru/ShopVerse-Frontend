import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError, AxiosHeaders } from 'axios';
import { apiClient } from '@/api/client';
import {
  canCustomerCancelOrder,
  orderApi,
  type OrderResponse,
  type PagedResponse,
} from '@/features/orders';
import { paymentApi } from '@/features/payment';
import { shipmentApi } from '@/features/shipments';
import { AuthContext } from '@/context/AuthContext';
import { OrderHistoryPage } from '@/pages/OrderHistoryPage';
import { OrderDetailsPage } from '@/pages/OrderDetailsPage';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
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

const sampleOrderConfirmed: OrderResponse = {
  id: 501,
  orderNumber: 'ORD-20261110-0501',
  userId: 42,
  customerEmail: 'jane@shopverse.com',
  status: 'CONFIRMED',
  totalAmount: 299.98,
  currency: 'USD',
  shippingAddress: 'Jane Doe, 742 Evergreen Terrace, Springfield, OR 97477, US',
  billingAddress: 'Jane Doe (Work), 100 Market St, San Francisco, CA 94105, US',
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
    formattedAddress: 'Jane Doe, 742 Evergreen Terrace, Apt 4B, Springfield, OR 97477, US',
  },
  billingAddressSnapshot: {
    sourceAddressId: 102,
    label: 'WORK',
    recipientName: 'Jane Doe (Work)',
    phone: '+1-555-010-9999',
    line1: '100 Market St',
    line2: null,
    city: 'San Francisco',
    state: 'CA',
    postalCode: '94105',
    countryCode: 'US',
    formattedAddress: 'Jane Doe (Work), 100 Market St, San Francisco, CA 94105, US',
  },
  createdAt: '2026-11-10T10:00:00Z',
  updatedAt: '2026-11-10T10:05:00Z',
  items: [
    {
      id: 1,
      productId: 10,
      productName: 'AetherSound Studio Monitor',
      sku: 'AUD-STD-010',
      unitPrice: 149.99,
      quantity: 2,
      lineTotal: 299.98,
    },
  ],
  paymentDeadline: null,
  gatewayOrderId: null,
};

describe('Package F7: Customer Order Management', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.restoreAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  describe('canCustomerCancelOrder eligibility matrix', () => {
    it('allows cancellation strictly for PENDING_PAYMENT and CONFIRMED orders prior to carrier pickup', () => {
      expect(canCustomerCancelOrder('PENDING_PAYMENT', undefined)).toBe(true);
      expect(canCustomerCancelOrder('CONFIRMED', 'PENDING')).toBe(true);
      expect(canCustomerCancelOrder('CONFIRMED', 'READY_FOR_PICKUP')).toBe(true);

      expect(canCustomerCancelOrder('CONFIRMED', 'PICKED_UP')).toBe(false);
      expect(canCustomerCancelOrder('CONFIRMED', 'IN_TRANSIT')).toBe(false);
      expect(canCustomerCancelOrder('PROCESSING', 'PENDING')).toBe(false);
      expect(canCustomerCancelOrder('SHIPPED', 'IN_TRANSIT')).toBe(false);
      expect(canCustomerCancelOrder('DELIVERED', 'DELIVERED')).toBe(false);
      expect(canCustomerCancelOrder('CANCELLATION_PENDING', 'PENDING')).toBe(false);
      expect(canCustomerCancelOrder('CANCELLED', 'CANCELLED')).toBe(false);
    });
  });

  describe('orderApi contract calls', () => {
    it('calls list, getOrderById, and cancelOrder with exact paths and params', async () => {
      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: {} });
      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: sampleOrderConfirmed });

      await orderApi.listOrders({ page: 1, size: 10 });
      expect(getSpy).toHaveBeenCalledWith('/api/v1/orders', { params: { page: 1, size: 10 } });

      await orderApi.getOrderById(501);
      expect(getSpy).toHaveBeenCalledWith('/api/v1/orders/501');

      await orderApi.cancelOrder(501, { reason: 'Changed mind' });
      expect(postSpy).toHaveBeenCalledWith('/api/v1/orders/501/cancel', { reason: 'Changed mind' });
    });
  });

  describe('OrderHistoryPage', () => {
    const renderHistory = () =>
      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={['/orders']}>
            <Routes>
              <Route path="/orders" element={<OrderHistoryPage />} />
              <Route path="/orders/:orderId" element={<div data-testid="navigated-order-detail" />} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      );

    it('handles error + retry, empty state, and backend pagination controls', async () => {
      const user = userEvent.setup();
      const emptyPage: PagedResponse<OrderResponse> = {
        content: [],
        page: 0,
        size: 10,
        totalElements: 0,
        totalPages: 0,
        first: true,
        last: true,
        empty: true,
      };
      const page0: PagedResponse<OrderResponse> = {
        content: [sampleOrderConfirmed],
        page: 0,
        size: 10,
        totalElements: 12,
        totalPages: 2,
        first: true,
        last: false,
        empty: false,
      };
      const page1: PagedResponse<OrderResponse> = {
        content: [{ ...sampleOrderConfirmed, id: 499, orderNumber: 'ORD-20261101-0499' }],
        page: 1,
        size: 10,
        totalElements: 12,
        totalPages: 2,
        first: false,
        last: true,
        empty: false,
      };

      vi.spyOn(orderApi, 'listOrders')
        .mockRejectedValueOnce(new Error('Gateway timeout'))
        .mockResolvedValueOnce(emptyPage)
        .mockResolvedValueOnce(page0)
        .mockResolvedValueOnce(page1);

      renderHistory();

      await waitFor(() => {
        expect(screen.getByTestId('orders-error-state')).toBeInTheDocument();
      });

      await user.click(screen.getByTestId('retry-orders-button'));
      await waitFor(() => {
        expect(screen.getByTestId('orders-empty-state')).toBeInTheDocument();
      });

      await user.click(screen.getByTestId('refresh-orders-button'));
      await waitFor(() => {
        expect(screen.getByTestId('order-card-501')).toBeInTheDocument();
      });
      expect(screen.getByTestId('orders-pagination')).toHaveTextContent('Showing page 1 of 2');

      await user.click(screen.getByTestId('orders-next-page'));
      await waitFor(() => {
        expect(screen.getByTestId('order-card-499')).toBeInTheDocument();
      });
    });

    it('surfaces session expiration notice cleanly on 401 response', async () => {
      vi.spyOn(orderApi, 'listOrders').mockRejectedValueOnce(
        makeAxiosError(401, { detail: 'JWT token has expired' })
      );

      renderHistory();

      await waitFor(() => {
        expect(screen.getByTestId('orders-error-state')).toHaveTextContent('Session Expired');
        expect(screen.getByRole('link', { name: /sign in again/i })).toHaveAttribute('href', '/login');
      });
    });
  });

  describe('OrderDetailsPage', () => {
    const renderDetails = (route = '/orders/501') =>
      render(
        <QueryClientProvider client={queryClient}>
          <AuthContext.Provider
            value={{
              user: {
                id: 42,
                name: 'Jane Doe',
                email: 'jane@shopverse.com',
                phone: '+1-555-010-2000',
                role: 'USER',
                status: 'ACTIVE',
                modifiedBy: 'SYSTEM',
                createdAt: '2026-01-01T00:00:00Z',
                updatedAt: '2026-01-01T00:00:00Z',
                isAdmin: false,
              },
              status: 'AUTHENTICATED',
              isAuthenticated: true,
              isAdmin: false,
              login: vi.fn(),
              logout: vi.fn(),
              logoutAll: vi.fn(),
              updateUser: vi.fn(),
              refreshSession: vi.fn(),
            }}
          >
            <MemoryRouter initialEntries={[route]}>
              <Routes>
                <Route path="/orders/:orderId" element={<OrderDetailsPage />} />
              </Routes>
            </MemoryRouter>
          </AuthContext.Provider>
        </QueryClientProvider>
      );

    it('displays immutable shipping/billing address snapshots and supports cancellation with confirmation dialog', async () => {
      const user = userEvent.setup();
      let currentOrder = { ...sampleOrderConfirmed };

      vi.spyOn(orderApi, 'getOrderById').mockImplementation(async () => currentOrder);
      vi.spyOn(paymentApi, 'getPaymentByOrderNumber').mockResolvedValue({
        paymentId: 'PAY-100',
        orderNumber: currentOrder.orderNumber,
        userId: 42,
        amount: 299.98,
        currency: 'USD',
        status: 'SUCCESS',
        paymentMethod: 'MOCK_CARD',
        providerTransactionId: 'TXN-999',
        failureReason: null,
        createdAt: '2026-11-10T10:02:00Z',
        gatewayOrderId: null,
        gatewayPaymentId: null,
        paymentDeadline: null,
      });
      vi.spyOn(shipmentApi, 'getShipmentByOrderNumber').mockRejectedValue(
        makeAxiosError(404, { detail: 'Shipment not created yet' })
      );
      const cancelSpy = vi.spyOn(orderApi, 'cancelOrder').mockImplementation(async () => {
        currentOrder = { ...currentOrder, status: 'CANCELLED' };
        return currentOrder;
      });

      renderDetails();

      await waitFor(() => {
        expect(screen.getByTestId('detail-order-number')).toHaveTextContent('ORD-20261110-0501');
      });

      // Immutable snapshots displayed accurately
      expect(screen.getByTestId('detail-shipping-address')).toHaveTextContent('742 Evergreen Terrace');
      expect(screen.getByTestId('detail-billing-address')).toHaveTextContent('100 Market St');

      // Separate Order & Payment status badges
      expect(screen.getByTestId('detail-order-status')).toHaveTextContent('Order: Confirmed');
      await waitFor(() => {
        expect(screen.getByTestId('detail-payment-status')).toHaveTextContent('Payment: Paid');
      });

      // Trigger cancellation modal
      await user.click(screen.getByTestId('cancel-order-button'));
      expect(screen.getByTestId('cancel-order-dialog')).toBeInTheDocument();
      await user.type(screen.getByLabelText(/reason for cancellation/i), 'Duplicate order');
      await user.click(screen.getByTestId('confirm-cancel-order-button'));

      await waitFor(() => {
        expect(cancelSpy).toHaveBeenCalledWith(501, { reason: 'Duplicate order' });
        expect(screen.getByTestId('detail-order-status')).toHaveTextContent('Order: Cancelled');
      });
      expect(screen.queryByTestId('cancel-order-button')).not.toBeInTheDocument();
    });

    it('allows completing payment inline when order is PENDING_PAYMENT, unpaid (404), and deadline active', async () => {
      const pendingOrder: OrderResponse = {
        ...sampleOrderConfirmed,
        status: 'PENDING_PAYMENT',
        paymentDeadline: new Date(Date.now() + 4 * 60 * 1000).toISOString(),
      };
      vi.spyOn(orderApi, 'getOrderById').mockResolvedValue(pendingOrder);
      vi.spyOn(paymentApi, 'getPaymentByOrderNumber').mockRejectedValue(
        makeAxiosError(404, { detail: 'No payment found' })
      );
      vi.spyOn(shipmentApi, 'getShipmentByOrderNumber').mockRejectedValue(
        makeAxiosError(404, { detail: 'No shipment found' })
      );

      renderDetails();

      await waitFor(() => {
        expect(screen.getByTestId('order-retry-payment-panel')).toBeInTheDocument();
        expect(screen.getByTestId('payment-section')).toBeInTheDocument();
      });
    });

    it('blocks cancellation UI when shipment has already been dispatched', async () => {
      vi.spyOn(orderApi, 'getOrderById').mockResolvedValue(sampleOrderConfirmed);
      vi.spyOn(paymentApi, 'getPaymentByOrderNumber').mockRejectedValue(makeAxiosError(404, {}));
      vi.spyOn(shipmentApi, 'getShipmentByOrderNumber').mockResolvedValue({
        id: 1,
        shipmentNumber: 'SHP-001',
        orderId: 501,
        orderNumber: sampleOrderConfirmed.orderNumber,
        userId: 42,
        carrier: 'DHL',
        trackingNumber: 'DHL-123456',
        status: 'IN_TRANSIT',
        recipientName: 'Jane Doe',
        shippingAddress: sampleOrderConfirmed.shippingAddress,
        dispatchedAt: '2026-11-10T12:00:00Z',
        estimatedDeliveryAt: null,
        deliveredAt: null,
        cancelReason: null,
        createdAt: '2026-11-10T11:00:00Z',
        updatedAt: '2026-11-10T12:00:00Z',
      });
      vi.spyOn(shipmentApi, 'getShipmentTrackingHistory').mockResolvedValue({
        shipment: {
          id: 1,
          shipmentNumber: 'SHP-001',
          orderId: 501,
          orderNumber: sampleOrderConfirmed.orderNumber,
          userId: 42,
          carrier: 'DHL',
          trackingNumber: 'DHL-123456',
          status: 'IN_TRANSIT',
          recipientName: 'Jane Doe',
          shippingAddress: sampleOrderConfirmed.shippingAddress,
          dispatchedAt: '2026-11-10T12:00:00Z',
          estimatedDeliveryAt: null,
          deliveredAt: null,
          cancelReason: null,
          createdAt: '2026-11-10T11:00:00Z',
          updatedAt: '2026-11-10T12:00:00Z',
        },
        events: [],
      });

      renderDetails();

      await waitFor(() => {
        expect(screen.getByTestId('shipment-tracking-card')).toBeInTheDocument();
      });
      expect(screen.queryByTestId('cancel-order-button')).not.toBeInTheDocument();
    });

    it('renders explicit not-found/forbidden state cleanly', async () => {
      vi.spyOn(orderApi, 'getOrderById').mockRejectedValue(
        makeAxiosError(404, { detail: 'Order not found with ID 999' })
      );

      renderDetails('/orders/999');

      await waitFor(() => {
        expect(screen.getByTestId('order-details-error')).toHaveTextContent('Order Not Found');
      });
    });
  });
});
