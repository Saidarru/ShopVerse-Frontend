import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/context/AuthContext';
import { AuthGuard } from '@/features/auth/components/AuthGuard';
import { AdminGuard } from '@/features/auth/components/AdminGuard';
import { authApi } from '@/features/auth/api/authApi';
import { useAuth } from '@/hooks/useAuth';
import { getAccessToken, setAccessToken } from '@/api/client';
import type { AuthenticatedUser } from '@/features/auth/types/authTypes';

vi.mock('@/features/auth/api/authApi');

const mockCustomer: AuthenticatedUser = {
  id: 10,
  name: 'Standard Customer',
  email: 'customer@shopverse.io',
  phone: '+15551234567',
  role: 'CUSTOMER',
  status: 'ACTIVE',
  isAdmin: false,
};

const mockAdmin: AuthenticatedUser = {
  id: 1,
  name: 'Super Admin',
  email: 'admin@shopverse.io',
  phone: '+15559990000',
  role: 'ROLE_ADMIN',
  status: 'ACTIVE',
  isAdmin: true,
};

describe('Package F2.8: Security and Authorization Boundary Matrix', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();
    setAccessToken(null);
  });

  it('Matrix Row 1: Anonymous user navigating to /profile is redirected to /login with state.from', async () => {
    // Silent refresh returns null / fails
    vi.mocked(authApi.refresh).mockRejectedValueOnce(new Error('No active cookie'));

    const LocationWatcher = () => {
      const { user } = useAuth();
      return <div>Login Screen - Authenticated: {String(!!user)}</div>;
    };

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/profile']}>
            <Routes>
              <Route element={<AuthGuard />}>
                <Route path="/profile" element={<div>Secret Customer Profile</div>} />
              </Route>
              <Route path="/login" element={<LocationWatcher />} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Login Screen/i)).toBeInTheDocument();
      expect(screen.queryByText('Secret Customer Profile')).not.toBeInTheDocument();
    });
  });

  it('Matrix Row 2: Customer user navigating to /profile is allowed access', async () => {
    vi.mocked(authApi.refresh).mockResolvedValueOnce({
      accessToken: 'token-cust-123',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: mockCustomer,
    });
    vi.mocked(authApi.getProfile).mockResolvedValueOnce(mockCustomer);

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/profile']}>
            <Routes>
              <Route element={<AuthGuard />}>
                <Route path="/profile" element={<div>Secret Customer Profile</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Secret Customer Profile')).toBeInTheDocument();
    });
  });

  it('Matrix Row 3: Customer user navigating to admin route receives 403 UnauthorizedPage', async () => {
    vi.mocked(authApi.refresh).mockResolvedValueOnce({
      accessToken: 'token-cust-123',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: mockCustomer,
    });
    vi.mocked(authApi.getProfile).mockResolvedValueOnce(mockCustomer);

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin/dashboard']}>
            <Routes>
              <Route element={<AdminGuard />}>
                <Route path="/admin/dashboard" element={<div>Privileged Admin Console</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /access denied/i })).toBeInTheDocument();
      expect(screen.queryByText('Privileged Admin Console')).not.toBeInTheDocument();
    });
  });

  it('Matrix Row 4: Admin user navigating to admin route is permitted access', async () => {
    vi.mocked(authApi.refresh).mockResolvedValueOnce({
      accessToken: 'token-admin-999',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: mockAdmin,
    });
    vi.mocked(authApi.getProfile).mockResolvedValueOnce(mockAdmin);

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin/dashboard']}>
            <Routes>
              <Route element={<AdminGuard />}>
                <Route path="/admin/dashboard" element={<div>Privileged Admin Console</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Privileged Admin Console')).toBeInTheDocument();
    });
  });

  it('Matrix Row 5: When session restoration is pending, LoadingSkeleton is rendered', () => {
    // Unresolved refresh promise simulates in-flight boot restoration
    vi.mocked(authApi.refresh).mockReturnValue(new Promise(() => {}));

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/profile']}>
            <Routes>
              <Route element={<AuthGuard />}>
                <Route path="/profile" element={<div>Protected Content</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(screen.getByRole('status', { name: /checking authentication status/i })).toBeInTheDocument();
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  it('Matrix Row 6: When silent refresh fails, state cleanly transitions to UNAUTHENTICATED', async () => {
    vi.mocked(authApi.refresh).mockRejectedValueOnce(new Error('Session Expired'));

    const StateProbe = () => {
      const { status, isAuthenticated, user } = useAuth();
      return (
        <div>
          <span data-testid="status">{status}</span>
          <span data-testid="isAuth">{String(isAuthenticated)}</span>
          <span data-testid="hasUser">{String(!!user)}</span>
        </div>
      );
    };

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StateProbe />
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('UNAUTHENTICATED');
      expect(screen.getByTestId('isAuth').textContent).toBe('false');
      expect(screen.getByTestId('hasUser').textContent).toBe('false');
    });
  });

  it('Matrix Row 7: Access token is absent in memory when unauthenticated', () => {
    expect(getAccessToken()).toBeNull();
  });

  it('Matrix Row 8: Logout clears in-memory token, user state, and query cache', async () => {
    vi.mocked(authApi.refresh).mockResolvedValueOnce({
      accessToken: 'token-active-777',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: mockCustomer,
    });
    vi.mocked(authApi.getProfile).mockResolvedValueOnce(mockCustomer);
    vi.mocked(authApi.logout).mockResolvedValueOnce({ message: 'Logged out successfully' });

    // Seed query cache
    queryClient.setQueryData(['sensitiveUserData'], { orders: [1, 2, 3] });
    expect(queryClient.getQueryData(['sensitiveUserData'])).toBeDefined();

    const LogoutTrigger = () => {
      const { logout, status, user } = useAuth();
      return (
        <div>
          <span data-testid="status">{status}</span>
          <span data-testid="user">{user?.name || 'none'}</span>
          <button onClick={() => logout()}>Perform Logout</button>
        </div>
      );
    };

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <LogoutTrigger />
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('AUTHENTICATED');
    });

    // Trigger logout
    screen.getByRole('button', { name: /perform logout/i }).click();

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('UNAUTHENTICATED');
      expect(screen.getByTestId('user').textContent).toBe('none');
    });

    expect(getAccessToken()).toBeNull();
    // Cache was purged
    expect(queryClient.getQueryData(['sensitiveUserData'])).toBeUndefined();
  });

  it('Matrix Row 9: When logoutAll fails, local state and cache are STILL cleared without false server confirmation', async () => {
    vi.mocked(authApi.refresh).mockResolvedValueOnce({
      accessToken: 'token-to-fail',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: mockCustomer,
    });
    vi.mocked(authApi.getProfile).mockResolvedValueOnce(mockCustomer);
    vi.mocked(authApi.logoutAll).mockRejectedValueOnce(new Error('Network Gateway Timeout'));

    queryClient.setQueryData(['sensitiveProfileCache'], { secret: 'data' });

    let caughtError: Error | null = null;
    const LogoutAllTrigger = () => {
      const { logoutAll, status, user } = useAuth();
      return (
        <div>
          <span data-testid="status">{status}</span>
          <span data-testid="user">{user?.name || 'none'}</span>
          <button
            onClick={async () => {
              try {
                await logoutAll();
              } catch (err) {
                caughtError = err as Error;
              }
            }}
          >
            Perform LogoutAll
          </button>
        </div>
      );
    };

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <LogoutAllTrigger />
        </AuthProvider>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('AUTHENTICATED');
    });

    screen.getByRole('button', { name: /perform logoutall/i }).click();

    await waitFor(() => {
      // Local state wiped even on backend error
      expect(screen.getByTestId('status').textContent).toBe('UNAUTHENTICATED');
      expect(screen.getByTestId('user').textContent).toBe('none');
      expect(caughtError).not.toBeNull();
      expect(caughtError?.message).toBe('Network Gateway Timeout');
    });

    expect(getAccessToken()).toBeNull();
    expect(queryClient.getQueryData(['sensitiveProfileCache'])).toBeUndefined();
  });
});
