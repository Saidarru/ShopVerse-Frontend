import { AxiosError } from 'axios';

/**
 * Standard RFC 7807 Problem Detail response structure
 */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  timestamp?: string;
  correlationId?: string;
}

/**
 * Extracts a human-friendly error message from payment API errors.
 */
export function getPaymentErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    // 1. Check for RFC 7807 problem detail response from Gateway or Payment Service
    const data = error.response?.data as ProblemDetail | undefined;
    if (data?.detail && typeof data.detail === 'string' && data.detail.trim().length > 0) {
      return data.detail;
    }
    if (data?.title && typeof data.title === 'string' && data.title.trim().length > 0) {
      return data.title;
    }

    // 2. Map standard HTTP status codes
    const status = error.response?.status;
    if (status === 400) {
      return 'Invalid payment parameters or missing idempotency key. Please verify your order and retry.';
    }
    if (status === 401) {
      return 'Your session has expired. Please sign in again to complete your payment.';
    }
    if (status === 403) {
      return 'You are not authorized to process payment for this order.';
    }
    if (status === 404) {
      return 'Payment or order record not found. Please review your active order in your dashboard.';
    }
    if (status === 409) {
      return 'Payment conflict: this order already has an active or completed transaction.';
    }
    if (status === 500) {
      return 'Payment gateway encountered an unexpected error. Please retry in a moment.';
    }

    // 3. Network or connection errors
    if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      return 'Payment request timed out. Please check your payment status before submitting again.';
    }
    if (!error.response && error.request) {
      return 'Unable to reach the payment gateway. Please check your connection and retry.';
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'An unexpected payment error occurred. Please retry or contact support.';
}

export interface PaymentStatusMeta {
  label: string;
  className: string;
}

const PAYMENT_STATUS_META: Record<string, PaymentStatusMeta> = {
  CREATED: {
    label: 'Session Created',
    className: 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  },
  PENDING: {
    label: 'Pending',
    className: 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  },
  SUCCESS: {
    label: 'Paid',
    className: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  DECLINED: {
    label: 'Declined',
    className: 'border-destructive/35 bg-destructive/10 text-destructive',
  },
  EXPIRED: {
    label: 'Expired',
    className: 'border-destructive/35 bg-destructive/10 text-destructive',
  },
  UNKNOWN: {
    label: 'Status Unknown',
    className: 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  },
  REFUND_PENDING: {
    label: 'Refund Pending',
    className: 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  },
  REFUNDED: {
    label: 'Refunded',
    className: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  REFUND_FAILED: {
    label: 'Refund Failed',
    className: 'border-destructive/35 bg-destructive/10 text-destructive',
  },
};

export function getPaymentStatusMeta(status?: string | null): PaymentStatusMeta {
  const normalized = (status || 'UNKNOWN').toUpperCase();
  return (
    PAYMENT_STATUS_META[normalized] ?? {
      label: normalized.replace(/_/g, ' '),
      className: 'border-border bg-muted text-muted-foreground',
    }
  );
}
