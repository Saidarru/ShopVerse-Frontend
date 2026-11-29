import { useMutation, useQueryClient } from '@tanstack/react-query';
import { paymentApi } from '../api/paymentApi';
import { paymentKeys } from '../api/paymentKeys';
import { checkoutKeys } from '@/features/checkout/api/checkoutKeys';
import type { PaymentResponse, VerifyPaymentRequest } from '../types/paymentTypes';

/**
 * Mutation hook for cryptographically verifying Razorpay payment signatures.
 */
export function useVerifyPayment() {
  const queryClient = useQueryClient();

  return useMutation<PaymentResponse, Error, VerifyPaymentRequest>({
    mutationFn: (request) => paymentApi.verifyPayment(request),
    onSuccess: (data) => {
      // Seed payment cache
      queryClient.setQueryData(paymentKeys.byOrder(data.orderNumber), data);
      if (data.paymentId) {
        queryClient.setQueryData(paymentKeys.byId(data.paymentId), data);
      }
      // Invalidate order cache to refresh confirmed status
      queryClient.invalidateQueries({ queryKey: checkoutKeys.all });
    },
  });
}
