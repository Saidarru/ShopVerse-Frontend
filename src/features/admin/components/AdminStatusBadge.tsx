import React from 'react';
import { getOrderStatusMeta } from '@/features/orders/utils/orderStatusUtils';
import { getPaymentStatusMeta } from '@/features/payment/utils/paymentErrors';
import { getShipmentStatusMeta } from '@/features/shipments/utils/shipmentStatusUtils';
import { cn } from '@/utils/cn';

export type AdminBadgeDomain =
  | 'userStatus'
  | 'userRole'
  | 'productStatus'
  | 'stockState'
  | 'orderStatus'
  | 'paymentStatus'
  | 'shipmentStatus'
  | 'outboxStatus'
  | 'trackingProcessingStatus'
  | 'sagaStatus';

export interface AdminStatusBadgeProps {
  domain: AdminBadgeDomain;
  value?: string | null;
  stockQuantity?: number;
  lowStockThreshold?: number;
  className?: string;
}

interface ResolvedBadge {
  label: string;
  toneClassName: string;
}

const TONE_MAP = {
  emerald: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  sky: 'border-sky-300 bg-sky-50 text-sky-900',
  indigo: 'border-indigo-300 bg-indigo-50 text-indigo-900',
  amber: 'border-amber-300 bg-amber-50 text-amber-900',
  orange: 'border-orange-300 bg-orange-50 text-orange-900',
  rose: 'border-rose-300 bg-rose-50 text-rose-900',
  slate: 'border-slate-300 bg-slate-100 text-slate-800',
  violet: 'border-violet-300 bg-violet-50 text-violet-900',
} as const;

const USER_STATUS_STYLES: Record<string, ResolvedBadge> = {
  ACTIVE: { label: 'Active', toneClassName: TONE_MAP.emerald },
  INACTIVE: { label: 'Inactive', toneClassName: TONE_MAP.slate },
  SUSPENDED: { label: 'Suspended', toneClassName: TONE_MAP.amber },
  DEACTIVATED: { label: 'Deactivated', toneClassName: TONE_MAP.orange },
  DELETED: { label: 'Deleted', toneClassName: TONE_MAP.rose },
};

const USER_ROLE_STYLES: Record<string, ResolvedBadge> = {
  ADMIN: { label: 'ADMIN', toneClassName: TONE_MAP.violet },
  ROLE_ADMIN: { label: 'ADMIN', toneClassName: TONE_MAP.violet },
  USER: { label: 'USER', toneClassName: TONE_MAP.sky },
  ROLE_USER: { label: 'USER', toneClassName: TONE_MAP.sky },
  CUSTOMER: { label: 'CUSTOMER', toneClassName: TONE_MAP.sky },
  SUPPORT: { label: 'SUPPORT', toneClassName: TONE_MAP.indigo },
  SERVICE: { label: 'SERVICE', toneClassName: TONE_MAP.slate },
};

const PRODUCT_STATUS_STYLES: Record<string, ResolvedBadge> = {
  ACTIVE: { label: 'Active', toneClassName: TONE_MAP.emerald },
  INACTIVE: { label: 'Inactive', toneClassName: TONE_MAP.slate },
};

const ORDER_TONES: Record<string, keyof typeof TONE_MAP> = {
  PENDING_PAYMENT: 'amber',
  CONFIRMED: 'emerald',
  PROCESSING: 'sky',
  SHIPPED: 'indigo',
  DELIVERED: 'emerald',
  CANCELLATION_PENDING: 'orange',
  CANCELLED: 'rose',
};

const PAYMENT_TONES: Record<string, keyof typeof TONE_MAP> = {
  CREATED: 'sky',
  PENDING: 'amber',
  SUCCESS: 'emerald',
  DECLINED: 'rose',
  EXPIRED: 'rose',
  UNKNOWN: 'amber',
  REFUND_PENDING: 'sky',
  REFUNDED: 'indigo',
  REFUND_FAILED: 'rose',
};

const SHIPMENT_TONES: Record<string, keyof typeof TONE_MAP> = {
  PENDING: 'slate',
  READY_FOR_PICKUP: 'sky',
  PICKED_UP: 'indigo',
  IN_TRANSIT: 'indigo',
  OUT_FOR_DELIVERY: 'amber',
  DELIVERED: 'emerald',
  DELIVERY_FAILED: 'rose',
  RETURN_INITIATED: 'orange',
  RETURNED: 'rose',
  CANCELLED: 'rose',
};

