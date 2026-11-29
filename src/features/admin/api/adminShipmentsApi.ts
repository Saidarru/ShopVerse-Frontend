import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  ShipmentHistoryResponse,
  ShipmentResponse,
  ShipmentStatus,
} from '@/features/shipments/types/shipmentTypes';
import type { AdminShipmentMetricsResponse } from '../types/adminTypes';
import type {
  AdminAuditLogQueryParams,
  AdminAuditLogResponse,
  AdminPagedResponse,
} from '../types/adminOperationsTypes';
import type {
  AdminCreateShipmentRequest,
  AdminShipmentsPageResponse,
  AdminShipmentsQueryParams,
} from '../types/adminShipmentTypes';
import { normalizeQueryParam } from '../utils/adminFormatters';

export const adminShipmentsApi = {
  async getShipments(params: AdminShipmentsQueryParams = {}): Promise<AdminShipmentsPageResponse> {
    const response = await apiClient.get<AdminShipmentsPageResponse>(
      API_ENDPOINTS.ADMIN.SHIPMENTS.LIST,
      {
        params: {
          page: params.page ?? 0,
          size: params.size ?? 20,
          sort: params.sort ?? 'createdAt,desc',
          q: normalizeQueryParam(params.q),
          status: normalizeQueryParam(params.status),
          carrier: normalizeQueryParam(params.carrier),
        },
      }
    );
    return response.data;
  },

  async getMetrics(): Promise<AdminShipmentMetricsResponse> {
    const response = await apiClient.get<AdminShipmentMetricsResponse>(
      API_ENDPOINTS.ADMIN.SHIPMENTS.METRICS
    );
    return response.data;
  },

  async getTrackingHistory(trackingNumber: string): Promise<ShipmentHistoryResponse> {
    const response = await apiClient.get<ShipmentHistoryResponse>(
      API_ENDPOINTS.SHIPMENTS.TRACKING_EVENTS(trackingNumber)
    );
    return response.data;
  },

  async getShipmentByOrderNumber(orderNumber: string): Promise<ShipmentResponse> {
    const response = await apiClient.get<ShipmentResponse>(
      API_ENDPOINTS.ORDERS.SHIPMENT(orderNumber)
    );
    return response.data;
  },

  async createShipment(payload: AdminCreateShipmentRequest): Promise<ShipmentResponse> {
    const response = await apiClient.post<ShipmentResponse>(
      API_ENDPOINTS.SHIPMENTS.DISPATCH,
      payload
    );
    return response.data;
  },

  async ingestTrackingEvent(
    trackingNumber: string,
    payload: {
      externalEventId: string;
      status: ShipmentStatus;
      eventTimestamp: string;
      carrier: string;
      location?: string;
      description?: string;
    }
  ): Promise<any> {
    const response = await apiClient.post(
      API_ENDPOINTS.ADMIN.SHIPMENTS.INGEST_EVENT(trackingNumber),
      payload
    );
    return response.data;
  },

  async getAuditLogs(
    params: AdminAuditLogQueryParams = {}
  ): Promise<AdminPagedResponse<AdminAuditLogResponse>> {
    const response = await apiClient.get<AdminPagedResponse<AdminAuditLogResponse>>(
      API_ENDPOINTS.ADMIN.SHIPMENTS.AUDIT_LOGS,
      {
        params: {
          page: params.page ?? 0,
          size: params.size ?? 10,
          actionType: normalizeQueryParam(params.actionType),
          actorEmail: normalizeQueryParam(params.actorEmail),
          q: normalizeQueryParam(params.q),
          from: normalizeQueryParam(params.from),
          to: normalizeQueryParam(params.to),
        },
      }
    );
    return response.data;
  },
};
