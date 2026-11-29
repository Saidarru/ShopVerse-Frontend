import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { paymentApi } from '../api/paymentApi';
import { paymentKeys } from '../api/paymentKeys';
import type { PaymentResponse } from '../types/paymentTypes';

interface UsePaymentOptions {
  orderNumber?: string;
  enabled?: boolean;
  refetchInterval?: number | false;
}

/**
 * Query hook for retrieving authoritative payment status by order number.
 */
export function usePayment({ orderNumber, enabled = true, refetchInterval = false }: UsePaymentOptions) {
  return useQuery<PaymentResponse, Error>({
    queryKey: paymentKeys.byOrder(orderNumber || ''),
    queryFn: () => {
      if (!orderNumber) {
        throw new Error('Order number is required to fetch payment details');
      }
      return paymentApi.getPaymentByOrderNumber(orderNumber);
    },
    enabled: Boolean(orderNumber) && enabled,
    refetchInterval,
    staleTime: 5000,
    retry: (failureCount, error) => {
      if (isAxiosError(error) && error.response && error.response.status < 500) {
        return false;
      }
      return failureCount < 1;
    },
  });
}
