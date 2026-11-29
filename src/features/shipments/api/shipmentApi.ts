import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  ShipmentHistoryResponse,
  ShipmentResponse,
} from '../types/shipmentTypes';

/**
 * Customer Shipment & Tracking API Service (Package F7)
 * Consumes existing Order Service shipment tracking endpoints via Gateway (:8080).
 */
export const shipmentApi = {
  async getShipmentByOrderNumber(orderNumber: string): Promise<ShipmentResponse> {
    const response = await apiClient.get<ShipmentResponse>(
      API_ENDPOINTS.ORDERS.SHIPMENT(orderNumber)
    );
    return response.data;
  },

  async getShipmentByTrackingNumber(
    trackingNumber: string
  ): Promise<ShipmentResponse> {
    const response = await apiClient.get<ShipmentResponse>(
      API_ENDPOINTS.SHIPMENTS.BY_TRACKING(trackingNumber)
    );
    return response.data;
  },

  async getShipmentTrackingHistory(
    trackingNumber: string
  ): Promise<ShipmentHistoryResponse> {
    const response = await apiClient.get<ShipmentHistoryResponse>(
      API_ENDPOINTS.SHIPMENTS.TRACKING_EVENTS(trackingNumber)
    );
    return response.data;
  },
};
