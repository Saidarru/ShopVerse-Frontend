import { isShipmentBlockingCancellation } from '@/features/shipments/utils/shipmentStatusUtils';
import type { OrderStatus } from '../types/orderTypes';

export interface OrderStatusMeta {
  label: string;
  badgeClassName: string;
  isCancellableState: boolean;
  isTerminal: boolean;
}

const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  PENDING_PAYMENT: {
    label: 'Awaiting Payment',
    badgeClassName:
      'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300',
    isCancellableState: true,
    isTerminal: false,
  },
  CONFIRMED: {
    label: 'Confirmed',
    badgeClassName:
      'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    isCancellableState: true,
    isTerminal: false,
  },
  PROCESSING: {
    label: 'Processing',
    badgeClassName:
      'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    isCancellableState: false,
    isTerminal: false,
  },
  SHIPPED: {
    label: 'Shipped',
    badgeClassName:
      'border-brand-indigo/35 bg-brand-indigo/10 text-brand-indigo dark:text-brand-cyan',
    isCancellableState: false,
    isTerminal: false,
  },
  DELIVERED: {
    label: 'Delivered',
    badgeClassName:
      'border-emerald-500/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200',
    isCancellableState: false,
    isTerminal: true,
  },
  CANCELLATION_PENDING: {
    label: 'Cancellation Pending',
    badgeClassName:
      'border-orange-500/35 bg-orange-500/10 text-orange-800 dark:text-orange-300',
    isCancellableState: false,
    isTerminal: false,
  },
  CANCELLED: {
    label: 'Cancelled',
    badgeClassName: 'border-destructive/35 bg-destructive/10 text-destructive',
    isCancellableState: false,
    isTerminal: true,
  },
};

export function getOrderStatusMeta(status?: string | null): OrderStatusMeta {
  const normalized = (status || 'UNKNOWN').toUpperCase() as OrderStatus;
  if (normalized in ORDER_STATUS_META) {
    return ORDER_STATUS_META[normalized];
  }
  return {
    label: normalized.replace(/_/g, ' '),
    badgeClassName: 'border-border bg-muted text-muted-foreground',
    isCancellableState: false,
    isTerminal: false,
  };
}

/**
 * Evaluates backend OrderServiceImpl.cancelOrder() eligibility:
 * Only PENDING_PAYMENT or CONFIRMED orders whose shipment has NOT moved past pre-dispatch stages
 * can be cancelled by the customer.
 */
export function canCustomerCancelOrder(
  orderStatus?: string | null,
  shipmentStatus?: string | null
): boolean {
  const normalized = (orderStatus || '').toUpperCase();
  if (normalized !== 'PENDING_PAYMENT' && normalized !== 'CONFIRMED') {
    return false;
  }
  return !isShipmentBlockingCancellation(shipmentStatus);
}

/**
 * Formats an authoritative monetary amount returned by backend Order Service using currency.
 */
export function formatOrderMoney(
  amount: number | null | undefined,
  currency = 'USD'
): string {
  const safeAmount = typeof amount === 'number' && !Number.isNaN(amount) ? amount : 0;
  const normalizedCurrency =
    currency && /^[A-Z]{3}$/.test(currency.toUpperCase())
      ? currency.toUpperCase()
      : 'USD';

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: normalizedCurrency,
    }).format(safeAmount);
  } catch {
    return `${normalizedCurrency} ${safeAmount.toFixed(2)}`;
  }
}
