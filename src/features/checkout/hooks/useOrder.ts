import { useQuery } from '@tanstack/react-query';
import { checkoutApi } from '../api/checkoutApi';
import { checkoutKeys } from '../api/checkoutKeys';
import type { OrderResponse } from '../types/checkoutTypes';

/**
 * useOrder Hook
 * Fetches confirmed order details by ID from Order Service.
 */
export function useOrder(
  orderId: number | null | undefined,
  options?: { refetchInterval?: number | false; enabled?: boolean }
) {
  return useQuery<OrderResponse, Error>({
    queryKey: checkoutKeys.order(orderId ?? 0),
    queryFn: () => {
      if (!orderId) throw new Error('Order ID is required');
      return checkoutApi.getOrderById(orderId);
    },
    enabled: Boolean(orderId && orderId > 0 && (options?.enabled ?? true)),
    staleTime: 5000,
    refetchInterval: options?.refetchInterval,
  });
}
