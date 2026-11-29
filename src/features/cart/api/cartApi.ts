import { apiClient } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  AddToCartRequest,
  CartResponse,
  UpdateCartItemRequest,
} from '../types/cartTypes';

/**
 * Shopping Cart API Service
 * Interacts exclusively with Spring Cloud Gateway at http://localhost:8080/api/v1/cart/**
 * Requires authenticated customer Bearer token (attached automatically via Axios interceptor).
 */
export const cartApi = {
  /**
   * Retrieves the current user's active shopping cart with live catalogue pricing and stock.
   */
  getCart: async (): Promise<CartResponse> => {
    const response = await apiClient.get<CartResponse>(API_ENDPOINTS.CART.GET);
    return response.data;
  },

  /**
   * Adds an item to the user's active cart or updates quantity if item already exists.
   */
  addItemToCart: async (request: AddToCartRequest): Promise<CartResponse> => {
    // Retired: Unflagged POST was treated by interceptor as non-replayable on 401 token refresh
    // const response = await apiClient.post<CartResponse>(
    //   API_ENDPOINTS.CART.ADD_ITEM,
    //   request
    // );
    // Replacement below: Explicitly flag retrySafe: true so 401 expired token triggers silent refresh and safe replay
    const response = await apiClient.post<CartResponse>(
      API_ENDPOINTS.CART.ADD_ITEM,
      request,
      { retrySafe: true }
    );
    return response.data;
  },

  /**
   * Replaces the quantity of an existing line item in the active cart.
   */
  updateItemQuantity: async (
    productId: number,
    request: UpdateCartItemRequest
  ): Promise<CartResponse> => {
    const response = await apiClient.put<CartResponse>(
      API_ENDPOINTS.CART.UPDATE_ITEM(productId),
      request
    );
    return response.data;
  },

  /**
   * Removes a specific product entirely from the user's active cart.
   */
  removeItemFromCart: async (productId: number): Promise<CartResponse> => {
    const response = await apiClient.delete<CartResponse>(
      API_ENDPOINTS.CART.REMOVE_ITEM(productId)
    );
    return response.data;
  },

  /**
   * Clears all items from the user's active cart.
   */
  clearCart: async (): Promise<CartResponse> => {
    const response = await apiClient.delete<CartResponse>(
      API_ENDPOINTS.CART.CLEAR
    );
    return response.data;
  },
};
