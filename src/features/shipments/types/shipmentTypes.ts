/**
 * ShopVerse Logistics & Shipment Tracking Types (Package F7)
 * Exact mirror of backend Order Service shipment DTOs and enums.
 */

export type ShipmentStatus =
  | 'PENDING'
  | 'READY_FOR_PICKUP'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'DELIVERY_FAILED'
  | 'RETURN_INITIATED'
  | 'RETURNED'
  | 'CANCELLED';

export type TrackingProcessingStatus =
  | 'PROCESSED'
  | 'DUPLICATE'
  | 'IGNORED_OUT_OF_ORDER'
  | 'REJECTED_INVALID';

export interface ShipmentResponse {
  id: number;
  shipmentNumber: string;
  orderId: number;
  orderNumber: string;
  userId: number;
  carrier: string;
  trackingNumber: string;
  status: ShipmentStatus | string;
  recipientName: string;
  shippingAddress: string;
  dispatchedAt: string | null;
  estimatedDeliveryAt: string | null;
  deliveredAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShipmentTrackingEventResponse {
  id: number;
  shipmentId: number;
  externalEventId: string | null;
  eventType: string;
  status: ShipmentStatus | string;
  eventTimestamp: string;
  receivedAt: string;
  carrier: string;
  location: string | null;
  description: string | null;
  processingStatus: TrackingProcessingStatus | string;
}

export interface ShipmentHistoryResponse {
  shipment: ShipmentResponse;
  events: ShipmentTrackingEventResponse[];
}
