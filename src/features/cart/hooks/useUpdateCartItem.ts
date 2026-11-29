import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { cartApi } from '../api/cartApi';
import { cartKeys } from '../api/cartKeys';
import { parseCartError } from '../utils/cartErrors';
import type { CartResponse } from '../types/cartTypes';

export interface UpdateItemParams {
  productId: number;
  quantity: number;
}

export interface UseUpdateCartItemOptions {
  onSuccess?: (cart: CartResponse) => void;
  onError?: (error: unknown) => void;
  showToast?: boolean;
}

/**
 * useUpdateCartItem Hook
 * Replaces item quantity in the active cart.
 * On 409 conflict, notifies the customer and invalidates the cart query to preserve consistency.
 */
export function useUpdateCartItem(options: UseUpdateCartItemOptions = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, onError, showToast = false } = options;

  return useMutation({
    mutationFn: ({ productId, quantity }: UpdateItemParams) =>
      cartApi.updateItemQuantity(productId, { quantity }),
    onSuccess: (data) => {
      // Prior implementation set query data directly
      // queryClient.setQueryData(cartKeys.detail(), data);
      // Replacement: Set query data and invalidate queries for immediate multi-view synchronization
      queryClient.setQueryData(cartKeys.detail(), data);
      queryClient.invalidateQueries({ queryKey: cartKeys.detail() });

      if (showToast) {
        toast.success('Cart Updated', {
          description: 'Item quantity updated successfully.',
        });
      }

      if (onSuccess) {
        onSuccess(data);
      }
    },
    onError: (error) => {
      const parsed = parseCartError(error);

      if (parsed.isInsufficientStock || parsed.isUnavailableItems) {
        toast.error(parsed.isInsufficientStock ? 'Inventory Limit Reached' : 'Item Unavailable', {
          description: parsed.message,
        });
        // Refetch to ensure client state matches backend inventory reality
        queryClient.invalidateQueries({ queryKey: cartKeys.detail() });
      } else {
        toast.error('Unable to Update Quantity', {
          description: parsed.message,
        });
      }

      if (onError) {
        onError(error);
      }
    },
  });
}
