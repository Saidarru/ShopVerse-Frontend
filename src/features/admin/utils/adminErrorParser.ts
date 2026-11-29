import { isAxiosError } from 'axios';
import type { ProblemDetail } from '@/api/types';

export interface ParsedAdminError {
  message: string;
  status?: number;
  correlationId?: string;
  fieldErrors: Record<string, string>;
  isConflict: boolean;
  isNotFound: boolean;
  isValidation: boolean;
  isUnauthorized: boolean;
  isForbidden: boolean;
}

/**
 * Normalizes RFC 7807 ProblemDetail payloads and HTTP transport errors
 * across User, Product, Order, Payment, and Shipment Admin endpoints.
 */
export function parseAdminError(
  error: unknown,
  fallbackMessage = 'Operation failed. Please check the request and try again.'
): ParsedAdminError {
  if (!isAxiosError(error)) {
    return {
      message: error instanceof Error && error.message ? error.message : fallbackMessage,
      fieldErrors: {},
      isConflict: false,
      isNotFound: false,
      isValidation: false,
      isUnauthorized: false,
      isForbidden: false,
    };
  }

  if (!error.response) {
    const isTimeout = error.code === 'ECONNABORTED' || error.message.toLowerCase().includes('timeout');
    return {
      message: isTimeout
        ? 'Request timed out while contacting ShopVerse services. Verify current state before retrying.'
        : 'Unable to reach ShopVerse API Gateway. Verify backend services are running and retry.',
      fieldErrors: {},
      isConflict: false,
      isNotFound: false,
      isValidation: false,
      isUnauthorized: false,
      isForbidden: false,
    };
  }

  const { status, data } = error.response;
  const problem = (data && typeof data === 'object' ? data : {}) as Partial<ProblemDetail> & {
    message?: string;
  };

  const fieldErrors: Record<string, string> = {};
  if (Array.isArray(problem.invalidParams)) {
    for (const item of problem.invalidParams) {
      if (item && typeof item.name === 'string' && typeof item.reason === 'string') {
        fieldErrors[item.name] = item.reason;
      }
    }
  }

  const detail =
    typeof problem.detail === 'string' && problem.detail.trim().length > 0
      ? problem.detail.trim()
      : typeof problem.message === 'string' && problem.message.trim().length > 0
        ? problem.message.trim()
        : typeof problem.title === 'string' && problem.title.trim().length > 0
          ? problem.title.trim()
          : undefined;

  let statusFallback = fallbackMessage;
  if (status === 400) statusFallback = 'Validation failed. Please review your input values.';
  else if (status === 401) statusFallback = 'Your admin session expired. Please sign in again.';
  else if (status === 403) statusFallback = 'Admin privileges are required for this action.';
  else if (status === 404) statusFallback = 'Requested record was not found.';
  else if (status === 409) statusFallback = 'Action conflicts with current record state.';
  else if (status >= 500) statusFallback = 'Service encountered an internal error. Please retry.';

  return {
    message: detail ?? statusFallback,
    status,
    correlationId: problem.correlationId,
    fieldErrors,
    isConflict: status === 409,
    isNotFound: status === 404,
    isValidation: status === 400 || Object.keys(fieldErrors).length > 0,
    isUnauthorized: status === 401,
    isForbidden: status === 403,
  };
}
