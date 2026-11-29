/**
 * TanStack Query Key Factory for Checkout and Orders
 */
export const checkoutKeys = {
  all: ['checkout'] as const,
  orders: () => [...checkoutKeys.all, 'orders'] as const,
  order: (id: number) => [...checkoutKeys.orders(), id] as const,
};
