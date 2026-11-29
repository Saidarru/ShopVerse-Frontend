import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { cartApi } from '../api/cartApi';
import { cartKeys } from '../api/cartKeys';
import { parseCartError } from '../utils/cartErrors';
import type { AddToCartRequest, CartResponse } from '../types/cartTypes';

export interface UseAddToCartOptions {
  onSuccess?: (cart: CartResponse) => void;
  onError?: (error: unknown) => void;
  showToast?: boolean;
}

/**
 * useAddToCart Hook
 * Adds a product to the authenticated user's active cart.
 * Updates the TanStack Query cache directly with the authoritative backend CartResponse.
 */
export function useAddToCart(options: UseAddToCartOptions = {}) {
  const queryClient = useQueryClient();
  const { showToast = true, onSuccess, onError } = options;

  return useMutation({
    mutationFn: (request: AddToCartRequest) => cartApi.addItemToCart(request),
    onSuccess: (data) => {
      // Direct cache update with confirmed backend state
      queryClient.setQueryData(cartKeys.detail(), data);

      if (showToast) {
        toast.success('Added to Cart', {
          description: `Active cart now contains ${data.totalItems} item${data.totalItems > 1 ? 's' : ''}.`,
        });
      }

      if (onSuccess) {
        onSuccess(data);
      }
    },
    onError: (error) => {
      const parsed = parseCartError(error);

      if (parsed.isInsufficientStock || parsed.isUnavailableItems) {
        // Invalidate queries so cart state synchronizes with authoritative backend stock
        queryClient.invalidateQueries({ queryKey: cartKeys.detail() });
      }

      if (showToast) {
        if (parsed.isInsufficientStock) {
          toast.error('Insufficient Stock', {
            description: parsed.message,
          });
        } else {
          toast.error('Unable to Add Item', {
            description: parsed.message,
          });
        }
      }

      if (onError) {
        onError(error);
      }
    },
  });
}
