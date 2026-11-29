import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { onSessionExpired, setAccessToken } from '@/api/client';
import { authApi } from '@/features/auth/api/authApi';
import type {
  AuthenticatedUser,
  LoginRequest,
  UserResponse,
} from '@/features/auth/types/authTypes';

export type AuthStatus = 'IDLE' | 'LOADING' | 'AUTHENTICATED' | 'UNAUTHENTICATED';

export interface AuthContextValue {
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  status: AuthStatus;
  login: (credentials: LoginRequest) => Promise<AuthenticatedUser>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  updateUser: (updatedFields: Partial<UserResponse>) => void;
  refreshSession: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export interface AuthProviderProps {
  children: React.ReactNode;
  /**
   * Optional flag to disable automatic boot-time session restoration (primarily for testing).
   * Defaults to false.
   */
  skipInitialRestore?: boolean;
}

export function AuthProvider({
  children,
  skipInitialRestore = false,
}: AuthProviderProps) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>(skipInitialRestore ? 'IDLE' : 'LOADING');
  const [user, setUser] = useState<AuthenticatedUser | null>(null);

  // Guard against duplicate execution in React Strict Mode
  const restorationPromiseRef = useRef<Promise<void> | null>(null);
  const hasRestoredRef = useRef(false);

  // Monotonic epoch counter protecting against race conditions between background restoration and user actions
  const sessionEpochRef = useRef(0);

  /**
   * Performs silent session restoration via HttpOnly refresh cookie.
   * On 200 from refresh: stores access token, fetches profile via authenticated API,
   * sets AuthenticatedUser state, and transitions to AUTHENTICATED.
   * On failure: resets token and transitions to UNAUTHENTICATED.
   *
   * Protected against race conditions: if a newer login or logout action is initiated
   * while restoration is in-flight, the stale restoration resolution is safely ignored.
   */
  const restoreSession = useCallback(async (): Promise<void> => {
    const currentEpoch = ++sessionEpochRef.current;
    setStatus('LOADING');

    try {
      const authResp = await authApi.refresh();
      if (sessionEpochRef.current !== currentEpoch) {
        return; // Superseded by a newer session action
      }

      if (!authResp?.user?.id) {
        throw new Error('Refresh response did not contain user information');
      }

      // Fetch user profile using the authenticated API
      const profile = await authApi.getProfile(authResp.user.id);
      if (sessionEpochRef.current !== currentEpoch) {
        return; // Superseded by a newer session action
      }

      const authUser: AuthenticatedUser = {
        ...profile,
        isAdmin: profile.role === 'ADMIN' || profile.role === 'ROLE_ADMIN',
      };

      setUser(authUser);
      setStatus('AUTHENTICATED');
    } catch {
      if (sessionEpochRef.current !== currentEpoch) {
        return; // Superseded by a newer session action
      }

      setAccessToken(null);
      setUser(null);
      setStatus('UNAUTHENTICATED');
    }
  }, []);

  /**
   * Public refresh session method for manual or scheduled session renewal.
   */
  const refreshSession = useCallback(async (): Promise<void> => {
    return restoreSession();
  }, [restoreSession]);

  /**
   * Startup effect: Initiates silent restoration unless skipped.
   * Deduplicates React Strict Mode double-invocation via restorationPromiseRef.
   */
  useEffect(() => {
    if (skipInitialRestore || hasRestoredRef.current) {
      return;
    }

    if (!restorationPromiseRef.current) {
      restorationPromiseRef.current = restoreSession().finally(() => {
        hasRestoredRef.current = true;
        restorationPromiseRef.current = null;
      });
    }
  }, [skipInitialRestore, restoreSession]);

  /**
   * Subscribes to the central Axios client's session-expiration event.
   * When an unrecoverable refresh error occurs in the response interceptor,
   * safely drops authentication state to UNAUTHENTICATED without full page reload
   * and clears sensitive TanStack Query caches.
   */
  useEffect(() => {
    const unsubscribe = onSessionExpired(() => {
      ++sessionEpochRef.current;
      setAccessToken(null);
      setUser(null);
      setStatus('UNAUTHENTICATED');
      queryClient.clear();
    });

    return unsubscribe;
  }, [queryClient]);

  /**
   * Authenticates user credentials, sets authenticated state, and returns the AuthenticatedUser.
   * Increments sessionEpochRef to supersede any in-flight background startup restoration.
   */
  const login = useCallback(
    async (credentials: LoginRequest): Promise<AuthenticatedUser> => {
      const currentEpoch = ++sessionEpochRef.current;
      setStatus('LOADING');

      try {
        const authResp = await authApi.login(credentials);
        if (sessionEpochRef.current !== currentEpoch) {
          throw new Error('Login superseded by another authentication action');
        }

        if (!authResp?.user) {
          throw new Error('Login response did not contain user details');
        }

        const authUser: AuthenticatedUser = {
          ...authResp.user,
          isAdmin: authResp.user.role === 'ADMIN' || authResp.user.role === 'ROLE_ADMIN',
        };

        setUser(authUser);
        setStatus('AUTHENTICATED');
        return authUser;
      } catch (error) {
        if (sessionEpochRef.current === currentEpoch) {
          setAccessToken(null);
          setUser(null);
          setStatus('UNAUTHENTICATED');
        }
        throw error;
      }
    },
    []
  );

  /**
   * Terminates the current device session.
   * Clears in-memory token, resets user state, and clears user-specific query caches.
   * If the backend request fails (e.g. network failure), re-throws the error to the caller
   * while guaranteeing that local authentication state and query caches are purged.
   */
  const logout = useCallback(async (): Promise<void> => {
    ++sessionEpochRef.current;
    setStatus('LOADING');
    try {
      await authApi.logout();
    } finally {
      setAccessToken(null);
      setUser(null);
      setStatus('UNAUTHENTICATED');
      queryClient.clear();
    }
  }, [queryClient]);

  /**
   * Terminates all active sessions across all devices for this user account.
   * Clears in-memory token, resets user state, and clears user-specific query caches.
   * If the backend request fails, re-throws the error so the UI does not falsely claim
   * all remote sessions were revoked, while still purging local credentials.
   */
  const logoutAll = useCallback(async (): Promise<void> => {
    ++sessionEpochRef.current;
    setStatus('LOADING');
    try {
      await authApi.logoutAll();
    } finally {
      setAccessToken(null);
      setUser(null);
      setStatus('UNAUTHENTICATED');
      queryClient.clear();
    }
  }, [queryClient]);

  /**
   * Updates locally held profile fields (e.g. after successful profile edit).
   * Automatically re-evaluates isAdmin based on the updated role.
   */
  const updateUser = useCallback((updatedFields: Partial<UserResponse>): void => {
    setUser((prev) => {
      if (!prev) return null;
      const merged: UserResponse = { ...prev, ...updatedFields };
      return {
        ...merged,
        isAdmin: merged.role === 'ADMIN' || merged.role === 'ROLE_ADMIN',
      };
    });
  }, []);

  const isAuthenticated = status === 'AUTHENTICATED' && user !== null;
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'ROLE_ADMIN';

  const contextValue = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated,
      isAdmin,
      status,
      login,
      logout,
      logoutAll,
      updateUser,
      refreshSession,
    }),
    [
      user,
      isAuthenticated,
      isAdmin,
      status,
      login,
      logout,
      logoutAll,
      updateUser,
      refreshSession,
    ]
  );

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
}
