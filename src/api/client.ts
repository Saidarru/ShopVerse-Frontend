import axios, {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { API_ENDPOINTS } from './endpoints';

/**
 * Augment Axios request configuration with custom ShopVerse retry flags.
 */
declare module 'axios' {
  export interface AxiosRequestConfig {
    /**
     * Internal guard preventing recursive refresh loops.
     * Set to true once a request has been retried after token renewal.
     */
    _retry?: boolean;
    /**
     * Explicit override specifying whether a mutation is safe to retry on 401.
     * When undefined, isRetrySafe() defaults to method & idempotency-key inspection.
     */
    retrySafe?: boolean;
  }

  export interface InternalAxiosRequestConfig {
    _retry?: boolean;
    retrySafe?: boolean;
  }
}

/**
 * ShopVerse Centralized Gateway Base URL
 * - In development (Vite dev server), relative URL '' routes through the Vite proxy to http://localhost:8080.
 * - In testing (Vitest), defaults to 'http://localhost:8080' for direct API contract assertions.
 * - In production (Reverse Proxy / Tunnel / CDN), defaults to relative URL '' for same-origin routing,
 *   or the configured VITE_GATEWAY_URL environment variable if set.
 */
export const GATEWAY_BASE_URL =
  import.meta.env.MODE === 'test'
    ? 'http://localhost:8080'
    : (import.meta.env.VITE_GATEWAY_URL ?? '');

export const apiClient = axios.create({
  baseURL: GATEWAY_BASE_URL,
  timeout: 10000,
  headers: {
    Accept: 'application/json',
  },
  withCredentials: true, // Required for HttpOnly refresh cookie exchange
});

// ============================================================================
// 1. IN-MEMORY TOKEN MANAGEMENT (Strict Security Invariant: Zero Web Storage)
// ============================================================================

let inMemoryAccessToken: string | null = null;

export const setAccessToken = (token: string | null): void => {
  inMemoryAccessToken = token;
};

export const getAccessToken = (): string | null => {
  return inMemoryAccessToken;
};

// ============================================================================
// 2. SESSION EXPIRATION LISTENER (Decoupled Integration for AuthContext in F2.3)
// ============================================================================

export type SessionExpiredCallback = () => void;

let sessionExpiredCallback: SessionExpiredCallback | null = null;

/**
 * Registers a callback invoked whenever silent refresh fails (e.g. expired or revoked cookie).
 * Used by React AuthContext to update session status without circular dependencies.
 * Returns an unregister function.
 */
export const onSessionExpired = (
  callback: SessionExpiredCallback | null
): (() => void) => {
  sessionExpiredCallback = callback;
  return () => {
    if (sessionExpiredCallback === callback) {
      sessionExpiredCallback = null;
    }
  };
};

// ============================================================================
// 3. AUTHENTICATION ENDPOINT EXCLUSION CHECKER
// ============================================================================

/**
 * Checks whether an HTTP request targets an authentication lifecycle endpoint.
 * These endpoints must NEVER trigger silent session refresh upon HTTP 401 to prevent
 * recursive loops, duplicate login alerts, and unneeded refresh attempts.
 */
export const isExcludedAuthEndpoint = (config?: {
  url?: string;
  method?: string;
}): boolean => {
  if (!config?.url) return false;
  const url = config.url;
  const method = config.method?.toUpperCase() || 'GET';

  // Exclude auth lifecycle endpoints
  if (url.includes(API_ENDPOINTS.AUTH.LOGIN)) return true;
  if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) return true;
  if (url.includes(API_ENDPOINTS.AUTH.LOGOUT)) return true;
  if (url.includes(API_ENDPOINTS.AUTH.LOGOUT_ALL)) return true;

  // Exclude user registration (POST /api/v1/users or /api/v1/users/register)
  if (method === 'POST') {
    if (url.includes('/api/v1/users/register')) return true;
    const normalizedUrl = url.split('?')[0].replace(/\/+$/, '');
    if (normalizedUrl.endsWith('/api/v1/users')) return true;
  }

  return false;
};

// ============================================================================
// 4. SAFE RETRY POLICY & IDEMPOTENCY ENFORCEMENT
// ============================================================================

/**
 * Extracts Idempotency-Key header value case-insensitively from request headers.
 */
const getIdempotencyKey = (headers: unknown): string | null => {
  if (!headers || typeof headers !== 'object') return null;
  const h = headers as Record<string, unknown> & {
    get?: (name: string) => unknown;
  };
  if (typeof h.get === 'function') {
    const val = h.get('Idempotency-Key') || h.get('idempotency-key');
    if (val) return String(val);
  }
  const val = h['Idempotency-Key'] || h['idempotency-key'];
  return val ? String(val) : null;
};

/**
 * Evaluates whether an HTTP request is safe to replay after token renewal.
 *
 * POLICY:
 * 1. GET, HEAD, OPTIONS are inherently safe and idempotent.
 * 2. PUT and DELETE are idempotent by specification and safe to replay on 401.
 * 3. POST and PATCH are safe to replay IF:
 *    - An explicit `Idempotency-Key` header is present (preserved exactly on retry), OR
 *    - Config explicitly flags `retrySafe: true` (e.g. read-only batch search queries).
 * 4. Unsafe mutation requests without idempotency guarantees are rejected immediately
 *    with the original 401 error rather than risking duplicate business operations.
 */
