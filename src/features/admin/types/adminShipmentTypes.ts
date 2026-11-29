import type { ShipmentStatus } from '@/features/shipments/types/shipmentTypes';
import type { ShipmentResponse } from '@/features/shipments/types/shipmentTypes';
import type { AdminPagedResponse } from './adminOperationsTypes';

export interface AdminShipmentsQueryParams {
  page?: number;
  size?: number;
  sort?: string;
  q?: string;
  status?: ShipmentStatus | '';
  carrier?: string;
}

export interface AdminCreateShipmentRequest {
  orderNumber: string;
  carrier?: string;
  recipientName?: string;
  shippingAddress?: string;
}

export type AdminShipmentsPageResponse = AdminPagedResponse<ShipmentResponse>;
