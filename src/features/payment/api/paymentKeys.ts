/**
 * TanStack Query Key Factory for Payment Domain
 */
export const paymentKeys = {
  all: ['payments'] as const,
  byOrder: (orderNumber: string) => [...paymentKeys.all, 'order', orderNumber] as const,
  byId: (paymentId: string | number) => [...paymentKeys.all, 'id', String(paymentId)] as const,
};
