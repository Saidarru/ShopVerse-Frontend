import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError, AxiosHeaders } from 'axios';
import { apiClient } from '@/api/client';
import {
  shipmentApi,
  getShipmentStatusMeta,
  computeShipmentMilestones,
  isTerminalShipmentStatus,
  isShipmentBlockingCancellation,
  ShipmentTrackingCard,
  useOrderShipment,
  type ShipmentResponse,
  type ShipmentTrackingEventResponse,
  type ShipmentHistoryResponse,
} from '@/features/shipments';
import { ShipmentTrackingPage } from '@/pages/ShipmentTrackingPage';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}));

const makeAxiosError = (status: number, data: Record<string, unknown> = {}) =>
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

const baseShipment: ShipmentResponse = {
  id: 801,
  shipmentNumber: 'SHP-20261110-0801',
  orderId: 501,
  orderNumber: 'ORD-20261110-0501',
  userId: 42,
  carrier: 'BlueDart Express',
  trackingNumber: 'BD-TRK-998877',
  status: 'IN_TRANSIT',
  recipientName: 'Jane Doe',
  shippingAddress: 'Jane Doe, 742 Evergreen Terrace, Springfield, OR 97477, US',
  dispatchedAt: '2026-11-10T09:15:00Z',
  estimatedDeliveryAt: '2026-11-12T18:00:00Z',
  deliveredAt: null,
  cancelReason: null,
  createdAt: '2026-11-10T08:00:00Z',
  updatedAt: '2026-11-10T11:30:00Z',
};

const sampleEvents: ShipmentTrackingEventResponse[] = [
  {
    id: 1,
    shipmentId: 801,
    externalEventId: 'evt-1',
    eventType: 'SHIPMENT_CREATED',
    status: 'PENDING',
    eventTimestamp: '2026-11-10T08:00:00Z',
    receivedAt: '2026-11-10T08:00:05Z',
    carrier: 'BlueDart Express',
    location: 'Origin Fulfillment Center',
    description: 'Shipping label created',
    processingStatus: 'PROCESSED',
  },
  {
    id: 2,
    shipmentId: 801,
    externalEventId: 'evt-2',
    eventType: 'PICKUP',
    status: 'PICKED_UP',
    eventTimestamp: '2026-11-10T09:15:00Z',
    receivedAt: '2026-11-10T09:16:00Z',
    carrier: 'BlueDart Express',
    location: 'Portland Hub, OR',
    description: 'Package picked up by courier',
    processingStatus: 'PROCESSED',
  },
  {
    id: 3,
    shipmentId: 801,
    externalEventId: 'evt-3',
    eventType: 'LINEHAUL',
    status: 'IN_TRANSIT',
    eventTimestamp: '2026-11-10T14:20:00Z',
    receivedAt: '2026-11-10T14:21:00Z',
    carrier: 'BlueDart Express',
    location: 'Salem Sort Facility, OR',
    description: 'Departed regional sorting facility',
    processingStatus: 'PROCESSED',
  },
  {
    id: 4,
    shipmentId: 801,
    externalEventId: 'evt-3-dup',
    eventType: 'LINEHAUL',
    status: 'IN_TRANSIT',
    eventTimestamp: '2026-11-10T14:20:00Z',
    receivedAt: '2026-11-10T14:25:00Z',
    carrier: 'BlueDart Express',
    location: 'Salem Sort Facility, OR',
    description: 'Repeated carrier webhook scan',
    processingStatus: 'DUPLICATE',
  },
  {
    id: 5,
    shipmentId: 801,
    externalEventId: 'evt-4-late',
    eventType: 'READY_SCAN',
    status: 'OUT_FOR_DELIVERY',
    eventTimestamp: '2026-11-10T09:05:00Z',
    receivedAt: '2026-11-10T14:40:00Z',
    carrier: 'BlueDart Express',
    location: 'Eugene Depot, OR',
    description: 'Delayed webhook recorded out of order',
    processingStatus: 'IGNORED_OUT_OF_ORDER',
  },
];

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

