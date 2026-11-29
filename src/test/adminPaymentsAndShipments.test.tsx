import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import { AdminPaymentsPage } from '@/pages/admin/AdminPaymentsPage';
import { AdminShipmentsPage } from '@/pages/admin/AdminShipmentsPage';
import { adminPaymentsApi } from '@/features/admin/api/adminPaymentsApi';
import { adminShipmentsApi } from '@/features/admin/api/adminShipmentsApi';
import type { PaymentResponse } from '@/features/payment/types/paymentTypes';
import type { ShipmentResponse } from '@/features/shipments/types/shipmentTypes';

vi.mock('@/features/admin/api/adminPaymentsApi', () => ({
  adminPaymentsApi: {
    getPayments: vi.fn(),
    getPendingRefunds: vi.fn(),
    getMetrics: vi.fn(),
    getPaymentByOrderNumber: vi.fn(),
    refundPayment: vi.fn(),
    getAuditLogs: vi.fn(),
  },
}));

vi.mock('@/features/admin/api/adminShipmentsApi', () => ({
  adminShipmentsApi: {
    getShipments: vi.fn(),
    getMetrics: vi.fn(),
    getTrackingHistory: vi.fn(),
    getShipmentByOrderNumber: vi.fn(),
    createShipment: vi.fn(),
    getAuditLogs: vi.fn(),
  },
}));

const paidTransaction: PaymentResponse = {
  paymentId: 'PAY-9001',
  orderNumber: 'ORD-9001',
  userId: 24,
  amount: 199.5,
  currency: 'USD',
  status: 'SUCCESS',
  paymentMethod: 'RAZORPAY',
  providerTransactionId: 'pay_RZP_001',
  failureReason: null,
  createdAt: '2026-11-12T08:00:00Z',
  gatewayOrderId: 'order_RZP_001',
  gatewayPaymentId: 'pay_RZP_001',
  paymentDeadline: '2026-11-12T08:05:00Z',
};

const existingShipment: ShipmentResponse = {
  id: 300,
  shipmentNumber: 'SHP-300',
  orderId: 501,
  orderNumber: 'ORD-9001',
  userId: 24,
  carrier: 'FEDEX',
  trackingNumber: 'FDX-300900',
  status: 'IN_TRANSIT',
  recipientName: 'Alice Shopper',
  shippingAddress: '742 Evergreen Terrace, Springfield, OR 97477',
  dispatchedAt: '2026-11-12T09:00:00Z',
  estimatedDeliveryAt: '2026-11-15T18:00:00Z',
  deliveredAt: null,
  cancelReason: null,
  createdAt: '2026-11-12T08:45:00Z',
  updatedAt: '2026-11-12T09:00:00Z',
};

function createTestClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

function makeNotFoundError(): AxiosError {
  return {
    isAxiosError: true,
    name: 'AxiosError',
    message: 'Not found',
    toJSON: () => ({}),
    config: {} as any,
    response: {
      status: 404,
      statusText: 'Not Found',
      headers: {},
      config: {} as any,
      data: { status: 404, detail: 'Not found' },
    },
  } as AxiosError;
}

