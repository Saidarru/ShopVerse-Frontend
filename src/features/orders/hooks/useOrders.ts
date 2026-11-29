import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { catalogKeys } from '@/features/catalog/api/catalogKeys';
import { checkoutKeys } from '@/features/checkout/api/checkoutKeys';
import { shipmentKeys } from '@/features/shipments/api/shipmentKeys';
import { orderApi } from '../api/orderApi';
import { orderKeys } from '../api/orderKeys';
import type {
  CancelOrderRequest,
  OrderListParams,
  OrderResponse,
  PagedResponse,
} from '../types/orderTypes';

export function useOrdersList(params: OrderListParams = { page: 0, size: 10 }) {
  const normalizedParams = {
    page: params.page ?? 0,
    size: params.size ?? 10,
  };

  return useQuery<PagedResponse<OrderResponse>, Error>({
    queryKey: orderKeys.list(normalizedParams),
    queryFn: () => orderApi.listOrders(normalizedParams),
    staleTime: 15_000,
  });
}

export function useOrderDetails(
  orderId: number | null | undefined,
  options?: { enabled?: boolean; refetchInterval?: number | false }
) {
  return useQuery<OrderResponse, Error>({
    queryKey: orderKeys.detail(orderId ?? 0),
    queryFn: () => {
      if (!orderId || orderId <= 0) {
        throw new Error('Valid numeric order ID is required');
      }
      return orderApi.getOrderById(orderId);
    },
    enabled: Boolean(orderId && orderId > 0 && (options?.enabled ?? true)),
    staleTime: 5_000,
    refetchInterval: options?.refetchInterval,
    retry: (failureCount, error) => {
      if (isAxiosError(error) && error.response && error.response.status < 500) {
        return false;
      }
      return failureCount < 1;
    },
  });
}

export interface CancelOrderVariables {
  orderId: number;
  request?: CancelOrderRequest;
}

export function useCancelOrder() {
  const queryClient = useQueryClient();

  return useMutation<OrderResponse, Error, CancelOrderVariables>({
    mutationFn: ({ orderId, request }) => orderApi.cancelOrder(orderId, request),
    onSuccess: (updatedOrder) => {
      queryClient.setQueryData(orderKeys.detail(updatedOrder.id), updatedOrder);
      queryClient.setQueryData(checkoutKeys.order(updatedOrder.id), updatedOrder);
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: shipmentKeys.byOrder(updatedOrder.orderNumber),
      });
      queryClient.invalidateQueries({ queryKey: shipmentKeys.all });
      queryClient.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });
}