describe('Package F7: Shipment Tracking Feature', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('shipmentApi endpoints', () => {
    it('fetches shipment by order number, tracking number, and tracking history', async () => {
      const historyPayload: ShipmentHistoryResponse = {
        shipment: baseShipment,
        events: sampleEvents,
      };
      const getSpy = vi
        .spyOn(apiClient, 'get')
        .mockResolvedValueOnce({ data: baseShipment })
        .mockResolvedValueOnce({ data: baseShipment })
        .mockResolvedValueOnce({ data: historyPayload });

      const byOrder = await shipmentApi.getShipmentByOrderNumber('ORD-20261110-0501');
      const byTracking = await shipmentApi.getShipmentByTrackingNumber('BD-TRK-998877');
      const history = await shipmentApi.getShipmentTrackingHistory('BD-TRK-998877');

      expect(byOrder.trackingNumber).toBe('BD-TRK-998877');
      expect(byTracking.shipmentNumber).toBe('SHP-20261110-0801');
      expect(history.events).toHaveLength(5);

      expect(getSpy).toHaveBeenNthCalledWith(
        1,
        '/api/v1/orders/ORD-20261110-0501/shipment'
      );
      expect(getSpy).toHaveBeenNthCalledWith(2, '/api/v1/shipments/BD-TRK-998877');
      expect(getSpy).toHaveBeenNthCalledWith(
        3,
        '/api/v1/shipments/BD-TRK-998877/tracking'
      );
    });
  });

  describe('shipmentStatusUtils & milestones', () => {
    it('classifies terminal, exception, pre-dispatch, and unknown statuses accurately', () => {
      expect(isTerminalShipmentStatus('DELIVERED')).toBe(true);
      expect(isTerminalShipmentStatus('RETURNED')).toBe(true);
      expect(isTerminalShipmentStatus('CANCELLED')).toBe(true);
      expect(isTerminalShipmentStatus('IN_TRANSIT')).toBe(false);
      expect(isTerminalShipmentStatus('DELIVERY_FAILED')).toBe(false);

      expect(isShipmentBlockingCancellation('PENDING')).toBe(false);
      expect(isShipmentBlockingCancellation('READY_FOR_PICKUP')).toBe(false);
      expect(isShipmentBlockingCancellation('PICKED_UP')).toBe(true);
      expect(isShipmentBlockingCancellation('IN_TRANSIT')).toBe(true);

      const unknownMeta = getShipmentStatusMeta('CUSTOMS_HOLD');
      expect(unknownMeta.isKnown).toBe(false);
      expect(unknownMeta.label).toBe('CUSTOMS HOLD');
      expect(unknownMeta.isTerminal).toBe(false);
    });

    it('computes forward milestone states for IN_TRANSIT and DELIVERED', () => {
      const inTransit = computeShipmentMilestones('IN_TRANSIT', []);
      expect(inTransit.map((m) => [m.status, m.state])).toEqual([
        ['PENDING', 'completed'],
        ['READY_FOR_PICKUP', 'completed'],
        ['PICKED_UP', 'completed'],
        ['IN_TRANSIT', 'current'],
        ['OUT_FOR_DELIVERY', 'upcoming'],
        ['DELIVERED', 'upcoming'],
      ]);

      const delivered = computeShipmentMilestones('DELIVERED', []);
      expect(delivered.every((m) => m.state === 'completed')).toBe(true);
    });

    it('uses only PROCESSED events when mapping exception statuses without fabricating forward progress', () => {
      // sampleEvents has PROCESSED events up to IN_TRANSIT, plus an IGNORED_OUT_OF_ORDER OUT_FOR_DELIVERY
      const failed = computeShipmentMilestones('DELIVERY_FAILED', sampleEvents);
      expect(failed.map((m) => [m.status, m.state])).toEqual([
        ['PENDING', 'completed'],
        ['READY_FOR_PICKUP', 'completed'],
        ['PICKED_UP', 'completed'],
        ['IN_TRANSIT', 'completed'],
        ['OUT_FOR_DELIVERY', 'inactive'],
        ['DELIVERED', 'inactive'],
      ]);
    });
  });

  describe('ShipmentTrackingCard rendering states', () => {
    it('renders Not Dispatched Yet messages accurately for PENDING_PAYMENT and CANCELLED orders', () => {
      const onRefresh = vi.fn();
      const { rerender } = render(
        <ShipmentTrackingCard
          shipment={null}
          events={[]}
          orderStatus="PENDING_PAYMENT"
          isNotCreatedYet={true}
          onRefresh={onRefresh}
        />
      );

      expect(screen.getByTestId('shipment-not-dispatched')).toHaveTextContent(
        'Not Dispatched Yet'
      );
      expect(screen.getByTestId('shipment-not-dispatched')).toHaveTextContent(
        /once payment is completed/i
      );

      rerender(
        <ShipmentTrackingCard
          shipment={null}
          events={[]}
          orderStatus="CANCELLED"
          isNotCreatedYet={true}
          onRefresh={onRefresh}
        />
      );
      expect(screen.getByTestId('shipment-not-dispatched')).toHaveTextContent(
        /order is cancelled/i
      );
    });

    it('renders active shipment timestamps, tracking timeline processing badges, and copies tracking number', async () => {
      const user = userEvent.setup();
      const onRefresh = vi.fn();
      const writeTextSpy = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextSpy },
        configurable: true,
      });

      render(
        <ShipmentTrackingCard
          shipment={baseShipment}
          events={sampleEvents}
          isPolling={true}
          onRefresh={onRefresh}
        />
      );

      expect(screen.getByTestId('shipment-carrier')).toHaveTextContent('BlueDart Express');
      expect(screen.getByTestId('shipment-tracking-number')).toHaveTextContent(
        'BD-TRK-998877'
      );
      expect(screen.getByTestId('tracking-live-indicator')).toHaveTextContent(
        'Live polling'
      );
      expect(screen.getByTestId('shipment-dispatched-at')).toBeInTheDocument();
      expect(screen.getByTestId('shipment-estimated-delivery')).toBeInTheDocument();
      expect(screen.queryByTestId('shipment-delivered-at')).not.toBeInTheDocument();

      // Chronological event processing badges
      expect(screen.getByTestId('tracking-event-4')).toHaveTextContent('Duplicate scan');
      expect(screen.getByTestId('tracking-event-5')).toHaveTextContent(
        'Logged out of sequence'
      );

      await user.click(screen.getByRole('button', { name: 'Copy tracking number' }));
      expect(writeTextSpy).toHaveBeenCalledWith('BD-TRK-998877');

      await user.click(screen.getByTestId('refresh-tracking-button'));
      expect(onRefresh).toHaveBeenCalledTimes(1);
    });

    it('renders deliveredAt and hides estimatedDeliveryAt once delivered', () => {
      render(
        <ShipmentTrackingCard
          shipment={{
            ...baseShipment,
            status: 'DELIVERED',
            deliveredAt: '2026-11-11T15:30:00Z',
          }}
          events={sampleEvents}
          isPolling={false}
          onRefresh={vi.fn()}
        />
      );

      expect(screen.getByTestId('shipment-delivered-at')).toBeInTheDocument();
      expect(
        screen.queryByTestId('shipment-estimated-delivery')
      ).not.toBeInTheDocument();
      expect(screen.queryByTestId('tracking-live-indicator')).not.toBeInTheDocument();
    });

    it('renders cancelReason on cancelled shipments and fallback badge for unknown carrier status', () => {
      const { rerender } = render(
        <ShipmentTrackingCard
          shipment={{
            ...baseShipment,
            status: 'CANCELLED',
            cancelReason: 'Customer cancelled prior to carrier handoff',
          }}
          events={[]}
          onRefresh={vi.fn()}
        />
      );

      expect(screen.getByTestId('shipment-exception-banner')).toBeInTheDocument();
      expect(screen.getByTestId('shipment-cancel-reason')).toHaveTextContent(
        'Customer cancelled prior to carrier handoff'
      );

      rerender(
        <ShipmentTrackingCard
          shipment={{
            ...baseShipment,
            status: 'CUSTOMS_HOLD',
            cancelReason: null,
          }}
          events={[]}
          onRefresh={vi.fn()}
        />
      );

      expect(screen.getByTestId('shipment-status-badge')).toHaveTextContent('CUSTOMS HOLD');
      expect(screen.getByTestId('shipment-exception-banner')).toHaveTextContent(
        'Status reported by logistics carrier.'
      );
    });
  });

  describe('useOrderShipment & ShipmentTrackingPage smart polling and deep link', () => {
    it('treats 404 from order shipment lookup as Not Dispatched Yet without surfacing error state', async () => {
      vi.spyOn(shipmentApi, 'getShipmentByOrderNumber').mockRejectedValue(
        makeAxiosError(404, { detail: 'No shipment yet' })
      );

      const Harness = () => {
        const result = useOrderShipment({ orderNumber: 'ORD-20261110-0501' });
        return (
          <ShipmentTrackingCard
            shipment={result.shipment}
            events={result.events}
            orderStatus="CONFIRMED"
            isLoading={result.isLoading}
            isNotCreatedYet={result.isNotCreatedYet}
            isError={result.isError}
            onRefresh={() => {
              result.refetch();
            }}
          />
        );
      };

      render(
        <QueryClientProvider client={createQueryClient()}>
          <Harness />
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId('shipment-not-dispatched')).toBeInTheDocument();
      });
      expect(screen.queryByTestId('shipment-error-state')).not.toBeInTheDocument();
    });

    it('deep links /shipments/:trackingNumber and stops polling automatically once shipment reaches DELIVERED', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const getHistorySpy = vi
        .spyOn(shipmentApi, 'getShipmentTrackingHistory')
        .mockResolvedValueOnce({
          shipment: { ...baseShipment, status: 'OUT_FOR_DELIVERY' },
          events: sampleEvents.slice(0, 3),
        })
        .mockResolvedValueOnce({
          shipment: {
            ...baseShipment,
            status: 'DELIVERED',
            deliveredAt: '2026-11-11T16:10:00Z',
          },
          events: [
            ...sampleEvents.slice(0, 3),
            {
              id: 6,
              shipmentId: 801,
              externalEventId: 'evt-deliv',
              eventType: 'DELIVERED',
              status: 'DELIVERED',
              eventTimestamp: '2026-11-11T16:10:00Z',
              receivedAt: '2026-11-11T16:10:05Z',
              carrier: 'BlueDart Express',
              location: 'Springfield, OR',
              description: 'Left at front porch',
              processingStatus: 'PROCESSED',
            },
          ],
        });

      render(
        <QueryClientProvider client={createQueryClient()}>
          <MemoryRouter initialEntries={['/shipments/BD-TRK-998877']}>
            <Routes>
              <Route
                path="/shipments/:trackingNumber"
                element={<ShipmentTrackingPage />}
              />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId('shipment-status-badge')).toHaveTextContent(
          'Out for Delivery'
        );
      });
      expect(screen.getByTestId('tracking-live-indicator')).toBeInTheDocument();
      expect(screen.getByText('Back to Order Details').closest('a')).toHaveAttribute(
        'href',
        '/orders/501'
      );
      expect(getHistorySpy).toHaveBeenCalledTimes(1);

      // Advance 15 seconds for the next scheduled poll -> returns DELIVERED
      await act(async () => {
        await vi.advanceTimersByTimeAsync(15_500);
      });

      await waitFor(() => {
        expect(screen.getByTestId('shipment-status-badge')).toHaveTextContent('Delivered');
      });
      expect(screen.queryByTestId('tracking-live-indicator')).not.toBeInTheDocument();
      expect(getHistorySpy).toHaveBeenCalledTimes(2);

      // Advance another 45 seconds -> polling must stay stopped on terminal status
      await act(async () => {
        await vi.advanceTimersByTimeAsync(45_000);
      });
      expect(getHistorySpy).toHaveBeenCalledTimes(2);
    });

    it('renders helpful error message when tracking number lookup returns 404', async () => {
      vi.spyOn(shipmentApi, 'getShipmentTrackingHistory').mockRejectedValue(
        makeAxiosError(404, { detail: 'Tracking number unknown' })
      );

      render(
        <QueryClientProvider client={createQueryClient()}>
          <MemoryRouter initialEntries={['/shipments/UNKNOWN-999']}>
            <Routes>
              <Route
                path="/shipments/:trackingNumber"
                element={<ShipmentTrackingPage />}
              />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId('shipment-error-state')).toBeInTheDocument();
      });
      expect(screen.getByTestId('shipment-error-state')).toHaveTextContent(
        'No shipment found with tracking number "UNKNOWN-999".'
      );
    });
  });
});
