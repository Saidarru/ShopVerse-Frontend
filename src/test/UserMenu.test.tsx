import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { UserMenu } from '@/features/auth/components/UserMenu';
import { useAuth } from '@/hooks/useAuth';
import type { AuthenticatedUser } from '@/features/auth/types/authTypes';

// Mock useAuth
vi.mock('@/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

const mockCustomer: AuthenticatedUser = {
  id: 15,
  name: 'Taylor Swift',
  email: 'taylor@example.com',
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
  name: 'Morgan Admin',
  email: 'morgan@shopverse.com',
  phone: '+15559876543',
  role: 'ADMIN',
  status: 'ACTIVE',
  modifiedBy: 'SYSTEM',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  isAdmin: true,
};

describe('UserMenu Component (Package F2.6)', () => {
  const mockLogout = vi.fn();
  const mockLogoutAll = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Sign In and Register links when unauthenticated', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      isAdmin: false,
      status: 'UNAUTHENTICATED',
      login: vi.fn(),
      logout: mockLogout,
      logoutAll: mockLogoutAll,
      updateUser: vi.fn(),
      refreshSession: vi.fn(),
    });

    render(
      <MemoryRouter>
        <UserMenu />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: /register/i })).toHaveAttribute('href', '/register');
  });

  it('renders initials avatar and user name when authenticated as customer', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: mockCustomer,
      isAuthenticated: true,
      isAdmin: false,
      status: 'AUTHENTICATED',
      login: vi.fn(),
      logout: mockLogout,
      logoutAll: mockLogoutAll,
      updateUser: vi.fn(),
      refreshSession: vi.fn(),
    });

    render(
      <MemoryRouter>
        <UserMenu />
      </MemoryRouter>
    );

    // Initials "TS"
    expect(screen.getByText('TS')).toBeInTheDocument();
    expect(screen.getByText('Taylor Swift')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /user account menu/i })).toBeInTheDocument();
  });

  it('opens menu on click and displays profile link, order history, and customer role badge', async () => {
    const user = userEvent.setup();
    vi.mocked(useAuth).mockReturnValue({
      user: mockCustomer,
      isAuthenticated: true,
      isAdmin: false,
      status: 'AUTHENTICATED',
      login: vi.fn(),
      logout: mockLogout,
      logoutAll: mockLogoutAll,
      updateUser: vi.fn(),
      refreshSession: vi.fn(),
    });

    render(
      <MemoryRouter>
        <UserMenu />
      </MemoryRouter>
    );

    const menuTrigger = screen.getByRole('button', { name: /user account menu/i });
    await user.click(menuTrigger);

    await waitFor(() => {
      expect(screen.getByText('taylor@example.com')).toBeInTheDocument();
      expect(screen.getByText('Customer')).toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: /my profile/i })).toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: /order history/i })).toBeInTheDocument();
      // Admin console must NOT be visible for regular customer
      expect(screen.queryByRole('menuitem', { name: /admin console/i })).not.toBeInTheDocument();
    });
  });

  it('displays enabled Admin Console link only when isAdmin is true', async () => {
    const user = userEvent.setup();
    vi.mocked(useAuth).mockReturnValue({
      user: mockAdmin,
      isAuthenticated: true,
      isAdmin: true,
      status: 'AUTHENTICATED',
      login: vi.fn(),
      logout: mockLogout,
      logoutAll: mockLogoutAll,
      updateUser: vi.fn(),
      refreshSession: vi.fn(),
    });

    render(
      <MemoryRouter>
        <UserMenu />
      </MemoryRouter>
    );

    const menuTrigger = screen.getByRole('button', { name: /user account menu/i });
    await user.click(menuTrigger);

    await waitFor(() => {
      expect(screen.getByText('Administrator')).toBeInTheDocument();
      const adminItem = screen.getByRole('menuitem', { name: /admin console/i });
      expect(adminItem).toBeInTheDocument();
      expect(adminItem).toHaveAttribute('href', '/admin/dashboard');
      expect(adminItem).not.toHaveAttribute('aria-disabled', 'true');
    });
  });

  it('calls logout when Sign Out is clicked and confirmed', async () => {
    const user = userEvent.setup();
    mockLogout.mockResolvedValueOnce(undefined);

    vi.mocked(useAuth).mockReturnValue({
      user: mockCustomer,
      isAuthenticated: true,
      isAdmin: false,
      status: 'AUTHENTICATED',
      login: vi.fn(),
      logout: mockLogout,
      logoutAll: mockLogoutAll,
      updateUser: vi.fn(),
      refreshSession: vi.fn(),
    });

    render(
      <MemoryRouter>
        <UserMenu />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /user account menu/i }));

    const signOutBtn = await screen.findByRole('menuitem', { name: /^sign out$/i });
    await user.click(signOutBtn);

    // Dialog opens; click confirm
    const confirmBtn = await screen.findByRole('button', { name: /^sign out$/i });
    await user.click(confirmBtn);

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it('calls logoutAll when Sign Out All Devices is clicked and confirmed', async () => {
    const user = userEvent.setup();
    mockLogoutAll.mockResolvedValueOnce(undefined);

    vi.mocked(useAuth).mockReturnValue({
      user: mockCustomer,
      isAuthenticated: true,
      isAdmin: false,
      status: 'AUTHENTICATED',
      login: vi.fn(),
      logout: mockLogout,
      logoutAll: mockLogoutAll,
      updateUser: vi.fn(),
      refreshSession: vi.fn(),
    });

    render(
      <MemoryRouter>
        <UserMenu />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /user account menu/i }));

    const signOutAllBtn = await screen.findByRole('menuitem', { name: /^sign out all devices$/i });
    await user.click(signOutAllBtn);

    // Dialog opens; click confirm
    const confirmBtn = await screen.findByRole('button', { name: /^sign out all devices$/i });
    await user.click(confirmBtn);

    expect(mockLogoutAll).toHaveBeenCalledTimes(1);
  });
});
