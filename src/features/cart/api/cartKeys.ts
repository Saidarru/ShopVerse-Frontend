/**
 * TanStack Query Key Factory for Shopping Cart
 * Ensures centralized cache invalidation and query isolation across drawer, header, and pages.
 */
export const cartKeys = {
  all: ['cart'] as const,
  detail: () => [...cartKeys.all, 'detail'] as const,
};
