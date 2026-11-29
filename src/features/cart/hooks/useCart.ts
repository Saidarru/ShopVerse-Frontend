import { useContext } from 'react';
import { useQuery, QueryClient, QueryClientContext } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { cartApi } from '../api/cartApi';
import { cartKeys } from '../api/cartKeys';
import type { CartResponse } from '../types/cartTypes';

const fallbackQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      enabled: false,
      retry: false,
    },
  },
});

export const EMPTY_CART: CartResponse = {
  id: null,
  userId: 0,
  status: 'ACTIVE',
  items: [],
  subtotal: 0,
  totalItems: 0,
  createdAt: null,
  updatedAt: null,
};

/**
 * useCart Hook
 * Fetches and caches the authenticated customer's active shopping cart from the Gateway.
 * Automatically disabled when user is unauthenticated to prevent 401 request storms.
 */
export function useCart() {
  const existingClient = useContext(QueryClientContext);
  let isAuthenticated = false;
  let isAuthReady = true;

  try {
    const auth = useAuth();
    isAuthenticated = auth?.isAuthenticated ?? false;
    isAuthReady = auth ? auth.status !== 'LOADING' : true;
  } catch {
    // Graceful fallback when rendered outside AuthProvider (e.g. shallow unit tests)
    isAuthenticated = false;
    isAuthReady = false;
  }

  const query = useQuery(
    {
      queryKey: cartKeys.detail(),
      queryFn: cartApi.getCart,
      enabled: isAuthReady && isAuthenticated,
      staleTime: 30 * 1000, // 30 seconds
      gcTime: 5 * 60 * 1000, // 5 minutes
      retry: (failureCount, error: any) => {
        // Do not retry 401 or 403 errors
        if (error?.response?.status === 401 || error?.response?.status === 403) {
          return false;
        }
        return failureCount < 2;
      },
    },
    existingClient ?? fallbackQueryClient
  );

  return {
    ...query,
    cart: query.data ?? (isAuthenticated ? undefined : EMPTY_CART),
    isEmpty: (query.data?.items?.length ?? 0) === 0,
    totalItems: query.data?.totalItems ?? 0,
    subtotal: query.data?.subtotal ?? 0,
    hasUnavailableItems: query.data?.items?.some((item) => !item.available) ?? false,
    unavailableItems: query.data?.items?.filter((item) => !item.available) ?? [],
  };
}
