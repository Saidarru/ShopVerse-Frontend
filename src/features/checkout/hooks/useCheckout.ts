import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cartKeys } from '@/features/cart/api/cartKeys';
import { orderKeys } from '@/features/orders/api/orderKeys';
import { catalogKeys } from '@/features/catalog/api/catalogKeys';
import { checkoutApi } from '../api/checkoutApi';
import { checkoutKeys } from '../api/checkoutKeys';
import type { CheckoutRequest, OrderResponse } from '../types/checkoutTypes';

export interface CheckoutVariables {
  request: CheckoutRequest;
  idempotencyKey: string;
}

/**
 * useCheckout Hook
 * Executes idempotent cart checkout mutation.
 * Upon successful saga completion, invalidates active cart, catalog inventory & order history caches.
 */
export function useCheckout() {
  const queryClient = useQueryClient();

  return useMutation<OrderResponse, Error, CheckoutVariables>({
    mutationFn: ({ request, idempotencyKey }) =>
      checkoutApi.checkoutCart(request, idempotencyKey),
    onSuccess: (order) => {
      // Invalidate cart cache since active cart is now CHECKED_OUT
      queryClient.invalidateQueries({ queryKey: cartKeys.detail() });
      // Invalidate catalog queries so home, search & product details show refreshed stock
      queryClient.invalidateQueries({ queryKey: catalogKeys.all });
      // Pre-seed the order query cache and refresh order history list
      queryClient.setQueryData(checkoutKeys.order(order.id), order);
      queryClient.setQueryData(orderKeys.detail(order.id), order);
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
    },
  });
}
