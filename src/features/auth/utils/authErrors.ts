import axios from 'axios';

/**
 * Parses Spring Boot / Spring Cloud Gateway HTTP error responses, RFC 7807 problem details,
 * or standard Error objects into a user-friendly message.
 */
export function extractAuthErrorMessage(
  error: unknown,
  fallbackMessage: string
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;

    // Check RFC 7807 Problem Detail: "detail"
    if (data && typeof data === 'object') {
      if ('detail' in data && typeof data.detail === 'string' && data.detail.trim().length > 0) {
        return data.detail;
      }
      if ('message' in data && typeof data.message === 'string' && data.message.trim().length > 0) {
        return data.message;
      }
      if ('title' in data && typeof data.title === 'string' && data.title.trim().length > 0) {
        return data.title;
      }
      if ('error' in data && typeof data.error === 'string' && data.error.trim().length > 0) {
        return data.error;
      }
    }

    // HTTP Status Code fallback translations
    if (error.response?.status === 401) {
      return 'Invalid email or password. Please verify your credentials and try again.';
    }
    if (error.response?.status === 403) {
      return 'Your account is currently inactive or suspended. Please contact support.';
    }
    if (error.response?.status === 409) {
      return 'An account with this email address already exists. Please sign in instead.';
    }
    if (error.response?.status === 503 || error.code === 'ERR_NETWORK') {
      return 'Unable to reach the authentication service. Please check your connection and try again.';
    }

    if (error.message) {
      return error.message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallbackMessage;
}
