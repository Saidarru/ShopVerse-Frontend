import type {
  OrderStatus,
  OrderItemResponse,
  OrderResponse,
  OrderAddressSnapshotDto,
} from '@/features/checkout/types/checkoutTypes';

export type {
  OrderStatus,
  OrderItemResponse,
  OrderResponse,
  OrderAddressSnapshotDto,
};

/**
 * Exact mirror of backend com.shopverse.orderservice.dto.PagedResponse<T>
 */
export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

/**
 * Supported backend pagination params for GET /api/v1/orders
 * Note: OrderController accepts only page and size (server sorts by createdAt DESC).
 */
export interface OrderListParams {
  page?: number;
  size?: number;
}

/**
 * Exact mirror of backend com.shopverse.orderservice.dto.CancelOrderRequest
 */
export interface CancelOrderRequest {
  reason?: string;
}