const OUTBOX_TONES: Record<string, keyof typeof TONE_MAP> = {
  PENDING: 'amber',
  PROCESSING: 'sky',
  SENT: 'emerald',
  COMPLETED: 'emerald',
  FAILED: 'rose',
  EXHAUSTED: 'rose',
};

const TRACKING_PROCESSING_STYLES: Record<string, ResolvedBadge> = {
  PROCESSED: { label: 'Processed', toneClassName: TONE_MAP.emerald },
  DUPLICATE: { label: 'Duplicate Ignored', toneClassName: TONE_MAP.slate },
  IGNORED_OUT_OF_ORDER: { label: 'Out of Order', toneClassName: TONE_MAP.amber },
  REJECTED_INVALID: { label: 'Rejected Invalid', toneClassName: TONE_MAP.rose },
};

const SAGA_TONES: Record<string, keyof typeof TONE_MAP> = {
  COMPLETED: 'emerald',
  FAILED: 'rose',
  COMPENSATION_FAILED: 'rose',
  COMPENSATED: 'orange',
  COMPENSATING: 'amber',
  STARTED: 'sky',
  RESERVING_INVENTORY: 'sky',
  INVENTORY_RESERVED: 'sky',
  PAYMENT_PROCESSING: 'amber',
  AWAITING_PAYMENT: 'amber',
  CONFIRMING_ORDER: 'indigo',
};

function resolveBadge(
  domain: AdminBadgeDomain,
  value?: string | null,
  stockQuantity?: number,
  lowStockThreshold = 10
): ResolvedBadge {
  if (domain === 'stockState') {
    const qty = typeof stockQuantity === 'number' ? stockQuantity : 0;
    if (qty <= 0) {
      return { label: 'Out of Stock', toneClassName: TONE_MAP.rose };
    }
    if (qty <= lowStockThreshold) {
      return { label: `Low Stock (${qty})`, toneClassName: TONE_MAP.amber };
    }
    return { label: `In Stock (${qty})`, toneClassName: TONE_MAP.emerald };
  }

  const normalized = (value || 'UNKNOWN').trim().toUpperCase();

  if (domain === 'userStatus') {
    return (
      USER_STATUS_STYLES[normalized] ?? {
        label: normalized.replace(/_/g, ' '),
        toneClassName: TONE_MAP.slate,
      }
    );
  }

  if (domain === 'userRole') {
    return (
      USER_ROLE_STYLES[normalized] ?? {
        label: normalized,
        toneClassName: TONE_MAP.slate,
      }
    );
  }

  if (domain === 'productStatus') {
    return (
      PRODUCT_STATUS_STYLES[normalized] ?? {
        label: normalized.replace(/_/g, ' '),
        toneClassName: TONE_MAP.slate,
      }
    );
  }

  if (domain === 'orderStatus') {
    const meta = getOrderStatusMeta(normalized);
    return {
      label: meta.label,
      toneClassName: TONE_MAP[ORDER_TONES[normalized] ?? 'slate'],
    };
  }

  if (domain === 'paymentStatus') {
    const meta = getPaymentStatusMeta(normalized);
    return {
      label: meta.label,
      toneClassName: TONE_MAP[PAYMENT_TONES[normalized] ?? 'slate'],
    };
  }

  if (domain === 'shipmentStatus') {
    const meta = getShipmentStatusMeta(normalized);
    return {
      label: meta.label,
      toneClassName: TONE_MAP[SHIPMENT_TONES[normalized] ?? 'slate'],
    };
  }

  if (domain === 'outboxStatus') {
    return {
      label: normalized.replace(/_/g, ' '),
      toneClassName: TONE_MAP[OUTBOX_TONES[normalized] ?? 'slate'],
    };
  }

  if (domain === 'trackingProcessingStatus') {
    return (
      TRACKING_PROCESSING_STYLES[normalized] ?? {
        label: normalized.replace(/_/g, ' '),
        toneClassName: TONE_MAP.slate,
      }
    );
  }

  return {
    label: normalized.replace(/_/g, ' '),
    toneClassName: TONE_MAP[SAGA_TONES[normalized] ?? 'slate'],
  };
}

export const AdminStatusBadge: React.FC<AdminStatusBadgeProps> = ({
  domain,
  value,
  stockQuantity,
  lowStockThreshold = 10,
  className,
}) => {
  const { label, toneClassName } = resolveBadge(domain, value, stockQuantity, lowStockThreshold);

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap',
        toneClassName,
        className
      )}
    >
      {label}
    </span>
  );
};
