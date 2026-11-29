import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { LogoutConfirmDialog } from '@/features/auth/components/LogoutConfirmDialog';
import { ProfilePage } from '@/pages/ProfilePage';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

import type { AuthenticatedUser } from '@/features/auth/types/authTypes';

vi.mock('@/hooks/useAuth');
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

const mockUser: AuthenticatedUser = {
  id: 42,
  name: 'Alex Hunter',
  email: 'alex@example.com',
  phone: '+15551234567',
  role: 'CUSTOMER',
  status: 'ACTIVE',
  isAdmin: false,
  createdAt: '2026-01-15T08:00:00Z',
  updatedAt: '2026-02-10T12:00:00Z',
};

describe('Package F2.7: Session Invalidation & Logout Actions', () => {
  const mockLogout = vi.fn();
  const mockLogoutAll = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('LogoutConfirmDialog Component', () => {
    it('renders single-device logout confirmation dialog correctly', () => {
      render(
        <LogoutConfirmDialog
          open={true}
          onOpenChange={vi.fn()}
          onConfirm={vi.fn()}
          mode="single"
        />
      );

      expect(screen.getByRole('heading', { name: /sign out of shopverse\?/i })).toBeInTheDocument();
      expect(
        screen.getByText(/your current session on this device will end and in-memory security tokens will be cleared/i)
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^sign out$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^cancel$/i })).toBeInTheDocument();
    });

    it('renders all-devices logout confirmation dialog with elevated warning', () => {
      render(
        <LogoutConfirmDialog
          open={true}
          onOpenChange={vi.fn()}
          onConfirm={vi.fn()}
          mode="all"
        />
      );

      expect(screen.getByRole('heading', { name: /sign out all devices\?/i })).toBeInTheDocument();
      expect(
        screen.getByText(/this action will invalidate all active refresh tokens on the server/i)
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^sign out all devices$/i })).toBeInTheDocument();
    });

    it('cancels dialog without invoking onConfirm', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      const onConfirm = vi.fn();

      render(
        <LogoutConfirmDialog
          open={true}
          onOpenChange={onOpenChange}
          onConfirm={onConfirm}
          mode="single"
        />
      );

      await user.click(screen.getByRole('button', { name: /^cancel$/i }));
      expect(onOpenChange).toHaveBeenCalledWith(false);
      expect(onConfirm).not.toHaveBeenCalled();
    });

    it('invokes onConfirm when confirmed', async () => {
      const user = userEvent.setup();
      const onConfirm = vi.fn();

      render(
        <LogoutConfirmDialog
          open={true}
          onOpenChange={vi.fn()}
          onConfirm={onConfirm}
          mode="single"
        />
      );

      await user.click(screen.getByRole('button', { name: /^sign out$/i }));
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it('disables cancel and confirm buttons when isLoading is true to prevent duplicate submissions', () => {
      render(
        <LogoutConfirmDialog
          open={true}
          onOpenChange={vi.fn()}
          onConfirm={vi.fn()}
          mode="all"
          isLoading={true}
        />
      );

      expect(screen.getByRole('button', { name: /^cancel$/i })).toBeDisabled();
      expect(screen.getByRole('button', { name: /^sign out all devices$/i })).toBeDisabled();
    });
  });

  describe('ProfilePage Security Card & Logout Actions', () => {
    it('renders "Sign Out All Devices" security action card on ProfilePage', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        isAdmin: false,
        isAuthenticated: true,
        status: 'AUTHENTICATED',
        login: vi.fn(),
        logout: mockLogout,
        logoutAll: mockLogoutAll,
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter>
          <ProfilePage />
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { name: /sign out all devices/i })).toBeInTheDocument();
      expect(
        screen.getByText(/revoke all active refresh sessions across all browsers and devices for your account/i)
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^sign out all devices$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^sign out this device$/i })).toBeInTheDocument();
    });

    it('executes single logout on confirmation and surfaces success feedback', async () => {
      const user = userEvent.setup();
      mockLogout.mockResolvedValueOnce(undefined);

      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        isAdmin: false,
        isAuthenticated: true,
        status: 'AUTHENTICATED',
        login: vi.fn(),
        logout: mockLogout,
        logoutAll: mockLogoutAll,
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter>
          <ProfilePage />
        </MemoryRouter>
      );

      // Click "Sign Out This Device"
      await user.click(screen.getByRole('button', { name: /^sign out this device$/i }));

      // Confirm dialog opens
      expect(screen.getByRole('heading', { name: /sign out of shopverse\?/i })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /^sign out$/i }));

      await waitFor(() => {
        expect(mockLogout).toHaveBeenCalledTimes(1);
        expect(toast.success).toHaveBeenCalledWith('Signed out successfully');
      });
    });

    it('handles single logout backend failure with advisory warning without pretending server confirmed', async () => {
      const user = userEvent.setup();
      mockLogout.mockRejectedValueOnce(new Error('Network Error'));

      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        isAdmin: false,
        isAuthenticated: true,
        status: 'AUTHENTICATED',
        login: vi.fn(),
        logout: mockLogout,
        logoutAll: mockLogoutAll,
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter>
          <ProfilePage />
        </MemoryRouter>
      );

      await user.click(screen.getByRole('button', { name: /^sign out this device$/i }));
      await user.click(screen.getByRole('button', { name: /^sign out$/i }));

      await waitFor(() => {
        expect(mockLogout).toHaveBeenCalledTimes(1);
        expect(toast.warning).toHaveBeenCalledWith(
          expect.stringContaining('Signed out locally. Server could not be reached')
        );
      });
    });

    it('executes global logout-all on confirmation and surfaces success feedback', async () => {
      const user = userEvent.setup();
      mockLogoutAll.mockResolvedValueOnce(undefined);

      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        isAdmin: false,
        isAuthenticated: true,
        status: 'AUTHENTICATED',
        login: vi.fn(),
        logout: mockLogout,
        logoutAll: mockLogoutAll,
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter>
          <ProfilePage />
        </MemoryRouter>
      );

      // Click "Sign Out All Devices" in security card
      await user.click(screen.getByRole('button', { name: /^sign out all devices$/i }));

      // Confirm dialog opens
      expect(screen.getByRole('heading', { name: /sign out all devices\?/i })).toBeInTheDocument();
      const dialog = screen.getByRole('dialog');
      const dialogConfirmBtn = within(dialog).getByRole('button', { name: /^sign out all devices$/i });
      fireEvent.click(dialogConfirmBtn);

      await waitFor(() => {
        expect(mockLogoutAll).toHaveBeenCalledTimes(1);
        expect(toast.success).toHaveBeenCalledWith('Successfully signed out of all devices');
      });
    });

    it('handles logout-all backend failure with advisory warning without falsely claiming server revocation', async () => {
      const user = userEvent.setup();
      mockLogoutAll.mockRejectedValueOnce(new Error('Gateway Timeout'));

      vi.mocked(useAuth).mockReturnValue({
        user: mockUser,
        isAdmin: false,
        isAuthenticated: true,
        status: 'AUTHENTICATED',
        login: vi.fn(),
        logout: mockLogout,
        logoutAll: mockLogoutAll,
        updateUser: vi.fn(),
        refreshSession: vi.fn(),
      });

      render(
        <MemoryRouter>
          <ProfilePage />
        </MemoryRouter>
      );

      await user.click(screen.getByRole('button', { name: /^sign out all devices$/i }));
      const dialog = screen.getByRole('dialog');
      const dialogConfirmBtn = within(dialog).getByRole('button', { name: /^sign out all devices$/i });
      fireEvent.click(dialogConfirmBtn);

      await waitFor(() => {
        expect(mockLogoutAll).toHaveBeenCalledTimes(1);
        expect(toast.warning).toHaveBeenCalledWith(
          expect.stringContaining('Signed out locally. Server could not be reached to confirm remote session revocation.')
        );
      });
    });
  });
});
