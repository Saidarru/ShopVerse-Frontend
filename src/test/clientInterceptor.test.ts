import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import {
  __resetClientStateForTests,
  apiClient,
  getAccessToken,
  isExcludedAuthEndpoint,
  isRetrySafe,
  onSessionExpired,
  setAccessToken,
} from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';

describe('apiClient — Interceptors & Silent Session Refresh (Package F2.2)', () => {
  // Helpers to construct mock Axios responses and errors
  const create200Response = (
    config: InternalAxiosRequestConfig,
    data: unknown
  ): AxiosResponse => ({
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  });

  const createHttpError = (
    config: InternalAxiosRequestConfig,
    status: number,
    statusText: string,
    detail?: string
  ): AxiosError => {
    const message = detail || statusText;
    const error = new AxiosError(
      message,
      `ERR_BAD_RESPONSE_${status}`,
      config,
      {},
      {
        data: { detail: message, status },
        status,
        statusText,
        headers: {},
        config,
      } as AxiosResponse
    );
    return error;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    __resetClientStateForTests();
  });

  // ==========================================================================
  // 1. UNIT TESTS: REQUEST INTERCEPTOR & TOKEN ATTACHMENT
  // ==========================================================================

  describe('Request Interceptor', () => {
    it('1. Normal request attaches the in-memory access token as Bearer header', async () => {
      setAccessToken('valid-jwt-token-xyz');

      let interceptedConfig: InternalAxiosRequestConfig | undefined;
      apiClient.defaults.adapter = async (config) => {
        interceptedConfig = config;
        return create200Response(config, { success: true });
      };

      await apiClient.get('/api/v1/users/42');

      expect(interceptedConfig).toBeDefined();
      expect(interceptedConfig?.headers.Authorization).toBe('Bearer valid-jwt-token-xyz');
    });

    it('2. Request without a token proceeds without Authorization header', async () => {
      setAccessToken(null);

      let interceptedConfig: InternalAxiosRequestConfig | undefined;
      apiClient.defaults.adapter = async (config) => {
        interceptedConfig = config;
        return create200Response(config, { items: [] });
      };

      await apiClient.get('/api/v1/products');

      expect(interceptedConfig).toBeDefined();
      expect(interceptedConfig?.headers.Authorization).toBeUndefined();
    });

    it('Does not attach in-memory access token to refresh endpoint request', async () => {
      setAccessToken('expired-access-token');

      let interceptedConfig: InternalAxiosRequestConfig | undefined;
      apiClient.defaults.adapter = async (config) => {
        interceptedConfig = config;
        return create200Response(config, { accessToken: 'new-token' });
      };

      await apiClient.post(API_ENDPOINTS.AUTH.REFRESH, {});

      expect(interceptedConfig).toBeDefined();
      expect(interceptedConfig?.headers.Authorization).toBeUndefined();
    });
  });

  // ==========================================================================
  // 2. UNIT TESTS: RETRY SAFETY POLICY & IDEMPOTENCY
  // ==========================================================================

  describe('isRetrySafe Policy', () => {
    it('Identifies GET, HEAD, OPTIONS as retry-safe', () => {
      expect(isRetrySafe({ method: 'GET' })).toBe(true);
      expect(isRetrySafe({ method: 'get' })).toBe(true);
      expect(isRetrySafe({ method: 'HEAD' })).toBe(true);
      expect(isRetrySafe({ method: 'OPTIONS' })).toBe(true);
    });

    it('Identifies PUT and DELETE as retry-safe', () => {
      expect(isRetrySafe({ method: 'PUT' })).toBe(true);
      expect(isRetrySafe({ method: 'DELETE' })).toBe(true);
    });

    it('Rejects POST and PATCH without an Idempotency-Key header', () => {
      expect(isRetrySafe({ method: 'POST', headers: {} })).toBe(false);
      expect(isRetrySafe({ method: 'PATCH', headers: {} })).toBe(false);
      expect(isRetrySafe({ method: 'POST', headers: undefined })).toBe(false);
    });

    it('Accepts POST and PATCH with a valid Idempotency-Key header', () => {
      expect(
        isRetrySafe({
          method: 'POST',
          headers: { 'Idempotency-Key': '123e4567-e89b-12d3-a456-426614174000' },
        })
      ).toBe(true);

      expect(
        isRetrySafe({
          method: 'PATCH',
          headers: { 'idempotency-key': 'patch-key-1' },
        })
      ).toBe(true);
    });

    it('Respects explicit retrySafe flag override', () => {
      expect(isRetrySafe({ method: 'POST', retrySafe: true })).toBe(true);
      expect(isRetrySafe({ method: 'GET', retrySafe: false })).toBe(false);
    });
  });

  // ==========================================================================
  // 3. UNIT TESTS: AUTHENTICATION ENDPOINT EXCLUSIONS
  // ==========================================================================

  describe('isExcludedAuthEndpoint Policy', () => {
    it('8. All authentication endpoints are correctly excluded from refresh triggering', () => {
      expect(isExcludedAuthEndpoint({ url: '/api/v1/auth/login' })).toBe(true);
      expect(isExcludedAuthEndpoint({ url: 'http://localhost:8080/api/v1/auth/login' })).toBe(true);
      expect(isExcludedAuthEndpoint({ url: '/api/v1/auth/refresh' })).toBe(true);
      expect(isExcludedAuthEndpoint({ url: '/api/v1/auth/logout' })).toBe(true);
      expect(isExcludedAuthEndpoint({ url: '/api/v1/auth/logout-all' })).toBe(true);

      // POST /api/v1/users (Registration) is excluded
      expect(isExcludedAuthEndpoint({ url: '/api/v1/users', method: 'POST' })).toBe(true);
      expect(isExcludedAuthEndpoint({ url: '/api/v1/users/register', method: 'POST' })).toBe(true);

      // Profile retrieval GET /api/v1/users/42 is NOT excluded (eligible for refresh)
      expect(isExcludedAuthEndpoint({ url: '/api/v1/users/42', method: 'GET' })).toBe(false);

      // Customer Cart GET /api/v1/cart is NOT excluded
      expect(isExcludedAuthEndpoint({ url: '/api/v1/cart', method: 'GET' })).toBe(false);
    });
  });

  // ==========================================================================
  // 4. INTEGRATION TESTS: SILENT REFRESH & CONCURRENCY QUEUE
  // ==========================================================================

  describe('Response Interceptor & Queue Flow', () => {
    it('3. One 401 triggers one refresh and retries the original request', async () => {
      setAccessToken('expired-access-token');

      let cartAttempts = 0;
      let refreshCalls = 0;

      apiClient.defaults.adapter = async (config) => {
        const url = config.url || '';

        if (url.includes('/api/v1/cart')) {
          cartAttempts++;
          if (cartAttempts === 1) {
            // First attempt fails with 401
            throw createHttpError(config, 401, 'Unauthorized', 'Token expired');
          }
          // Second attempt (retry) succeeds with updated token
          return create200Response(config, {
            items: [{ id: 1, name: 'Sample Item' }],
            tokenUsed: config.headers?.Authorization,
          });
        }

        if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
          refreshCalls++;
          return create200Response(config, {
            accessToken: 'fresh-rotated-jwt-token',
          });
        }

        return create200Response(config, {});
      };

      const response = await apiClient.get('/api/v1/cart');

      expect(cartAttempts).toBe(2);
      expect(refreshCalls).toBe(1);
      expect(response.status).toBe(200);
      expect(response.data.tokenUsed).toBe('Bearer fresh-rotated-jwt-token');
      expect(getAccessToken()).toBe('fresh-rotated-jwt-token');
    });

    it('4 & 5. Simultaneous 401 responses trigger exactly one refresh and all queued requests replay', async () => {
      setAccessToken('expired-initial-token');

      let refreshCallCount = 0;
      let cartAttempts = 0;
      let orderAttempts = 0;
      let userAttempts = 0;

      // Controlled deferred promise for the refresh endpoint to simulate realistic async latency
      let resolveRefreshPromise!: (value: AxiosResponse) => void;
      const refreshDeferred = new Promise<AxiosResponse>((resolve) => {
        resolveRefreshPromise = resolve;
      });

      apiClient.defaults.adapter = async (config) => {
        const url = config.url || '';

        if (url.includes('/api/v1/cart')) {
          cartAttempts++;
          if (cartAttempts === 1) {
            throw createHttpError(config, 401, 'Unauthorized');
          }
          return create200Response(config, { resource: 'cart', token: config.headers?.Authorization });
        }

        if (url.includes('/api/v1/orders')) {
          orderAttempts++;
          if (orderAttempts === 1) {
            throw createHttpError(config, 401, 'Unauthorized');
          }
          return create200Response(config, { resource: 'orders', token: config.headers?.Authorization });
        }

        if (url.includes('/api/v1/users/me')) {
          userAttempts++;
          if (userAttempts === 1) {
            throw createHttpError(config, 401, 'Unauthorized');
          }
          return create200Response(config, { resource: 'user', token: config.headers?.Authorization });
        }

        if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
          refreshCallCount++;
          return refreshDeferred;
        }

        return create200Response(config, {});
      };

      // Fire 3 requests concurrently
      const promise1 = apiClient.get('/api/v1/cart');
      const promise2 = apiClient.get('/api/v1/orders');
      const promise3 = apiClient.get('/api/v1/users/me');

      // Wait a tick for all 3 requests to trigger their 401s and queue behind the single refresh
      await new Promise((resolve) => setTimeout(resolve, 10));

      // Invariant: Exactly one refresh call in flight!
      expect(refreshCallCount).toBe(1);

      // Now resolve the refresh call
      resolveRefreshPromise(
        create200Response({} as InternalAxiosRequestConfig, {
          accessToken: 'concurrent-refreshed-jwt',
        })
      );

      const [res1, res2, res3] = await Promise.all([promise1, promise2, promise3]);

      expect(res1.data.resource).toBe('cart');
      expect(res1.data.token).toBe('Bearer concurrent-refreshed-jwt');

      expect(res2.data.resource).toBe('orders');
      expect(res2.data.token).toBe('Bearer concurrent-refreshed-jwt');

      expect(res3.data.resource).toBe('user');
      expect(res3.data.token).toBe('Bearer concurrent-refreshed-jwt');

      // Total refresh count remains strictly 1
      expect(refreshCallCount).toBe(1);
      expect(cartAttempts).toBe(2);
      expect(orderAttempts).toBe(2);
      expect(userAttempts).toBe(2);
    });

    it('6 & 7. Refresh failure rejects all queued requests and clears the access token', async () => {
      setAccessToken('active-token-about-to-expire');

      let refreshCalls = 0;
      let refreshConfig: InternalAxiosRequestConfig | null = null;
      let resolveRefreshError!: (error: AxiosError) => void;
      const refreshDeferred = new Promise<AxiosResponse>((_, reject) => {
        resolveRefreshError = reject;
      });

      apiClient.defaults.adapter = async (config) => {
        const url = config.url || '';

        if (url.includes('/api/v1/cart') || url.includes('/api/v1/orders')) {
          throw createHttpError(config, 401, 'Unauthorized');
        }

        if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
          refreshCalls++;
          refreshConfig = config;
          return refreshDeferred;
        }

        return create200Response(config, {});
      };

      const cartPromise = apiClient.get('/api/v1/cart');
      const orderPromise = apiClient.get('/api/v1/orders');

      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(refreshCalls).toBe(1);

      // Refresh fails (cookie expired or revoked)
      resolveRefreshError(
        createHttpError(
          refreshConfig!,
          401,
          'Unauthorized',
          'Refresh token expired'
        )
      );

      await expect(cartPromise).rejects.toThrow();
      await expect(orderPromise).rejects.toThrow();

      // Access token must be cleared to null
      expect(getAccessToken()).toBeNull();
    });

    it('9. Retried requests cannot trigger infinite refresh loops', async () => {
      setAccessToken('token-v1');

      let cartAttempts = 0;
      let refreshCalls = 0;

      apiClient.defaults.adapter = async (config) => {
        const url = config.url || '';

        if (url.includes('/api/v1/cart')) {
          cartAttempts++;
          // Both initial attempt and retry return 401 (e.g. server-side permission revocation)
          throw createHttpError(config, 401, 'Unauthorized', 'Still unauthorized');
        }

        if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
          refreshCalls++;
          return create200Response(config, { accessToken: 'token-v2' });
        }

        return create200Response(config, {});
      };

      // The call should reject after 1 retry attempt, without looping indefinitely
      await expect(apiClient.get('/api/v1/cart')).rejects.toThrow('Still unauthorized');

      expect(cartAttempts).toBe(2); // 1 initial + 1 retry
      expect(refreshCalls).toBe(1); // Exactly 1 refresh triggered, not a second one!
    });

    it('10. HTTP 400, 403, 404, and 500 do not trigger refresh', async () => {
      let refreshCalls = 0;

      apiClient.defaults.adapter = async (config) => {
        const url = config.url || '';
        if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
          refreshCalls++;
          return create200Response(config, { accessToken: 'new' });
        }
        if (url.includes('/api/v1/error-400')) throw createHttpError(config, 400, 'Bad Request');
        if (url.includes('/api/v1/error-403')) throw createHttpError(config, 403, 'Forbidden');
        if (url.includes('/api/v1/error-404')) throw createHttpError(config, 404, 'Not Found');
        if (url.includes('/api/v1/error-500')) throw createHttpError(config, 500, 'Internal Server Error');
        return create200Response(config, {});
      };

      await expect(apiClient.get('/api/v1/error-400')).rejects.toThrow('Bad Request');
      await expect(apiClient.get('/api/v1/error-403')).rejects.toThrow('Forbidden');
      await expect(apiClient.get('/api/v1/error-404')).rejects.toThrow('Not Found');
      await expect(apiClient.get('/api/v1/error-500')).rejects.toThrow('Internal Server Error');

      expect(refreshCalls).toBe(0);
    });

    it('11. Existing Idempotency-Key headers survive replay unchanged without generating a new key', async () => {
      setAccessToken('old-token');

      let orderAttempts = 0;
      let recordedIdempotencyKeys: (string | null)[] = [];

      apiClient.defaults.adapter = async (config) => {
        const url = config.url || '';

        if (url.includes('/api/v1/orders')) {
          orderAttempts++;
          const key = (config.headers?.['Idempotency-Key'] || config.headers?.get?.('Idempotency-Key')) as string | null;
          recordedIdempotencyKeys.push(key);

          if (orderAttempts === 1) {
            throw createHttpError(config, 401, 'Unauthorized');
          }
          return create200Response(config, { orderNumber: 'ORD-999', status: 'CONFIRMED' });
        }

        if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
          return create200Response(config, { accessToken: 'refreshed-token' });
        }

        return create200Response(config, {});
      };

      const fixedKey = 'c9b4e138-7f99-4a0d-8532-b7b2512ad123';
      const response = await apiClient.post(
        '/api/v1/orders',
        { items: [{ productId: 1, quantity: 2 }] },
        {
          headers: { 'Idempotency-Key': fixedKey },
        }
      );

      expect(response.status).toBe(200);
      expect(orderAttempts).toBe(2);
      expect(recordedIdempotencyKeys).toHaveLength(2);
      // Invariant: The exact same key was sent on both initial call and retried call
      expect(recordedIdempotencyKeys[0]).toBe(fixedKey);
      expect(recordedIdempotencyKeys[1]).toBe(fixedKey);
    });

    it('12. Unsafe mutation requests without Idempotency-Key are not blindly replayed', async () => {
      setAccessToken('token');

      let postAttempts = 0;
      let refreshCalls = 0;

      apiClient.defaults.adapter = async (config) => {
        const url = config.url || '';

        if (url.includes('/api/v1/cart/items')) {
          postAttempts++;
          throw createHttpError(config, 401, 'Unauthorized');
        }

        if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
          refreshCalls++;
          return create200Response(config, { accessToken: 'token-new' });
        }

        return create200Response(config, {});
      };

      // POST request without Idempotency-Key or retrySafe flag
      await expect(
        apiClient.post('/api/v1/cart/items', { productId: 42, quantity: 1 })
      ).rejects.toThrow('Unauthorized');

      // Invariant: Because it is an unsafe mutation, it rejected immediately without refresh or replay
      expect(postAttempts).toBe(1);
      expect(refreshCalls).toBe(0);
    });

    it('13. The session-expiration callback is invoked correctly on refresh failure', async () => {
      setAccessToken('active-token');

      const expiredHandler = vi.fn();
      const unsubscribe = onSessionExpired(expiredHandler);

      apiClient.defaults.adapter = async (config) => {
        const url = config.url || '';
        if (url.includes('/api/v1/cart')) {
          throw createHttpError(config, 401, 'Unauthorized');
        }
        if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
          throw createHttpError(config, 401, 'Unauthorized', 'Session terminated');
        }
        return create200Response(config, {});
      };

      await expect(apiClient.get('/api/v1/cart')).rejects.toThrow();

      expect(expiredHandler).toHaveBeenCalledTimes(1);

      // Verify unregistering works cleanly
      unsubscribe();
      await expect(apiClient.get('/api/v1/cart')).rejects.toThrow();
      expect(expiredHandler).toHaveBeenCalledTimes(1); // Not called a second time
    });

    it('14. A subsequent independent session can refresh successfully after an earlier failure', async () => {
      setAccessToken('session1-token');

      let session1Failed = false;

      apiClient.defaults.adapter = async (config) => {
        const url = config.url || '';

        if (url.includes('/api/v1/cart')) {
          if (!session1Failed) {
            throw createHttpError(config, 401, 'Unauthorized');
          }
          // In session 2, check token
          const token = config.headers?.Authorization;
          if (token === 'Bearer session2-initial-token') {
            throw createHttpError(config, 401, 'Unauthorized');
          }
          return create200Response(config, { session: 2, status: 'ok' });
        }

        if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
          if (!session1Failed) {
            // First session refresh fails
            throw createHttpError(config, 401, 'Unauthorized', 'Session 1 expired');
          }
          // Second session refresh succeeds
          return create200Response(config, { accessToken: 'session2-refreshed-token' });
        }

        return create200Response(config, {});
      };

      // Session 1: Fails completely
      await expect(apiClient.get('/api/v1/cart')).rejects.toThrow('Session 1 expired');
      expect(getAccessToken()).toBeNull();
      session1Failed = true;

      // Session 2: User logs in, gets a new token
      setAccessToken('session2-initial-token');

      // Next protected call gets 401 and successfully executes silent refresh!
      const res = await apiClient.get('/api/v1/cart');

      expect(res.status).toBe(200);
      expect(res.data.session).toBe(2);
      expect(getAccessToken()).toBe('session2-refreshed-token');
    });
  });
});