describe('Package F8.5 — Admin Payments & Shipments Operations', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(adminPaymentsApi.getMetrics).mockResolvedValue({
      totalPayments: 90,
      successPayments: 80,
      pendingPayments: 4,
      declinedPayments: 3,
      refundPendingPayments: 1,
      refundFailedPayments: 1,
      refundedPayments: 1,
      totalsByCurrency: [
        { currency: 'USD', paymentCount: 60, capturedVolume: 9400, refundedVolume: 150 },
      ],
    });

    vi.mocked(adminPaymentsApi.getPayments).mockResolvedValue({
      content: [paidTransaction],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
      empty: false,
    });

    vi.mocked(adminPaymentsApi.getPendingRefunds).mockResolvedValue({
      content: [
        {
          ...paidTransaction,
          paymentId: 'PAY-9002',
          orderNumber: 'ORD-9002',
          status: 'REFUND_FAILED',
          failureReason: 'Provider timeout',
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

    vi.mocked(adminShipmentsApi.getMetrics).mockResolvedValue({
      totalShipments: 55,
      createdShipments: 5,
      inTransitShipments: 20,
      outForDeliveryShipments: 8,
      deliveredShipments: 20,
      failedDeliveryShipments: 1,
      cancelledShipments: 1,
      countByCarrier: { FEDEX: 35, UPS: 20 },
    });

    vi.mocked(adminShipmentsApi.getShipments).mockResolvedValue({
      content: [existingShipment],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
      empty: false,
    });
  });

  it('preserves Idempotency-Key across REFUND_PENDING replay and blocks over-amount refunds on /admin/payments', async () => {
    const user = userEvent.setup();
    vi.mocked(adminPaymentsApi.refundPayment)
      .mockResolvedValueOnce({ ...paidTransaction, status: 'REFUND_PENDING' })
      .mockResolvedValueOnce({ ...paidTransaction, status: 'REFUNDED' });

    render(
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter initialEntries={['/admin/payments']}>
          <Routes>
            <Route path="/admin/payments" element={<AdminPaymentsPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('PAY-9001')).toBeInTheDocument();
    });

    // Open inspect drawer first
    await user.click(screen.getByRole('button', { name: /inspect/i }));
    const drawer = await screen.findByRole('dialog');
    expect(within(drawer).getByText('order_RZP_001')).toBeInTheDocument();
    await user.click(within(drawer).getByRole('button', { name: /issue idempotent refund/i }));

    // Refund dialog opens
    const refundDialog = await screen.findByRole('dialog');
    const lockedKey = within(refundDialog).getByTestId('refund-idempotency-key').textContent!;
    expect(lockedKey.length).toBeGreaterThan(10);

    // Reject over-amount refund client-side
    const amountInput = within(refundDialog).getByLabelText(/refund amount/i);
    await user.clear(amountInput);
    await user.type(amountInput, '999.99');
    await user.click(within(refundDialog).getByRole('button', { name: /submit refund/i }));
    expect(within(refundDialog).getByRole('alert')).toHaveTextContent(
      'Refund amount cannot exceed original payment'
    );
    expect(adminPaymentsApi.refundPayment).not.toHaveBeenCalled();

    // Valid partial/full amount -> returns REFUND_PENDING
    await user.clear(amountInput);
    await user.type(amountInput, '199.50');
    const keyAfterEdit = within(refundDialog).getByTestId('refund-idempotency-key').textContent!;
    await user.type(within(refundDialog).getByLabelText(/audit reason/i), 'Damaged item');
    await user.click(within(refundDialog).getByRole('button', { name: /submit refund/i }));

    await waitFor(() => {
      expect(within(refundDialog).getByText(/returned/i)).toBeInTheDocument();
    });
    expect(adminPaymentsApi.refundPayment).toHaveBeenNthCalledWith(
      1,
      'PAY-9001',
      keyAfterEdit,
      { amount: 199.5, reason: 'Damaged item' }
    );

    // Re-check pending refund preserves the EXACT same key
    await user.click(within(refundDialog).getByRole('button', { name: /re-check pending refund/i }));
    await waitFor(() => {
      expect(adminPaymentsApi.refundPayment).toHaveBeenNthCalledWith(
        2,
        'PAY-9001',
        keyAfterEdit,
        { amount: 199.5, reason: 'Damaged item' }
      );
    });
  });

  it('prevents duplicate shipment creation, allows new eligible dispatch, and renders read-only carrier timeline', async () => {
    const user = userEvent.setup();
    vi.mocked(adminShipmentsApi.getShipmentByOrderNumber)
      .mockResolvedValueOnce(existingShipment) // First order already has shipment -> blocked!
      .mockRejectedValueOnce(makeNotFoundError()); // Second order has no shipment -> proceed!

    vi.mocked(adminShipmentsApi.createShipment).mockResolvedValueOnce({
      ...existingShipment,
      id: 301,
      shipmentNumber: 'SHP-301',
      orderNumber: 'ORD-NEW-301',
      trackingNumber: 'FDX-301999',
      status: 'PENDING',
    });

    vi.mocked(adminShipmentsApi.getTrackingHistory).mockResolvedValue({
      shipment: existingShipment,
      events: [
        {
          id: 1,
          shipmentId: 300,
          externalEventId: 'EVT-INIT-SHP-300',
          eventType: 'SHIPMENT_CREATED',
          status: 'PENDING',
          eventTimestamp: '2026-11-12T08:45:00Z',
          receivedAt: '2026-11-12T08:45:00Z',
          carrier: 'FEDEX',
          location: 'Fulfillment Facility',
          description: 'Shipment created',
          processingStatus: 'PROCESSED',
        },
      ],
    });

    render(
      <QueryClientProvider client={createTestClient()}>
        <MemoryRouter initialEntries={['/admin/shipments']}>
          <Routes>
            <Route path="/admin/shipments" element={<AdminShipmentsPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('SHP-300')).toBeInTheDocument();
    });

    // Carrier chips rendered from backend countByCarrier
    expect(screen.getByRole('button', { name: /FEDEX · 35/i })).toBeInTheDocument();

    // Open Create Shipment modal and test duplicate prevention
    await user.click(screen.getByRole('button', { name: /create shipment/i }));
    const createDialog = await screen.findByRole('dialog');
    const orderInput = within(createDialog).getByLabelText(/order number/i);
    await user.type(orderInput, 'ORD-9001');
    await user.click(within(createDialog).getByRole('button', { name: /create shipment/i }));

    await waitFor(() => {
      expect(within(createDialog).getByRole('alert')).toHaveTextContent(
        'Duplicate shipments are blocked'
      );
    });
    expect(adminShipmentsApi.createShipment).not.toHaveBeenCalled();

    // Try eligible unshipped order
    await user.clear(orderInput);
    await user.type(orderInput, 'ORD-NEW-301');
    await user.selectOptions(within(createDialog).getByLabelText(/carrier/i), 'FEDEX');
    await user.click(within(createDialog).getByRole('button', { name: /create shipment/i }));

    await waitFor(() => {
      expect(adminShipmentsApi.createShipment).toHaveBeenCalledWith({
        orderNumber: 'ORD-NEW-301',
        carrier: 'FEDEX',
        recipientName: undefined,
        shippingAddress: undefined,
      });
    });

    // Tracking timeline drawer shows read-only events & security boundary notice (and no unrestricted event injection form!)
    await waitFor(() => {
      expect(screen.getByText(/arbitrary status overrides are intentionally blocked/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Shipment created')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /ingest tracking event/i })).not.toBeInTheDocument();
  });
});