export const isRetrySafe = (config: {
  method?: string;
  headers?: unknown;
  retrySafe?: boolean;
}): boolean => {
  // If explicitly flagged as safe or unsafe
  if (config.retrySafe !== undefined) {
    return config.retrySafe;
  }

  const method = config.method?.toUpperCase() || 'GET';

  // Standard idempotent methods are always safe to retry
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }

  // Idempotent mutating methods
  if (method === 'PUT' || method === 'DELETE') {
    return true;
  }

  // For POST / PATCH: Safe ONLY if request carries an explicit Idempotency-Key
  if (method === 'POST' || method === 'PATCH') {
    const idempotencyKey = getIdempotencyKey(config.headers);
    if (idempotencyKey && idempotencyKey.trim().length > 0) {
      return true;
    }
    return false;
  }

  return false;
};

// ============================================================================
// 5. AXIOS REQUEST INTERCEPTOR
// ============================================================================

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Do not attach Bearer token to refresh endpoint
    const url = config.url || '';
    const isRefreshCall = url.includes(API_ENDPOINTS.AUTH.REFRESH);

    if (inMemoryAccessToken && !isRefreshCall && !config.headers.Authorization) {
      if (typeof config.headers.set === 'function') {
        config.headers.set('Authorization', `Bearer ${inMemoryAccessToken}`);
      } else {
        config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ============================================================================
// 6. AXIOS RESPONSE INTERCEPTOR (Queue-Based Silent Token Renewal)
// ============================================================================

interface FailedQueueItem {
  config: InternalAxiosRequestConfig;
  resolve: (value: AxiosResponse) => void;
  reject: (reason: unknown) => void;
}

let isRefreshing = false;
let failedQueue: FailedQueueItem[] = [];

/**
 * Test helper to reset internal interceptor state across test cases.
 */
export const __resetClientStateForTests = (): void => {
  isRefreshing = false;
  failedQueue = [];
  sessionExpiredCallback = null;
  inMemoryAccessToken = null;
};

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig | undefined;

    // 1. If error is not 401 Unauthorized or has no request config, pass through directly
    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    // 2. Reject immediately if request has already been retried (prevents retry loops)
    if (originalRequest._retry) {
      return Promise.reject(error);
    }

    // 3. Reject immediately if target is an excluded authentication endpoint
    if (isExcludedAuthEndpoint(originalRequest)) {
      return Promise.reject(error);
    }

    // 4. Reject immediately if mutation request does not meet safety/idempotency rules
    if (!isRetrySafe(originalRequest)) {
      return Promise.reject(error);
    }

    // 5. If refresh is already in flight, queue this request
    if (isRefreshing) {
      return new Promise<AxiosResponse>((resolve, reject) => {
        failedQueue.push({
          config: originalRequest,
          resolve,
          reject,
        });
      });
    }

    // 6. Mark request as retried and acquire refresh lock
    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // Execute silent refresh request
      // Request body is strictly empty {}; HttpOnly cookie is transmitted via withCredentials: true
      const refreshResponse = await apiClient.post<{ accessToken: string }>(
        API_ENDPOINTS.AUTH.REFRESH,
        {},
        {
          _retry: true, // Prevents refresh call from triggering another refresh if it returns 401
        }
      );

      const newAccessToken = refreshResponse.data?.accessToken;
      if (!newAccessToken) {
        throw new Error('Refresh endpoint did not return a valid access token');
      }

      // Update in-memory token manager
      setAccessToken(newAccessToken);

      // Replay all queued requests with updated token
      const queuedRequests = [...failedQueue];
      failedQueue = [];

      queuedRequests.forEach((item) => {
        item.config._retry = true;
        if (item.config.headers) {
          if (typeof item.config.headers.set === 'function') {
            item.config.headers.set('Authorization', `Bearer ${newAccessToken}`);
          } else {
            item.config.headers.Authorization = `Bearer ${newAccessToken}`;
          }
        }
        apiClient(item.config).then(item.resolve).catch(item.reject);
      });

      // Retry the original failed request with updated token
      if (originalRequest.headers) {
        if (typeof originalRequest.headers.set === 'function') {
          originalRequest.headers.set('Authorization', `Bearer ${newAccessToken}`);
        } else {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }
      }

      return apiClient(originalRequest);
    } catch (refreshError) {
      // Refresh failed (cookie expired, revoked, or network failure)
      setAccessToken(null);

      // Reject all queued requests with the refresh error
      const queuedRequests = [...failedQueue];
      failedQueue = [];
      queuedRequests.forEach((item) => {
        item.reject(refreshError);
      });

      // Notify registered session-expiration listener (for AuthContext)
      if (sessionExpiredCallback) {
        try {
          sessionExpiredCallback();
        } catch (cbErr) {
          console.error('Error in session-expiration callback:', cbErr);
        }
      }

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);
