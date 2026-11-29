import type { CartResponse } from '@/features/cart/types/cartTypes';
import type { ExpectedCartItem } from '../types/checkoutTypes';

export interface CheckoutPriceSnapshot {
  expectedTotalAmount: number;
  expectedCurrency: string;
  expectedItems: ExpectedCartItem[];
}

/**
 * Builds the authoritative customer-reviewed price snapshot from the active CartResponse (B7.1).
 * Extracts available cart items, preserves 2-decimal scale precision, and targets store currency (USD).
 */
export function buildCheckoutPriceSnapshot(cart: CartResponse): CheckoutPriceSnapshot {
  const availableItems = (cart.items || []).filter(
    (item) => item.available && item.unitPrice !== null && item.unitPrice > 0
  );

  const expectedItems: ExpectedCartItem[] = availableItems.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
    expectedUnitPrice: Number(Number(item.unitPrice).toFixed(2)),
  }));

  // Authoritative subtotal from backend CartResponse, formatted to 2 decimal places
  const expectedTotalAmount = Number(Number(cart.subtotal || 0).toFixed(2));

  return {
    expectedTotalAmount,
    expectedCurrency: 'USD',
    expectedItems,
  };
}
