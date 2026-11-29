import React, { StrictMode } from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/context/AuthContext';
import { useAuth } from '@/hooks/useAuth';
import { authApi } from '@/features/auth/api/authApi';
import {
  setAccessToken,
  type SessionExpiredCallback,
} from '@/api/client';
import type {
  AuthResponse,
  UserResponse,
} from '@/features/auth/types/authTypes';

// Mock authApi
vi.mock('@/features/auth/api/authApi', () => ({
  authApi: {
    login: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
    logoutAll: vi.fn(),
    register: vi.fn(),
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
  },
}));

// Mock client token manager and session callback
let registeredSessionCallback: SessionExpiredCallback | null = null;
vi.mock('@/api/client', () => ({
  setAccessToken: vi.fn(),
  onSessionExpired: vi.fn((cb: SessionExpiredCallback | null) => {
    registeredSessionCallback = cb;
    return () => {
      if (registeredSessionCallback === cb) {
        registeredSessionCallback = null;
      }
    };
  }),
}));

const mockCustomer: UserResponse = {
  id: 42,
  name: 'Taylor Customer',
  email: 'taylor@example.com',
  phone: '+15551234567',
  role: 'USER',
  status: 'ACTIVE',
  modifiedBy: 'SYSTEM',
  createdAt: '2026-01-15T10:00:00Z',
  updatedAt: '2026-01-15T10:00:00Z',
};

const mockAdmin: UserResponse = {
  id: 1,
  name: 'Morgan Admin',
  email: 'morgan@shopverse.com',
  phone: '+15559876543',
  role: 'ADMIN',
  status: 'ACTIVE',
  modifiedBy: 'SYSTEM',
  createdAt: '2026-01-01T08:00:00Z',
  updatedAt: '2026-01-01T08:00:00Z',
};

const mockAuthResponse = (user: UserResponse): AuthResponse => ({
  accessToken: 'mock-jwt-token-val',
  tokenType: 'Bearer',
  expiresIn: 3600,
  user,
});

