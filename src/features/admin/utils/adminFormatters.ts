export { formatDateTime, formatShortDate } from '@/utils/formatDateTime';
export { formatOrderMoney as formatAdminMoney } from '@/features/orders/utils/orderStatusUtils';

/**
 * Formats integer metrics cleanly without fabricating missing counts.
 */
export function formatAdminCount(value: number | null | undefined): string {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return '—';
  }
  return new Intl.NumberFormat('en-US').format(value);
}

/**
 * Trims and normalizes optional text filters so empty inputs aren't sent as query params.
 */
export function normalizeQueryParam(value?: string | null): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}
