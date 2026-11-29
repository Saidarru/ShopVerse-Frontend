/**
 * Shopping Cart Domain Types
 * Matching canonical backend contract from Cart Service (port 8085 via Gateway 8080)
 */

export type CartStatus = 'ACTIVE' | 'CHECKED_OUT' | 'ABANDONED';

export interface CartItemResponse {
  /** Database primary key of the cart item */
  id: number;
  /** Product primary key ID */
  productId: number;
  /** Product display name from catalogue (null when product is deleted or not found) */
  productName: string | null;
  /** Product SKU identifier (null when product is deleted or not found) */
  sku: string | null;
  /**
   * Authoritative unit price from catalogue in USD.
   * Null when product is inactive or deleted (never 0.00 to avoid implying free item).
   */
  unitPrice: number | null;
  /** Quantity of the product in the cart */
  quantity: number;
  /**
   * Calculated line total (unitPrice * quantity) in USD.
   * Null when product is unavailable.
   */
  lineTotal: number | null;
  /** Physical available inventory count in catalogue */
  availableStock: number | null;
  /** Product catalogue status (e.g. 'ACTIVE', 'INACTIVE', 'DELETED', 'NOT_FOUND') */
  productStatus: string;
  /** Whether the item is currently valid and available for checkout */
  available: boolean;
  /** Human-readable explanation if item is unavailable */
  unavailableReason: string | null;
}

export interface CartResponse {
  /** Cart database primary key ID (null for freshly initialized empty carts) */
  id: number | null;
  /** Owning customer user ID */
  userId: number;
  /** Lifecycle status of the cart */
  status: CartStatus;
  /** List of line items currently in the cart */
  items: CartItemResponse[];
  /** Authoritative subtotal of all available items in cart (USD) */
  subtotal: number;
  /** Total count of all available individual items in cart */
  totalItems: number;
  /** ISO timestamp when cart was created */
  createdAt: string | null;
  /** ISO timestamp when cart was last updated */
  updatedAt: string | null;
}

export interface AddToCartRequest {
  productId: number;
  quantity: number;
}

export interface UpdateCartItemRequest {
  quantity: number;
}

export interface InsufficientStockProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  productId?: number;
  requestedQuantity?: number;
  availableStock?: number;
  unavailableProductIds?: number[];
  timestamp?: string;
}
