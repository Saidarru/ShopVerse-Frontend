/**
 * TanStack Query Key Factory for Logistics & Shipments (Package F7)
 */
export const shipmentKeys = {
  all: ['shipments'] as const,
  byOrder: (orderNumber: string) => [...shipmentKeys.all, 'byOrder', orderNumber] as const,
  byTracking: (trackingNumber: string) =>
    [...shipmentKeys.all, 'byTracking', trackingNumber] as const,
  trackingHistory: (trackingNumber: string) =>
    [...shipmentKeys.all, 'history', trackingNumber] as const,
};
