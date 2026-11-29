import { useMutation, useQueryClient } from '@tanstack/react-query';
import { paymentApi } from '../api/paymentApi';
import { paymentKeys } from '../api/paymentKeys';
import { checkoutKeys } from '@/features/checkout/api/checkoutKeys';
import type {
  PaymentResponse,
  ProcessPaymentRequest,
} from '../types/paymentTypes';

export interface ProcessPaymentVariables {
  request: ProcessPaymentRequest;
  idempotencyKey: string;
  outcomeOverride?: string;
}

/**
 * Mutation hook for initiating idempotent payment processing.
 */
export function useProcessPayment() {
  const queryClient = useQueryClient();

  return useMutation<PaymentResponse, Error, ProcessPaymentVariables>({
    mutationFn: ({ request, idempotencyKey, outcomeOverride }) =>
      paymentApi.processPayment(request, idempotencyKey, outcomeOverride),
    onSuccess: (data) => {
      // Seed payment cache for instant lookup
      queryClient.setQueryData(paymentKeys.byOrder(data.orderNumber), data);
      if (data.paymentId) {
        queryClient.setQueryData(paymentKeys.byId(data.paymentId), data);
      }
      // Invalidate order cache so UI pulls updated order status (e.g. PENDING_PAYMENT -> CONFIRMED)
      queryClient.invalidateQueries({ queryKey: checkoutKeys.all });
    },
  });
}
