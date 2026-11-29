import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage';
import { AdminOrderDetailPage } from '@/pages/admin/AdminOrderDetailPage';
import { adminOrdersApi } from '@/features/admin/api/adminOrdersApi';
import { adminPaymentsApi } from '@/features/admin/api/adminPaymentsApi';
import type { OrderResponse } from '@/features/orders/types/orderTypes';
import type { AdminOrderDetailResponse } from '@/features/admin/types/adminOrderTypes';

vi.mock('@/features/admin/api/adminOrdersApi', () => ({
  adminOrdersApi: {
    getOrders: vi.fn(),
    getOrderDetail: vi.fn(),
    getMetrics: vi.fn(),
    getStuckSagas: vi.fn(),
    getFailedRefunds: vi.fn(),
    retryFailedRefund: vi.fn(),
    cancelOrder: vi.fn(),
    getAuditLogs: vi.fn(),
  },
}));

vi.mock('@/features/admin/api/adminPaymentsApi', () => ({
  adminPaymentsApi: {
    getPaymentByOrderNumber: vi.fn(),
  },
}));

const sampleOrder: OrderResponse = {
  id: 501,
  orderNumber: 'ORD-20261112-A1B2C3',
  userId: 24,
  customerEmail: 'alice@shopverse.com',
  status: 'CONFIRMED',
  totalAmount: 299.99,
  currency: 'USD',
  paymentDeadline: null,
  gatewayOrderId: null,
  shippingAddress: '742 Evergreen Terrace, Springfield, OR 97477',
  billingAddress: '742 Evergreen Terrace, Springfield, OR 97477',
  createdAt: '2026-11-12T08:00:00Z',
  updatedAt: '2026-11-12T08:05:00Z',
  items: [
    {
      id: 1,
      productId: 12,
      productName: 'Studio Wireless Headphones',
      sku: 'AUDIO-ANC-12',
      unitPrice: 299.99,
      quantity: 1,
      lineTotal: 299.99,
      reservationId: 'RES-501-1',
    },
  ],
  shippingAddressSnapshot: {
    sourceAddressId: 101,
    label: 'Home',
    recipientName: 'Alice Shopper',
    phone: '+15550102020',
    line1: '742 Evergreen Terrace',
    line2: null,
    city: 'Springfield',
    state: 'OR',
    postalCode: '97477',
    countryCode: 'US',
    formattedAddress: '742 Evergreen Terrace, Springfield, OR 97477, US',
  },
  billingAddressSnapshot: {
    sourceAddressId: 101,
    label: 'Home',
    recipientName: 'Alice Shopper',
    phone: '+15550102020',
    line1: '742 Evergreen Terrace',
    line2: null,
    city: 'Springfield',
    state: 'OR',
    postalCode: '97477',
    countryCode: 'US',
    formattedAddress: '742 Evergreen Terrace, Springfield, OR 97477, US',
  },
};

function createTestClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

