import { isAxiosError } from 'axios';
import type { InsufficientStockProblemDetail } from '../types/cartTypes';

export interface ParsedCartError {
  isInsufficientStock: boolean;
  isUnavailableItems: boolean;
  productId?: number;
  availableStock?: number;
  requestedQuantity?: number;
  unavailableProductIds?: number[];
  message: string;
}

/**
 * Extracts RFC 7807 problem details from cart errors, specifically handling
 * HTTP 409 InsufficientStockException and HTTP 409 CartUnavailableItemsException.
 */
export function parseCartError(error: unknown): ParsedCartError {
  if (!isAxiosError(error) || !error.response) {
    const message = error instanceof Error ? error.message : 'Cart operation failed. Please try again.';
    return {
      isInsufficientStock: false,
      isUnavailableItems: false,
      message,
    };
  }

  const { status, data } = error.response;
  const problem = (data || {}) as InsufficientStockProblemDetail;

  // 1. HTTP 409 Insufficient Stock (or Inventory Reservation Failed)
  // Retired: Raw detail or unformatted stock message
  // if (status === 409 && (problem.availableStock !== undefined || problem.title === 'Insufficient Stock')) {
  //   const available = problem.availableStock ?? 0;
  //   const requested = problem.requestedQuantity ?? 1;
  //   const message =
  //     problem.detail ||
  //     (available > 0
  //       ? `Only ${available} unit${available > 1 ? 's' : ''} available. You requested ${requested}.`
  //       : 'This item is currently out of stock.');
  // Replacement below: Production customer-friendly stock message preventing raw backend JSON exposure
  if (
    status === 409 &&
    (problem.availableStock !== undefined ||
      problem.title === 'Insufficient Stock' ||
      problem.title === 'Inventory Reservation Failed' ||
      (problem.detail && problem.detail.toLowerCase().includes('insufficient stock')))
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
          : (available > 0 && requested > available
              ? `Only ${available} unit${available > 1 ? 's' : ''} available. You requested ${requested}.`
              : 'The available quantity has changed. Please review your cart and update the quantity.');
    }

    return {
      isInsufficientStock: true,
      isUnavailableItems: false,
      productId: problem.productId,
      availableStock: available,
      requestedQuantity: requested,
      message,
    };
  }

  // 2. HTTP 409 Cart Contains Unavailable Items
  if (status === 409 && (problem.unavailableProductIds !== undefined || problem.title === 'Cart Contains Unavailable Items')) {
    return {
      isInsufficientStock: false,
      isUnavailableItems: true,
      unavailableProductIds: problem.unavailableProductIds,
      message:
        problem.detail ||
        'Your cart contains unavailable items that must be removed before proceeding.',
    };
  }

  // 3. HTTP 401 Session Expiration Protection: Never expose raw "Token has expired" or JWT exceptions
  if (status === 401 || (problem.detail && problem.detail.toLowerCase().includes('token'))) {
    return {
      isInsufficientStock: false,
      isUnavailableItems: false,
      message: 'Your session has expired. Please sign in to modify your shopping cart.',
    };
  }

  const message =
    problem.detail ||
    problem.title ||
    (status === 404
      ? 'The requested item was not found in your cart.'
      : 'Unable to update shopping cart. Please try again.');

  return {
    isInsufficientStock: false,
    isUnavailableItems: false,
    message,
  };
}