describe('AuthContext & useAuth (Package F2.3)', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    registeredSessionCallback = null;
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
  });

  const createWrapper = (skipInitialRestore = false) => {
    return ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <AuthProvider skipInitialRestore={skipInitialRestore}>
          {children}
        </AuthProvider>
      </QueryClientProvider>
    );
  };

  it('throws an informative error if useAuth is accessed outside of AuthProvider', () => {
    // Suppress console.error in test output for intentional throw
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      renderHook(() => useAuth());
    }).toThrow('useAuth must be used within an AuthProvider');

    consoleSpy.mockRestore();
  });

  describe('Session Restoration Lifecycle', () => {
    it('successfully restores session on mount via refresh + getProfile and sets customer role', async () => {
      vi.mocked(authApi.refresh).mockResolvedValueOnce(mockAuthResponse(mockCustomer));
      vi.mocked(authApi.getProfile).mockResolvedValueOnce(mockCustomer);

      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(false),
      });

      // Initially LOADING
      expect(result.current.status).toBe('LOADING');
      expect(result.current.isAuthenticated).toBe(false);

      await waitFor(() => {
        expect(result.current.status).toBe('AUTHENTICATED');
      });

      expect(authApi.refresh).toHaveBeenCalledTimes(1);
      expect(authApi.getProfile).toHaveBeenCalledWith(42);
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.isAdmin).toBe(false);
      expect(result.current.user).toEqual({
        ...mockCustomer,
        isAdmin: false,
      });
    });

    it('successfully restores session and correctly derives isAdmin for ADMIN role', async () => {
      vi.mocked(authApi.refresh).mockResolvedValueOnce(mockAuthResponse(mockAdmin));
      vi.mocked(authApi.getProfile).mockResolvedValueOnce(mockAdmin);

      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(false),
      });

      await waitFor(() => {
        expect(result.current.status).toBe('AUTHENTICATED');
      });

      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.isAdmin).toBe(true);
      expect(result.current.user?.role).toBe('ADMIN');
    });

    it('transitions to UNAUTHENTICATED when refresh cookie is missing or expired (401)', async () => {
      vi.mocked(authApi.refresh).mockRejectedValueOnce(new Error('Unauthorized 401'));

      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(false),
      });

      await waitFor(() => {
        expect(result.current.status).toBe('UNAUTHENTICATED');
      });

      expect(authApi.refresh).toHaveBeenCalledTimes(1);
      expect(authApi.getProfile).not.toHaveBeenCalled();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
      expect(setAccessToken).toHaveBeenCalledWith(null);
    });

    it('transitions to UNAUTHENTICATED if profile retrieval fails after refresh', async () => {
      vi.mocked(authApi.refresh).mockResolvedValueOnce(mockAuthResponse(mockCustomer));
      vi.mocked(authApi.getProfile).mockRejectedValueOnce(new Error('Network profile error'));

      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(false),
      });

      await waitFor(() => {
        expect(result.current.status).toBe('UNAUTHENTICATED');
      });

      expect(authApi.refresh).toHaveBeenCalledTimes(1);
      expect(authApi.getProfile).toHaveBeenCalledWith(42);
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
      expect(setAccessToken).toHaveBeenCalledWith(null);
    });

    it('deduplicates restoration requests in React StrictMode', async () => {
      vi.mocked(authApi.refresh).mockResolvedValue(mockAuthResponse(mockCustomer));
      vi.mocked(authApi.getProfile).mockResolvedValue(mockCustomer);

      const StrictModeWrapper = ({ children }: { children: React.ReactNode }) => (
        <StrictMode>
          <QueryClientProvider client={queryClient}>
            <AuthProvider skipInitialRestore={false}>
              {children}
            </AuthProvider>
          </QueryClientProvider>
        </StrictMode>
      );

      const { result } = renderHook(() => useAuth(), {
        wrapper: StrictModeWrapper,
      });

      await waitFor(() => {
        expect(result.current.status).toBe('AUTHENTICATED');
      });

      // StrictMode mounts, unmounts, and re-mounts.
      // Thanks to restorationPromiseRef / hasRestoredRef, refresh must only be called once!
      expect(authApi.refresh).toHaveBeenCalledTimes(1);
      expect(authApi.getProfile).toHaveBeenCalledTimes(1);
    });
  });

  describe('Session Expiration Callback Handling', () => {
    it('safely drops session to UNAUTHENTICATED when central client fires onSessionExpired', async () => {
      vi.mocked(authApi.refresh).mockResolvedValueOnce(mockAuthResponse(mockCustomer));
      vi.mocked(authApi.getProfile).mockResolvedValueOnce(mockCustomer);

      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(false),
      });

      await waitFor(() => {
        expect(result.current.status).toBe('AUTHENTICATED');
      });

      expect(typeof registeredSessionCallback).toBe('function');

      // Trigger the background session expired callback (simulating response interceptor failure)
      act(() => {
        if (registeredSessionCallback) {
          registeredSessionCallback();
        }
      });

      expect(result.current.status).toBe('UNAUTHENTICATED');
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
      expect(setAccessToken).toHaveBeenCalledWith(null);
    });
  });

  describe('Login Workflow', () => {
    it('updates state to AUTHENTICATED with user and isAdmin upon successful login', async () => {
      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(true), // Skip initial restore
      });

      expect(result.current.status).toBe('IDLE');
      expect(result.current.isAuthenticated).toBe(false);

      vi.mocked(authApi.login).mockResolvedValueOnce(mockAuthResponse(mockCustomer));

      let loggedInUser: any;
      await act(async () => {
        loggedInUser = await result.current.login({
          email: 'taylor@example.com',
          password: 'Password123!',
        });
      });

      expect(authApi.login).toHaveBeenCalledWith({
        email: 'taylor@example.com',
        password: 'Password123!',
      });
      expect(result.current.status).toBe('AUTHENTICATED');
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.isAdmin).toBe(false);
      expect(loggedInUser.id).toBe(42);
      expect(result.current.user?.email).toBe('taylor@example.com');
    });

    it('resets state to UNAUTHENTICATED and re-throws if login fails', async () => {
      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(true),
      });

      vi.mocked(authApi.login).mockRejectedValueOnce(new Error('Invalid credentials'));

      let loginError: unknown = null;
      await act(async () => {
        try {
          await result.current.login({
            email: 'wrong@example.com',
            password: 'BadPassword!',
          });
        } catch (err) {
          loginError = err;
        }
      });

      expect(loginError).toEqual(new Error('Invalid credentials'));
      expect(result.current.status).toBe('UNAUTHENTICATED');
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
      expect(setAccessToken).toHaveBeenCalledWith(null);
    });
  });

  describe('Logout & Logout-All Workflow', () => {
    it('logout clears local auth state and query cache even when API call succeeds', async () => {
      vi.mocked(authApi.refresh).mockResolvedValueOnce(mockAuthResponse(mockCustomer));
      vi.mocked(authApi.getProfile).mockResolvedValueOnce(mockCustomer);
      vi.mocked(authApi.logout).mockResolvedValueOnce({ message: 'Logged out successfully' });

      const clearSpy = vi.spyOn(queryClient, 'clear');

      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(false),
      });

      await waitFor(() => {
        expect(result.current.status).toBe('AUTHENTICATED');
      });

      await act(async () => {
        await result.current.logout();
      });

      expect(authApi.logout).toHaveBeenCalledTimes(1);
      expect(result.current.status).toBe('UNAUTHENTICATED');
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
      expect(setAccessToken).toHaveBeenCalledWith(null);
      expect(clearSpy).toHaveBeenCalled();
    });

    it('logout rethrows backend error to caller while guaranteeing local auth state and cache are purged', async () => {
      vi.mocked(authApi.refresh).mockResolvedValueOnce(mockAuthResponse(mockCustomer));
      vi.mocked(authApi.getProfile).mockResolvedValueOnce(mockCustomer);
      vi.mocked(authApi.logout).mockRejectedValueOnce(new Error('500 Internal Server Error'));

      const clearSpy = vi.spyOn(queryClient, 'clear');

      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(false),
      });

      await waitFor(() => {
        expect(result.current.status).toBe('AUTHENTICATED');
      });

      let logoutError: unknown = null;
      await act(async () => {
        try {
          await result.current.logout();
        } catch (err) {
          logoutError = err;
        }
      });

      expect(logoutError).toEqual(new Error('500 Internal Server Error'));
      expect(result.current.status).toBe('UNAUTHENTICATED');
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
      expect(setAccessToken).toHaveBeenCalledWith(null);
      expect(clearSpy).toHaveBeenCalled();
    });

    it('logoutAll calls authApi.logoutAll and purges auth state and query cache on success', async () => {
      vi.mocked(authApi.refresh).mockResolvedValueOnce(mockAuthResponse(mockCustomer));
      vi.mocked(authApi.getProfile).mockResolvedValueOnce(mockCustomer);
      vi.mocked(authApi.logoutAll).mockResolvedValueOnce({ message: 'All sessions revoked' });

      const clearSpy = vi.spyOn(queryClient, 'clear');

      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(false),
      });

      await waitFor(() => {
        expect(result.current.status).toBe('AUTHENTICATED');
      });

      await act(async () => {
        await result.current.logoutAll();
      });

      expect(authApi.logoutAll).toHaveBeenCalledTimes(1);
      expect(result.current.status).toBe('UNAUTHENTICATED');
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
      expect(clearSpy).toHaveBeenCalled();
    });

    it('logoutAll rethrows backend error on failure so caller does not falsely claim all sessions were revoked', async () => {
      vi.mocked(authApi.refresh).mockResolvedValueOnce(mockAuthResponse(mockCustomer));
      vi.mocked(authApi.getProfile).mockResolvedValueOnce(mockCustomer);
      vi.mocked(authApi.logoutAll).mockRejectedValueOnce(new Error('Network Error on LogoutAll'));

      const clearSpy = vi.spyOn(queryClient, 'clear');

      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(false),
      });

      await waitFor(() => {
        expect(result.current.status).toBe('AUTHENTICATED');
      });

      let logoutError: unknown = null;
      await act(async () => {
        try {
          await result.current.logoutAll();
        } catch (err) {
          logoutError = err;
        }
      });

      expect(logoutError).toEqual(new Error('Network Error on LogoutAll'));
      expect(result.current.status).toBe('UNAUTHENTICATED');
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
      expect(clearSpy).toHaveBeenCalled();
    });
  });

  describe('Race Conditions: Session Restoration vs User Actions', () => {
    it('in-progress background restoration resolving late does not overwrite a newer manual login', async () => {
      let resolveRefresh!: (value: any) => void;
      const refreshPromise = new Promise((resolve) => {
        resolveRefresh = resolve;
      });
      vi.mocked(authApi.refresh).mockReturnValueOnce(refreshPromise as any);

      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(false),
      });

      expect(result.current.status).toBe('LOADING');

      // While background refresh is in-flight, user manually logs in as admin
      const loggedInAdmin: UserResponse = {
        ...mockAdmin,
        name: 'Manual Login Admin',
      };
      vi.mocked(authApi.login).mockResolvedValueOnce(mockAuthResponse(loggedInAdmin));

      await act(async () => {
        await result.current.login({
          email: 'admin@shopverse.com',
          password: 'Password123!',
        });
      });

      expect(result.current.status).toBe('AUTHENTICATED');
      expect(result.current.user?.name).toBe('Manual Login Admin');
      expect(result.current.isAdmin).toBe(true);

      // Now the slower background restoration completes with stale customer
      vi.mocked(authApi.getProfile).mockResolvedValueOnce(mockCustomer);
      await act(async () => {
        resolveRefresh(mockAuthResponse(mockCustomer));
      });

      // User remains the manually logged-in admin (not overwritten!)
      expect(result.current.status).toBe('AUTHENTICATED');
      expect(result.current.user?.name).toBe('Manual Login Admin');
      expect(result.current.isAdmin).toBe(true);
    });

    it('in-progress background restoration failing late does not unauthenticate a newer manual login', async () => {
      let rejectRefresh!: (reason: any) => void;
      const refreshPromise = new Promise((_, reject) => {
        rejectRefresh = reject;
      });
      vi.mocked(authApi.refresh).mockReturnValueOnce(refreshPromise as any);

      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(false),
      });

      expect(result.current.status).toBe('LOADING');

      // User manually logs in while refresh is in-flight
      vi.mocked(authApi.login).mockResolvedValueOnce(mockAuthResponse(mockCustomer));
      await act(async () => {
        await result.current.login({
          email: 'taylor@example.com',
          password: 'Password123!',
        });
      });

      expect(result.current.status).toBe('AUTHENTICATED');
      expect(result.current.user?.name).toBe('Taylor Customer');

      // Background refresh rejects with 401
      await act(async () => {
        rejectRefresh(new Error('401 Unauthorized'));
      });

      // Session remains AUTHENTICATED because restoration was superseded
      expect(result.current.status).toBe('AUTHENTICATED');
      expect(result.current.user?.name).toBe('Taylor Customer');
      expect(result.current.isAuthenticated).toBe(true);
    });
  });

  describe('Profile Updates', () => {
    it('updateUser merges changed fields and recalculates isAdmin if role is modified', async () => {
      vi.mocked(authApi.refresh).mockResolvedValueOnce(mockAuthResponse(mockCustomer));
      vi.mocked(authApi.getProfile).mockResolvedValueOnce(mockCustomer);

      const { result } = renderHook(() => useAuth(), {
        wrapper: createWrapper(false),
      });

      await waitFor(() => {
        expect(result.current.status).toBe('AUTHENTICATED');
      });

      act(() => {
        result.current.updateUser({ name: 'Taylor Swift', phone: '+15559998888' });
      });

      expect(result.current.user?.name).toBe('Taylor Swift');
      expect(result.current.user?.phone).toBe('+15559998888');
      expect(result.current.user?.email).toBe('taylor@example.com');
      expect(result.current.isAdmin).toBe(false);

      // Promoting role dynamically adjusts isAdmin
      act(() => {
        result.current.updateUser({ role: 'ADMIN' });
      });

      expect(result.current.user?.role).toBe('ADMIN');
      expect(result.current.isAdmin).toBe(true);
    });
  });
});
