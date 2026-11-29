import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { shipmentApi } from '../api/shipmentApi';
import { shipmentKeys } from '../api/shipmentKeys';
import type {
  ShipmentHistoryResponse,
  ShipmentResponse,
} from '../types/shipmentTypes';
import { isTerminalShipmentStatus } from '../utils/shipmentStatusUtils';

const ACTIVE_SHIPMENT_POLL_MS = 15_000;

export function isShipmentNotFoundError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 404;
}

export interface UseOrderShipmentOptions {
  orderNumber?: string;
  enabled?: boolean;
  pollingEnabled?: boolean;
}

/**
 * Fetches the shipment associated with an order number, then automatically loads
 * its chronological tracking history. Polls non-terminal shipments every 15s and
 * stops polling once DELIVERED, RETURNED, or CANCELLED.
 */
export function useOrderShipment({
  orderNumber,
  enabled = true,
  pollingEnabled = true,
}: UseOrderShipmentOptions) {
  const orderShipmentQuery = useQuery<ShipmentResponse, Error>({
    queryKey: shipmentKeys.byOrder(orderNumber || ''),
    queryFn: () => {
      if (!orderNumber) throw new Error('Order number is required');
      return shipmentApi.getShipmentByOrderNumber(orderNumber);
    },
    enabled: Boolean(orderNumber) && enabled,
    staleTime: 10_000,
    retry: (failureCount, error) => {
      if (
        isAxiosError(error) &&
        error.response &&
        (error.response.status === 404 || error.response.status === 403)
      ) {
        return false;
      }
      return failureCount < 1;
    },
  });

  const trackingNumber = orderShipmentQuery.data?.trackingNumber;

  const trackingHistoryQuery = useQuery<ShipmentHistoryResponse, Error>({
    queryKey: shipmentKeys.trackingHistory(trackingNumber || ''),
    queryFn: () => {
      if (!trackingNumber) throw new Error('Tracking number is required');
      return shipmentApi.getShipmentTrackingHistory(trackingNumber);
    },
    enabled: Boolean(trackingNumber) && enabled,
    staleTime: 10_000,
    refetchInterval: (query) => {
      if (!pollingEnabled) return false;
      const latestStatus =
        query.state.data?.shipment.status ?? orderShipmentQuery.data?.status;
      return isTerminalShipmentStatus(latestStatus)
        ? false
        : ACTIVE_SHIPMENT_POLL_MS;
    },
    retry: (failureCount, error) => {
      if (
        isAxiosError(error) &&
        error.response &&
        (error.response.status === 404 || error.response.status === 403)
      ) {
        return false;
      }
      return failureCount < 1;
    },
  });

  const shipment =
    trackingHistoryQuery.data?.shipment ?? orderShipmentQuery.data ?? null;
  const events = trackingHistoryQuery.data?.events ?? [];
  const isNotCreatedYet =
    orderShipmentQuery.isError &&
    isShipmentNotFoundError(orderShipmentQuery.error);

  const isPolling =
    pollingEnabled &&
    Boolean(trackingNumber) &&
    Boolean(shipment) &&
    !isTerminalShipmentStatus(shipment?.status);

  const refetchAll = async () => {
    const orderResult = await orderShipmentQuery.refetch();
    if (orderResult.data?.trackingNumber || trackingNumber) {
      await trackingHistoryQuery.refetch();
    }
  };

  return {
    shipment,
    events,
    isNotCreatedYet,
    isPolling,
    isLoading:
      orderShipmentQuery.isLoading ||
      (Boolean(trackingNumber) &&
        trackingHistoryQuery.isLoading &&
        !trackingHistoryQuery.data),
    isFetching:
      orderShipmentQuery.isFetching || trackingHistoryQuery.isFetching,
    isError:
      (orderShipmentQuery.isError && !isNotCreatedYet) ||
      trackingHistoryQuery.isError,
    error: (!isNotCreatedYet ? orderShipmentQuery.error : null) ?? trackingHistoryQuery.error,
    refetch: refetchAll,
  };
}

/**
 * Direct lookup by tracking number (used for /shipments/:trackingNumber deep link).
 */
export function useTrackingHistory(
  trackingNumber?: string,
  options?: { enabled?: boolean; pollingEnabled?: boolean }
) {
  const pollingEnabled = options?.pollingEnabled ?? true;

  const query = useQuery<ShipmentHistoryResponse, Error>({
    queryKey: shipmentKeys.trackingHistory(trackingNumber || ''),
    queryFn: () => {
      if (!trackingNumber) throw new Error('Tracking number is required');
      return shipmentApi.getShipmentTrackingHistory(trackingNumber);
    },
    enabled: Boolean(trackingNumber) && (options?.enabled ?? true),
    staleTime: 10_000,
    refetchInterval: (q) => {
      if (!pollingEnabled) return false;
      const status = q.state.data?.shipment.status;
      return isTerminalShipmentStatus(status) ? false : ACTIVE_SHIPMENT_POLL_MS;
    },
    retry: (failureCount, error) => {
      if (
        isAxiosError(error) &&
        error.response &&
        (error.response.status === 404 || error.response.status === 403)
      ) {
        return false;
      }
      return failureCount < 1;
    },
  });

  const isPolling =
    pollingEnabled &&
    Boolean(query.data?.shipment) &&
    !isTerminalShipmentStatus(query.data?.shipment.status);

  return {
    ...query,
    shipment: query.data?.shipment ?? null,
    events: query.data?.events ?? [],
    isNotFound: query.isError && isShipmentNotFoundError(query.error),
    isPolling,
  };
}
