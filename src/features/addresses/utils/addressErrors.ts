import { isAxiosError } from 'axios';

interface ProblemDetailPayload {
  title?: string;
  detail?: string;
  status?: number;
  errors?: Record<string, string>;
}

export interface ParsedAddressError {
  status?: number;
  isNotFound: boolean;
  isUnauthorized: boolean;
  isServiceUnavailable: boolean;
  fieldErrors?: Record<string, string>;
  message: string;
}

/**
 * Extracts and normalizes RFC 7807 ProblemDetail payloads from User Address Book endpoints.
 */
export function parseAddressError(error: unknown): ParsedAddressError {
  if (!isAxiosError(error) || !error.response) {
    return {
      isNotFound: false,
      isUnauthorized: false,
      isServiceUnavailable: false,
      message:
        error instanceof Error
          ? error.message
          : 'Unable to reach address service. Please check your connection and try again.',
    };
  }

  const { status, data } = error.response;
  const problem = (data || {}) as ProblemDetailPayload;

  if (status === 404) {
    return {
      status,
      isNotFound: true,
      isUnauthorized: false,
      isServiceUnavailable: false,
      message:
        problem.detail ||
        'This saved address could not be found. It may have been deleted.',
    };
  }

  if (status === 401) {
    return {
      status,
      isNotFound: false,
      isUnauthorized: true,
      isServiceUnavailable: false,
      message: problem.detail || 'Your session has expired. Please sign in again.',
    };
  }

  if (status === 503) {
    return {
      status,
      isNotFound: false,
      isUnauthorized: false,
      isServiceUnavailable: true,
      message:
        problem.detail ||
        'Address book service is temporarily unavailable. Please try again in a moment.',
    };
  }

  if (status === 400 && problem.errors) {
    return {
      status,
      isNotFound: false,
      isUnauthorized: false,
      isServiceUnavailable: false,
      fieldErrors: problem.errors,
      message:
        problem.detail ||
        'Please review the highlighted address fields and try again.',
    };
  }

  return {
    status,
    isNotFound: false,
    isUnauthorized: false,
    isServiceUnavailable: false,
    message:
      problem.detail ||
      problem.title ||
      'Unable to complete the address request. Please try again.',
  };
}
