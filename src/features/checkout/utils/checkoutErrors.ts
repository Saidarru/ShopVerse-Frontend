import { isAxiosError } from 'axios';
import type { CheckoutProblemDetail, PricingConflictDetail } from '../types/checkoutTypes';

export interface ParsedCheckoutError {
  isInsufficientStock: boolean;
  isUnavailableItems: boolean;
  isEmptyCart: boolean;
  isIdempotencyConflict: boolean;
  isPricingConflict: boolean;
  isAddressNotFound: boolean;
  isUserServiceUnavailable: boolean;
  missingAddressId?: number;
  pricingConflict?: PricingConflictDetail;
  productId?: number;
  availableStock?: number;
  requestedQuantity?: number;
  unavailableProductIds?: number[];
  fieldErrors?: Record<string, string>;
  message: string;
}

const BASE_FLAGS = {
  isInsufficientStock: false,
  isUnavailableItems: false,
  isEmptyCart: false,
  isIdempotencyConflict: false,
  isPricingConflict: false,
  isAddressNotFound: false,
  isUserServiceUnavailable: false,
} as const;

/**
 * Extracts and normalizes RFC 7807 problem details from checkout/order errors.
 * Integrates B7.1 price validation conflicts and V8 address resolution errors.
 */
export function parseCheckoutError(error: unknown): ParsedCheckoutError {
  if (!isAxiosError(error) || !error.response) {
    const message =
      error instanceof Error
        ? error.message
        : 'Checkout failed. Please check your network and try again.';
    return {
      ...BASE_FLAGS,
      message,
    };
  }

  const { status, data } = error.response;
  const problem = (data || {}) as CheckoutProblemDetail;

  // 1. HTTP 409 Pricing Conflict (Package B7.1: CHECKOUT_PRICE_CHANGED / CURRENCY_MISMATCH)
  const isPricing =
    status === 409 &&
    (problem.errorCode === 'CHECKOUT_PRICE_CHANGED' ||
      problem.errorCode === 'CURRENCY_MISMATCH' ||
      problem.type === 'https://api.shopverse.com/errors/pricing-conflict' ||
      problem.title === 'Checkout Pricing Conflict' ||
      (Array.isArray(problem.changedItems) && problem.changedItems.length > 0));

  if (isPricing) {
    const isCurrencyMismatch = problem.errorCode === 'CURRENCY_MISMATCH';
    const pricingConflict: PricingConflictDetail = {
      errorCode: problem.errorCode || 'CHECKOUT_PRICE_CHANGED',
      expectedTotalAmount: Number(problem.expectedTotalAmount ?? 0),
      actualTotalAmount: Number(problem.actualTotalAmount ?? 0),
      currency: problem.currency || 'USD',
      changedItems: Array.isArray(problem.changedItems) ? problem.changedItems : [],
      title: problem.title,
      detail: problem.detail,
    };

    const message =
      problem.detail ||
      (isCurrencyMismatch
        ? `Currency mismatch: expected ${pricingConflict.currency} but store currency is USD.`
        : 'Catalogue prices changed after your review. Please review the updated prices before placing your order.');

    return {
      ...BASE_FLAGS,
      isPricingConflict: true,
      pricingConflict,
      message,
    };
  }

  // 2. HTTP 409 Insufficient Stock / Inventory Reservation Failed
  // Retired: Raw backend JSON string or exception could leak into user-facing alert
  // if (
  //   status === 409 &&
  //   (problem.availableStock !== undefined ||
  //     problem.title === 'Insufficient Stock' ||
  //     (problem.detail && problem.detail.toLowerCase().includes('insufficient stock')))
  // ) {
  //   const available = problem.availableStock ?? 0;
  //   const requested = problem.requestedQuantity ?? 1;
  //   const message =
  //     problem.detail ||
  //     (available > 0
  //       ? `Insufficient stock available (${available} units remaining). Please update your cart.`
  //       : 'One or more items in your cart are currently out of stock.');
  // Replacement below: Production sanitization preventing raw ProblemDetails JSON and backend stack leakage
  if (
    status === 409 &&
    (problem.availableStock !== undefined ||
      problem.title === 'Insufficient Stock' ||
      problem.title === 'Inventory Reservation Failed' ||
      (problem.detail && problem.detail.toLowerCase().includes('insufficient stock')) ||
      (problem.detail && problem.detail.toLowerCase().includes('inventory reservation failed')))
  ) {
    const available = problem.availableStock ?? 0;
    const requested = problem.requestedQuantity ?? 1;
    let message = problem.detail;
    if (
      !message ||
      message.trim().startsWith('{') ||
      message.includes('"title":') ||
      message.includes('"type":') ||
      message.toLowerCase().includes('failed to reserve inventory:') ||
      message.toLowerCase().includes('exception')
    ) {
      message =
        available === 0
          ? 'This item is currently out of stock. Please update your cart before placing the order.'
          : 'The available quantity has changed. Please review your cart and update the quantity.';
    }

    return {
      ...BASE_FLAGS,
      isInsufficientStock: true,
      productId: problem.productId,
      availableStock: available,
      requestedQuantity: requested,
      message,
    };
  }

  // 3. HTTP 409 Cart Contains Unavailable Items
  if (
    status === 409 &&
    (problem.unavailableProductIds !== undefined ||
      problem.title === 'Cart Contains Unavailable Items' ||
      (problem.detail && problem.detail.toLowerCase().includes('unavailable items')))
  ) {
    return {
      ...BASE_FLAGS,
      isUnavailableItems: true,
      unavailableProductIds: problem.unavailableProductIds,
      message:
        problem.detail ||
        'Your cart contains unavailable or inactive items. Please remove them before checking out.',
    };
  }

  // 4. HTTP 409 Idempotency or Order State Conflict
  if (status === 409) {
    return {
      ...BASE_FLAGS,
      isIdempotencyConflict: true,
      message:
        problem.detail ||
        'A conflicting order request is already processing or has completed. Please review your order history.',
    };
  }

  // 5. HTTP 404 Saved Address Missing / Invalid Ownership (V8)
  if (
    status === 404 &&
    (problem.type?.includes('address-not-found') ||
      problem.title === 'Address Not Found' ||
      problem.addressId !== undefined ||
      (problem.detail && problem.detail.toLowerCase().includes('address')))
  ) {
    return {
      ...BASE_FLAGS,
      isAddressNotFound: true,
      missingAddressId: problem.addressId,
      message:
        problem.detail ||
        'The selected saved address is no longer available. Please choose another saved address or enter a delivery address manually.',
    };
  }

  // 6. HTTP 503 User Service Unavailable during checkout address resolution (V8)
  if (
    status === 503 &&
    (problem.type?.includes('user-service-unavailable') ||
      problem.title === 'User Service Unavailable' ||
      (problem.detail && problem.detail.toLowerCase().includes('address')))
  ) {
    return {
      ...BASE_FLAGS,
      isUserServiceUnavailable: true,
      message:
        problem.detail ||
        'Address verification service is temporarily unavailable. Please retry or enter a one-time manual delivery address.',
    };
  }

  // 7. HTTP 400 Empty Cart
  if (
    status === 400 &&
    (problem.title === 'Empty Cart' ||
      (problem.detail && problem.detail.toLowerCase().includes('empty cart')))
  ) {
    return {
      ...BASE_FLAGS,
      isEmptyCart: true,
      message: problem.detail || 'Your cart is empty. Add products before checking out.',
    };
  }

  // 8. HTTP 400 Validation Errors
  if (status === 400) {
    return {
      ...BASE_FLAGS,
      fieldErrors: problem.errors,
      message:
        problem.detail ||
        problem.title ||
        'Invalid checkout request. Please verify the shipping address.',
    };
  }

  // 8.5. HTTP 401 Session Expiration: Never leak raw "Token has expired" or JWT exceptions
  if (status === 401 || (problem.detail && problem.detail.toLowerCase().includes('token'))) {
    return {
      ...BASE_FLAGS,
      message: 'Your session has expired. Please sign in to complete checkout.',
    };
  }

  // 9. Generic RFC 7807 Detail or Fallback
  return {
    ...BASE_FLAGS,
    message:
      problem.detail ||
      problem.title ||
      'An unexpected error occurred during checkout. Please try again.',
  };
}
