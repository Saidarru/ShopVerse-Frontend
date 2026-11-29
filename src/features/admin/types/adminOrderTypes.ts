import type { OrderResponse, OrderStatus } from '@/features/orders/types/orderTypes';
import type { ShipmentResponse } from '@/features/shipments/types/shipmentTypes';
import type { AdminPagedResponse } from './adminOperationsTypes';

export interface AdminSagaSummaryDto {
  sagaId: string;
  orderNumber: string;
  userId: number;
  state: string | null;
  retryCount: number | null;
  lastError: string | null;
  paymentDeadline: string | null;
  paymentId: string | null;
  updatedAt: string | null;
}

export interface AdminRefundOutboxDto {
  id: number;
  orderNumber: string;
  paymentId: string;
  refundIdempotencyKey: string;
  amount: number;
  currency: string;
  status: string;
  retryCount: number;
  nextRetryAt: string | null;
  processedAt: string | null;
  createdAt: string;
  lastError: string | null;
}

export interface AdminOrderDetailResponse {
  order: OrderResponse;
  saga: AdminSagaSummaryDto | null;
  shipment: ShipmentResponse | null;
  refundOutbox: AdminRefundOutboxDto[];
}

export interface AdminOrdersQueryParams {
  page?: number;
  size?: number;
  sort?: string;
  q?: string;
  status?: OrderStatus | '';
  userId?: string;
  from?: string;
  to?: string;
}

export interface AdminReasonRequest {
  reason: string;
}

export type AdminOrdersPageResponse = AdminPagedResponse<OrderResponse>;
