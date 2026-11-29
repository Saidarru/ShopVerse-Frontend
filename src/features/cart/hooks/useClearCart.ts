import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { cartApi } from '../api/cartApi';
import { cartKeys } from '../api/cartKeys';
import { parseCartError } from '../utils/cartErrors';
import type { CartResponse } from '../types/cartTypes';

export interface UseClearCartOptions {
  onSuccess?: (cart: CartResponse) => void;
  onError?: (error: unknown) => void;
}

/**
 * useClearCart Hook
 * Removes all items from the user's active shopping cart.
 */
export function useClearCart(options: UseClearCartOptions = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, onError } = options;

  return useMutation({
    mutationFn: () => cartApi.clearCart(),
    onSuccess: (data) => {
      // Prior implementation only set query data directly
      // queryClient.setQueryData(cartKeys.detail(), data);
      // Replacement: Set query data and immediately invalidate to synchronize all active components
      queryClient.setQueryData(cartKeys.detail(), data);
      queryClient.invalidateQueries({ queryKey: cartKeys.detail() });
      toast.info('Cart Cleared', {
        description: 'All items have been removed from your shopping cart.',
      });

      if (onSuccess) {
        onSuccess(data);
      }
    },
    onError: (error) => {
      const parsed = parseCartError(error);
      toast.error('Unable to Clear Cart', {
        description: parsed.message,
      });

      if (onError) {
        onError(error);
      }
    },
  });
}
