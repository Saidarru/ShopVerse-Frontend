import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  CancelOrderRequest,
  OrderListParams,
  OrderResponse,
  PagedResponse,
} from '../types/orderTypes';

/**
 * Customer Orders API Service (Package F7)
 * Consumes existing Order Service REST contracts via Gateway (:8080).
 */
export const orderApi = {
  async listOrders(
    params: OrderListParams = { page: 0, size: 10 }
  ): Promise<PagedResponse<OrderResponse>> {
    const response = await apiClient.get<PagedResponse<OrderResponse>>(
      API_ENDPOINTS.ORDERS.LIST,
      {
        params: {
          page: params.page ?? 0,
          size: params.size ?? 10,
        },
      }
    );
    return response.data;
  },

  async getOrderById(orderId: number): Promise<OrderResponse> {
    const response = await apiClient.get<OrderResponse>(
      API_ENDPOINTS.ORDERS.BY_ID(orderId)
    );
    return response.data;
  },

  async cancelOrder(
    orderId: number,
    request?: CancelOrderRequest
  ): Promise<OrderResponse> {
    const body =
      request?.reason && request.reason.trim().length > 0
        ? { reason: request.reason.trim() }
        : undefined;
    const response = await apiClient.post<OrderResponse>(
      API_ENDPOINTS.ORDERS.CANCEL(orderId),
      body
    );
    return response.data;
  },
};
