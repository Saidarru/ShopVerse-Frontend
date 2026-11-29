import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminShipmentsApi } from '../api/adminShipmentsApi';
import { adminOrdersKeys } from './useAdminOrders';
import { adminOverviewKeys } from './useAdminOverview';
import type { AdminAuditLogQueryParams } from '../types/adminOperationsTypes';
import type {
  AdminCreateShipmentRequest,
  AdminShipmentsQueryParams,
} from '../types/adminShipmentTypes';

export const adminShipmentsKeys = {
  all: ['admin', 'shipments'] as const,
  lists: () => [...adminShipmentsKeys.all, 'list'] as const,
  list: (params: AdminShipmentsQueryParams) => [...adminShipmentsKeys.lists(), params] as const,
  metrics: () => [...adminShipmentsKeys.all, 'metrics'] as const,
  tracking: (trackingNumber: string) =>
    [...adminShipmentsKeys.all, 'tracking', trackingNumber] as const,
  auditLogs: (params: AdminAuditLogQueryParams) =>
    [...adminShipmentsKeys.all, 'audit', params] as const,
};

export function useAdminShipmentsList(params: AdminShipmentsQueryParams) {
  return useQuery({
    queryKey: adminShipmentsKeys.list(params),
    queryFn: () => adminShipmentsApi.getShipments(params),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminShipmentMetrics() {
  return useQuery({
    queryKey: adminShipmentsKeys.metrics(),
    queryFn: () => adminShipmentsApi.getMetrics(),
    staleTime: 30_000,
    retry: false,
  });
}

export function useAdminShipmentTracking(trackingNumber?: string) {
  return useQuery({
    queryKey: adminShipmentsKeys.tracking(trackingNumber ?? ''),
    queryFn: () => adminShipmentsApi.getTrackingHistory(trackingNumber!),
    enabled: Boolean(trackingNumber && trackingNumber.trim().length > 0),
    staleTime: 10_000,
    retry: false,
  });
}

export function useAdminShipmentAuditLogs(params: AdminAuditLogQueryParams, enabled = true) {
  return useQuery({
    queryKey: adminShipmentsKeys.auditLogs(params),
    queryFn: () => adminShipmentsApi.getAuditLogs(params),
    enabled,
    staleTime: 15_000,
    retry: false,
  });
}

export function useAdminCreateShipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdminCreateShipmentRequest) =>
      adminShipmentsApi.createShipment(payload),
    onSuccess: (shipment) => {
      toast.success(
        `Shipment ${shipment.shipmentNumber} ready for order ${shipment.orderNumber} (${shipment.trackingNumber}).`
      );
      queryClient.invalidateQueries({ queryKey: adminShipmentsKeys.all });
      queryClient.invalidateQueries({ queryKey: adminOrdersKeys.detail(shipment.orderNumber) });
      queryClient.invalidateQueries({ queryKey: adminOrdersKeys.all });
      queryClient.invalidateQueries({ queryKey: adminOverviewKeys.shipmentMetrics });
    },
  });
}

export function useAdminIngestTrackingEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      trackingNumber,
      payload,
    }: {
      trackingNumber: string;
      payload: {
        externalEventId: string;
        status: any;
        eventTimestamp: string;
        carrier: string;
        location?: string;
        description?: string;
      };
    }) => adminShipmentsApi.ingestTrackingEvent(trackingNumber, payload),
    onSuccess: (_, variables) => {
      toast.success(`Shipment ${variables.trackingNumber} updated to ${variables.payload.status}.`);
      queryClient.invalidateQueries({ queryKey: adminShipmentsKeys.all });
      queryClient.invalidateQueries({ queryKey: adminShipmentsKeys.tracking(variables.trackingNumber) });
      queryClient.invalidateQueries({ queryKey: adminOrdersKeys.all });
      queryClient.invalidateQueries({ queryKey: adminOverviewKeys.shipmentMetrics });
    },
  });
}
