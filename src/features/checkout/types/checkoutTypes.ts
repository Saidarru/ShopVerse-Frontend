import type { AddressFormData } from '../schemas/addressSchema';

/**
 * ShopVerse Checkout & Order Domain Types (Packages F5, F5.7 & F7)
 * Aligned with backend CartService and OrderService canonical contracts
 * (including B7.1 Price Validation and V8 Immutable Address Snapshots).
 */

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLATION_PENDING'
  | 'CANCELLED';

export interface OrderAddressSnapshotDto {
  sourceAddressId: number | null;
  label: string | null;
  recipientName: string | null;
  phone: string | null;
  line1: string | null;
  line2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  countryCode: string | null;
  formattedAddress: string | null;
}

export interface OrderItemResponse {
  id: number;
  reservationId?: string;
  productId: number;
  productName: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderResponse {
  id: number;
  orderNumber: string;
  userId: number;
  customerEmail: string;
  status: OrderStatus;
  totalAmount: number;
  currency: string;
  shippingAddress: string;
  billingAddress: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemResponse[];
  paymentDeadline: string | null;
  gatewayOrderId: string | null;
  shippingAddressId?: number | null;
  billingAddressId?: number | null;
  shippingAddressSnapshot?: OrderAddressSnapshotDto | null;
  billingAddressSnapshot?: OrderAddressSnapshotDto | null;
}

/**
 * Expected item snapshot submitted during checkout for backend price verification (B7.1)
 */
export interface ExpectedCartItem {
  productId: number;
  quantity: number;
  expectedUnitPrice: number;
}

/**
 * Checkout request converting active shopping cart into an order (Cart Service :8085)
 * Supports saved address IDs (V8) or manual shipping/billing strings.
 */
export interface CheckoutRequest {
  shippingAddress?: string;
  billingAddress?: string;
  shippingAddressId?: number;
  billingAddressId?: number;
  expectedTotalAmount?: number;
  expectedCurrency?: string;
  expectedItems?: ExpectedCartItem[];
}

/**
 * Direct order placement request (Order Service :8084)
 */
export interface CreateOrderRequest {
  items: Array<{ productId: number; quantity: number }>;
  shippingAddress?: string;
  billingAddress?: string;
  shippingAddressId?: number;
  billingAddressId?: number;
  expectedTotalAmount?: number;
  expectedCurrency?: string;
  expectedItems?: ExpectedCartItem[];
}

/**
 * Frontend state representing the customer's chosen checkout shipping/billing addresses
 */
export interface CheckoutAddressSelection {
  mode: 'saved' | 'manual';
  shippingAddressId?: number;
  billingAddressId?: number;
  sameAsShipping: boolean;
  shippingDisplay: string;
  billingDisplay: string;
  manualFormData?: AddressFormData;
}

/**
 * Types of item-level pricing discrepancies returned by B7.1 backend contract
 */
export type PricingChangeType =
  | 'PRICE_INCREASED'
  | 'PRICE_DECREASED'
  | 'QUANTITY_MISMATCH'
  | 'ITEM_MISSING'
  | 'ITEM_UNEXPECTED';

/**
 * Individual item pricing/quantity discrepancy detail from B7.1
 */
export interface PricingItemDiff {
  productId: number;
  productName: string;
  sku?: string;
  requestedQuantity: number;
  expectedQuantity: number;
  expectedUnitPrice: number | null;
  actualUnitPrice: number | null;
  expectedLineTotal: number;
  actualLineTotal: number;
  changeType: PricingChangeType;
}

/**
 * Pricing conflict detail parsed from RFC 7807 409 Conflict problem detail
 */
export interface PricingConflictDetail {
  errorCode: 'CHECKOUT_PRICE_CHANGED' | 'CURRENCY_MISMATCH' | string;
  expectedTotalAmount: number;
  actualTotalAmount: number;
  currency: string;
  changedItems: PricingItemDiff[];
  title?: string;
  detail?: string;
}

export interface CheckoutProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  timestamp?: string;
  correlationId?: string;
  productId?: number;
  requestedQuantity?: number;
  availableStock?: number;
  unavailableProductIds?: number[];
  errors?: Record<string, string>;
  errorCode?: string;
  expectedTotalAmount?: number;
  actualTotalAmount?: number;
  currency?: string;
  changedItems?: PricingItemDiff[];
  addressId?: number;
}
