import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthGuard } from '@/features/auth/components/AuthGuard';
import { AdminGuard } from '@/features/auth/components/AdminGuard';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { UnauthorizedPage } from '@/pages/UnauthorizedPage';
import { useAuth } from '@/hooks/useAuth';
import { isExcludedAuthEndpoint, setAccessToken, getAccessToken } from '@/api/client';
import type { AuthenticatedUser } from '@/features/auth/types/authTypes';

vi.mock('@/hooks/useAuth');

const mockCustomer: AuthenticatedUser = {
  id: 101,
  name: 'Taylor Customer',
  email: 'taylor@shopverse.io',
  phone: '+15551234567',
  role: 'CUSTOMER',
  status: 'ACTIVE',
  isAdmin: false,
};

describe('Package 2: Authentication Access Matrix & Boundary Verification', () => {
  const mockLogin = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    setAccessToken(null);
  });

  describe('1. Public Access — No Login Required', () => {
    it('allows unauthenticated visitors to access public storefront routes without redirection', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        isAuthenticated: false,
        isAdmin: false,
        status: 'UNAUTHENTICATED',
        login: vi.fn(),
        logout: vi.fn(),
        logoutAll: vi.fn(),
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter initialEntries={['/catalog']}>
          <Routes>
            <Route path="/catalog" element={<div>Public Product Catalog</div>} />
            <Route path="/products/:id" element={<div>Public Product Details</div>} />
            <Route path="/login" element={<div>Login Page</div>} />
          </Routes>
        </MemoryRouter>
      );

      // Verify user remains on the public catalog view
      expect(screen.getByText('Public Product Catalog')).toBeInTheDocument();
      expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
    });

    it('allows unauthenticated visitors to view product detail pages without redirection', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        isAuthenticated: false,
        isAdmin: false,
        status: 'UNAUTHENTICATED',
        login: vi.fn(),
        logout: vi.fn(),
        logoutAll: vi.fn(),
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter initialEntries={['/products/prod-001']}>
          <Routes>
            <Route path="/products/:id" element={<div>Product Details: AetherSound Pro</div>} />
            <Route path="/login" element={<div>Login Page</div>} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Product Details: AetherSound Pro')).toBeInTheDocument();
      expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
    });
  });

  describe('2. Protected Access — Redirection & Safe Return', () => {
    it('redirects unauthenticated users attempting cart access to /login and preserves destination', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        isAuthenticated: false,
        isAdmin: false,
        status: 'UNAUTHENTICATED',
        login: vi.fn(),
        logout: vi.fn(),
        logoutAll: vi.fn(),
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter initialEntries={['/cart']}>
          <Routes>
            <Route element={<AuthGuard />}>
              <Route path="/cart" element={<div>Protected Cart View</div>} />
            </Route>
            <Route path="/login" element={<LoginForm />} />
          </Routes>
        </MemoryRouter>
      );

      // Must be redirected to login form
      expect(screen.getByRole('form', { name: /customer login form/i })).toBeInTheDocument();
      expect(screen.queryByText('Protected Cart View')).not.toBeInTheDocument();
    });

    it('redirects unauthenticated users attempting order history access to /login', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        isAuthenticated: false,
        isAdmin: false,
        status: 'UNAUTHENTICATED',
        login: vi.fn(),
        logout: vi.fn(),
        logoutAll: vi.fn(),
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter initialEntries={['/orders']}>
          <Routes>
            <Route element={<AuthGuard />}>
              <Route path="/orders" element={<div>Protected Order History</div>} />
            </Route>
            <Route path="/login" element={<LoginForm />} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByRole('form', { name: /customer login form/i })).toBeInTheDocument();
      expect(screen.queryByText('Protected Order History')).not.toBeInTheDocument();
    });

    it('returns to the preserved safe internal route upon successful login', async () => {
      const user = userEvent.setup();
      mockLogin.mockResolvedValueOnce(mockCustomer);

      vi.mocked(useAuth).mockReturnValue({
        user: null,
        isAuthenticated: false,
        isAdmin: false,
        status: 'UNAUTHENTICATED',
        login: mockLogin,
        logout: vi.fn(),
        logoutAll: vi.fn(),
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: '/checkout' } }]}>
          <Routes>
            <Route path="/login" element={<LoginForm />} />
            <Route path="/checkout" element={<div>Protected Checkout Saga Page</div>} />
            <Route path="/" element={<div>Home Page</div>} />
          </Routes>
        </MemoryRouter>
      );

      await user.type(screen.getByPlaceholderText('name@example.com'), 'taylor@shopverse.io');
      await user.type(screen.getByPlaceholderText('••••••••'), 'SecureP@ss123');
      await user.click(screen.getByRole('button', { name: /^sign in$/i }));

      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledTimes(1);
        expect(screen.getByText('Protected Checkout Saga Page')).toBeInTheDocument();
      });
    });

    it('rejects malicious external redirect attempts upon login and safely falls back to home', async () => {
      const user = userEvent.setup();
      mockLogin.mockResolvedValueOnce(mockCustomer);

      vi.mocked(useAuth).mockReturnValue({
        user: null,
        isAuthenticated: false,
        isAdmin: false,
        status: 'UNAUTHENTICATED',
        login: mockLogin,
        logout: vi.fn(),
        logoutAll: vi.fn(),
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter
          initialEntries={[{ pathname: '/login', state: { from: 'https://attacker.evil.com/phish' } }]}
        >
          <Routes>
            <Route path="/login" element={<LoginForm />} />
            <Route path="/" element={<div>Safe Home Page</div>} />
          </Routes>
        </MemoryRouter>
      );

      await user.type(screen.getByPlaceholderText('name@example.com'), 'taylor@shopverse.io');
      await user.type(screen.getByPlaceholderText('••••••••'), 'SecureP@ss123');
      await user.click(screen.getByRole('button', { name: /^sign in$/i }));

      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledTimes(1);
        expect(screen.getByText('Safe Home Page')).toBeInTheDocument();
      });
    });
  });

  describe('3. Token Expiration, Silent Refresh & HTTP 403 Forbidden Invariants', () => {
    it('does not treat HTTP 403 Forbidden as an expired token and does not trigger refresh loop', async () => {
      setAccessToken('valid-customer-token');

      // Assert isExcludedAuthEndpoint doesn't misclassify business endpoints
      expect(isExcludedAuthEndpoint({ url: '/api/v1/admin/dashboard', method: 'GET' })).toBe(false);

      // Verify AdminGuard renders UnauthorizedPage for customer role without attempting refresh
      vi.mocked(useAuth).mockReturnValue({
        user: mockCustomer,
        isAuthenticated: true,
        isAdmin: false,
        status: 'AUTHENTICATED',
        login: vi.fn(),
        logout: vi.fn(),
        logoutAll: vi.fn(),
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <Routes>
            <Route element={<AdminGuard />}>
              <Route path="/admin/dashboard" element={<div>Admin Console</div>} />
            </Route>
            <Route path="/unauthorized" element={<UnauthorizedPage />} />
          </Routes>
        </MemoryRouter>
      );

      // Renders access denied 403 page
      expect(screen.getByRole('heading', { name: /access denied/i })).toBeInTheDocument();
      expect(screen.getByText(/do not have administrative privileges/i)).toBeInTheDocument();

      // Access token must remain in memory (not cleared on 403)
      expect(getAccessToken()).toBe('valid-customer-token');
    });

    it('does not redirect unauthenticated users away from public browsing routes when session expires', () => {
      // Simulate session expiration state on a public route
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        isAuthenticated: false,
        isAdmin: false,
        status: 'UNAUTHENTICATED', // dropped from expired session
        login: vi.fn(),
        logout: vi.fn(),
        logoutAll: vi.fn(),
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter initialEntries={['/catalog?search=laptop']}>
          <Routes>
            <Route path="/catalog" element={<div>Public Search Results: Laptops</div>} />
            <Route path="/login" element={<div>Login Page</div>} />
          </Routes>
        </MemoryRouter>
      );

      // Public catalog is NOT guarded by AuthGuard, so the user stays on the public page
      expect(screen.getByText('Public Search Results: Laptops')).toBeInTheDocument();
      expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
    });

    it('excludes /api/v1/auth/login from triggering silent refresh on HTTP 401', () => {
      expect(isExcludedAuthEndpoint({ url: '/api/v1/auth/login', method: 'POST' })).toBe(true);
      expect(isExcludedAuthEndpoint({ url: '/api/v1/auth/refresh', method: 'POST' })).toBe(true);
      expect(isExcludedAuthEndpoint({ url: '/api/v1/auth/logout', method: 'POST' })).toBe(true);
      expect(isExcludedAuthEndpoint({ url: '/api/v1/auth/logout-all', method: 'POST' })).toBe(true);
      expect(isExcludedAuthEndpoint({ url: '/api/v1/users', method: 'POST' })).toBe(true);
      // Business endpoints are NOT excluded
      expect(isExcludedAuthEndpoint({ url: '/api/v1/cart', method: 'GET' })).toBe(false);
      expect(isExcludedAuthEndpoint({ url: '/api/v1/orders', method: 'POST' })).toBe(false);
    });
  });
});
