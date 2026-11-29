import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { cartApi } from '../api/cartApi';
import { cartKeys } from '../api/cartKeys';
import { parseCartError } from '../utils/cartErrors';
import type { CartResponse } from '../types/cartTypes';

export interface UseRemoveCartItemOptions {
  onSuccess?: (cart: CartResponse) => void;
  onError?: (error: unknown) => void;
}

/**
 * useRemoveCartItem Hook
 * Removes a product completely from the user's active shopping cart.
 */
export function useRemoveCartItem(options: UseRemoveCartItemOptions = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, onError } = options;

  return useMutation({
    mutationFn: (productId: number) => cartApi.removeItemFromCart(productId),
    onSuccess: (data) => {
      // Prior implementation only set query data directly
      // queryClient.setQueryData(cartKeys.detail(), data);
      // Replacement: Set query data with authoritative backend response and immediately invalidate so all active subscribers (e.g. ProductDetailPage, CartDrawer, Header) refresh synchronously
      queryClient.setQueryData(cartKeys.detail(), data);
      queryClient.invalidateQueries({ queryKey: cartKeys.detail() });
      toast.info('Item Removed', {
        description: 'The item was removed from your active cart.',
      });

      if (onSuccess) {
        onSuccess(data);
      }
    },
    onError: (error) => {
      const parsed = parseCartError(error);
      toast.error('Unable to Remove Item', {
        description: parsed.message,
      });

      if (onError) {
        onError(error);
      }
    },
  });
}
