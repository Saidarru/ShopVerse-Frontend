import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ProfilePage } from '@/pages/ProfilePage';
import { authApi } from '@/features/auth/api/authApi';
import { useAuth } from '@/hooks/useAuth';
import type { AuthenticatedUser, UserResponse } from '@/features/auth/types/authTypes';

// Mock authApi
vi.mock('@/features/auth/api/authApi', () => ({
  authApi: {
    updateProfile: vi.fn(),
  },
}));

// Mock useAuth
vi.mock('@/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

const mockCustomerUser: AuthenticatedUser = {
  id: 42,
  name: 'Alex Johnson',
  email: 'alex@example.com',
  phone: '+15551234567',
  role: 'USER',
  status: 'ACTIVE',
  modifiedBy: 'SYSTEM',
  createdAt: '2026-01-15T10:30:00Z',
  updatedAt: '2026-02-01T14:45:00Z',
  isAdmin: false,
};

describe('Customer Profile & Self-Service (Package F2.6)', () => {
  const mockUpdateUser = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: mockCustomerUser,
      isAuthenticated: true,
      isAdmin: false,
      status: 'AUTHENTICATED',
      login: vi.fn(),
      logout: vi.fn(),
      logoutAll: vi.fn(),
      updateUser: mockUpdateUser,
      refreshSession: vi.fn(),
    });
  });

  const renderProfilePage = () => {
    return render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );
  };

  it('renders read-only account overview and backend metadata', () => {
    renderProfilePage();

    // User name and status
    expect(screen.getByRole('heading', { name: 'Alex Johnson' })).toBeInTheDocument();
    expect(screen.getByText('Verified Customer')).toBeInTheDocument();
    expect(screen.getByText('ACTIVE')).toBeInTheDocument();

    // Read-only metadata
    expect(screen.getByText('#42')).toBeInTheDocument();
    expect(screen.getAllByText('alex@example.com')).toHaveLength(2); // In hero & overview
    expect(screen.getByText(/cannot be changed/i)).toBeInTheDocument();

    // Date formatting
    expect(screen.getByText(/January 15, 2026/i)).toBeInTheDocument();
  });

  it('strictly excludes role, email, and status from editable form inputs', () => {
    renderProfilePage();

    // Name and phone must be present as editable inputs
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/contact phone number/i)).toBeInTheDocument();

    // Security invariant: email, role, and status inputs must NEVER exist
    expect(screen.queryByLabelText(/email address/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/user role/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/account status/i)).not.toBeInTheDocument();
  });

  it('pre-populates form fields and disables Save button when untouched', () => {
    renderProfilePage();

    const nameInput = screen.getByLabelText(/full name/i) as HTMLInputElement;
    const phoneInput = screen.getByLabelText(/contact phone number/i) as HTMLInputElement;
    const saveBtn = screen.getByRole('button', { name: /^save changes$/i });

    expect(nameInput.value).toBe('Alex Johnson');
    expect(phoneInput.value).toBe('+15551234567');
    expect(saveBtn).toBeDisabled();
  });

  it('enables Save button when fields are modified and submits updated profile', async () => {
    const user = userEvent.setup();
    const updatedResponse: UserResponse = {
      ...mockCustomerUser,
      name: 'Alexander Johnson',
      phone: '+15559876543',
    };
    vi.mocked(authApi.updateProfile).mockResolvedValueOnce(updatedResponse);

    renderProfilePage();

    const nameInput = screen.getByLabelText(/full name/i);
    const phoneInput = screen.getByLabelText(/contact phone number/i);
    const saveBtn = screen.getByRole('button', { name: /^save changes$/i });

    await user.clear(nameInput);
    await user.type(nameInput, 'Alexander Johnson');
    await user.clear(phoneInput);
    await user.type(phoneInput, '+15559876543');

    expect(saveBtn).toBeEnabled();
    await user.click(saveBtn);

    await waitFor(() => {
      expect(authApi.updateProfile).toHaveBeenCalledTimes(1);
      expect(authApi.updateProfile).toHaveBeenCalledWith(42, {
        name: 'Alexander Johnson',
        phone: '+15559876543',
      });
      expect(mockUpdateUser).toHaveBeenCalledWith(updatedResponse);
      expect(screen.getByText('Profile updated successfully.')).toBeInTheDocument();
    });
  });

  it('displays client validation error when name is too short', async () => {
    const user = userEvent.setup();
    renderProfilePage();

    const nameInput = screen.getByLabelText(/full name/i);
    const saveBtn = screen.getByRole('button', { name: /^save changes$/i });

    await user.clear(nameInput);
    await user.type(nameInput, 'A'); // Min length is 2
    await user.click(saveBtn);

    await waitFor(() => {
      expect(screen.getByText(/name must be at least 2 characters/i)).toBeInTheDocument();
    });

    expect(authApi.updateProfile).not.toHaveBeenCalled();
  });

  it('reverts edits when Reset button is clicked', async () => {
    const user = userEvent.setup();
    renderProfilePage();

    const nameInput = screen.getByLabelText(/full name/i) as HTMLInputElement;
    const resetBtn = screen.getByRole('button', { name: /^reset$/i });

    await user.clear(nameInput);
    await user.type(nameInput, 'Temporary Change');
    expect(nameInput.value).toBe('Temporary Change');

    await user.click(resetBtn);

    expect(nameInput.value).toBe('Alex Johnson');
  });

  it('displays error alert when backend update fails', async () => {
    const user = userEvent.setup();
    const apiError: any = new Error('Request failed with status code 400');
    apiError.isAxiosError = true;
    apiError.response = {
      status: 400,
      data: {
        detail: 'Invalid phone number format provided.',
      },
    };
    vi.mocked(authApi.updateProfile).mockRejectedValueOnce(apiError);

    renderProfilePage();

    const nameInput = screen.getByLabelText(/full name/i);
    const saveBtn = screen.getByRole('button', { name: /^save changes$/i });

    await user.type(nameInput, ' Jr.');
    await user.click(saveBtn);

    await waitFor(() => {
      expect(authApi.updateProfile).toHaveBeenCalledTimes(1);
      const alert = screen.getByRole('alert');
      expect(alert).toBeInTheDocument();
      expect(alert).toHaveTextContent(/invalid phone number format/i);
    });
  });
});
