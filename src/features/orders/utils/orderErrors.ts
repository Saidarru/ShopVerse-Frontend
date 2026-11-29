import { isAxiosError } from 'axios';

interface OrderProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
}

export interface ParsedOrderError {
  status?: number;
  isNotFound: boolean;
  isForbidden: boolean;
  isUnauthorized: boolean;
  isInvalidState: boolean;
  message: string;
}

/**
 * Normalizes RFC 7807 ProblemDetail payloads returned by Order Service.
 */
export function parseOrderError(error: unknown): ParsedOrderError {
  if (!isAxiosError(error) || !error.response) {
    return {
      isNotFound: false,
      isForbidden: false,
      isUnauthorized: false,
      isInvalidState: false,
      message:
        error instanceof Error
          ? error.message
          : 'Unable to reach Order Service. Please check your connection and try again.',
    };
  }

  const { status, data } = error.response;
  const problem = (data || {}) as OrderProblemDetail;

  if (status === 404) {
    return {
      status,
      isNotFound: true,
      isForbidden: false,
      isUnauthorized: false,
      isInvalidState: false,
      message: problem.detail || 'We could not find this order.',
    };
  }

  if (status === 403) {
    return {
      status,
      isNotFound: false,
      isForbidden: true,
      isUnauthorized: false,
      isInvalidState: false,
      message:
        problem.detail || 'You do not have permission to access or modify this order.',
    };
  }

  if (status === 401) {
    return {
      status,
      isNotFound: false,
      isForbidden: false,
      isUnauthorized: true,
      isInvalidState: false,
      message: problem.detail || 'Your session has expired. Please sign in again.',
    };
  }

  if (
    status === 400 ||
    status === 409 ||
    problem.type?.includes('invalid-order-state')
  ) {
    return {
      status,
      isNotFound: false,
      isForbidden: false,
      isUnauthorized: false,
      isInvalidState: true,
      message:
        problem.detail ||
        'This order cannot be modified in its current fulfillment state.',
    };
  }

  return {
    status,
    isNotFound: false,
    isForbidden: false,
    isUnauthorized: false,
    isInvalidState: false,
    message:
      problem.detail ||
      problem.title ||
      'An unexpected error occurred while communicating with Order Service.',
  };
}
