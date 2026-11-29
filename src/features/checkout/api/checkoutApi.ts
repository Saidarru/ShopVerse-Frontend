import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  CheckoutRequest,
  CreateOrderRequest,
  OrderResponse,
} from '../types/checkoutTypes';

/**
 * Checkout and Order API Service (Package F5)
 * Communicates exclusively with Spring Cloud Gateway at http://localhost:8080
 */
export const checkoutApi = {
  /**
   * Converts the authenticated customer's active cart into an order via distributed saga.
   * Requires an Idempotency-Key header to ensure at-most-once execution.
   */
  async checkoutCart(
    request: CheckoutRequest,
    idempotencyKey: string
  ): Promise<OrderResponse> {
    const response = await apiClient.post<OrderResponse>(
      API_ENDPOINTS.CART.CHECKOUT,
      request,
      {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      }
    );
    return response.data;
  },

  /**
   * Creates a direct order via Order Service saga.
   * Requires an Idempotency-Key header.
   */
  async createDirectOrder(
    request: CreateOrderRequest,
    idempotencyKey: string
  ): Promise<OrderResponse> {
    const response = await apiClient.post<OrderResponse>(
      API_ENDPOINTS.ORDERS.CREATE,
      request,
      {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      }
    );
    return response.data;
  },

  /**
   * Retrieves order details by order ID.
   * Owner-restricted (or ADMIN).
   */
  async getOrderById(orderId: number): Promise<OrderResponse> {
    const response = await apiClient.get<OrderResponse>(
      API_ENDPOINTS.ORDERS.BY_ID(orderId)
    );
    return response.data;
  },
};