describe('Package F8.5 — Admin Order Operations', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(adminOrdersApi.getMetrics).mockResolvedValue({
      totalOrders: 150,
      pendingPaymentOrders: 8,
      confirmedOrders: 70,
      shippedOrders: 35,
      deliveredOrders: 30,
      cancelledOrders: 5,
      failedOrders: 2,
      stuckSagaCount: 1,
      failedRefundCount: 1,
      revenueByCurrency: [
        { currency: 'USD', orderCount: 100, grossVolume: 18500, refundedVolume: 400 },
        { currency: 'INR', orderCount: 50, grossVolume: 320000, refundedVolume: 9000 },
      ],
    });

    vi.mocked(adminOrdersApi.getOrders).mockResolvedValue({
      content: [sampleOrder],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
      empty: false,
    });

    vi.mocked(adminOrdersApi.getStuckSagas).mockResolvedValue({
      content: [
        {
          sagaId: 'SAGA-999',
          orderNumber: 'ORD-20261112-A1B2C3',
          userId: 24,
          state: 'COMPENSATION_FAILED',
          retryCount: 4,
          lastError: 'Inventory timeout',
          paymentDeadline: '2026-11-12T08:15:00Z',
          paymentId: 'PAY-100',
          updatedAt: '2026-11-12T08:12:00Z',
        },
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
      empty: false,
    });

    vi.mocked(adminOrdersApi.getFailedRefunds).mockResolvedValue({
      content: [
        {
          id: 88,
          orderNumber: 'ORD-20261112-A1B2C3',
          paymentId: 'PAY-100',
          refundIdempotencyKey: 'KEY-REF-88',
          amount: 299.99,
          currency: 'USD',
          status: 'FAILED',
          retryCount: 3,
          nextRetryAt: '2026-11-12T08:30:00Z',
          processedAt: null,
          createdAt: '2026-11-12T08:10:00Z',
          lastError: 'Gateway 503',
        },
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
      empty: false,
    });

    vi.mocked(adminOrdersApi.getAuditLogs).mockResolvedValue({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
      empty: true,
    });

    vi.mocked(adminPaymentsApi.getPaymentByOrderNumber).mockResolvedValue({
      paymentId: 'PAY-100',
      orderNumber: 'ORD-20261112-A1B2C3',
      userId: 24,
      amount: 299.99,
      currency: 'USD',
      status: 'SUCCESS',
      paymentMethod: 'MOCK_CARD',
      providerTransactionId: 'TXN-555',
      failureReason: null,
      createdAt: '2026-11-12T08:01:00Z',
      gatewayOrderId: null,
      gatewayPaymentId: null,
      paymentDeadline: null,
    });
  });

  it('displays currency-separated revenue, filters orders, and triggers reason-required outbox refund retry', async () => {
    const user = userEvent.setup();
    vi.mocked(adminOrdersApi.retryFailedRefund).mockResolvedValueOnce({
      id: 88,
      orderNumber: 'ORD-20261112-A1B2C3',
      paymentId: 'PAY-100',
      refundIdempotencyKey: 'KEY-REF-88',
      amount: 299.99,
      currency: 'USD',
      status: 'SENT',
      retryCount: 4,
      nextRetryAt: null,
      processedAt: '2026-11-12T08:35:00Z',
      createdAt: '2026-11-12T08:10:00Z',
      lastError: null,
    });

    render(
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter initialEntries={['/admin/orders']}>
          <Routes>
            <Route path="/admin/orders" element={<AdminOrdersPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('ORD-20261112-A1B2C3')).toBeInTheDocument();
    });

    expect(screen.getByText('USD')).toBeInTheDocument();
    expect(screen.getByText('INR')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Order Status'), 'CONFIRMED');
    await user.type(screen.getByLabelText('Search Orders'), 'alice@shopverse.com');

    await waitFor(() => {
      expect(adminOrdersApi.getOrders).toHaveBeenLastCalledWith(
        expect.objectContaining({
          q: 'alice@shopverse.com',
          status: 'CONFIRMED',
        })
      );
    });

    // Switch to Stuck Sagas tab
    await user.click(screen.getByRole('tab', { name: /stuck sagas/i }));
    await waitFor(() => {
      expect(screen.getByText('SAGA-999')).toBeInTheDocument();
    });

    // Switch to Failed Refund Outbox tab & execute manual retry
    await user.click(screen.getByRole('tab', { name: /failed refund outbox/i }));
    await waitFor(() => {
      expect(screen.getByText('Gateway 503')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /retry refund/i }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/operator reason/i), 'Gateway restored');
    await user.click(within(dialog).getByRole('button', { name: /execute manual retry/i }));

    await waitFor(() => {
      expect(adminOrdersApi.retryFailedRefund).toHaveBeenCalledWith(88, {
        reason: 'Gateway restored',
      });
    });
  });

  it('renders full order dossier, enforces pre-dispatch cancel guard, and cancels confirmed pre-dispatch order', async () => {
    const user = userEvent.setup();

    // 1) In-transit shipment disables Cancel Order button
    const inTransitDossier: AdminOrderDetailResponse = {
      order: { ...sampleOrder, status: 'SHIPPED' },
      saga: null,
      shipment: {
        id: 1,
        shipmentNumber: 'SHP-100',
        orderId: 501,
        orderNumber: 'ORD-20261112-A1B2C3',
        userId: 24,
        carrier: 'FEDEX',
        trackingNumber: 'FDX-900',
        status: 'IN_TRANSIT',
        recipientName: 'Alice Shopper',
        shippingAddress: '742 Evergreen Terrace',
        dispatchedAt: '2026-11-12T08:15:00Z',
        estimatedDeliveryAt: '2026-11-15T18:00:00Z',
        deliveredAt: null,
        cancelReason: null,
        createdAt: '2026-11-12T08:10:00Z',
        updatedAt: '2026-11-12T08:15:00Z',
      },
      refundOutbox: [],
    };
    vi.mocked(adminOrdersApi.getOrderDetail).mockResolvedValueOnce(inTransitDossier);

    const firstRender = render(
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter initialEntries={['/admin/orders/ORD-20261112-A1B2C3']}>
          <Routes>
            <Route path="/admin/orders/:orderNumber" element={<AdminOrderDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', {
          name: 'Order, Saga & Fulfillment Dossier: ORD-20261112-A1B2C3',
        })
      ).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /cancel order/i })).toBeDisabled();
    firstRender.unmount();

    // 2) Pre-dispatch confirmed order permits Cancel Order
    vi.mocked(adminOrdersApi.getOrderDetail).mockResolvedValue({
      order: sampleOrder,
      saga: null,
      shipment: null,
      refundOutbox: [],
    });
    vi.mocked(adminOrdersApi.cancelOrder).mockResolvedValueOnce({
      ...sampleOrder,
      status: 'CANCELLED',
    });

    render(
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter initialEntries={['/admin/orders/ORD-20261112-A1B2C3']}>
          <Routes>
            <Route path="/admin/orders/:orderNumber" element={<AdminOrderDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /cancel order/i })).toBeEnabled();
    });
    expect(screen.getByText('TXN-555')).toBeInTheDocument();
    expect(screen.getByText('Alice Shopper (Home)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel order/i }));
    const cancelDialog = await screen.findByRole('dialog');
    await user.type(within(cancelDialog).getByLabelText(/cancellation reason/i), 'Fraud hold');
    await user.click(within(cancelDialog).getByRole('button', { name: /confirm order cancellation/i }));

    await waitFor(() => {
      expect(adminOrdersApi.cancelOrder).toHaveBeenCalledWith(501, 'Fraud hold');
    });
  });
});
