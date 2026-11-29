import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import {
  apiClient,
  getAccessToken,
  setAccessToken,
  __resetClientStateForTests,
  onSessionExpired,
} from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';

describe('Package F2.8: Axios Refresh Concurrency & Idempotency Stress Suite', () => {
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
    statusText: string
  ): AxiosError => {
    return new AxiosError(
      statusText,
      `ERR_BAD_RESPONSE_${status}`,
      config,
      {},
      {
        data: { status, detail: statusText },
        status,
        statusText,
        headers: {},
        config,
      } as AxiosResponse
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
    __resetClientStateForTests();
  });

  it('coalesces 5 concurrent 401 requests into exactly ONE refresh operation, then replays all 5 successfully', async () => {
    setAccessToken('stale-token-123');

    let refreshCallCount = 0;
    const requestAttemptCounts = new Map<string, number>();

    apiClient.defaults.adapter = async (config) => {
      const url = config.url || '';

      if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
        refreshCallCount++;
        // Simulate network delay for refresh
        await new Promise((resolve) => setTimeout(resolve, 25));
        return create200Response(config, {
          accessToken: 'fresh-rotated-token-999',
          tokenType: 'Bearer',
          expiresIn: 3600,
          user: { id: 1, email: 'customer@shopverse.io', name: 'Customer', role: 'CUSTOMER', status: 'ACTIVE' },
        });
      }

      // Track attempts per endpoint
      const currentAttempts = requestAttemptCounts.get(url) || 0;
      requestAttemptCounts.set(url, currentAttempts + 1);

      if (currentAttempts === 0) {
        // First attempt fails with 401
        throw createHttpError(config, 401, 'Unauthorized');
      }

      // Replayed request succeeds with the fresh token
      return create200Response(config, {
        endpoint: url,
        authHeader: config.headers?.Authorization,
      });
    };

    // Fire 5 distinct concurrent GET requests
    const endpoints = [
      '/api/v1/cart',
      '/api/v1/orders/101',
      '/api/v1/users/1',
      '/api/v1/catalog/favorites',
      '/api/v1/notifications',
    ];

    const results = await Promise.all(
      endpoints.map((url) => apiClient.get(url))
    );

    // Assert: Refresh was called EXACTLY ONCE
    expect(refreshCallCount).toBe(1);

    // Assert: In-memory token was updated
    expect(getAccessToken()).toBe('fresh-rotated-token-999');

    // Assert: All 5 requests succeeded on replay
    expect(results).toHaveLength(5);
    results.forEach((res, index) => {
      expect(res.status).toBe(200);
      expect(res.data.endpoint).toBe(endpoints[index]);
      expect(res.data.authHeader).toBe('Bearer fresh-rotated-token-999');
    });

    // Assert: Each endpoint was attempted twice (initial 401 + replayed 200)
    endpoints.forEach((url) => {
      expect(requestAttemptCounts.get(url)).toBe(2);
    });
  });

  it('rejects all 5 concurrent requests and clears in-memory token when refresh fails', async () => {
    setAccessToken('stale-token-abc');

    let refreshCallCount = 0;
    const sessionExpiredSpy = vi.fn();
    const unsubscribe = onSessionExpired(sessionExpiredSpy);

    apiClient.defaults.adapter = async (config) => {
      const url = config.url || '';

      if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
        refreshCallCount++;
        await new Promise((resolve) => setTimeout(resolve, 20));
        throw createHttpError(config, 401, 'Refresh Token Expired');
      }

      // Initial request throws 401
      throw createHttpError(config, 401, 'Unauthorized');
    };

    const endpoints = [
      '/api/v1/cart',
      '/api/v1/orders/101',
      '/api/v1/users/1',
      '/api/v1/catalog/favorites',
      '/api/v1/notifications',
    ];

    const settlements = await Promise.allSettled(
      endpoints.map((url) => apiClient.get(url))
    );

    // Assert: Single refresh attempted
    expect(refreshCallCount).toBe(1);

    // Assert: In-memory token destroyed
    expect(getAccessToken()).toBeNull();

    // Assert: Session expiration listener notified
    expect(sessionExpiredSpy).toHaveBeenCalledTimes(1);

    // Assert: All 5 queued requests were rejected
    expect(settlements).toHaveLength(5);
    settlements.forEach((settlement) => {
      expect(settlement.status).toBe('rejected');
    });

    unsubscribe();
  });

  it('prevents infinite retry loops by evaluating _retry flag if replayed request still receives 401', async () => {
    setAccessToken('token-loop-test');

    let refreshCalls = 0;
    let cartAttempts = 0;

    apiClient.defaults.adapter = async (config) => {
      const url = config.url || '';

      if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
        refreshCalls++;
        return create200Response(config, {
          accessToken: 'new-token-loop',
          tokenType: 'Bearer',
          expiresIn: 3600,
        });
      }

      // Endpoint continuously returns 401
      cartAttempts++;
      throw createHttpError(config, 401, 'Always 401');
    };

    await expect(apiClient.get('/api/v1/cart')).rejects.toThrow();

    // First attempt triggers refresh (1), replayed attempt fails again and is NOT retried because _retry = true
    expect(cartAttempts).toBe(2);
    expect(refreshCalls).toBe(1);
  });

  it('does NOT replay unsafe POST mutations that lack an Idempotency-Key header', async () => {
    setAccessToken('token-unsafe');

    let refreshCalls = 0;
    let postAttempts = 0;

    apiClient.defaults.adapter = async (config) => {
      const url = config.url || '';

      if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
        refreshCalls++;
        return create200Response(config, { accessToken: 'new-token' });
      }

      postAttempts++;
      throw createHttpError(config, 401, 'Unauthorized');
    };

    // Unsafe POST without Idempotency-Key
    await expect(
      apiClient.post('/api/v1/orders', { items: [1] })
    ).rejects.toThrow();

    // Refresh is still triggered to renew session, but the unsafe mutation itself is NOT blindly replayed
    expect(postAttempts).toBe(1);
  });

  it('replays mutating POST requests when an explicit Idempotency-Key header is present', async () => {
    setAccessToken('token-idempotent');

    let refreshCalls = 0;
    let postAttempts = 0;
    let capturedIdempotencyKey: string | undefined;

    apiClient.defaults.adapter = async (config) => {
      const url = config.url || '';

      if (url.includes(API_ENDPOINTS.AUTH.REFRESH)) {
        refreshCalls++;
        return create200Response(config, {
          accessToken: 'renewed-token',
          tokenType: 'Bearer',
          expiresIn: 3600,
        });
      }

      postAttempts++;
      capturedIdempotencyKey = config.headers?.['Idempotency-Key'] as string;

      if (postAttempts === 1) {
        throw createHttpError(config, 401, 'Unauthorized');
      }

      return create200Response(config, { orderId: 888, status: 'CREATED' });
    };

    const idempotencyHeader = 'uuid-v4-order-idempotency-1234';
    const response = await apiClient.post(
      '/api/v1/orders',
      { items: [1, 2] },
      { headers: { 'Idempotency-Key': idempotencyHeader } }
    );

    expect(refreshCalls).toBe(1);
    expect(postAttempts).toBe(2);
    expect(response.status).toBe(200);
    expect(capturedIdempotencyKey).toBe(idempotencyHeader);
  });
});
