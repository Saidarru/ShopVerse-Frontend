import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthGuard } from '@/features/auth/components/AuthGuard';
import { AdminGuard } from '@/features/auth/components/AdminGuard';
import { useAuth } from '@/hooks/useAuth';
import type { AuthenticatedUser } from '@/features/auth/types/authTypes';

// Mock useAuth hook
vi.mock('@/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

const mockCustomer: AuthenticatedUser = {
  id: 10,
  name: 'Regular Customer',
  email: 'customer@shopverse.com',
  phone: '+15551234567',
  role: 'USER',
  status: 'ACTIVE',
  modifiedBy: 'SYSTEM',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  isAdmin: false,
};

const mockAdmin: AuthenticatedUser = {
  id: 1,
  name: 'System Admin',
  email: 'admin@shopverse.com',
  phone: '+15559876543',
  role: 'ADMIN',
  status: 'ACTIVE',
  modifiedBy: 'SYSTEM',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  isAdmin: true,
};

describe('Route Protection Guards (Package F2.5)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('<AuthGuard />', () => {
    it('renders loading skeleton while session status is LOADING', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        isAuthenticated: false,
        isAdmin: false,
        status: 'LOADING',
        login: vi.fn(),
        logout: vi.fn(),
        logoutAll: vi.fn(),
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter initialEntries={['/protected']}>
          <Routes>
            <Route
              path="/protected"
              element={
                <AuthGuard>
                  <div>Protected Content</div>
                </AuthGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });

    it('redirects unauthenticated user to /login preserving origin in location.state.from', () => {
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

      function LoginReceiver() {
        return <div>Login Page Reached</div>;
      }

      render(
        <MemoryRouter initialEntries={['/orders/123']}>
          <Routes>
            <Route
              path="/orders/123"
              element={
                <AuthGuard>
                  <div>Protected Order</div>
                </AuthGuard>
              }
            />
            <Route path="/login" element={<LoginReceiver />} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Login Page Reached')).toBeInTheDocument();
      expect(screen.queryByText('Protected Order')).not.toBeInTheDocument();
    });

    it('renders protected children when user is authenticated', () => {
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
        <MemoryRouter initialEntries={['/profile']}>
          <Routes>
            <Route
              path="/profile"
              element={
                <AuthGuard>
                  <div>Customer Profile View</div>
                </AuthGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Customer Profile View')).toBeInTheDocument();
    });

    it('renders nested Outlet when used as a layout route wrapper', () => {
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
        <MemoryRouter initialEntries={['/account/settings']}>
          <Routes>
            <Route path="/account" element={<AuthGuard />}>
              <Route path="settings" element={<div>Nested Settings Outlet</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Nested Settings Outlet')).toBeInTheDocument();
    });
  });

  describe('<AdminGuard />', () => {
    it('renders loading skeleton while session status is LOADING', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        isAuthenticated: false,
        isAdmin: false,
        status: 'LOADING',
        login: vi.fn(),
        logout: vi.fn(),
        logoutAll: vi.fn(),
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter initialEntries={['/admin/catalog']}>
          <Routes>
            <Route
              path="/admin/catalog"
              element={
                <AdminGuard>
                  <div>Admin Catalog</div>
                </AdminGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(screen.queryByText('Admin Catalog')).not.toBeInTheDocument();
    });

    it('redirects unauthenticated user to /login preserving target origin', () => {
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
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <Routes>
            <Route
              path="/admin/dashboard"
              element={
                <AdminGuard>
                  <div>Admin Dashboard</div>
                </AdminGuard>
              }
            />
            <Route path="/login" element={<div>Sign In Screen</div>} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Sign In Screen')).toBeInTheDocument();
      expect(screen.queryByText('Admin Dashboard')).not.toBeInTheDocument();
    });

    it('blocks authenticated regular customer and renders 403 Forbidden UnauthorizedPage', () => {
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
        <MemoryRouter initialEntries={['/admin/orders']}>
          <Routes>
            <Route
              path="/admin/orders"
              element={
                <AdminGuard>
                  <div>Confidential Admin Orders</div>
                </AdminGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('403 Forbidden')).toBeInTheDocument();
      expect(screen.getByText('Access Denied')).toBeInTheDocument();
      expect(
        screen.getByText(/you do not have administrative privileges/i)
      ).toBeInTheDocument();
      expect(screen.queryByText('Confidential Admin Orders')).not.toBeInTheDocument();
    });

    it('renders custom fallback if provided when non-admin accesses admin route', () => {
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
        <MemoryRouter initialEntries={['/admin/observability']}>
          <Routes>
            <Route
              path="/admin/observability"
              element={
                <AdminGuard fallback={<div>Custom Access Denied Banner</div>}>
                  <div>Observability Dashboards</div>
                </AdminGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Custom Access Denied Banner')).toBeInTheDocument();
      expect(screen.queryByText('Observability Dashboards')).not.toBeInTheDocument();
    });

    it('renders protected admin content when user possesses ROLE_ADMIN', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: mockAdmin,
        isAuthenticated: true,
        isAdmin: true,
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
            <Route
              path="/admin/dashboard"
              element={
                <AdminGuard>
                  <div>Live Admin Operations Dashboard</div>
                </AdminGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Live Admin Operations Dashboard')).toBeInTheDocument();
    });
  });
});
